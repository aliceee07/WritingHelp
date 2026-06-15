const http = require("http");
const fs = require("fs");
const path = require("path");
const { createAiProxyHandler } = require("./ai-proxy");

const defaultPort = Number(process.env.PORT || 4173);
const defaultRoot = fs.existsSync(path.join(__dirname, "dist")) ? path.join(__dirname, "dist") : __dirname;
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

function resolveRequestPath(root, requestUrl) {
  let decodedRequestPath;
  try {
    decodedRequestPath = decodeURIComponent(String(requestUrl || "/").split(/[?#]/, 1)[0]);
  } catch {
    return { error: 400 };
  }

  if (decodedRequestPath.split(/[/\\]+/).includes("..")) {
    return { error: 403 };
  }

  let pathname;
  try {
    pathname = new URL(requestUrl || "/", "http://127.0.0.1").pathname;
  } catch {
    return { error: 400 };
  }

  const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^[/\\]+/, "");
  const filePath = path.resolve(root, relativePath);
  const relativeToRoot = path.relative(root, filePath);
  const outsideRoot =
    relativeToRoot === ".." ||
    relativeToRoot.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativeToRoot);

  if (outsideRoot) return { error: 403 };
  return { filePath };
}

function createStaticServer(options = {}) {
  const root = path.resolve(options.root || defaultRoot);
  const handleAiProxyRequest = createAiProxyHandler({
    fetchImpl: options.fetchImpl,
    logger: options.logger
  });

  return http.createServer((request, response) => {
    if (String(request.url || "").split(/[?#]/, 1)[0] === "/api/ai/siliconflow") {
      void handleAiProxyRequest(request, response);
      return;
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, {
        Allow: "GET, HEAD",
        "Content-Type": "text/plain; charset=utf-8"
      });
      response.end("Method not allowed");
      return;
    }

    const resolved = resolveRequestPath(root, request.url);
    if (resolved.error) {
      response.writeHead(resolved.error, { "Content-Type": "text/plain; charset=utf-8" });
      response.end(resolved.error === 400 ? "Bad request" : "Forbidden");
      return;
    }

    fs.stat(resolved.filePath, (statError, stats) => {
      if (statError || !stats.isFile()) {
        response.writeHead(statError?.code === "EACCES" ? 403 : 404, {
          "Content-Type": "text/plain; charset=utf-8"
        });
        response.end(statError?.code === "EACCES" ? "Forbidden" : "Not found");
        return;
      }

      response.writeHead(200, {
        "Content-Type": mimeTypes[path.extname(resolved.filePath).toLowerCase()] || "application/octet-stream",
        "Content-Length": stats.size,
        "X-Content-Type-Options": "nosniff"
      });

      if (request.method === "HEAD") {
        response.end();
        return;
      }

      const stream = fs.createReadStream(resolved.filePath);
      stream.on("error", () => {
        if (!response.headersSent) response.writeHead(500);
        response.end("Server error");
      });
      stream.pipe(response);
    });
  });
}

function startServer(options = {}) {
  const port = Number(options.port || defaultPort);
  const host = options.host || "127.0.0.1";
  const root = options.root || defaultRoot;
  const server = createStaticServer({ root });

  server.on("error", (error) => {
    console.error(`ActCanvas server failed: ${error.message}`);
    if (require.main === module) process.exitCode = 1;
  });

  server.listen(port, host, () => {
    console.log(`ActCanvas running at http://${host}:${port}`);
  });

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = {
  createStaticServer,
  resolveRequestPath,
  startServer
};
