# 测试说明

## 命令

```bash
npm run typecheck
npm test
npm run test:unit
npm run build
npm run test:e2e
npm run check
```

## 覆盖范围

Node 测试：

- 静态资源 GET / HEAD。
- 404、405。
- URL 解码和目录穿越防护。

Vitest：

- 工作区不变量。
- schema 迁移。
- 保存合并、修订号和去重。
- 作品、画布、剧情块和角色的级联命令。
- 线性/分支画布文档 round trip（`canvas-document.test.ts`，含 `branch-canvas` 与 `projectKind` 隔离）。

Playwright：

- 启动无控制台错误。
- IndexedDB 正常保存和刷新恢复。
- 存储不可用时显示失败。
- 损坏旧数据不被覆盖。
- 分支节点位置和撤销/重做。
- 删除分支中间节点后，将前一节点重新连接到已有后续节点并刷新恢复。
- 分支节点删除或重连后自动压缩空列，连接节点保持相邻列。
- 戏剧分支画布文档模式切换、应用与刷新恢复（`act-structure.spec.ts`）。
- 游戏文案人物/线性剧情/分支画板文档模式切换、应用与刷新恢复，以及 390px 窄屏无页面级横向溢出（`game-content.spec.ts`）。
- 跨画布共享剧情块。
- 非法导入不替换工作区。
- 删除后的快照恢复。
- 390px 窄屏不产生页面级横向溢出。
- 角色和剧情块草稿不会因点击遮罩、点击背景或按 `Escape` 被关闭。
- 输入框内文本撤销不会触发作品级撤销。
- 当前画布可下载为 Markdown 文稿，分支画布只包含当前体验路径。

## 新功能要求

涉及数据修改的功能至少需要：

1. 一个领域命令或迁移单元测试。
2. 一个失败或边界条件测试。
3. 对用户关键流程增加 Playwright 测试。
4. 运行 `npm run check`。
