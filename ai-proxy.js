const http = require("node:http");
const https = require("node:https");
const { randomUUID } = require("node:crypto");

const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_UPSTREAM_BODY_BYTES = 16 * 1024 * 1024;
const DEFAULT_ENDPOINT = "https://api.siliconflow.cn/v1";
const AI_CHAT_TIMEOUT_MS = 15 * 60 * 1000;
const AI_CONNECTION_TIMEOUT_MS = 30 * 1000;

function sendJson(response, statusCode, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store"
  });
  response.end(body);
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    let size = 0;
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      size += Buffer.byteLength(chunk);
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("请求内容过大"), { statusCode: 413 }));
        request.destroy();
        return;
      }
      body += chunk;
    });
    request.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch {
        reject(Object.assign(new Error("请求 JSON 格式无效"), { statusCode: 400 }));
      }
    });
    request.on("error", reject);
  });
}

function normalizeEndpoint(value) {
  const raw = String(value || DEFAULT_ENDPOINT).trim().replace(/\/+$/, "");
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw Object.assign(new Error("API 地址格式无效"), { statusCode: 400 });
  }
  const isLoopback =
    url.hostname === "127.0.0.1" || url.hostname === "localhost" || url.hostname === "::1";
  if (url.protocol !== "https:" && !(url.protocol === "http:" && isLoopback)) {
    throw Object.assign(new Error("API 地址必须使用 HTTPS，本机中转可使用 HTTP"), {
      statusCode: 400
    });
  }
  return url.toString().replace(/\/+$/, "");
}

function upstreamUrl(endpoint, action) {
  const base = endpoint.endsWith("/chat/completions")
    ? endpoint.slice(0, -"/chat/completions".length)
    : endpoint;
  if (action === "models") {
    return base.endsWith("/models") ? base : `${base}/models`;
  }
  return endpoint.endsWith("/chat/completions")
    ? endpoint
    : `${endpoint}/chat/completions`;
}

function upstreamErrorMessage(payload, status) {
  return (
    payload?.error?.message ||
    payload?.message ||
    `硅基流动请求失败（HTTP ${status}）`
  );
}

function createAbortError() {
  const error = new Error("AI 请求已取消");
  error.name = "AbortError";
  error.code = "AI_REQUEST_ABORTED";
  return error;
}

function parseEventStream(body) {
  let content = "";
  let usage;
  let finishReason = null;
  let upstreamError;
  let parsedChunks = 0;

  for (const line of body.split(/\r?\n/)) {
    if (!line.startsWith("data:")) continue;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") continue;

    let chunk;
    try {
      chunk = JSON.parse(data);
    } catch {
      continue;
    }
    parsedChunks += 1;
    if (chunk?.error) upstreamError = chunk.error;
    if (chunk?.usage) usage = chunk.usage;

    const choice = chunk?.choices?.[0];
    const deltaContent = choice?.delta?.content;
    const messageContent = choice?.message?.content;
    if (typeof deltaContent === "string") content += deltaContent;
    else if (typeof messageContent === "string") content += messageContent;
    if (choice?.finish_reason) finishReason = choice.finish_reason;
  }

  if (upstreamError) return { error: upstreamError };
  if (!parsedChunks) {
    throw Object.assign(new Error("AI 流式响应中没有可解析的数据"), {
      code: "AI_STREAM_INVALID"
    });
  }
  return {
    choices: [{ message: { content }, finish_reason: finishReason }],
    usage
  };
}

function requestUpstream(urlValue, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlValue);
    const transport = url.protocol === "https:" ? https : http;
    const body =
      typeof options.body === "string" || Buffer.isBuffer(options.body)
        ? options.body
        : undefined;
    const headers = {
      Accept: "application/json",
      "Accept-Encoding": "identity",
      ...options.headers
    };
    if (body !== undefined && headers["Content-Length"] === undefined) {
      headers["Content-Length"] = Buffer.byteLength(body);
    }

    let settled = false;
    let connectTimer;
    let upstreamResponse;
    const signal = options.signal;
    const cleanup = () => {
      if (connectTimer) clearTimeout(connectTimer);
      signal?.removeEventListener("abort", onAbort);
    };
    const finishResolve = (value) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };
    const finishReject = (error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };

    const request = transport.request(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port || undefined,
        path: `${url.pathname}${url.search}`,
        method: options.method || "GET",
        headers,
        agent: false
      },
      (response) => {
        upstreamResponse = response;
        const chunks = [];
        let size = 0;

        response.on("data", (chunk) => {
          size += chunk.length;
          if (size > MAX_UPSTREAM_BODY_BYTES) {
            const error = Object.assign(new Error("AI 返回内容超过 16 MB 限制"), {
              code: "AI_RESPONSE_TOO_LARGE"
            });
            response.destroy(error);
            request.destroy(error);
            finishReject(error);
            return;
          }
          chunks.push(chunk);
        });
        response.on("error", finishReject);
        response.on("end", () => {
          const responseBody = Buffer.concat(chunks).toString("utf8");
          const contentType = String(response.headers["content-type"] || "");
          finishResolve({
            ok: response.statusCode >= 200 && response.statusCode < 300,
            status: response.statusCode || 502,
            headers: {
              get(name) {
                const value = response.headers[String(name).toLowerCase()];
                return Array.isArray(value) ? value.join(", ") : value || null;
              }
            },
            async json() {
              return contentType.includes("text/event-stream")
                ? parseEventStream(responseBody)
                : JSON.parse(responseBody || "{}");
            }
          });
        });
      }
    );

    const onAbort = () => {
      const error = createAbortError();
      upstreamResponse?.destroy(error);
      request.destroy(error);
      finishReject(error);
    };
    request.on("error", finishReject);
    if (signal?.aborted) {
      request.destroy(createAbortError());
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });

    request.on("socket", (socket) => {
      if (!socket.connecting) return;
      const connectedEvent = url.protocol === "https:" ? "secureConnect" : "connect";
      connectTimer = setTimeout(() => {
        request.destroy(
          Object.assign(new Error("连接 AI 服务超时"), { code: "AI_CONNECT_TIMEOUT" })
        );
      }, AI_CONNECTION_TIMEOUT_MS);
      socket.once(connectedEvent, () => {
        clearTimeout(connectTimer);
        connectTimer = undefined;
      });
    });
    request.setTimeout(Number(options.timeoutMs) || AI_CHAT_TIMEOUT_MS, () => {
      request.destroy(
        Object.assign(new Error("AI 服务长时间没有传输数据"), {
          code: "AI_SOCKET_TIMEOUT"
        })
      );
    });
    request.end(body);
  });
}

function errorDetails(error) {
  let current = error;
  let code = "";
  let message = "";
  let isAbort = false;
  const visited = new Set();

  while (current && typeof current === "object" && !visited.has(current)) {
    visited.add(current);
    if (!code && current.code) code = String(current.code);
    if (!message && current.message) message = String(current.message);
    if (current.name === "AbortError") isAbort = true;
    current = current.cause;
  }

  return { code, message, isAbort };
}

function proxyFailure(error) {
  if (error?.statusCode) {
    return {
      statusCode: Number(error.statusCode),
      errorCode: error.code ? String(error.code) : undefined,
      message: error.message || "AI 代理请求失败"
    };
  }

  const details = errorDetails(error);
  if (details.isAbort || details.code === "AI_REQUEST_ABORTED") {
    return {
      statusCode: 504,
      errorCode: "AI_TOTAL_TIMEOUT",
      message: "AI 请求已等待 15 分钟仍未完成，请稍后重试或拆分剧本"
    };
  }

  const failures = {
    UND_ERR_HEADERS_TIMEOUT: {
      statusCode: 504,
      message: "等待模型开始回复超时。代理已支持 15 分钟长任务，请重新启动服务后再试"
    },
    AI_CONNECT_TIMEOUT: {
      statusCode: 504,
      message: "连接 AI 服务超过 30 秒，请检查 API 地址和网络"
    },
    AI_SOCKET_TIMEOUT: {
      statusCode: 504,
      message: "AI 服务长时间没有传输数据，请稍后重试"
    },
    ECONNRESET: {
      statusCode: 502,
      message: "AI 服务在生成过程中断开了连接，请稍后重试"
    },
    UND_ERR_SOCKET: {
      statusCode: 502,
      message: "AI 服务在生成过程中断开了连接，请稍后重试"
    },
    ENOTFOUND: {
      statusCode: 502,
      message: "无法解析 AI 服务地址，请检查 API 地址和网络"
    },
    ECONNREFUSED: {
      statusCode: 502,
      message: "AI 服务拒绝连接，请检查 API 地址或中转服务状态"
    },
    CERT_HAS_EXPIRED: {
      statusCode: 502,
      message: "AI 服务的 HTTPS 证书已过期"
    },
    AI_RESPONSE_TOO_LARGE: {
      statusCode: 502,
      message: details.message
    },
    AI_STREAM_INVALID: {
      statusCode: 502,
      message: "AI 返回了无法解析的流式数据，请稍后重试"
    }
  };
  const mapped = failures[details.code];
  if (mapped) {
    return {
      statusCode: mapped.statusCode,
      errorCode: details.code,
      message: mapped.message
    };
  }

  return {
    statusCode: 502,
    errorCode: details.code || "AI_UPSTREAM_FAILED",
    message: details.message
      ? `AI 上游请求失败：${details.message}`
      : "AI 上游请求失败，请检查网络后重试"
  };
}

function createAiProxyHandler(options = {}) {
  const fetchImpl = options.fetchImpl || requestUpstream;
  const setTimeoutImpl = options.setTimeoutImpl || setTimeout;
  const clearTimeoutImpl = options.clearTimeoutImpl || clearTimeout;
  const logger = options.logger || console;
  if (typeof fetchImpl !== "function") throw new Error("AI 上游请求实现不可用");

  return async function handleAiProxyRequest(request, response) {
    if (request.method !== "POST") {
      sendJson(response, 405, { error: "Method not allowed" });
      return;
    }

    try {
      request.setTimeout?.(0);
      const body = await readJsonBody(request);
      const action = body.action === "models" ? "models" : "chat";
      const endpoint = normalizeEndpoint(body.endpoint);
      const apiKey = String(body.apiKey || "").trim();
      if (!apiKey) throw Object.assign(new Error("请先填写 API Key"), { statusCode: 400 });
      if (action === "chat" && !String(body.model || "").trim()) {
        throw Object.assign(new Error("请先填写模型名称"), { statusCode: 400 });
      }

      const controller = new AbortController();
      const timeoutMs =
        action === "chat" ? AI_CHAT_TIMEOUT_MS : AI_CONNECTION_TIMEOUT_MS;
      const timeout = setTimeoutImpl(() => controller.abort(), timeoutMs);
      const abortOnClientClose = () => {
        if (!response.writableEnded) controller.abort();
      };
      response.once("close", abortOnClientClose);
      let upstream;
      try {
        upstream = await fetchImpl(upstreamUrl(endpoint, action), {
          method: action === "models" ? "GET" : "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json"
          },
          body:
            action === "models"
              ? undefined
              : JSON.stringify({
                  model: String(body.model).trim(),
                  messages: Array.isArray(body.messages) ? body.messages : [],
                  stream: true,
                  enable_thinking: body.enableThinking === true,
                  max_tokens: Math.max(512, Math.min(32000, Number(body.maxTokens) || 12000)),
                  temperature: Number.isFinite(Number(body.temperature))
                    ? Number(body.temperature)
                    : 0.2,
                  response_format: body.responseFormat || { type: "json_object" }
                }),
          signal: controller.signal,
          timeoutMs
        });
      } finally {
        clearTimeoutImpl(timeout);
        response.removeListener("close", abortOnClientClose);
      }

      const payload = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        sendJson(response, upstream.status >= 400 ? upstream.status : 502, {
          error: upstreamErrorMessage(payload, upstream.status)
        });
        return;
      }

      if (action === "models") {
        sendJson(response, 200, {
          ok: true,
          modelCount: Array.isArray(payload?.data) ? payload.data.length : undefined,
          traceId: upstream.headers?.get?.("x-siliconcloud-trace-id") || undefined
        });
        return;
      }

      const content = payload?.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) {
        sendJson(response, 502, { error: "模型没有返回可用内容" });
        return;
      }
      sendJson(response, 200, {
        content,
        usage: payload.usage,
        traceId: upstream.headers?.get?.("x-siliconcloud-trace-id") || undefined
      });
    } catch (error) {
      const failure = proxyFailure(error);
      const requestId = randomUUID();
      if (failure.statusCode >= 500) {
        logger.error?.(
          `[AI proxy] request=${requestId} code=${failure.errorCode || "UNKNOWN"} ` +
            `message=${errorDetails(error).message || failure.message}`
        );
      }
      sendJson(response, failure.statusCode, {
        error: failure.message,
        errorCode: failure.errorCode,
        requestId
      });
    }
  };
}

module.exports = {
  AI_CHAT_TIMEOUT_MS,
  AI_CONNECTION_TIMEOUT_MS,
  createAiProxyHandler,
  normalizeEndpoint,
  parseEventStream,
  proxyFailure,
  requestUpstream,
  upstreamUrl
};
