# ADR-0003：Vault 字段语义矩阵

## 状态

已接受（第三轮定点返修）

## 背景

`WorkspaceDocument` 字段必须在 Vault 导出、round-trip 比较与 ADR 中有一致契约，不能静默丢失。

## 决策

| 字段 | Vault 持久化 | 语义比较 | 说明 |
|------|-------------|---------|------|
| `schemaVersion` | 是 | 是 | manifest / 项目文件 |
| `revision` | 否 | 否 | 仅 IndexedDB；导出时警告 |
| `activeProjectId` / `activeGameProjectId` / `activeTemplateId` | 是 | 是 | manifest extra |
| `projects[].storyBlocks[].characterDisplay` | 是 | 是 | scene frontmatter `character-display` |
| `*.aiOptimization` | 否 | 否 | 仅 IndexedDB；导出时显式警告 |
| `createdAt` / `updatedAt`（项目/画布/模板/笔记） | 部分 | 否 | 写入实体文件作元数据，不参与语义相等比较 |
| `notes[].updatedAt` | 是 | 否 | note frontmatter |

完整矩阵见 `src/vault/semantic/workspace-field-matrix.ts`。

## 导出警告

`collectVaultExportWarnings(document)` 在检测到被排除字段有值时返回警告列表，供 UI 或测试使用。

## 后果

- round-trip 测试以 `compareWorkspaceSemantics` 为准，不比较 timestamps / aiOptimization。
- 若未来需持久化 `aiOptimization`，须扩展 codec 并更新本 ADR。
