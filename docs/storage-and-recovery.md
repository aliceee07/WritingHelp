# 保存、迁移与恢复

## IndexedDB

数据库名：`actcanvas`

对象仓库：

- `workspace`：键 `current`，保存完整 `WorkspaceDocument`。
- `snapshots`：保存恢复快照，按时间保留最近 10 个。

工作区作为单个值写入，因此一次写入要么完整成功，要么事务失败，不会出现作品已删除但画布引用尚未更新的半完成状态。schema 8 中 7.0 剧情区 `projects` 和 8.0 游戏区 `gameProjects` 仍在同一个原子文档内保存，但业务引用彼此独立。

## 自动保存

`SaveCoordinator` 的行为：

1. 忽略内容完全相同的重复请求（含仅重绘触发的重复提交）。
2. 为有效变化分配递增 revision。
3. 120ms 防抖，合并短时间连续输入。
4. 写入严格串行，后来的版本不会被较早的异步写入覆盖。
5. 写入失败时保留待保存文档，状态显示为失败。
6. 页面隐藏时主动 flush；仍有待保存内容时触发离开确认。

触发边界（2026-06 状态纯化后）：

- **不会**请求保存：`render()`、导航、缩放、切换视图/面板、选择分支节点、打开/关闭分析层。
- **会**请求保存：`persistState()` 与 `executeWorkspaceCommand()` 完成路径；作品/画布切换前保存当前缓冲；模板与游戏字段 `input`/`change`；显式导出前校验；用户点击失败状态的保存指示器触发 `flush()`。

`persistState()` 在写入前先调用 `commitStoryCanvasEdits()`，把戏剧画布 UI 缓冲同步进 `projects[]`。`currentWorkspaceDocument()` 本身不修改任何对象。

## 旧数据迁移

启动时优先读取 IndexedDB。只有不存在正式工作区时，才读取历史 `localStorage` v6-v3 键并迁移到 schema v8。

**高于当前支持版本的 `schemaVersion` 会立即失败**，不会把未来 schema 静默降级为 8。迁移入口为 `migrateWorkspaceDocument()`，写前调用 `assertMigratableSchemaVersion()`。

迁移会：

- 将旧 `blocks` 和 `acts` 结构转换为作品级剧情块与线性 placement。
- 补齐缺失字段。
- 清理无效路线选择。
- 规范化顺序、活动作品和活动画布。
- 保留原有剧情项目到 `projects`，并补齐独立的 `gameProjects` 与 `activeGameProjectId`。
- 对游戏地图数据剥离任何图片引用字段，只保留文本、点位和轻量矢量绘图。
- 在保存前运行完整不变量校验。

应用不再向 `localStorage` 写业务数据。

## DOM 与外部输入安全

- 工作区实体 ID、名称、颜色进入 HTML 属性前须经 `escapeHtmlAttribute` / `safeHexColor`（`src/ui/dom/safe-dom.ts`，运行时暴露为 `actCanvasRuntime.escapeHtmlAttribute` 等）。
- Markdown 预览默认转义原始 HTML，不执行用户正文中的标签。
- 分支/线性文档中的隐藏 `<!--node:ID-->` / `<!--block:ID-->` / `<!--edge:ID-->` 在解析时走 strict ID 校验，恶意 ID 不会写回工作区。

## 损坏数据

如果已有数据无法解析、迁移或校验：

- 自动保存立即暂停。
- 界面显示恢复对话框。
- 原始 `localStorage` 内容可先导出。
- 未经确认不会删除或覆盖损坏记录。

IndexedDB 初始化失败时保存状态显示“不可用”，不会显示虚假的“已保存”。

## 快照恢复

删除作品、删除画布、彻底删除剧情块、导入备份和恢复快照前会创建快照。

从“工作区 -> 恢复历史快照”可以查看时间、原因、作品数和 revision。恢复流程会：

1. 读取并迁移目标快照。
2. 校验目标文档。
3. 先为当前状态再创建一个快照。
4. 替换工作区并进入正常自动保存。

## JSON 备份

导出格式包含：

- `format: "actcanvas-workspace"`
- 应用版本
- schema 版本
- 导出时间
- 完整工作区文档

导入不会直接覆盖当前状态。文件必须可解析、可迁移并通过校验，用户确认后才会创建快照并替换。

## Markdown Vault 工作区（实验性实现）

> **生产环境当前仅支持 ZIP 导出。** Vault 权威模式、目录写入、冲突 UI 与可恢复写入均为实验性实现；功能开关关闭期间不得视为已支持 Vault 权威模式。

除默认 **IndexedDB 权威模式**（`legacy-indexeddb`）外，代码库包含实验性 **Vault 权威模式**（`vault`，默认关闭）：

| 模式 | 业务权威源 | IndexedDB 角色 |
|------|------------|----------------|
| `legacy-indexeddb` | `actcanvas` 数据库 `workspace.current` | 完整工作区 JSON |
| `vault`（实验性，开关关闭） | 用户 Vault 目录内 Markdown（或测试用 fake-fs） | `actcanvas-vault-cache` 仅保存可重建缓存与目录句柄 |

### Legacy 导出 Vault（生产可用：ZIP）

工作区菜单「导出为 Markdown Vault」流程：

1. 为当前 IndexedDB 工作区创建恢复快照。
2. 内存生成 `VaultFileSet` 并做语义 round-trip 校验。
3. **生产路径**：打包为 ZIP 下载（`createVaultZipBlob` / `downloadVaultZip`）。Legacy ZIP **不承诺**打包任意外部二进制附件，除非显式实现 byte bundle；authority 模式则在用户目录中原地保留 `attachments/` 等二进制文件。
4. 浏览器目录写入仅在实验开关开启时可用；任一步语义校验失败则不宣称成功。

### Vault 模式保存（实验性）

- 业务命令仍经 `executeWorkspaceCommand` 与 `persistState()`。
- Vault 模式下 `save()` 提交 **Vault unit of work**（带 expected hash、journal 与 `.actcanvas/recovery` 持久化），成功后更新 `actcanvas-vault-cache`。
- **受管文件**（`项目/`、`游戏/`、`模板/`、`.canvas`）与 **保留文件**（`.obsidian/`、`attachments/`、普通 Markdown）严格分离；保留文件永不进入 managed delete/update。
- **二进制附件**（图片、PDF、音频、压缩包等）在 authority 模式下仅以元数据（路径、字节长度、修改时间、MIME）跟踪，不调用 `File.text()`，保存受管 Markdown 后逐字节保持不变。
- 不在 Vault 模式向 `workspace.current` 写入第二份业务权威文档。

### 外部变化与冲突（实验性）

- 无本地 dirty：合法外部修改自动重新解析并刷新 UI。
- 有本地 dirty：显示冲突横幅与三按钮（接受外部 / 保存本地副本 / 覆盖外部）。
- 磁盘 Markdown 非法：保留最后有效内存状态；**接受外部**必须解析成功否则失败。
- 覆盖外部以当前磁盘 hash 建立新事务（`overwriteExternal`）。
- 文件重命名：按实体 ID 更新索引（路径非身份）。
- 外部删除：等待用户确认语义删除。

### 缓存恢复

删除 `actcanvas-vault-cache` 后，实验性 Vault 模式可从已打开的目录或测试 FileSet 重新 `refreshFromVault()` 重建 UI 状态。部分写入失败时 journal 持久化到 `.actcanvas/recovery/pending-journal.json`，重启后可回滚恢复。

顶栏 **权威源** 指示器与工作区菜单 **权威数据源** 行反映当前模式；开关关闭时 Vault 权威切换入口隐藏。

### Dogfood 启用（内部验证）

默认不向所有用户开放。仅以下任一方式**显式**启用实验性 Vault 权威模式：

| 方式 | 操作 |
|------|------|
| URL 参数 | 访问 `?vaultAuthority=1` |
| localStorage | 设置 `actcanvas.experimental.vault-authority` = `enabled` |
| 构建时（可选） | `VITE_ENABLE_VAULT_AUTHORITY=true` |

启用后顶栏显示 **实验性 Vault** 标记，工作区菜单出现 Vault 切换入口。

**关闭 / 回退：**

1. 移除 URL 参数并刷新；或删除 localStorage 键 `actcanvas.experimental.vault-authority`。
2. 若当前处于 Vault 模式，使用 reconnect 横幅或工作区菜单 **改用 IndexedDB** 切回 `legacy-indexeddb`。
3. 构建时开关仅影响该构建产物，生产默认构建不设置该变量。

### 目录权限与重连（实验性）

Vault 模式启动恢复目录句柄时仅调用 `queryPermission({ mode: "readwrite" })`，**不会**在启动阶段调用 `requestPermission`（通常需要用户手势）。`queryPermission` 抛异常时进入 blocked 并尽量展示缓存，不会触发 `requestPermission`。

| 连接状态 | 含义 |
|----------|------|
| `connected` | 目录已授权，watcher 与保存协调器活跃 |
| `reconnect-required` | Vault 模式保存阻断（save-blocked）；可读缓存文档 |
| `disconnected` | 仅用于 `legacy-indexeddb` 模式，非 Vault blocked |

| `connectionIssue` | 含义 | 用户操作 |
|-------------------|------|----------|
| `permission-required` | 句柄存在但权限 prompt/denied | 重新授权 |
| `handle-missing` | 目录句柄丢失 | 重新选择已有 Vault 目录 |
| `invalid-vault` | Markdown/manifest/校验失败 | 修复文件后重试读取 |
| `recovery-failed` | journal 恢复失败 | 修复 recovery 后重试 |
| `repository-error` | 打开/查询异常 | 重试读取或重新选择 |

blocked 期间 `runtime.save` 仅在内存记录 reconnect dirty，**不写 Vault、不写 legacy IndexedDB**；`hasPendingChanges()` 为 true 时可触发 `beforeunload` 提示。切回 IndexedDB 或重连成功前须经脏态确认；失败时保持 dirty。
