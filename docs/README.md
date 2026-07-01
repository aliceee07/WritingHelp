# ActCanvas 文档地图

本目录区分“当前事实”和“未来计划”。当前事实描述已经实现或必须保持的行为；未来计划只作为开发路线，不应被测试或代码直接当成现有能力。

## AI 必读入口

- `AGENTS.md`：仓库级 AI 代理入口和硬性约束。
- `docs/ai-workflow.md`：通用 AI 工作流、计划模板和验收要求。
- `docs/architecture.md`：当前分层、状态边界和渐进迁移约束。
- `docs/data-model.md`：当前 schema v8 的并列剧情/游戏实体、引用和不变量。
- `docs/storage-and-recovery.md`：IndexedDB、迁移、自动保存、快照和备份规则。
- `docs/testing.md`：测试命令、覆盖范围和新增功能测试要求。
- `docs/project-status.md`：当前项目健康度、已知风险、渐进处理顺序和提交前检查。
- `docs/ui-design-guidelines.md`：字体体系、画板字号、导航 DOM 约定、侧边栏折叠树、返回按钮位置和简介展示标准。

## 当前事实

- `docs/architecture.md`
- `docs/data-model.md`
- `docs/storage-and-recovery.md`
- `docs/testing.md`
- `docs/ui-design-guidelines.md`
- `docs/adr-0001-local-first-single-user.md`
- `docs/project-status.md`

## 计划与路线

- `docs/architecture-optimization-plan.md`：2026-06 架构优化归档（完成项与剩余渐进迁移摘要）。
- `docs/game-content-expansion-plan.md`：游戏文案能力路线图（已实现 vs 待做；事实见 `data-model.md`）。
- `docs/frontend-interaction-learning.md`：交互与前端能力提升路径和学习清单（非产品事实）。
- `docs/adr-0002-markdown-vault-source-of-truth.md`：提议以 Markdown Vault 取代完整 IndexedDB 工作区成为目标权威源；未接受和实现前不属于当前事实。
- `docs/target-markdown-vault-architecture.md`：Markdown Vault、源码分层、文件协议和迁移完成定义。
- `docs/vault-format.md`：Vault 文件协议 v1 与 codec 技术决策（阶段 B 导出/codec 事实）。
- `docs/refactor-agent-prompts.md`：按依赖顺序交给四个代码 Agent 的可执行重构 Prompt、文件边界和验收条件。

## 读取指南

- 做数据结构、迁移、导入导出：读 `data-model.md`、`storage-and-recovery.md`、`testing.md`。
- 做画布、剧情块、角色、分支图：读 `architecture.md`、`data-model.md`、相关代码和测试。
- 做 AI 生成或 AI 写入：读 `ai-workflow.md`、`architecture.md`、`data-model.md`，再看 `src/ai` 和 AI 测试。
- 做游戏文案支持：读 `game-content-expansion-plan.md`，并把其中尚未实现的内容当作计划而不是事实。
- 界面表现或交互改动：读 `ui-design-guidelines.md`（必须遵守的标准）和 `frontend-interaction-learning.md`（方法与学习路径）。
- 做 Markdown Vault、外部文件、Obsidian 互操作或文件级存储：先读 ADR-0002 和 `target-markdown-vault-architecture.md`，并确认 ADR 状态与当前实施阶段。

## 维护规则

- 当前事实文档只写已经实现或本次一起实现的行为。
- 未来能力放入计划文档，标明阶段、验收和开放问题。
- schema 或导出格式变化必须写明迁移策略、兼容策略和测试要求。
- 文档之间不要复制大段内容；由 `docs/README.md` 做导航，细节留在专题文档。
