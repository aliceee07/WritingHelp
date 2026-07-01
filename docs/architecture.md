# 架构说明

## 设计原则

ActCanvas 是单机产品。系统优先保证本地数据完整、离线可用、错误可见和恢复简单，不建设协作、云同步或服务端状态。

工作区使用单个 `WorkspaceDocument` 作为原子保存单元。当前规模下，这比拆成多个相互依赖的对象仓库更容易保证跨画布删除、共享剧情块更新和活动对象切换的一致性。

## 分层

```text
index.html / styles.css / app.js
        现有 DOM 界面与交互适配层
                    |
src/main.ts         运行时装配边界
        |-----------|----------------|
application/        domain/          persistence/
命令与保存调度       类型与不变量        迁移与 IndexedDB
```

### UI 适配层

`app.js` 保留现有渲染和表单交互。它通过 `window.actCanvasRuntime` 调用类型化能力，不直接写 IndexedDB。

新增复杂业务规则不应继续放入该文件。修改既有功能时，应将对应规则迁到命令层，再让 UI 负责收集输入和渲染结果。

### 应用层

- `application/commands/workspace.ts`：纯工作区命令和级联删除。
- `application/save-coordinator.ts`：修订号、防抖、串行写入和失败保留。

命令接收文档并返回新文档，执行后必须通过领域校验。

### 领域层

- `domain/types.ts`：工作区、作品、画布、剧情块、角色和笔记类型。
- `domain/invariants.ts`：ID、引用、顺序、活动对象和分支 DAG 校验。

领域层不依赖 DOM、浏览器存储或网络。

### 持久化层

- `persistence/migrations.ts`：将历史数据规范化为 schema v8。
- `persistence/indexeddb-repository.ts`：原子保存当前工作区和恢复快照。

仓储接口保留了未来桌面容器或其他本地实现的替换能力，但没有引入远程同步语义。

## 状态边界

持久化业务状态：

- 工作区、作品、剧情块、画布、角色、笔记。
- 8.0 游戏项目、世界观、世界历史、地图、地图点和游戏剧情画板。
- 活动作品和活动画布。
- 活动游戏项目和活动地图。
- 文档 schema 和 revision。

仅存在于会话中的 UI 状态：

- 当前页面、Hub 空间、工作台子区域、缩放、筛选和打开的弹窗。
- 侧边栏作品树展开状态（`expandedNav`，会话级，不持久化）。
- 撤销/重做历史。
- 保存状态与错误。
- 戏剧画布 UI 编辑缓冲（`state.blocks`、`state.acts`、`state.branchNodes` 等）：从 `projects[]` 载入，仅在显式提交或命令入口写回。

### 戏剧画布单向同步

`src/application/workspace/story-canvas-session.ts` 定义 story 画布的 UI 镜像与 `Project` 文档之间的唯一写入方向：

```text
loadActiveProject / loadActiveCanvas   projects[] ──read──> UI mirror
commitStoryCanvasViewToProject         UI mirror  ──write─> projects[]  (显式)
workspaceWithStoryCanvasView             UI mirror  ──project──> 只读克隆 (序列化/预览)
```

`render()`、`currentWorkspaceDocument()` 和选择器不得调用 `commitStoryCanvasViewToProject` 或 `persistState()`。导航、缩放、切换视图与普通重绘不会递增 `revision`。

显式保存与命令路径：

- `persistState()`：先 `commitStoryCanvasEdits()`，再校验并请求 `SaveCoordinator`。
- `executeWorkspaceCommand()`：提交当前 UI 缓冲、执行命令、`applyWorkspaceDocument()`，再 `persistState()`。
- 切换作品/画布、导出、模板与游戏字段编辑等入口自行调用 `persistState()`，不依赖 `render()`。

恢复快照独立存储，不嵌入工作区文档。

## 编辑区域关闭规则

- 模态框不能通过点击遮罩或按 `Escape` 关闭。
- 详情抽屉打开时，背景区域被保护层拦截，点击背景只提示保存或关闭。
- 只有明确点击关闭、取消、保存、删除等按钮才会结束当前编辑。
- 输入框中的 `Ctrl+Z` / `Ctrl+Y` 只作用于文本，不触发作品级撤销或重做。

## 渐进迁移约束

当前没有全量重写 UI。后续演进遵循：

1. 先为行为补领域命令和测试。
2. UI 只调用命令，不复制级联规则。
3. 每次只迁移一个功能区域。
4. 不为单机产品加入账号、协作或冲突合并抽象。
