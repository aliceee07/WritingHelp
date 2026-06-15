import type { ActDefinition, BranchEdge, BranchNode, CanvasType } from "../domain/types";

export type AiOptimizationScope = "linear" | "branch-full" | "branch-path";

export interface AiProviderConfig {
  provider: "siliconflow";
  endpoint: string;
  apiKey: string;
  model: string;
  prompt: string;
}

export interface AiSourceCharacter {
  id: string;
  name: string;
  role: string;
  goal: string;
  conflict: string;
  arc: string;
}

export interface AiSourceItem {
  id: string;
  blockId: string;
  title: string;
  summary: string;
  characterIds: string[];
  characterNames: string[];
  emotion: number;
  emotionLabel: string;
  theory: string;
  notes: string;
  actIndex: number;
  nodeKind?: BranchNode["kind"];
  lane?: number;
  step?: number;
}

export interface AiOptimizationInput {
  version: 1;
  projectId: string;
  projectName: string;
  logline: string;
  sourceCanvasId: string;
  sourceCanvasName: string;
  sourceCanvasType: CanvasType;
  outputCanvasType: CanvasType;
  scope: AiOptimizationScope;
  acts: ActDefinition[];
  characters: AiSourceCharacter[];
  items: AiSourceItem[];
  edges: BranchEdge[];
  routeSelections: Record<string, string>;
}

export interface AiGeneratedCharacter {
  key: string;
  name: string;
  role: string;
  goal: string;
  conflict: string;
  arc: string;
  sourceCharacterId?: string;
}

export interface AiGeneratedBeat {
  key: string;
  title: string;
  summary: string;
  characterKeys: string[];
  emotion: number;
  emotionLabel: string;
  theory: string;
  notes: string;
  actIndex: number;
}

export interface AiOptimizedItem {
  sourceItemId: string;
  beats: AiGeneratedBeat[];
}

export interface AiOptimizationResult {
  version: 1;
  characters: AiGeneratedCharacter[];
  items: AiOptimizedItem[];
}

export interface AiRequestResult {
  optimization: AiOptimizationResult;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  traceId?: string;
}
