const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { createStaticServer, resolveRequestPath } = require("../server");
const {
  AI_CHAT_TIMEOUT_MS,
  AI_CONNECTION_TIMEOUT_MS
} = require("../ai-proxy");

function request(server, pathname, method = "GET", body = "") {
  const address = server.address();
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        host: "127.0.0.1",
        port: address.port,
        path: pathname,
        method,
        headers: body
          ? {
              "Content-Type": "application/json",
              "Content-Length": Buffer.byteLength(body)
            }
          : undefined
      },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("end", () => resolve({ response, body }));
      }
    );
    request.on("error", reject);
    request.end(body);
  });
}

async function withServer(callback, options = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "actcanvas-server-"));
  fs.writeFileSync(path.join(root, "index.html"), "<h1>ActCanvas</h1>");
  fs.writeFileSync(path.join(root, "app.js"), "console.log('ok')");
  const server = createStaticServer({ root, ...options });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    await callback(server, root);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(path.join(root, "index.html"), { force: true });
    fs.rmSync(path.join(root, "app.js"), { force: true });
    fs.rmdirSync(root);
  }
}

test("resolveRequestPath keeps files inside the static root", () => {
  const root = path.resolve("workspace");
  const result = resolveRequestPath(root, "/assets/app.js");
  assert.equal(result.error, undefined);
  assert.equal(result.filePath, path.join(root, "assets", "app.js"));
});

test("resolveRequestPath rejects traversal outside the static root", () => {
  const root = path.resolve("workspace");
  assert.equal(resolveRequestPath(root, "/../../Windows/win.ini").error, 403);
  assert.equal(resolveRequestPath(root, "/..\\..\\Windows\\win.ini").error, 403);
});

test("serves GET and HEAD requests", async () => {
  await withServer(async (server) => {
    const getResult = await request(server, "/");
    assert.equal(getResult.response.statusCode, 200);
    assert.equal(getResult.body, "<h1>ActCanvas</h1>");
    assert.equal(getResult.response.headers["x-content-type-options"], "nosniff");

    const headResult = await request(server, "/app.js", "HEAD");
    assert.equal(headResult.response.statusCode, 200);
    assert.equal(headResult.body, "");
  });
});

test("returns 404 for missing files and 405 for unsupported methods", async () => {
  await withServer(async (server) => {
    const missing = await request(server, "/missing.txt");
    assert.equal(missing.response.statusCode, 404);

    const post = await request(server, "/", "POST");
    assert.equal(post.response.statusCode, 405);
    assert.equal(post.response.headers.allow, "GET, HEAD");
  });
});

test("HTTP traversal requests cannot read files outside the static root", async () => {
  await withServer(async (server, root) => {
    const secretPath = path.join(path.dirname(root), "actcanvas-secret.txt");
    fs.writeFileSync(secretPath, "outside root");
    try {
      const result = await request(server, "/../actcanvas-secret.txt");
      assert.notEqual(result.response.statusCode, 200);
      assert.notEqual(result.body, "outside root");
    } finally {
      fs.rmSync(secretPath, { force: true });
    }
  });
});

test("AI proxy forwards chat requests without persisting credentials", async () => {
  let upstreamRequest;
  const fetchImpl = async (url, options) => {
    upstreamRequest = { url, options };
    return {
      ok: true,
      status: 200,
      headers: { get: () => "trace-1" },
      async json() {
        return {
          data: [{ id: "test-model" }],
          choices: [{ message: { content: "{\"version\":1,\"characters\":[],\"items\":[]}" } }],
          usage: { total_tokens: 12 }
        };
      }
    };
  };

  await withServer(
    async (server) => {
      const body = JSON.stringify({
        action: "chat",
        endpoint: "https://api.siliconflow.cn/v1",
        apiKey: "secret-key",
        model: "test-model",
        messages: [{ role: "user", content: "hello" }]
      });
      const result = await request(server, "/api/ai/siliconflow", "POST", body);
      assert.equal(result.response.statusCode, 200);
      assert.equal(JSON.parse(result.body).traceId, "trace-1");
      assert.equal(upstreamRequest.url, "https://api.siliconflow.cn/v1/chat/completions");
      assert.equal(upstreamRequest.options.headers.Authorization, "Bearer secret-key");
      assert.equal(JSON.parse(upstreamRequest.options.body).stream, true);
      assert.equal(JSON.parse(upstreamRequest.options.body).enable_thinking, false);
    },
    { fetchImpl }
  );
});

test("AI proxy rejects missing API keys", async () => {
  await withServer(async (server) => {
    const result = await request(
      server,
      "/api/ai/siliconflow",
      "POST",
      JSON.stringify({ action: "models", endpoint: "https://api.siliconflow.cn/v1" })
    );
    assert.equal(result.response.statusCode, 400);
    assert.match(JSON.parse(result.body).error, /API Key/);
  });
});

test("AI proxy reports a successful models reply", async () => {
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    headers: { get: () => "models-trace" },
    async json() {
      return { data: [{ id: "one" }, { id: "two" }] };
    }
  });
  await withServer(
    async (server) => {
      const result = await request(
        server,
        "/api/ai/siliconflow",
        "POST",
        JSON.stringify({
          action: "models",
          endpoint: "https://api.siliconflow.cn/v1",
          apiKey: "secret-key",
          model: "test-model"
        })
      );
      assert.equal(result.response.statusCode, 200);
      assert.deepEqual(JSON.parse(result.body), {
        ok: true,
        modelCount: 2,
        traceId: "models-trace"
      });
    },
    { fetchImpl }
  );
});

test("AI proxy default transport waits for delayed response headers", async () => {
  let upstreamBody = "";
  const upstream = http.createServer((request, response) => {
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      upstreamBody += chunk;
    });
    request.on("end", () => {
      assert.equal(JSON.parse(upstreamBody).stream, true);
    });
    setTimeout(() => {
      response.writeHead(200, {
        "Content-Type": "text/event-stream",
        "x-siliconcloud-trace-id": "delayed-trace"
      });
      response.write(
        'data: {"choices":[{"delta":{"content":"{\\"version\\":1,"},"finish_reason":null}]}\n\n'
      );
      setTimeout(() => {
        response.write(
          'data: {"choices":[{"delta":{"content":"\\"characters\\":[],\\"items\\":[]}"},"finish_reason":"stop"}]}\n\n'
        );
        response.end("data: [DONE]\n\n");
      }, 50);
    }, 150);
  });
  await new Promise((resolve) => upstream.listen(0, "127.0.0.1", resolve));

  try {
    await withServer(async (server) => {
      const upstreamAddress = upstream.address();
      const result = await request(
        server,
        "/api/ai/siliconflow",
        "POST",
        JSON.stringify({
          action: "chat",
          endpoint: `http://127.0.0.1:${upstreamAddress.port}/v1`,
          apiKey: "secret-key",
          model: "test-model",
          messages: [{ role: "user", content: "hello" }]
        })
      );
      assert.equal(result.response.statusCode, 200);
      assert.deepEqual(JSON.parse(result.body), {
        content: "{\"version\":1,\"characters\":[],\"items\":[]}",
        traceId: "delayed-trace"
      });
    });
  } finally {
    await new Promise((resolve) => upstream.close(resolve));
  }
});

test("AI proxy exposes the hidden response-header timeout cause", async () => {
  const timeoutError = new TypeError("fetch failed");
  timeoutError.cause = Object.assign(new Error("Headers Timeout Error"), {
    code: "UND_ERR_HEADERS_TIMEOUT"
  });
  const fetchImpl = async () => {
    throw timeoutError;
  };

  await withServer(
    async (server) => {
      const result = await request(
        server,
        "/api/ai/siliconflow",
        "POST",
        JSON.stringify({
          action: "chat",
          endpoint: "https://api.siliconflow.cn/v1",
          apiKey: "secret-key",
          model: "test-model",
          messages: [{ role: "user", content: "hello" }]
        })
      );
      const payload = JSON.parse(result.body);
      assert.equal(result.response.statusCode, 504);
      assert.equal(payload.errorCode, "UND_ERR_HEADERS_TIMEOUT");
      assert.match(payload.error, /等待模型开始回复超时/);
      assert.doesNotMatch(payload.error, /fetch failed/);
      assert.match(payload.requestId, /^[0-9a-f-]{36}$/);
    },
    { fetchImpl, logger: { error() {} } }
  );
});

test("AI upstream streaming request can be aborted after response headers arrive", async () => {
  const { requestUpstream } = require("../ai-proxy");
  const upstream = http.createServer((_request, response) => {
    response.writeHead(200, { "Content-Type": "text/event-stream" });
    response.write('data: {"choices":[{"delta":{"content":"{"}}]}\n\n');
  });
  await new Promise((resolve) => upstream.listen(0, "127.0.0.1", resolve));
  const controller = new AbortController();

  try {
    const address = upstream.address();
    const pending = requestUpstream(`http://127.0.0.1:${address.port}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
      signal: controller.signal,
      timeoutMs: 10_000
    });
    setTimeout(() => controller.abort(), 50);
    await assert.rejects(pending, (error) => error?.name === "AbortError");
  } finally {
    await new Promise((resolve) => upstream.close(resolve));
  }
});

test("AI generation timeout is 15 minutes while connection tests stay at 30 seconds", () => {
  assert.equal(AI_CONNECTION_TIMEOUT_MS, 30_000);
  assert.equal(AI_CHAT_TIMEOUT_MS, 900_000);
});
