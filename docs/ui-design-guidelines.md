# UI 设计规范（当前事实）

本文件固化 ActCanvas 的界面表现与交互标准，所有界面改动都应遵循。规范以 Obsidian 的 UI 取向为参考：统一字体、清晰层级、可折叠导航、低误操作。

## 字体体系

字体通过 `styles.css` 顶部的 CSS 变量统一管理，禁止在选择器里硬编码字体族。

| 变量 | 取值 | 用途 |
| --- | --- | --- |
| `--font-interface` | `Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif` | 全局 UI、侧边栏、工具栏、画布节点标题、卡片标题、表单 |
| `--font-text` | 同 interface | 正文、画布节点正文、长文段落 |
| `--font-display` | `Georgia, "Songti SC", "PingFang SC", serif` | 仅用于 hero/页面大标题、章节大标题、强调数字等编辑性展示 |
| `--font-monospace` | `"JetBrains Mono", "SFMono-Regular", Consolas, monospace` | 代码、Prompt、等宽场景 |

字体文件本地打包在 `assets/fonts/`（Inter 400/500/600/700、JetBrains Mono 400/500，均为 woff2），通过 `@font-face` 声明，保证离线可用。Inter 仅覆盖拉丁字符，中文自动回退 PingFang SC / 微软雅黑。

规则：
- 新增样式一律使用 `var(--font-*)`，不得写 `Georgia`、`Inter` 等字面值。
- UI 与可读内容默认 `--font-interface` / `--font-text`；`--font-display` 只保留给少量编辑性大标题，不要下放到正文或小号文本。
- 以 Obsidian 的默认阅读密度为基线：桌面端常规 UI、输入框和按钮使用 14px 左右；字段标签和辅助统计不低于 12px。仅图表刻度、画布的非核心提示等视觉微文本可低于此值。

## 画板字号与可读性

画布是高频操作区，字号需保证可读：

- 画布节点标题（`.plot-card h3`、`.branch-node h3`、`.branch-act-card strong`）：`--font-interface`，14px 左右，`font-weight: 600`。
- 画布节点正文（`.plot-card p`、`.branch-node > p`）：`--font-text`，不低于 12px，`line-height` 1.5 左右。
- 节点正文不再使用 8–9px 的过小字号。

## 导航 DOM 约定

侧边栏导航通过以下 `data-*` 属性驱动（**旧的 `data-nav="..."` 已废弃，文档与测试不得再引用**）：

| 属性 | 用途 |
| --- | --- |
| `data-hub-space` | 一级空间（`game` / `story` / `templates`）；点击只折叠/展开本空间在左栏的子树，**不切换右侧内容** |
| `data-hub-home` | 「作品总览 / 主页」入口：回到该空间的主页卡片网格（`game` / `story` / `templates`） |
| `data-nav-toggle` | 展开或折叠某作品/模板树节点（值为 `空间:项目Id`） |
| `data-nav-space` / `data-nav-item` / `data-nav-target` | 功能区叶子：进入某作品的功能区并切换右侧内容（拆成三个独立属性，避免项目 ID 含 `:` 时错位） |
| `data-hub-create` | 在该空间新建作品/模板 |

> **已移除**：`data-workbench-nav`、`data-game-section`、`data-nav-back`。侧边栏不再有「工作台扁平列表」分支，文档与测试不得再引用这些属性。

## 侧边栏导航（常驻的多层级树）

侧边栏在**所有模式**（创作主页 / 作品详情 / 工作台）下都渲染同一棵常驻的多层级树，做到「左栏导航」与「右侧内容切换」解耦：

- 一级 = 空间（游戏文案画布 / 戏剧创作画布 / 模板库）。点击空间按钮（`data-hub-space`）只折叠/展开本空间子树，**绝不改 `workspaceMode` / `section` / 右侧内容**。折叠状态存于会话级 `state.collapsedSpaces`（默认全部展开，不持久化）。空间按钮箭头展开时旋转 90°。
- 二级 = 作品（带折叠箭头）。点击作品行（`data-nav-toggle`）只展开/折叠其功能区子项，**不直接跳转**。展开状态存于会话级 `state.expandedNav`（不持久化）；工作台态下当前作品节点自动展开，使高亮的功能区可见。
- 三级 = 功能区叶子（`data-nav-*`）。**只有点击叶子**才进入对应作品的工作台功能区并切换右侧内容（戏剧：剧情画布/剧情块库/角色档案/创作笔记/AI 剧本优化；游戏：项目与世界观/地图/人物/剧情；模板：模板信息/模板内容）。当前所在的功能区用 lime 左边框 + 高亮。
- 每个空间子树顶部有「作品总览 / 模板总览」入口（`data-hub-home`），回到该空间主页卡片网格（再点卡片进作品详情）；底部保留「新增 / 新建模板」入口（`data-hub-create`）。
- 当前所在空间在空间按钮上高亮；主页/详情态下「作品总览」高亮。
- 窄屏（≤900px）侧边栏折叠为图标，作品与子项以单字 `data-short` 展示。

## 主页 / 详情 / 创建入口

一级空间按钮不再进主页，因此可达性由树内入口承担：

- 主页卡片网格：点击对应空间的「作品总览 / 模板总览」（`data-hub-home`）。
- 作品详情：进入主页后点击作品卡片（`data-hub-item`）。
- 创建作品/模板：树底部「新增 / 新建模板」（`data-hub-create`）、主页右上角创建按钮，或无内容时的空状态创建卡片。空状态卡片使用原生按钮，支持点击整张卡片、键盘聚焦和回车/空格创建。

## 作品简介与删除入口

- 作品的一句话简介（`logline`）在同一屏只展示一次。
- 作品详情页：简介直接紧随作品名放在 hero 区，接着展示统计和操作；不再另起「作品简介」面板。
- 戏剧作品与游戏文案的详情页都要提供可见的「删除作品 / 删除游戏文案」按钮；删除仍须经过确认弹窗与本地恢复快照。
- 列表卡片可显示简介摘要，但详情页内不得再次重复同一句。

## 维护规则

- 字体、画板字号、导航交互、返回位置、简介展示发生变化时，同步更新本文件与 `CHANGELOG.md`。
- 交互能力建设与学习路径见 `docs/frontend-interaction-learning.md`。
