# Vault 文件协议（actcanvas-schema: 1）

本文描述 Agent 3 实现的 Markdown Vault **文件协议**与 codec 技术决策。该协议独立于 `WorkspaceDocument.schemaVersion`（当前为 8）。

## Codec 技术决策

### 方案比较

| 方案 | 优点 | 缺点 | 结论 |
|------|------|------|------|
| 手写逐行 parser | 零依赖、与现有 document target 一致 | 难以保留未知 frontmatter/用户段落；维护成本高 | 不用于 Vault codec |
| Markdown AST + YAML | 结构化、可扩展、保留未知 YAML 键 | 增加 bundle；正文 AST 可能重排用户格式 | **采用 YAML + 分区正文** |
| 混合：YAML frontmatter + 分区正文 | 人类可读；未知 frontmatter 经 `yaml` 保留；用户区用 `<!-- actcanvas:user-zone -->` 标记 | 正文不是完整 AST | **选定方案** |

### 依赖

- **`yaml@2`**（ISC，~40KB min+gzip 量级）：浏览器与 Node 可用；`parseDocument`/`stringify` 保留未知键顺序。
- 未引入完整 Markdown AST 库，避免 serialize 时重排用户段落。

## 协议版本

```yaml
actcanvas-type: <entity-type>
actcanvas-schema: 1   # Vault 文件协议，非 workspace schemaVersion
actcanvas-id: <strict-entity-id>
```

高于支持的 `actcanvas-schema` 时解析失败（`UnsupportedVaultSchemaError`），不静默降级。

## 实体类型

| actcanvas-type | 说明 |
|----------------|------|
| `vault` | Vault 入口 `ActCanvas.md` |
| `project` | 项目主页 |
| `character` | 角色 |
| `scene` | 剧情块/场景 |
| `narrative-view` | 线性/分支叙事结构 |
| `note` | 笔记 |
| `world-overview` | 世界观概览 |
| `world-era` | 历史时代 |
| `world-event` | 历史事件 |
| `map` | 游戏地图 |
| `template` | 工作区模板 |

## 路径规则

- `VaultPath` 仅允许相对路径、正斜杠、非空片段。
- 拒绝 `..`、`.`、控制字符。
- 前导 `/` 规范化剥离（结果仍为相对路径）。
- **实体 ID 是身份**；文件名可含中文/空格，可重命名。

## 正文保留

1. **未知 frontmatter**：存入 `extra`，serialize 时写回。
2. **用户区正文**：`<!-- actcanvas:user-zone -->` 之后的段落原样保留。
3. **未识别 `##` 章节**：parse 时进入 `sections` 或 `userBody`，serialize 不删除。

## JSON Canvas

- `.canvas` 为 JSON Canvas 1.0 投影，**非权威源**。
- 由 `narrative-view` + 场景路径生成；缺失时可 `rebuildCanvasFromNarrativeView()` 重建基础布局。

## 源码布局

```text
src/vault/
  model/          # VaultPath、实体文件类型、VaultFileSet
  codec/          # frontmatter、各实体 codec、parse/serialize
  index/          # VaultIndex（ID↔路径、重复/悬空引用）
  json-canvas/    # 最小 JSON Canvas 类型与投影
  export/         # WorkspaceDocument → VaultFileSet（不写磁盘）
  import/         # VaultFileSet → VaultSemanticModel → WorkspaceDocument
  repository/     # InMemoryVaultRepository（纯内存）
```

## 与 Workspace 的关系

- **生产权威源仍为 IndexedDB**；Vault 目录写入与权威模式为实验性实现（功能开关默认关闭）。
- **生产可用**：`exportWorkspaceToVault(document)` → ZIP 下载（`createVaultZipBlob`）。
- **实验性**：目录 unit of work、冲突解决、journal 恢复、`initializeEmptyVault` / `openExistingVault`。
- 导入：`parseVaultFileSet` → `semanticModelToWorkspaceDocument` → `compareWorkspaceSemantics`（含 `activeProjectId` / `activeGameProjectId` / `activeTemplateId` manifest round-trip）。

## 测试要求

见 `tests/unit/vault-*.test.ts`：实体 round-trip、未知字段、CRLF/Unicode、边界拒绝、工作区语义比较、确定性序列化、canvas 重建。
