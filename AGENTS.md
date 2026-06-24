# ActCanvas AI Agent Instructions

本文件是 AI 代理进入本仓库后的强制入口。开始规划或编辑前，先读这里，再按任务读取对应文档。

## 必读顺序

1. 读 `docs/README.md`，确认文档地图和当前事实/未来规划的边界。
2. 读 `docs/ai-workflow.md`，按统一工作流制定计划和验收条件。
3. 读 `docs/architecture.md`、`docs/data-model.md`、`docs/storage-and-recovery.md`、`docs/testing.md` 中与任务相关的部分。
4. 涉及游戏文案、世界观、地图、游戏项目类型或 JSON 输出时，必须读 `docs/game-content-expansion-plan.md`。
5. 涉及界面表现、侧边栏导航、字体或交互改动时，必须读并遵守 `docs/ui-design-guidelines.md`。
6. 如果文档和代码冲突，以代码审查结果为准，并在本次修改中同步修正文档。

## 产品边界

- ActCanvas 是单用户、单设备、本地优先产品。
- 不加入账号、在线协作、云同步、权限、服务端业务状态或冲突合并，除非新增 ADR 正式改变产品边界。
- `WorkspaceDocument` 是业务数据的原子保存单元；自动保存、导入、迁移和恢复都必须保护它的一致性。
- AI 配置、API Key 和运行配置不进入工作区文档、快照或备份。

## 开发边界

- 新的业务规则进入 `src/domain` 或 `src/application/commands`，再由 UI 调用。
- `app.js` 仍是渐进迁移中的 DOM/UI 适配层，不继续承载复杂领域规则。
- 修改工作区数据的命令必须在返回前通过领域校验。
- schema、迁移、导入导出、恢复快照和 AI 写入都要有失败路径，不能静默覆盖用户数据。
- 大图片、地图底图、附件等二进制资产不得进入工作区 JSON；游戏地图本阶段也不保存图片 URL、图片 assetId 或本地图片引用，最多保存文本、点位和轻量矢量绘图数据。

## 文档与验证

- 数据模型、存储语义、导出格式、AI 行为或用户关键流程变化时，同步更新 `docs/`。
- 窄小改动至少运行相关单元测试或类型检查；影响共享行为、迁移、保存、AI 或端到端流程时扩大到对应 e2e，必要时运行 `npm run check`。
- 无法运行的验证要在最终说明中明确写出原因和剩余风险。
