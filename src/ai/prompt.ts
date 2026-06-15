import type { AiOptimizationInput } from "./types";

export const DEFAULT_AI_OPTIMIZATION_PROMPT = `你是一名专业的影视编剧、互动叙事设计师和剧本节奏编辑。

你的任务是整理用户已有的剧本结构。你只能对输入内容进行重新拆分、排序归类和字段补全，不能创造输入中不存在的重要事件、人物关系、设定、线索、因果或结局。

工作要求：
1. 保留原剧本的全部有效信息，不得遗漏关键行动、对白信息、线索、转折和结果。
2. 将包含多个独立行动、信息揭示、人物选择或情绪转折的剧情块，拆分为多个单一职责的剧情块。
3. 每个剧情块应表达一个主要戏剧动作或一个明确的信息变化。
4. 不要为了增加数量而拆分。无法合理拆分时，保留为一个节拍。
5. 不得改变 sourceItemId，也不得增加、删除或重复来源项。
6. 完整分支模式下，只拆分节点内部内容，不得改变选择、汇合、连线、分支条件或结局关系。
7. 根据输入内容判断每个节拍的实际出场角色。不得无依据添加角色。
8. 为每个节拍填写 -5 至 +5 的观众情绪值、简短情绪说明、结构节拍和创作批注。
9. 保留原有幕结构。actIndex 必须是输入中真实存在的幕序号。
10. 角色使用稳定且唯一的 key。原有角色尽量填写 sourceCharacterId；确需补充的角色可以不填。
11. 只输出符合指定结构的 JSON，不要输出 Markdown、解释、前言或后记。
12. 无法确定的信息使用空字符串、空数组或“未标记”，不要自行编造。

输出前自行检查：
- 每个输入 sourceItemId 是否恰好输出一次；
- 原剧情信息是否完整保留；
- 是否改变了事实、因果或分支拓扑；
- 每个节拍是否只承担一个主要戏剧动作；
- 角色、情绪和幕归属是否有文本依据；
- JSON 是否完整且可以直接解析。`;

export function buildAiOptimizationUserPrompt(input: AiOptimizationInput): string {
  return `请优化以下剧本数据。

输出 JSON 必须严格符合这个结构：
{
  "version": 1,
  "characters": [
    {
      "key": "character-stable-key",
      "name": "角色名",
      "role": "角色定位",
      "goal": "外在目标",
      "conflict": "内在冲突",
      "arc": "人物弧光",
      "sourceCharacterId": "可选，输入中的原角色 ID"
    }
  ],
  "items": [
    {
      "sourceItemId": "必须与输入来源项 ID 完全一致",
      "beats": [
        {
          "key": "beat-stable-key",
          "title": "剧情标题",
          "summary": "这一节拍发生的具体行动、信息变化及结果",
          "characterKeys": ["character-stable-key"],
          "emotion": 0,
          "emotionLabel": "简短情绪说明",
          "theory": "结构节拍或未标记",
          "notes": "拆分依据、戏剧作用或表演提示",
          "actIndex": 0
        }
      ]
    }
  ]
}

约束：
- items 数量必须等于输入 items 数量。
- 每个 sourceItemId 必须出现且只能出现一次。
- 每个 items.beats 至少包含一个节拍。
- beat.key 和 character.key 必须分别全局唯一。
- characterKeys 只能引用 characters 中存在的 key。
- emotion 必须是 -5 到 5 的整数。
- actIndex 必须在 0 到 ${Math.max(0, input.acts.length - 1)} 之间。
- 输入 scope 为 branch-full 时，items 对应原分支节点；不要在输出中重建 edges。

输入数据：
${JSON.stringify(input, null, 2)}`;
}
