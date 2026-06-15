import { buildAiOptimizationUserPrompt } from "./prompt";
import { parseAiOptimizationResponse } from "./optimization";
import type {
  AiOptimizationInput,
  AiProviderConfig,
  AiRequestResult
} from "./types";

interface ProxyChatResponse {
  ok?: boolean;
  content?: string;
  modelCount?: number;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  traceId?: string;
  error?: string;
  errorCode?: string;
  requestId?: string;
}

export interface AiConnectionTestResult {
  replied: boolean;
  modelCount?: number;
  traceId?: string;
  elapsedMs: number;
}

async function proxyRequest(
  action: "chat" | "models",
  config: AiProviderConfig,
  body: Record<string, unknown> = {}
): Promise<ProxyChatResponse> {
  const response = await fetch("/api/ai/siliconflow", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action,
      endpoint: config.endpoint,
      apiKey: config.apiKey,
      model: config.model,
      ...body
    })
  });
  const payload = (await response.json().catch(() => ({}))) as ProxyChatResponse;
  if (!response.ok) {
    const details = [
      payload.errorCode ? `错误代码：${payload.errorCode}` : "",
      payload.requestId ? `请求编号：${payload.requestId}` : ""
    ].filter(Boolean);
    const suffix = details.length ? `（${details.join("，")}）` : "";
    throw new Error(
      `${payload.error || `AI 服务请求失败（HTTP ${response.status}）`}${suffix}`
    );
  }
  return payload;
}

export async function testAiProviderConnection(
  config: AiProviderConfig
): Promise<AiConnectionTestResult> {
  const startedAt = performance.now();
  const payload = await proxyRequest("models", config);
  return {
    replied: payload.ok === true,
    modelCount: payload.modelCount,
    traceId: payload.traceId,
    elapsedMs: Math.max(0, Math.round(performance.now() - startedAt))
  };
}

export async function requestAiOptimization(
  config: AiProviderConfig,
  input: AiOptimizationInput
): Promise<AiRequestResult> {
  const payload = await proxyRequest("chat", config, {
    messages: [
      { role: "system", content: config.prompt },
      { role: "user", content: buildAiOptimizationUserPrompt(input) }
    ],
    responseFormat: { type: "json_object" },
    enableThinking: false,
    temperature: 0.2,
    maxTokens: 12000
  });
  if (!payload.content) throw new Error("AI 服务没有返回剧情内容");
  return {
    optimization: parseAiOptimizationResponse(payload.content, input),
    usage: payload.usage
      ? {
          promptTokens: payload.usage.prompt_tokens,
          completionTokens: payload.usage.completion_tokens,
          totalTokens: payload.usage.total_tokens
        }
      : undefined,
    traceId: payload.traceId
  };
}
