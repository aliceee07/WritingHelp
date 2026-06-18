# 游戏文案构建支持计划

## 目标

在现有剧情创作能力之外，新增“游戏文案”项目类型。用户创建内容时可以选择“剧情创作”或“游戏文案”。剧情创作保留当前能力；游戏文案提供世界观、地图、人物、剧情画板和 JSON 输出。

本文件是下一阶段开发计划，不代表当前已经实现。

## 已确认假设

- 游戏文案和纯剧情创作是并列入口，优先建模为根文档下的并列项目内存区，而不是新增一种画布类型。
- 当前所有剧情能力仍归属于剧情项目；游戏项目可以复用剧情画板能力，但 UI 和数据语义要服务游戏文案。
- 游戏项目中的人物是项目级共享实体，可被世界观、地图点、剧情画板和未来任务/道具等栏目引用。
- 游戏项目不单独维护“剧情模块专用角色卡”；角色卡只在游戏项目级维护一份。
- 游戏剧情可以有多个剧情画板，并支持列表查看。
- 游戏剧情画板的交互风格尽量复用现有线性/分支画布，但导出目标是结构化 JSON。
- 世界地图采用三级缩放关系：世界地图、区域地图、局部地图。

## 推荐架构决策

### 1. 使用并列项目内存区

schema 8 使用同一个 `WorkspaceDocument` 外壳，但把 7.0 剧情项目和 8.0 游戏项目放在并列内存区：

- `projects`：继续保存当前剧情项目。
- `gameProjects`：保存游戏文案项目。
- `activeProjectId` 与 `activeGameProjectId` 各自独立。

旧剧情项目继续留在 `projects`，游戏项目进入 `gameProjects`。两边不共享引用、不共享活动项目状态，避免一个功能区保存时污染另一个功能区。

不建议把游戏建成 `CanvasType = "game"`，因为世界地图、人物共享、剧情画板列表和 JSON 输出都超过了单张画布的职责。

### 2. 先兼容复用，再逐步抽象

MVP 阶段让 `GameProject` 在自己的内存区内保留 `storyBlocks`、`canvases`、`characters` 字段：

- `projects[]` 继续完全服务当前剧情项目能力。
- `gameProjects[]` 中的 `characters` 是游戏人物库，`storyBlocks/canvases` 是游戏剧情画板的数据基础。
- 新增 `game` 字段保存世界观和地图数据。

后续如果需要多套剧情模块，再把剧情能力抽成 `storyModules[]`，但不在第一阶段做大迁移。

### 3. 禁止图片资产和图片引用进入工作区 JSON

地图参考图、地点图片、角色立绘等大资产绝对不能嵌入 `WorkspaceDocument`，也不在游戏地图中保存图片 URL、图片 assetId 或本地图片引用。

MVP 只支持文本说明、归一化坐标点位和可选轻量矢量绘图数据，例如 path、polygon、marker、label。如未来确实需要图片，应另开设计和 ADR，不复用本阶段 schema。

## 数据模型草案

### WorkspaceDocument 扩展

```ts
interface WorkspaceDocument {
  schemaVersion: 8;
  revision: number;
  activeProjectId: string | null;
  projects: Project[];
  activeGameProjectId: string | null;
  gameProjects: GameProject[];
}
```

### GameProject

```ts
interface GameProject {
  id: string;
  name: string;
  logline: string;
  storyBlocks: StoryBlock[];
  canvases: NarrativeCanvas[];
  activeCanvasId: string | null;
  characters: Character[];
  notes: Note[];
  game: GameModule;
  createdAt: string;
  updatedAt: string;
}
```

旧 `projects` 继续保留为剧情内存区，不添加游戏字段。

### GameModule

```ts
interface GameModule {
  world: WorldModule;
  activeMapId: string | null;
}

interface WorldModule {
  overview: string;
  history: WorldHistory;
  maps: WorldMap[];
}

interface WorldHistory {
  summary: string;
  eras: WorldEra[];
}

interface WorldEra {
  id: string;
  title: string;
  period: string;
  summary: string;
  events: WorldEvent[];
}

interface WorldEvent {
  id: string;
  title: string;
  time: string;
  description: string;
}

interface WorldMap {
  id: string;
  parentId: string | null;
  level: "world" | "region" | "local";
  name: string;
  description: string;
  vectorDrawing?: GameVectorDrawing;
  points: MapPoint[];
}

interface MapPoint {
  id: string;
  name: string;
  x: number;
  y: number;
  kind: "region" | "location" | "landmark" | "faction" | "event";
  description: string;
  linkedMapId?: string;
  relatedCharacterIds: string[];
  relatedStoryBlockIds: string[];
}
```

坐标建议使用 0 到 1 的归一化比例，避免地图容器尺寸变化导致点位失真。

## 模块设计

### 1. 创建入口

新增项目时先选择：

- 剧情创作：创建当前默认剧情项目。
- 游戏文案：创建游戏项目，包含空世界观、一级世界地图、人物库和首个剧情画板。

空工作区首次启动也使用同一选择入口。

### 2. 世界观

世界观页面包含：

- 世界概览。
- 世界历史时间线，支持时代和事件。
- 当前地图树，按世界、区域、局部三级组织。
- 地图点详情，支持说明、相关人物、相关剧情块和下钻地图。

MVP 先做文本和点位编辑。参考图和本地上传图片不进入本阶段。

### 3. 人物

游戏人物继续使用项目级 `characters`。第一阶段不复制出剧情模块角色卡。

后续可扩展字段：

- 阵营、地点、身份标签。
- 与地图点、世界事件、剧情块的引用。
- 玩家角色、NPC、敌对单位、叙事视角等分类。

这些扩展需要进入领域校验，避免人物删除后留下孤儿引用。

### 4. 剧情画板

游戏项目中的剧情画板复用现有 `NarrativeCanvas`：

- 支持线性画布和分支画布。
- 支持多个画板。
- 新增列表视图，展示名称、类型、剧情块数量、更新时间和导出状态。
- 剧情块仍可引用项目级人物。
- 世界地图点可以关联剧情块，但剧情块不能依赖不存在的地图点。

UI 文案应从“作品/剧情”适度调整为“游戏项目/剧情画板”，但底层命令不要复制两套逻辑。

### 5. JSON 输出

游戏 JSON 输出与工作区 JSON 备份分离：

- 工作区备份继续导出完整 `WorkspaceDocument`，用于恢复。
- 游戏 JSON 输出只导出可交付给 AI 和 Markdown 评审流程的结构化内容。
- 本阶段输出目标固定为 `target: "ai-markdown-review"`，不是 Unity、Unreal 或自研引擎导入格式。
- 下游程序可以把该 JSON 渲染为 Markdown 评审稿；AI 可以直接读取同一份 JSON 做总结、补全、诊断或改写。
- 导出内容以文本、稳定 ID、引用关系和排序为核心，不导出图片、图片引用、UI 状态或画布绘制细节。

标准格式：

```json
{
  "format": "actcanvas-game-content",
  "version": 1,
  "target": "ai-markdown-review",
  "exportedAt": "2026-06-17T00:00:00.000Z",
  "source": {
    "workspaceSchemaVersion": 8,
    "gameProjectId": "game-project-id"
  },
  "project": {
    "id": "project-id",
    "name": "项目名",
    "logline": "一句话概述"
  },
  "world": {
    "overview": "",
    "history": {},
    "maps": []
  },
  "characters": [],
  "storyBlocks": [],
  "storyboards": []
}
```

字段稳定性约定：

- `format`、`version`、`target` 用于下游识别格式。
- `source` 保留来源 schema 和游戏项目 ID，方便 AI 回写建议时定位来源。
- `world.maps` 保留地图层级、父子关系、可选时间切片、点位坐标和语义引用，但不包含 `vectorDrawing`。
- `characters` 使用项目级人物库的评审字段，不输出 UI 颜色等表现字段。
- `storyBlocks` 输出剧情条目的评审正文、人物引用、情绪、结构标签和备注。
- `storyboards` 输出画板 ID、名称、类型和剧情块顺序，用 `storyBlocks` 按 ID 展开正文。
- 任何面向引擎运行时的字段、变量系统、条件表达式或资源路径都不进入本格式，未来如需要另开 `engine-export`。

导出前必须运行工作区校验和游戏模块校验。导出失败不能影响自动保存状态。

## 分阶段开发计划

### 阶段 0：产品与文档基线

- 确认 `projects` 与 `gameProjects` 并列内存区决策。
- 确认地图三级结构和 JSON 输出范围。
- 补充 AI 必读工作流和文档地图。
- 为游戏计划建立验收清单。

验收：

- 文档说明当前事实与计划边界。
- 后续 AI 代理能从 `AGENTS.md` 找到游戏计划。

### 阶段 1：schema v8 与领域模型

- 扩展根文档为 `projects` 与 `gameProjects` 并列结构。
- 旧数据迁移到 schema 8 时保留原 `projects`，补齐空 `gameProjects`。
- 新增 `GameModule`、`WorldModule`、`WorldMap`、`MapPoint` 类型。
- 新增游戏项目创建 helper。
- 扩展 invariants：游戏项目 ID 唯一、活动游戏项目存在、地图 ID 唯一、父子层级合法、最多三级、点位坐标范围合法、角色/剧情块引用存在、图片引用字段被拒绝。
- 增加迁移测试和非法游戏数据校验测试。

验收：

- v7 数据可无损迁移到 v8。
- 游戏项目缺失世界观或地图引用非法时会被拒绝。

### 阶段 2：游戏项目入口与导航

- 新增创建项目类型选择。
- 空工作区创建时可选剧情或游戏。
- 游戏项目显示世界观、人物、剧情、导出入口。
- 剧情项目继续显示当前体验，不被游戏入口污染。

验收：

- 旧剧情项目打开行为不变。
- 新游戏项目刷新后仍保持类型和默认模块。
- 390px 窄屏主要入口可达。

### 阶段 3：世界观与地图编辑

- 实现世界概览和历史时间线 CRUD。
- 实现地图树和三级下钻。
- 实现地图点 CRUD、坐标保存和详情抽屉。
- 支持点位关联人物、剧情块和子地图。

验收：

- 删除地图会处理子地图和点位引用，或在 UI 中阻止高风险删除。
- 删除人物/剧情块会清理地图点引用。
- 刷新后地图层级、坐标和详情完整恢复。

### 阶段 4：游戏剧情画板列表

- 为游戏项目新增剧情画板列表视图。
- 复用现有线性/分支画布编辑能力。
- 增加画板搜索、类型筛选和最近更新排序。
- 避免为游戏剧情复制独立角色卡。

验收：

- 同一人物可被多个剧情画板和地图点引用。
- 删除人物后剧情块和地图点引用都被清理。
- 剧情画板列表和画布编辑之间切换不丢失自动保存状态。

### 阶段 5：游戏 JSON 导出

- 新增游戏 JSON 导出命令和 UI。
- 输出世界观、地图、人物、剧情画板。
- 区分工作区备份和 `ai-markdown-review` 交付 JSON。
- 增加 Markdown 渲染适配层，确保同一份 JSON 能生成给人评审的文档。
- 增加导出 schema 单元测试。

当前实现状态：

- 侧边栏已有“游戏文案画布”“戏剧创作画布”“模板库”三个一级入口，快捷键分别为 1、2、3。
- 顶部当前作品选择器会按当前空间切换游戏项目或戏剧作品；模板库作为资料入口，不参与作品切换。
- 游戏工作台可新建、选择和删除游戏项目，并将项目基底、世界观、地图、人物、剧情拆为五个游戏子画布。
- 游戏工作台可编辑项目概念、世界观、历史概述、带时间切片的三级地图、地图点、人物、剧情画板和剧情条目。
- 模板库当前提供“欧美历史参考”资料模板，可导入高层世界史概述、历史时代条目和多张欧洲/美洲时间切片地图。
- 游戏 JSON 与 Markdown 评审稿均从 `actCanvasRuntime.generateGameContentExport` / `generateGameContentMarkdown` 生成。
- 当前剧情画板编辑器是轻量列表编辑，完整复用现有线性/分支画布交互仍属后续阶段。

验收：

- 非游戏项目不会显示游戏 JSON 导出。
- 校验失败时不生成误导性文件。
- 导出的 JSON 可被测试解析并匹配 schema。
- 使用导出 JSON 生成的 Markdown 评审稿包含世界观、地图、人物和剧情画板。

### 阶段 6：AI 与后续扩展

- 为游戏文案增加独立 AI prompt 和输出 schema。
- AI 生成世界观、地图点或剧情画板时只写入新内容或用户确认后的目标。
- 评估角色扩展字段、任务/道具/阵营模块。图片资产如未来确实需要，必须另开设计和 ADR。

验收：

- AI 输出进入游戏模块前通过 schema 与引用校验。
- AI 配置仍不进入工作区文档、快照或备份。

## 测试清单

- schema 8 并列 `projects` / `gameProjects` 迁移和默认值。
- 游戏模块不变量。
- 世界地图三级层级、坐标范围、父子引用和循环防护。
- 人物删除后清理剧情块和地图点引用。
- 剧情块删除后清理画布和地图点引用。
- 游戏项目创建、刷新恢复、导入导出。
- 游戏 JSON 输出 schema。
- 游戏文案端到端流程：创建、编辑、导出 JSON、导出 Markdown、刷新恢复。
- 窄屏入口和地图详情抽屉。

## 开放问题

- “剧情模块”是否需要在游戏项目中支持多个独立模块，还是第一阶段只需要多个剧情画板。
- 地图参考图或本地上传图片是否未来需要单独 ADR；本阶段明确不支持。
- 游戏人物字段是否沿用当前角色字段，还是第一阶段就新增阵营、地点和分类。

## 已解决决策

- JSON 输出目标固定为 AI 交换和 Markdown 评审生成，不作为游戏引擎导入格式。
- 导出 JSON 直接包含 `storyBlocks` 正文；`storyboards` 只承担画板顺序和分组，不再要求下游回查工作区备份。
