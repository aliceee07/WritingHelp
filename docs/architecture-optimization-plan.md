# ActCanvas 单机版架构优化计划

本文件记录 2026-06 前后一轮架构优化的目标、完成项与剩余渐进迁移项。当前实现细节以 `architecture.md`、`data-model.md`、`storage-and-recovery.md` 和 `testing.md` 为准；此处不再重复分阶段执行清单与 CRUD 矩阵。

## 实施状态

本轮核心目标已完成：

- 已建立 Vite、TypeScript、Vitest、Playwright 和正式构建流程。
- 已将 IndexedDB 设为唯一正式主存储；`localStorage` 仅用于读取并迁移历史 v3–v6 数据。
- 已实现串行防抖保存、真实保存状态、失败重试、离开页面前待保存提示。
- 已实现 schema v8 迁移（自 v7 及更早版本升级）、运行时不变量校验、版本化导入导出。
- 已实现全工作区撤销/重做，以及删除、导入、恢复前的 IndexedDB 快照（最多 10 个）。
- 已将删除作品、画布、剧情块、角色等高风险级联操作迁入纯命令层。
- 已覆盖存储失败、损坏数据、刷新恢复、共享剧情块、分支节点、撤销/重做、快照恢复和窄屏布局。
- 已修复静态服务器目录穿越风险，并限制为 `GET` / `HEAD`。
- 已明确单机产品边界，禁用在线分享与协作入口。

仍采用渐进迁移的部分：

- `app.js` 继续承担现有 DOM 渲染和表单交互，避免一次性 UI 重写。
- 新增业务规则不得继续写入 `app.js`；应进入 `src/domain` 或 `src/application`。
- 样式仍集中在根目录 `styles.css`；`src/ui/` 仅承载少量可复用 UI 辅助模块，尚未拆分为独立 feature 包。

## 产品边界（摘要）

- 单用户、单设备、本地优先；无账号、云同步或多人协作。
- 完整工作区作为单个 `WorkspaceDocument` 原子写入 IndexedDB。
- 保存、迁移、导入失败必须可见且可恢复，不能静默覆盖用户数据。
- 图片与大文件不进入工作区 JSON。

## 完成定义（归档）

以下条目在本轮均已达成，供后续回归对照：

- 生产代码不再使用 `localStorage` 作为主存储。
- 所有业务写操作通过统一命令执行并验证不变量。
- 快速连续保存不存在 revision 乱序；界面保存状态与真实持久化结果一致。
- 类型检查、单元测试、构建和端到端测试可通过 `npm run check` 验收。
- 架构、数据模型、存储恢复和测试文档与代码一致（由专题文档维护）。

## 相关文档

- 当前分层与状态边界：`docs/architecture.md`
- schema v8 与不变量：`docs/data-model.md`
- IndexedDB、迁移与快照：`docs/storage-and-recovery.md`
- 测试命令与覆盖：`docs/testing.md`
- 产品边界 ADR：`docs/adr-0001-local-first-single-user.md`
