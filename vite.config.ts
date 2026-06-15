import { defineConfig } from "vitest/config";
import { createRequire } from "node:module";
import type { IncomingMessage, ServerResponse } from "node:http";

const require = createRequire(import.meta.url);
const { createAiProxyHandler } = require("./ai-proxy.js") as {
  createAiProxyHandler: () => (
    request: IncomingMessage,
    response: ServerResponse
  ) => Promise<void>;
};

export default defineConfig({
  plugins: [
    {
      name: "actcanvas-ai-proxy",
      configureServer(server) {
        const handleAiProxyRequest = createAiProxyHandler();
        server.middlewares.use((request, response, next) => {
          if (String(request.url || "").split(/[?#]/, 1)[0] !== "/api/ai/siliconflow") {
            next();
            return;
          }
          void handleAiProxyRequest(request, response);
        });
      }
    }
  ],
  test: {
    include: ["tests/unit/**/*.test.ts"]
  },
  server: {
    host: "127.0.0.1",
    port: 4173
  },
  preview: {
    host: "127.0.0.1",
    port: 4173
  }
});
