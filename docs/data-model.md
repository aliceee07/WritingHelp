# 数据模型与一致性规则

## 根文档

```text
WorkspaceDocument
  schemaVersion
  revision
  activeProjectId
  projects[]
  activeGameProjectId
  gameProjects[]
```

`schemaVersion` 当前为 8。`revision` 每次有效内容变化递增，用于保存顺序和状态展示，不是多人协作版本号。

`projects[]` 保留 7.0 剧情项目内存区，继续服务现有剧情画布 UI。`gameProjects[]` 是 8.0 游戏文案项目内存区。两者挂在同一个工作区外壳下，但活动项目、实体 ID、地图、人物和剧情引用都各自独立，不能跨区互相引用。

## 作品

每个 `Project` 包含：

- `storyBlocks`：作品级剧情块库。
- `canvases`：线性或分支画布。
- `characters`：角色库。
- `notes`：创作笔记。
- `activeCanvasId`：当前画布。

剧情块内容只存一份。画布只保存对 `blockId` 的引用，因此在一个画布修改标题或摘要后，其他画布会看到同一内容。

## 线性画布

线性画布使用 `placements`：

- 每个 placement 有独立 ID。
- 同一剧情块在同一画布最多引用一次。
- `act` 必须落在画布幕范围内。
- `order` 必须从 0 连续排列。

从画布移除只删除 placement，不删除剧情块库内容。

## 分支画布

分支画布使用：

- `nodes`：节点位置、类型、幕和剧情块引用。
- `edges`：有向边。
- `actBreaks`：每一幕后续幕的起始节点列，用于在分支画布上持久化可拖动分割线。
- `routeSelections`：每个源节点当前选中的真实出边。

分支图必须是 DAG：

- 节点不能连接自身。
- 边的两端必须存在。
- 不允许环路。
- 路线选择必须属于对应源节点。
- 删除节点时同时删除关联边和失效路线选择。
- 普通节点可在剧情块编辑器中断开或重新选择唯一后续节点。
- 也可从节点卡片点击“＋ 后续”，选择“连接已有节点”建立或替换单条后续连线。
- 重新连接可选择任意不会形成环路的节点；保存后系统会自动把后继排列到当前节点之后。
- 分支结构变化后会按 DAG 前置关系重新计算横向层级，自动移除空列并缩短连线。

### 分支画布文档模式

分支画布可通过 `branch-canvas` document target 以 Markdown 编辑完整分支图（项目标题/简介、幕信息、`## 分支图` 节点引用键 `@key`、节点类型/泳道/步进/幕、剧情块字段、`## 连线`、`## 幕分割线`、`## 路线选择`）。已有节点/边/剧情块带隐藏 ID（`<!--node:ID-->` / `<!--edge:ID-->` / `<!--block:ID-->`），连线与路线通过 `@引用键` 解析，不依赖标题唯一。

- 从文档删除节点/边只移除当前画布引用与路线选择，**不**删除共享 `storyBlocks`。
- 解析阶段校验重复引用键、未知目标、自连接、重复边、环路、无效路线与无效幕索引；任何错误带行号且不会部分写回。
- 应用后调用 `compactBranchLayout` 与 `normalizeBranchActBreaks` 规范化布局。
- 戏剧分支画布使用 `#docEditor`；游戏分支画板在 `game:story` 区块复用 `#sectionDocEditor`，经 `projectKind: "game"` 写回 `gameProjects[]`。

## 删除语义

- 删除作品：移除作品并修正 `activeProjectId`。
- 删除画布：移除画布并选择剩余画布，剧情块库保留。
- 从画布移除剧情块：只删除引用。
- 彻底删除剧情块：删除所有线性 placement、分支 node、关联 edge 和路线选择。
- 删除角色：移除角色，并清理所有剧情块中的角色引用。

高风险删除在执行前创建恢复快照，命令执行后再次校验整个工作区。

## 游戏项目

每个 `GameProject` 包含：

- `game.world.overview`：世界观概览。
- `game.world.history`：世界历史，包含时代和事件。
- `game.world.maps`：三级地图树。
- `characters`：游戏项目级人物库。
- `storyBlocks` 和 `canvases`：游戏剧情画板使用的独立剧情数据。
- `activeCanvasId` 和 `game.activeMapId`：游戏项目内部活动状态。

游戏项目和剧情项目的内存区并列，不共享角色、剧情块或画布引用。

## 游戏地图

地图层级固定为：

- `world`：世界地图，`parentId` 必须为 `null`。
- `region`：区域地图，父级必须是 `world`。
- `local`：局部地图，父级必须是 `region`。

地图可以保存可选的 `timeSlice`，用于同一世界在不同历史时期之间切换，例如“约公元前4000-前1000”或“1492-1700”。`timeSlice` 不改变三级地图层级，只提供时间维度标签。

地图点使用 0 到 1 的归一化坐标，避免容器尺寸变化造成点位错乱。地图点可以关联同一游戏项目内的人物、剧情块或下钻地图。

工作区 JSON 绝对不保存大图片、图片 URL、图片 assetId 或本地图片引用。地图只能保存文本、点位和可选轻量矢量绘图数据。

## 游戏内容导出

游戏内容导出不是工作区备份，也不是引擎导入格式。当前目标固定为：

```text
format: "actcanvas-game-content"
version: 1
target: "ai-markdown-review"
```

该格式面向两个下游：

- AI：读取结构化世界观、地图、人物和剧情画板，用于总结、补全、诊断或改写。
- Markdown 渲染程序：把同一份 JSON 转成给人评审的文档。

导出 JSON 必须保留稳定 ID、文本内容、引用关系和排序信息。当前包含 `world`、`characters`、`storyBlocks` 和 `storyboards`：`world.maps` 会保留地图层级、父级、可选时间切片、地图点坐标和语义引用；`storyBlocks` 保存剧情条目正文，`storyboards` 保存画板顺序和分组。它不包含工作区恢复所需的完整状态，不包含 UI 状态，不包含图片、图片引用、矢量绘图表现细节，也不承诺可被 Unity、Unreal 或自研引擎直接导入。未来如果需要引擎格式，应新增独立 `engine-export` 规格。

## 校验时机

- 读取 IndexedDB 后。
- 迁移历史数据后。
- 导入备份后、替换当前数据前。
- 领域命令返回前。
- 每次自动保存请求前。
- 外部 Markdown/JSON 文档解析后、写回工作区前。

校验失败会停止写入，避免用不一致文档覆盖最后一份有效数据。

## 实体 ID 规则

- **历史可读 ID（legacy-read）**：已存在于工作区中的 ID 允许非空字符串、最长 256 字符，不得含控制字符；迁移与校验不会因此让所有历史 ID 失效。
- **安全 ID（strict）**：新建实体、文档隐藏 ID 与外部不可信输入必须符合 `^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$`；含引号、尖括号、空白或路径片段的 ID 在解析阶段拒绝。
- 新 ID 推荐通过 `generateEntityId()` 生成。

## 字段校验

`validateWorkspaceDocument` 除引用完整性外，还会校验核心实体字段类型与范围，包括但不限于：

- 项目/画布名称、简介、ISO 时间戳。
- 剧情块情绪值（-5 到 5）、结构节拍与文本字段。
- 角色十六进制颜色、分支节点 `kind` 枚举、幕容量正整数。
- 游戏地图层级与父级、地图点归一化坐标（0 到 1）、世界观历史时代/事件字段。
- 地图矢量形状类型、颜色与坐标。

非法 `NaN`、`Infinity`、错误枚举或错误字段类型会产生 `invalid-field-type` / `invalid-field-value` 等问题码并阻止保存。

## 文档命令类型

`apply-document` 通过 `DocumentTargetMap` 将 `target`、`context` 与 `doc` 关联。运行时由 `validateApplyDocumentCommand` 校验目标与上下文字段；`apply-linear-document` 已标记废弃，计划在 Vault 阶段 C 移除，请改用 `target: "linear-canvas"`。
