# Markdown Vault 目标架构与目录结构

本文描述 ADR-0002 对应的目标状态。除非 ADR-0002 已接受且对应阶段已经实现，否则本文属于路线设计，不代表当前产品能力。

## 目标原则

1. Markdown Vault 是目标业务权威源。
2. UI 渲染和查询没有写入副作用。
3. Markdown、属性检查器和可视化共用类型化命令。
4. 文件路径不是实体身份；稳定 ID 才是身份。
5. IndexedDB、JSON Canvas、搜索索引和布局缓存都可重建。
6. 领域层不知道 DOM、IndexedDB、File System Access 或 Tauri。
7. 外部文件永远先解析、校验，再进入领域状态。
8. 一次重构只迁移一个明确切片，保留现有测试作为行为护栏。

## 目标运行链路

```text
Markdown 编辑器 ─┐
属性检查器 ──────┼─> Typed Command
线性/分支画布 ───┘        |
                         v
                 Domain + Validation
                         |
                         v
                 Entity Patch / Event
                         |
                         v
                Vault Unit of Work
                  |             |
                  v             v
            Markdown files   generated .canvas
                  |
                  v
          file watcher / re-index
                  |
                  v
          normalized in-memory store
                  |
                  v
           selectors / read models
```

## 目标源码目录

目录采用渐进迁移方式建立。无需一次性移动所有现有文件。

```text
src/
  bootstrap/
    browser-main.ts
    runtime.ts
    feature-flags.ts

  domain/
    identity/
      entity-id.ts
    project/
      project.ts
      project-kind.ts
    narrative/
      scene.ts
      beat.ts
      sequence.ts
      narrative-view.ts
      branch-graph.ts
    character/
      character.ts
      character-arc.ts
    world/
      world-topic.ts
      history-event.ts
      location.ts
      map.ts
    validation/
      schemas.ts
      invariants.ts
      validation-result.ts

  application/
    commands/
      command.ts
      command-bus.ts
      project-commands.ts
      narrative-commands.ts
      character-commands.ts
      world-commands.ts
    queries/
      project-queries.ts
      narrative-read-models.ts
    history/
      patch-history.ts
    document/
      document-target-map.ts
      parse-result.ts
      deletion-preview.ts
    workspace/
      workspace-service.ts
      workspace-session.ts

  vault/
    model/
      vault-manifest.ts
      vault-entry.ts
      file-version.ts
    codec/
      frontmatter.ts
      markdown-ast.ts
      project-codec.ts
      character-codec.ts
      scene-codec.ts
      narrative-view-codec.ts
      world-codec.ts
    index/
      vault-index.ts
      reference-index.ts
    repository/
      vault-repository.ts
      vault-unit-of-work.ts
    sync/
      external-change.ts
      conflict.ts
      conflict-resolution.ts
    json-canvas/
      json-canvas-types.ts
      narrative-canvas-projector.ts

  infrastructure/
    indexeddb/
      indexeddb-cache.ts
      legacy-workspace-repository.ts
    browser-fs/
      browser-vault-repository.ts
      directory-handle-store.ts
    tauri-fs/
      tauri-vault-repository.ts
    clock/
      system-clock.ts
    ids/
      uuid-generator.ts

  ui/
    state/
      ui-session.ts
      editor-session.ts
    controllers/
      workspace-controller.ts
      document-controller.ts
      canvas-controller.ts
      conflict-controller.ts
    render/
      app-shell.ts
      project-tree.ts
      document-pane.ts
      inspector-pane.ts
      canvas-pane.ts
    accessibility/
      focus-scope.ts
      inert-region.ts
    dom/
      safe-dom.ts
      delegated-events.ts

  main.ts
```

## 依赖方向

允许：

```text
ui -> application -> domain
bootstrap -> ui/application/infrastructure
vault codec/index -> domain
infrastructure -> vault repository interfaces
application -> vault repository interfaces
```

禁止：

```text
domain -> application/ui/infrastructure
application -> DOM/window/indexedDB/Tauri
vault codec -> app.js
render -> repository.save()
query/selector -> mutation
```

`src/main.ts` 只负责装配依赖，不承载业务规则。

## 当前文件到目标模块的迁移

| 当前区域 | 目标位置 | 说明 |
|---|---|---|
| `app.js` 的状态镜像与导航状态 | `ui/state` | 业务实体不再复制到 UI state |
| `app.js` 的写操作 | `application/commands` | UI 只派发命令 |
| `app.js` 的 HTML 拼接 | `ui/render`、`ui/dom/safe-dom.ts` | 动态属性统一安全写入 |
| `src/domain/types.ts` | `domain/*` | 按领域拆分并保留统一导出入口 |
| `src/domain/invariants.ts` | `domain/validation` | schema 校验与跨实体不变量分开 |
| `src/application/commands/workspace.ts` | `application/commands/*` | 按聚合和能力拆分 |
| `src/application/document/targets/*` | `vault/codec/*` 与 `application/document` | 文件 codec 与应用命令解耦 |
| `src/persistence/indexeddb-repository.ts` | `infrastructure/indexeddb` | 最终只负责旧工作区和缓存 |
| `src/persistence/migrations.ts` | `infrastructure/indexeddb` + Vault migrators | 明确区分旧 JSON schema 和 Vault schema |
| `src/application/save-coordinator.ts` | `vault/repository/vault-unit-of-work.ts` | 从整文档保存转为文件级写入批次 |

## 状态分层

### 权威业务状态

来自 Vault Markdown：

- 项目和项目类型。
- 角色、场景、节拍、序列、笔记。
- 世界观、历史和地图语义。
- 画布结构与实体引用。

### 领域内存状态

- 按实体 ID 规范化的记录。
- ID 到文件路径的索引。
- 反向引用索引。
- 当前文件 hash/mtime。
- 解析错误和冲突状态。

领域内存状态必须能从 Vault 重建。

### UI 会话状态

- 当前空间、项目、文档和画布。
- 选择、筛选、缩放和面板开关。
- 编辑器未提交 buffer。
- 当前冲突对话框。

UI 会话状态不得写入创作 Markdown。

### 可删除缓存

- 搜索索引。
- 最近打开记录。
- 文件解析缓存。
- 生成预览。
- JSON Canvas 投影 hash。

## 用户 Vault 目录

推荐一个总 Vault 管理多个项目，避免 Vault 嵌套。

```text
ActCanvas Vault/
  ActCanvas.md

  项目/
    玉门余烬/
      项目.md

      角色/
        白行舟.md
        沈青萝.md

      场景/
        001-茶棚演旧戏.md
        002-玉佩失窃.md

      节拍/
        中点选择.md

      画布/
        主线.md
        主线.canvas
        分支结局.md
        分支结局.canvas

      世界观/
        世界概览.md
        历史/
          白氏旧事.md

      地点/
        白家旧宅.md
        地宫石门.md

      地图/
        世界.md
        白家旧宅.md

      笔记/
        伏笔清单.md

      附件/

  模板/
    西方历史参考.md

  .actcanvas/
    cache/
      index.json
    recovery/
      pending-journal.json
    snapshots/
    logs/
```

规则：

- `ActCanvas.md` 是 Vault 入口和可读项目清单。
- 每个项目的 `项目.md` 保存项目 ID、类型、logline 和模块开关。
- `.actcanvas/cache/` 中只能保存可删除、可重建的缓存。
- `.actcanvas/recovery/` 保存未完成命令批次的 journal 和临时恢复材料；干净提交后应清理。
- `.actcanvas/snapshots/` 保存用户可恢复历史，不属于可随意删除的缓存，并需要明确容量策略。
- `.obsidian/` 由 Obsidian 自己管理，ActCanvas 不依赖其中设置表达业务语义。
- 附件可以存在，但核心叙事数据不能只存在于二进制附件。

## 文件协议示例

### Vault 入口

```markdown
---
actcanvas-type: vault
actcanvas-schema: 1
actcanvas-id: 01JVAULT...
---

# ActCanvas Vault

## 项目

- [玉门余烬](项目/玉门余烬/项目.md)
```

### 项目

```markdown
---
actcanvas-type: project
actcanvas-schema: 1
actcanvas-id: 01JPROJECT...
project-kind: drama
status: active
---

# 玉门余烬

> 玩家受托取回玉佩，却逐渐发现民间传说掩盖了封印真相。

## 导航

- [角色](角色/)
- [场景](场景/)
- [画布](画布/)
- [世界观](世界观/)
```

### 场景

```markdown
---
actcanvas-type: scene
actcanvas-schema: 1
actcanvas-id: 01JSCENE...
project-id: 01JPROJECT...
act: 1
sequence: 1
scene-number: 1
status: draft
pov-character-id: 01JCHAR...
character-ids:
  - 01JCHAR...
location-id: 01JLOCATION...
tension: 4
---

# 茶棚演旧戏

## 场景目标

让玩家先相信“兄弟争妻”的民间版本。

## 冲突

说书人回避玉佩来源，白行舟试图中断表演。

## 转折

玩家发现所有人都记得情债，却没人说得清玉佩为何重要。

## 正文

……

## 创作备注

……
```

### 叙事画布结构文档

```markdown
---
actcanvas-type: narrative-view
actcanvas-schema: 1
actcanvas-id: 01JVIEW...
project-id: 01JPROJECT...
view-kind: branch
canvas-file: 分支结局.canvas
---

# 分支结局

## 幕

1. 建置
2. 对抗
3. 选择
4. 收束

## 节点

- scene-id: 01JSCENE...
  kind: story
  act: 1

## 连线

- from: 01JSCENE...
  to: 01JSCENE...
  label: 追查真相
```

上例仅说明信息归属。最终语法应由 codec 原型和 round-trip 测试确认，不能仅凭文档直接冻结。

## Repository 接口目标

```ts
interface VaultRepository {
  open(): Promise<VaultSnapshot>;
  read(path: VaultPath): Promise<VersionedTextFile | null>;
  list(path: VaultPath): Promise<VaultEntry[]>;
  commit(unitOfWork: VaultUnitOfWork): Promise<CommitResult>;
  watch(listener: (changes: ExternalFileChange[]) => void): Unsubscribe;
  createRecoveryPoint(reason: string, paths: VaultPath[]): Promise<RecoveryPoint>;
}
```

`commit` 接收：

- 预期文件版本。
- 新内容或删除/移动操作。
- 命令 ID。
- 受影响实体 ID。

如果磁盘版本与预期版本不一致，返回冲突，不得覆盖。

跨文件 `commit` 还必须先写入 journal，记录临时文件、原路径、目标内容 hash 和完成进度。启动时发现未完成 journal，应进入恢复流程，选择继续完成或恢复旧版本，不能直接载入半完成结果。

## Markdown round trip 要求

codec 必须满足：

- `parse(serialize(entity))` 语义等价。
- 未知 frontmatter 字段保留。
- 未管理正文区块保留。
- CRLF/LF、中文路径和 Unicode 标题有测试。
- 高于支持版本的文件拒绝写回。
- 重复 ID、非法引用和路径逃逸被拒绝。
- 解析失败不产生部分实体。

不应继续依赖大量 `split("\n") + 正则` 来维护完整 Markdown 文件。目标实现应使用 Markdown AST 和能够保留 YAML 信息的解析方式；具体依赖需在实施 Agent 中评估后决定。

### 原型验证调整（2026-06，Agent 3）

- **已落地**：`src/vault/**` 纯 codec；`actcanvas-schema: 1` 与 workspace schema 8 分离；`yaml@2` 解析 frontmatter；正文采用 **已知 `##` 章节 + `<!-- actcanvas:user-zone -->`** 保留用户段落（未采用完整 Markdown AST，避免 serialize 重排）。
- **文件协议**：详见 `docs/vault-format.md`。游戏历史事件路径为 `世界观/历史/{eraId}/{event}.md`（时代 ID 作目录，支持重命名标题文件）。
- **导出**：`exportWorkspaceToVault()` 生成 `VaultFileSet`（内存），不写磁盘；IndexedDB 仍为权威源。
- **索引**：`buildVaultIndex()` 报告重复 ID、重复路径、悬空 `project-id`/`era-id`/`characters` 引用。
- **JSON Canvas**：`projectNarrativeViewToJsonCanvas` / `rebuildCanvasFromNarrativeView` 已实现；`.canvas` 可删后重建基础节点布局。
- **待 Agent 4+**：`VaultRepository` 文件系统实现、journal、外部变更监听、Vault 模式切换。

## 可视化边界

可视化只拥有展示状态：

- 当前缩放、选中节点和视口。
- 临时拖拽位置。
- 尚未提交的连线预览。

可视化提交后生成领域命令，例如：

```text
MoveNarrativeNode
ConnectNarrativeNodes
AssignSceneToAct
SetRouteSelection
UpdateSceneMetadata
```

命令成功后重新读取 read model。画布不得直接改共享实体数组。

`.canvas` 是“可删除的视觉侧车”，但可以承载用户希望保留的布局偏好。ActCanvas 重建或更新 `.canvas` 时，应刷新文件节点和语义连线，同时尽可能按稳定 node/placement ID 合并保留现有 `x/y/width/height/color/group`。如果 `.canvas` 丢失，叙事语义不能丢失，但用户手工排版可能回到确定性默认布局。

## 完成定义

目标架构完成至少需要：

1. 渲染不再触发保存或领域同步。
2. `app.js` 不再承载业务写入。
3. 所有外部数据经过严格 schema 验证。
4. Vault 导出可重新读取并通过语义比较。
5. Vault 模式下删除 IndexedDB 缓存不丢作品。
6. Obsidian 修改文件后 ActCanvas 能检测变化。
7. 本地脏编辑与外部变化不会静默互相覆盖。
8. `.canvas` 删除后可重新生成。
9. 中断多文件提交后，可以根据 journal 继续完成或恢复。
10. 旧 schema v8 工作区有可验证、可回退的迁移路径。
11. 全量质量门禁通过，并增加大项目性能基准。
