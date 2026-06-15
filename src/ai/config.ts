import { DEFAULT_AI_OPTIMIZATION_PROMPT } from "./prompt";
import type { AiProviderConfig } from "./types";

const AI_CONFIG_KEY = "actcanvas.ai.config.v1";

export const DEFAULT_AI_PROVIDER_CONFIG: AiProviderConfig = {
  provider: "siliconflow",
  endpoint: "https://api.siliconflow.cn/v1",
  apiKey: "",
  model: "Qwen/Qwen3-32B",
  prompt: DEFAULT_AI_OPTIMIZATION_PROMPT
};

export function loadAiProviderConfig(): AiProviderConfig {
  try {
    const parsed = JSON.parse(localStorage.getItem(AI_CONFIG_KEY) || "{}");
    return {
      ...DEFAULT_AI_PROVIDER_CONFIG,
      ...parsed,
      provider: "siliconflow"
    };
  } catch {
    return { ...DEFAULT_AI_PROVIDER_CONFIG };
  }
}

export function saveAiProviderConfig(config: AiProviderConfig): void {
  localStorage.setItem(
    AI_CONFIG_KEY,
    JSON.stringify({
      provider: "siliconflow",
      endpoint: config.endpoint.trim(),
      apiKey: config.apiKey.trim(),
      model: config.model.trim(),
      prompt: config.prompt
    })
  );
}
