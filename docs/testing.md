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

- 工作区不变量与字段类型/范围校验（`invariants.test.ts`）。
- 实体 ID 规则（`entity-id.test.ts`）。
- 安全边界：未来 schema、恶意 ID、错配 document target（`security-boundaries.test.ts`）。
- schema 迁移与未来版本拒绝（`migrations.test.ts`）。
- 文档目标类型映射（`document-target-map.test.ts`）。
- Vault codec round-trip、边界与工作区导出语义比较（`vault-*.test.ts`）。
- Browser Vault 二进制保留与增量 watcher（`browser-vault-binary-watcher.test.ts`）：附件字节不变、无 text decode、增量 poll、附件不触发冲突、外部重命名 entityId。
- Vault 集成：unit of work、外部变化、冲突、画布渲染预算（`vault-integration.test.ts`）。
- 保存合并、修订号和去重。
- 工作区会话与戏剧画布单向同步（`workspace-session.test.ts`）。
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
- Vault 工作区：权威源显示、legacy 导出、缓存清除恢复、hash 冲突、外部变化/非法 Markdown、重命名 ID 保持、`.canvas` 重建、关闭抽屉不可聚焦、390px 溢出、大画布 DOM 预算（`vault-workspace.spec.ts`）。

## 新功能要求

涉及数据修改的功能至少需要：

1. 一个领域命令或迁移单元测试。
2. 一个失败或边界条件测试。
3. 对用户关键流程增加 Playwright 测试。
4. 运行 `npm run check`。
