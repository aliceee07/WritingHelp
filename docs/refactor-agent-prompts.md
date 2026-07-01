# 四 Agent 渐进重构 Prompt 包

本文提供可直接复制到 Cursor、Codex 或其他代码 Agent 的四段 Prompt。目标不是四个 Agent 同时重写产品，而是按依赖顺序完成第一轮架构迁移。

## 使用方式

强制顺序：

```text
Agent 1：状态与渲染纯化
        |
        +----> Agent 2：领域校验、安全和命令类型
        |
        +----> Agent 3：Vault 文件协议与纯 codec
                         |
                         v
Agent 4：Vault 集成、外部变化和最终回归
```

- 四个 Agent 必须严格按 Agent 1 → Agent 2 → Agent 3 → Agent 4 串行执行。
- 每一阶段必须先验收、提交并把完整交接提供给下一 Agent。
- 不推荐使用四个并行 worktree：Agent 1、2、4 都会触及 `app.js` 或其迁出边界，Agent 3 又依赖 Agent 2 的 ID 和验证 API。
- 每个 Agent 开始时记录 `BASE_SHA`，结束时提交一个独立 commit。
- 不允许清理或提交用户已有的未跟踪文件。
- 每个 Agent 都必须先审计，再修改；不得凭 Prompt 假设代码结构。

## 统一交接输出

每个 Agent 最终必须按以下格式返回：

```markdown
状态：完成 / 部分完成 / 阻塞

BASE_SHA：
COMMIT_SHA：

完成内容：
- ...

关键设计决定：
- ...

修改文件：
- ...

新增/修改测试：
- ...

验证结果：
- typecheck：
- unit：
- build：
- e2e：
- check：

未完成与剩余风险：
- ...

下一 Agent 必须知道：
- ...
```

---

## Agent 1 Prompt：切断渲染写入并建立单一状态边界

```text
你是 ActCanvas 重构 Agent 1，负责“状态与渲染纯化”。这是后续所有 Vault 工作的前置任务。

仓库：
E:\GitHubProjecet\WritingHelp\WritingHelp

开始输入：
- BASE_SHA：<填写开始提交>
- 当前工作树状态：<粘贴 git status --short>
- 上一轮测试结果：typecheck、139 unit、40 e2e 曾通过，但你必须在当前提交重新验证。

开始前必须完整阅读：
1. AGENTS.md
2. docs/README.md
3. docs/ai-workflow.md
4. docs/architecture.md
5. docs/data-model.md
6. docs/storage-and-recovery.md
7. docs/testing.md
8. docs/adr-0002-markdown-vault-source-of-truth.md
9. docs/target-markdown-vault-architecture.md

目标：
消除“render -> persist -> sync UI 镜像回 WorkspaceDocument”的副作用，为单一业务状态和后续文件仓储建立可靠边界。此任务不实现 Vault、不改变 schemaVersion、不重做 UI 视觉。

已知风险点仅作为审计线索，不得不经验证机械修改：
- app.js 的 render() 会调用 persistState()。
- currentWorkspaceDocument() 会调用 syncCurrentStateToDocument()。
- state.blocks、state.acts、state.characters、state.branchNodes 等与 projects[] 数据重复。
- 导航、缩放和普通重新渲染可能触发保存请求。

必须完成：
1. 画出当前读写链路，确认所有 syncCurrentStateToDocument 调用方。
2. 让 render()、selector、currentWorkspaceDocument() 成为无写入副作用的读取路径。
3. 将“提交当前画布编辑”变为显式操作，只能从命令或明确的编辑保存入口触发。
4. 保证导航、切换视图、缩放、打开/关闭面板不会递增 revision 或请求保存。
5. 消除或显著收缩 story 项目中的双向 UI 镜像同步；若无法本轮完全移除，建立单向 adapter，并在代码注释和测试中明确唯一写入方向。
6. 保持现有文档脏态保护、撤销、AI 任务锁定、删除快照和刷新恢复行为。
7. 从 app.js 提取至少一个可单测的 TypeScript 状态/会话模块；不要只移动文本而保留同样的循环依赖。
8. 更新当前事实文档，准确说明重构后的状态和保存触发边界。

建议拥有的文件：
- app.js
- src/application/workspace/*（可新增）
- src/ui/state/*（可新增）
- src/main.ts（仅装配需要时）
- tests/unit/*state*.test.ts（可新增）
- tests/e2e/storage-recovery.spec.ts
- docs/architecture.md
- docs/storage-and-recovery.md

禁止：
- 不实现 File System Access、Tauri 或 Vault 文件写入。
- 不改变 schemaVersion 8。
- 不改变 Markdown 文档格式。
- 不顺手重写游戏领域模型。
- 不删除现有恢复路径。
- 不提交 .cursor/、BUGBOT.md、comparison/ 或用户已有未跟踪文件。
- 不使用 git reset --hard 或覆盖无关改动。

必须新增的测试：
1. 调用 render 或等价 UI 重绘不产生新保存 revision。
2. 导航/缩放/切换视图不会修改 WorkspaceDocument 内容。
3. 显式命令仍会保存并在 reload 后恢复。
4. 命令结果不会被旧 UI 镜像在下一次 render 时覆盖。
5. 现有文档脏态取消路径保持原子性。

验证：
- npm run typecheck
- npm run test:unit
- npm run build
- 相关 Playwright
- 最终 npm run check

提交要求：
- 一个聚焦 commit。
- commit message 建议：Refactor workspace state and make rendering side-effect free
- 最终按本文“统一交接输出”返回。

验收标准：
- render 路径中不存在 persistState/save/sync-to-domain。
- currentWorkspaceDocument 不修改任何输入对象。
- UI 普通重绘不会产生保存状态闪烁或 revision 增长。
- 命令与显式保存路径仍通过完整校验。
- 全量 check 通过。
```

---

## Agent 2 Prompt：加固领域校验、ID 安全与类型化命令

```text
你是 ActCanvas 重构 Agent 2，负责“领域校验、安全边界与类型化命令”。

仓库：
E:\GitHubProjecet\WritingHelp\WritingHelp

前置输入：
- BASE_SHA：<Agent 1 COMMIT_SHA>
- Agent 1 交接：<粘贴完整交接>
- 当前工作树状态：<粘贴 git status --short>

开始前必须完整阅读：
1. AGENTS.md
2. docs/README.md
3. docs/ai-workflow.md
4. docs/architecture.md
5. docs/data-model.md
6. docs/storage-and-recovery.md
7. docs/testing.md
8. docs/adr-0002-markdown-vault-source-of-truth.md
9. docs/target-markdown-vault-architecture.md
10. Agent 1 修改的状态边界代码和测试

目标：
把外部 JSON/Markdown、领域命令和 DOM 之间的安全边界收紧；让非法 ID、未来 schema、错误字段类型和错误 document target 在写入前失败。此任务不实现 Vault 文件仓储。

必须先验证的已知风险：
- invariants 对很多文本、数字、枚举和 ID 格式只做引用检查，没有完整字段校验。
- migrateWorkspaceDocument 可能把高于当前版本的数据重写为 schemaVersion 8。
- branch document 的隐藏 node/edge ID 可被直接保留。
- apply-document 使用 target: string、doc: unknown，target/context/doc 缺乏编译期关联。
- app.js 中部分实体 ID 被直接插入 innerHTML 属性。

必须完成：
1. 建立统一 EntityId 规则和生成器；格式要适合现有数据迁移，不能直接让所有历史 ID 失效。
2. 区分“legacy ID 可读取”和“新建/外部不可信 ID 必须符合安全格式”。
3. 完整校验核心实体字段：
   - 项目、画布、幕、剧情块、角色、笔记。
   - 分支节点 kind、位置、边和路线。
   - 游戏世界、历史、地图、点位和矢量形状。
   - 文本类型、数字有限性与范围、枚举和时间字段。
4. 输入 schemaVersion 高于当前版本时必须拒绝迁移和写回；为逐版本迁移建立明确入口。
5. 建立 DocumentTargetMap 或等价类型映射，使 target、context、parsed doc 在编译期对应。
6. 删除或正式废弃重复的 apply-linear-document 路径，统一 apply-document 语义；如果为兼容保留，必须标明删除阶段并有测试。
7. 修复动态 HTML 属性安全：
   - 优先提供统一 safe DOM/attribute helper。
   - 所有来自工作区或外部文档的 ID、名称、颜色、路径必须安全进入 DOM。
   - 不允许只依赖“用户不会输入引号”。
8. Markdown preview 继续默认转义原始 HTML。
9. 更新数据模型、迁移和安全边界文档。

建议拥有的文件：
- src/domain/types.ts
- src/domain/invariants.ts
- src/domain/identity/*（可新增）
- src/persistence/migrations.ts
- src/application/commands/workspace.ts
- src/application/document/framework.ts
- src/application/document/targets/*
- src/ui/dom/safe-dom.ts（可新增）
- app.js 中与属性安全直接相关的模板点
- tests/unit/invariants.test.ts
- tests/unit/migrations.test.ts
- tests/unit/workspace-commands.test.ts
- tests/unit/*document*.test.ts
- tests/e2e/storage-recovery.spec.ts
- docs/data-model.md
- docs/storage-and-recovery.md

给 Agent 3 的接口与交接边界：
- 你不新增 Vault codec 或 Vault repository。
- 你可以定义供 Agent 3 使用的 ID、ValidationResult、DocumentTargetMap。
- 不修改 Agent 3 新增的 src/vault/**。
- 如果必须改变共享类型，先在交接中给出精确导出 API。

禁止：
- 不改变产品为多人协作。
- 不添加 CRDT、账号或服务端。
- 不把所有历史 ID 一次性替换导致旧数据不可读。
- 不对解析失败数据做静默修正。
- 不用 innerHTML sanitizer 掩盖本可用 textContent/setAttribute 解决的问题。
- 不提交用户无关文件。

必须新增的测试：
1. 导入含引号、尖括号、空白、路径片段的恶意 ID 被拒绝或安全规范化，不能形成 DOM 属性。
2. schemaVersion 9 在当前版本明确失败，原数据不被改写。
3. NaN、Infinity、错误枚举、错误字段类型被拒绝。
4. target/context/doc 错配在 TypeScript 或运行边界失败。
5. 合法 legacy schema v8 fixture 仍可读取。
6. parse/apply 失败不修改来源工作区。

验证：
- npm run typecheck
- npm run test:unit
- npm run build
- 相关 E2E
- 最终 npm run check

提交要求：
- 一个聚焦 commit。
- commit message 建议：Harden workspace validation and typed document commands
- 最终按本文“统一交接输出”返回，并列出 Agent 3/4 可依赖的公共 API。

验收标准：
- 未来 schema 不会静默降级。
- 新外部 ID 不可进入危险 DOM/CSS/路径上下文。
- document target 类型关系不再以 string + unknown 为主。
- 历史工作区兼容测试通过。
- 全量 check 通过。
```

---

## Agent 3 Prompt：建立 Vault 文件协议、纯 Codec 与语义往返

```text
你是 ActCanvas 重构 Agent 3，负责“Markdown Vault 文件协议与纯 codec”。你的产物必须是可单测、与 DOM 和具体文件系统无关的 TypeScript 核心。

仓库：
E:\GitHubProjecet\WritingHelp\WritingHelp

前置输入：
- BASE_SHA：<Agent 2 COMMIT_SHA>
- Agent 1 交接：<粘贴>
- Agent 2 公共 API 交接（如已有）：<粘贴>
- 当前工作树状态：<粘贴 git status --short>

开始前必须完整阅读：
1. AGENTS.md
2. docs/README.md
3. docs/ai-workflow.md
4. docs/data-model.md
5. docs/storage-and-recovery.md
6. docs/testing.md
7. docs/adr-0002-markdown-vault-source-of-truth.md
8. docs/target-markdown-vault-architecture.md
9. 现有 src/application/document/targets/*
10. 现有所有 document round-trip 测试

目标：
实现 Vault 协议的第一版完整纯领域内核：文件模型、路径模型、Markdown/frontmatter codec、内存索引、JSON Canvas 投影类型和 round-trip 测试。此任务不请求真实目录权限、不接入 UI、不改变当前 IndexedDB 权威源。

必须完成：
1. 先写一份短的 codec 技术决策说明，比较：
   - 继续手写逐行 parser。
   - Markdown AST + YAML parser。
   - 如何保留未知 frontmatter 和未管理正文。
   选择依赖时只使用维护状态清晰、浏览器可用的库，并记录 bundle/许可证影响。
2. 定义独立的 Vault 文件协议版本，例如 actcanvas-schema: 1；不得复用 WorkspaceDocument schemaVersion 8。
3. 定义并实现纯类型：
   - VaultPath，必须是相对路径并拒绝路径逃逸。
   - VaultManifest / ProjectFile / CharacterFile / SceneFile / NarrativeViewFile。
   - VersionedTextFile、VaultEntry、FileVersion。
   - parse result、warning、error 和 source location。
4. 实现当前 `WorkspaceDocument` 所有持久化实体的 codec：
   - Vault 入口。
   - 项目。
   - 角色。
   - 剧情块/场景与结构节拍。
   - 线性与分支 narrative view。
   - 笔记。
   - 游戏世界观、历史时代和事件。
   - 地图、地图点和现有轻量矢量语义。
   - 模板。
5. 保留未知 frontmatter 字段。
6. 保留明确标记为用户区的正文；不能每次 serialize 都删除应用不认识的段落。
7. 建立 VaultIndex：
   - entity ID -> path/type/version。
   - path -> entity ID。
   - 重复 ID、重复路径和悬空引用报告。
8. 定义 JSON Canvas 1.0 所需最小类型和 narrative view -> .canvas 的纯投影；不要把 .canvas 当权威源。
9. 实现从现有 WorkspaceDocument 到 VaultFileSet 的纯导出计划，但不真正写磁盘。
10. 实现从 VaultFileSet 重新解析为语义模型或迁移中间模型，并能与来源做语义比较。
11. 更新目标架构文档中经过原型验证后需要调整的文件协议部分。

建议拥有的文件：
- src/vault/model/*
- src/vault/codec/*
- src/vault/index/*
- src/vault/repository/vault-repository.ts
- src/vault/json-canvas/*
- src/application/document 中纯类型映射（仅确有需要）
- tests/unit/vault-*.test.ts
- tests/fixtures/vault/*（可新增）
- docs/vault-format.md（新增）
- docs/target-markdown-vault-architecture.md
- package.json / lockfile（仅选定解析依赖时）

复用 Agent 2 结果的边界：
- 优先复用 Agent 2 定义的 ID 和 validation API。
- 如果 Agent 2 尚未完成，使用最小 adapter，不复制第二套最终 ID 规则。
- 不修改 app.js、现有 IndexedDB repository 或现有 UI。
- 不重写旧 document target；旧 target 只作为迁移输入和行为参考。

禁止：
- 不实现 File System Access 或 Tauri。
- 不让 codec 依赖 window/document/indexedDB。
- 不假设文件名唯一。
- 不把绝对路径写入 Vault 文件。
- 不把未知高版本文件自动降级。
- 不生成仅 ActCanvas 能读懂、普通 Markdown 完全不可读的正文。
- 不提交用户无关文件。

必须新增的测试：
1. 每种已实现实体 parse(serialize(entity)) 语义等价。
2. 未知 frontmatter 和用户正文 round-trip 保留。
3. 中文路径、空格、Unicode、CRLF/LF。
4. 重复 ID、非法 ID、路径逃逸、悬空引用和高版本文件失败。
5. WorkspaceDocument -> VaultFileSet -> parsed model 语义比较。
6. 同一输入重复序列化具有确定性。
7. 删除 .canvas 后可从 narrative view 重新生成等价基础画布。

验证：
- npm run typecheck
- npm run test:unit
- npm run build
- 最终 npm run check；若未接 UI，E2E 不应因本任务改变。

提交要求：
- 一个聚焦 commit。
- commit message 建议：Add Markdown Vault format and round-trip codecs
- 最终按本文“统一交接输出”返回，并明确列出 Agent 4 可调用的 repository/codec API。

验收标准：
- 新 codec 是纯函数且不依赖具体运行环境。
- Vault schema 与旧 workspace schema 明确分离。
- 用户未知内容不会在一次往返后消失。
- 导出结果可由普通 Markdown 工具阅读。
- 全量 check 通过。
```

---

## Agent 4 Prompt：集成 Vault 模式、文件变化与最终交互

```text
你是 ActCanvas 重构 Agent 4，负责“集成与验收”。你必须基于 Agent 1、2、3 已合并的提交工作，不得重新发明另一套 store、ID 或 codec。

仓库：
E:\GitHubProjecet\WritingHelp\WritingHelp

前置输入：
- BASE_SHA：<Agent 3 COMMIT_SHA；该提交历史必须已经包含 Agent 1 和 Agent 2>
- Agent 1 交接：<粘贴>
- Agent 2 交接与公共 API：<粘贴>
- Agent 3 交接与公共 API：<粘贴>
- 当前工作树状态：<粘贴 git status --short>

开始前必须完整阅读：
1. AGENTS.md
2. docs/README.md
3. docs/ai-workflow.md
4. docs/architecture.md
5. docs/data-model.md
6. docs/storage-and-recovery.md
7. docs/testing.md
8. docs/ui-design-guidelines.md
9. docs/adr-0002-markdown-vault-source-of-truth.md
10. docs/target-markdown-vault-architecture.md
11. docs/vault-format.md（Agent 3 产物）
12. 三个 Agent 的交接和新增测试

目标：
在不破坏现有 IndexedDB 模式的前提下，集成第一版显式 Vault 工作流，并完成外部变化、冲突、恢复和 UI 可访问性闭环。

范围选择：
- 首选实现浏览器 File System Access adapter。
- 如果当前环境或产品发布目标不适合直接启用真实目录写入，则实现可测试的 InMemory/FileSet adapter 加“导出 Vault 文件包”UI，并把真实目录 adapter 放在 feature flag 后。
- 不得为了宣称完成而伪造文件监听或静默回退到 IndexedDB 双主写入。

必须完成：
1. 审查并整合 Agent 1/2/3，先解决重复 API 和不一致命名。
2. 实现 VaultRepository adapter：
   - open/list/read。
   - 带 expected version/hash 的 commit。
   - 受影响文件批次。
   - 写前和写后验证。
   - 可替换的 watch 接口。
3. 提供明确工作区模式：
   - legacy-indexeddb。
   - vault。
   UI 和日志必须显示当前权威源。
4. 在 legacy 模式提供“导出为 Vault”：
   - 先创建 JSON/IndexedDB 恢复点。
   - 生成 VaultFileSet。
   - 写出后重新读取并做语义比较。
   - 失败时不宣称成功。
5. 在 vault 模式：
   - 业务命令只提交 Vault unit of work。
   - IndexedDB 只保存可重建缓存，不保存第二份对等业务权威文档。
   - 删除缓存后可从 Vault 恢复。
6. 外部变化处理：
   - 无本地 dirty：自动重新解析。
   - 有本地 dirty：显示冲突，不覆盖。
   - 磁盘文件非法：保留最后有效状态并显示文件和行号。
   - 文件重命名：按实体 ID 更新索引。
   - 文件删除：等待用户确认语义删除。
7. UI 收敛：
   - 左侧项目/文件树。
   - 中间文档与可视化是同一实体的两种视图。
   - 右侧检查器只编辑结构化元数据。
   - 不要求本轮重做所有页面视觉，但必须消除重复导航和隐藏可聚焦抽屉问题。
8. 抽屉关闭时使用 hidden/inert 或等价可靠机制；补键盘测试。
9. 大画布至少加入可测的渲染上限、分段或视口策略，不能让节点数线性生成无限按钮。
10. 更新所有当前事实和用户操作文档；ADR-0002 是否改为“已接受”必须由维护者决定，Agent 不得自行修改状态。

建议拥有的文件：
- src/bootstrap/*
- src/vault/repository/*
- src/vault/sync/*
- src/infrastructure/browser-fs/*
- src/infrastructure/indexeddb/*
- src/ui/controllers/*
- src/ui/render/*
- src/ui/accessibility/*
- src/main.ts
- app.js（只做迁移和兼容桥收缩）
- index.html
- styles.css
- tests/unit/vault-*.test.ts
- tests/e2e/vault-workspace.spec.ts（新增）
- tests/e2e/storage-recovery.spec.ts
- docs/architecture.md
- docs/storage-and-recovery.md
- docs/testing.md
- docs/vault-format.md
- docs/project-status.md

禁止：
- 不实现服务端同步、账号、共享 Vault 或 CRDT。
- 不让 IndexedDB 和 Vault 双主写入。
- 不在解析失败时覆盖磁盘文件。
- 不把绝对路径写入作品 Markdown。
- 不用全量 UI 重写掩盖集成缺陷。
- 不自行把 ADR-0002 状态改成“已接受”。
- 不提交用户无关文件。

必须新增的测试：
1. legacy 工作区导出 Vault 后重新读取，语义一致。
2. vault 模式删除 IndexedDB 缓存后仍可恢复。
3. commit 的 expected version 不匹配时产生冲突且不覆盖。
4. 外部合法修改刷新 UI。
5. 外部非法 Markdown 保留最后有效数据并定位错误。
6. 本地 dirty + 外部变化显示冲突。
7. 文件重命名后实体 ID 和引用保持。
8. 缺失 .canvas 可以重新生成。
9. 关闭抽屉不可被 Tab 聚焦。
10. 390px 窄屏无页面级横向溢出。
11. 大型 fixture 的 DOM 数量和操作耗时不超过测试阈值。
12. 旧 IndexedDB 全流程仍回归通过。

验证：
- npm run typecheck
- npm test
- npm run test:unit
- npm run build
- npm run test:e2e
- npm run check

提交要求：
- 集成前记录三个来源 commit。
- 一个集成 commit；如果必须拆分，限定为 repository、UI、docs 三个有序 commit，并在交接列明。
- commit message 建议：Integrate local Markdown Vault workspace mode
- 最终按本文“统一交接输出”返回。

验收标准：
- 用户明确知道当前数据保存在哪里。
- Vault 模式下 Markdown 是唯一业务权威源。
- 外部修改和本地 dirty 不会静默互相覆盖。
- IndexedDB 缓存可删除、可重建。
- 旧模式仍可恢复和导出。
- 全量 check 通过。
```

## 集成负责人检查清单

在接受四个 Agent 的结果前，集成负责人必须确认：

- [ ] 四个 Agent 的 BASE_SHA 和 COMMIT_SHA 构成可追踪链路。
- [ ] 没有提交用户原有未跟踪文件。
- [ ] 没有两套 ID、两套 Vault schema 或两套 repository 接口。
- [ ] `render()` 和查询路径没有保存副作用。
- [ ] 未来版本不会被静默降级。
- [ ] 外部输入不能通过 ID、颜色、路径进入危险 DOM/CSS/文件上下文。
- [ ] Vault 和 IndexedDB 没有双主写入。
- [ ] Markdown 未知字段和用户正文通过 round-trip 测试。
- [ ] `.canvas` 是可重建投影。
- [ ] 冲突和解析失败路径经过测试。
- [ ] 当前事实文档只描述真正已经实现的能力。
- [ ] `npm run check` 全绿。
