# 渲染进程与状态管理 {#渲染进程}

React 19 写的界面，运行在沙箱里。它把引擎的状态镜像到本地，再把镜像画出来：服务器状态都来自网关，按领域分成若干 Zustand store；纯逻辑放在 `@ollupi/core`，组件只读 store。

主进程把侧栏索引和已打开会话的时间线保存到独立的 SQLite 数据库。渲染进程在连接前恢复索引，打开会话时先读本地记录，再向网关同步。服务器地址和令牌共同决定缓存分区。

渲染进程用 IndexedDB 保存工作区和附件的媒体文件，按最近使用时间淘汰，磁盘预算为 2 GiB。可变文件优先通过 ETag 或 Last-Modified 校验。如果服务端没有提供版本信息，同大小的文件最多复用 5 分钟，之后再次打开会重新下载。文件面板的刷新操作可以提前重新读取。

## 屏幕和路由

没有 URL 路由。当前屏幕是 `navigation` 里的 `Screen`（`draft`、`thread`、`search`、`memory`、`cron`、`capabilities`、`models`、`usage`、`settings`），`App.tsx` 用 `switch` 选组件。`draft`（`DraftScreen`）是还没创建的会话，选环境、工作区和模型，发第一条消息才创建：仓库工作区可以保持项目不变并切换任一可用环境，`useCheckoutRoot` 按项目和环境解析 checkout；没选项目时使用所选环境的 scratch workspace；只有固定目录工作区切到别的环境时才会离开工作区。`thread`（`ConversationScreen`）是标题栏、时间线、输入框和侧边面板；`search` 是全局搜索，`memory`、`cron` 是记忆与定时任务，`capabilities` 是技能、MCP、内置工具，`models` 与 `usage` 是独立屏幕，`settings` 是设置页。`found` 是搜索带来的定位目标，列表就绪后滚到那一条并闪一下（`.found` 动画）。

- 第一次同步完成前，或后端 `failed` 时，显示 `BackendScreen`；同步过一次之后，重连和重启期间界面保持原样，连接状态只在侧边栏底部。
- 协议版本不一致时，窗口顶部加一条横幅。
- `Toasts` 最多 3 条（`MAX_SHOWN`），新的挤掉最旧的；info 4 秒消失，错误 1 分钟后消失（`ERROR_TTL_MS`），都能手动关。提示画在输入框上方（`ToastHost`，`absolute right-4 bottom-4 w-90`）：输入框是后面的定位元素，放在列的最底就会被它盖住。
- 对话框、菜单和 `Picker` 用 `createPortal` 画到根节点（带 `data-region`、`data-overlay`），在侧栏里打开的对话框因此不被遮罩和裁剪切掉；有对话框打开时（`useDialogOpen`），浏览器面板里的系统页面先让开。

`navigation` 还放客户端自己的状态：`model`（`pending` 按会话或工作区保留未发送的选择）、`environment`、`approval`（草稿页选的审批策略）、`panels`（每个会话的面板，见[侧边面板](/zh/desktop/side-panels)）、`focus`（`{ threadId, itemId }`）。`go()` 把当前会话写进 `sessionStorage` 的 `ollupi.openThread`，重载后回到原处。

## 状态管理

每块服务器状态是一个域（domain）：有自己的 store，并声明三个可选方法——`bind` 订阅网关事件（在 `sync` 之前跑，两者之间不漏事件）、`sync` 在新连接上加载状态、`disconnect` 丢弃只对刚结束的连接有效的状态。

| 域 | 镜像什么 | 同步方式 |
|---|---|---|
| `environments` | 环境列表和后端提供的沙箱提供者 | `environment/list`（`data` 和 `providers`），之后 `environment/changed`；提供者连接期间不变 |
| `workspaces` | 工作区列表 | `workspace/list`，之后 `workspace/changed` |
| `threads` | 侧边栏会话 | 每个工作区一次 `thread/list`，每页 50 |
| `conversation` | 打开过的会话的时间线 | 重读当前会话，丢弃其他 |
| `requests` | 等用户的审批和提问 | 网关初始化后重发 |
| `notices`、`notifications` | 网关错误、系统通知 | 只收带 `itemId` 的 `error`；通知只订阅事件 |
| `models` | 模型列表和默认模型 | `model/list`，每条连接一次 |
| `cron` | 定时任务 | `cron/list`，之后 `cron/changed` |
| `settings` | 脱敏开关 | `settings/read`，之后 `settings/changed` |
| `todos` | 待办 | `todo/list`（`LIMIT` 2000），之后 `todo/changed` |

能力页的 MCP 和工具标签打开时才读取 `mcpServer/list`、`tool/list`。标签打开期间，`mcpServer/changed` 触发重新读取。

同步按数组顺序串行执行，`workspaces` 必须在 `threads` 之前。工作区、定时任务和设置的写操作不直接改 store：结果不应用，等引擎的变更通知，所以别处发起的改动走同一条路径。用户动作包在 `run()` 里，失败变成一条 toast。用量不在域里，只读，设置页要用时自己问。

### 连接

`gateway/session.ts` 跟随主进程上报的后端状态：

- 后端每换一次状态 `epoch` 加一，旧循环看到就退出——重启后地址和令牌都换了。
- `ready` 就进 connect 循环：连接、`initialize`、比较 `protocolSha256`、各域 `bind` 后依次 `sync`，最后置 `connected`。
- 失败后退避 `min(5000, 250 * 2^attempt)` 毫秒。
- `watchClose` 在同步之后才挂：同步中途断开由它重试。此时再开一个循环，两条连接会在网关互相顶替（默认每用户最多四条连接）。

断开后 `requests` 清空，新连接初始化时网关重发全部待处理请求。

## 协议类型

`packages/protocol/scripts/generate.mjs` 从 ollupi 的 `gateway/protocol.schema.json` 生成全部类型：`types.ts`、方法名与通知名（`messages.ts`，含 `PROTOCOL_SHA256`）、内置工具的 ajv 校验器（`tools.validate.js`，提前编译成普通 JS，因为 CSP 禁止 eval）和类型守卫（`tools.ts`）。契约与网关分发给客户端的是同一张表，见 [协议](https://github.com/ollupi/ollupi/blob/v0.35.39/gateway/protocol.go)；`pnpm protocol:generate` 写入，`pnpm protocol:check` 在过期时失败。

三道检查守着类型和实际流量：测试时 `contract.test.ts` 拿录下的 `fixtures/session.json` 校验两个方向；开发构建（`gateway/contract.ts`）用 `Inspector` 校验每条消息，不符就弹 toast，生产包不带；每次连接比较 `initialize` 的 `protocolSha256` 与 `PROTOCOL_SHA256`，不同就挂横幅。

<span id="时间线"></span><span id="事件归并"></span><span id="分页"></span><span id="从时间线到屏幕"></span><span id="审批和提问"></span><span id="发送消息"></span><span id="滚动"></span><span id="markdown"></span><span id="mermaid"></span><span id="工作区文件链接"></span><span id="搜索"></span>

消息从 `item/delta` 到屏幕的完整路径见[对话时间线与消息渲染](/zh/desktop/timeline)，包括重连、审批、滚动和 Markdown。

## 搜索

⌘K 从任何界面打开（`useSearchShortcut`）。输入停顿 250 ms 才发请求（`PAUSE_MS`），每组最多 20 条（`LIMIT`）。结果按会话、消息、任务、记忆分组，只列非空分组并标条数；点会话打开它，点消息打开并定位，点任务或记忆跳到列出它的页面（`focus` 与 `useFound`）。记忆页的搜索框用同一个 `search`，`workspaceId` 传当前标签页的范围。

## 能力页

技能按 agent 分组，每个技能是一张卡片（`grid-cols-[repeat(auto-fill,minmax(17.5rem,1fr))]`），只写该 agent 实际收到的东西：名字，和它据以判断要不要用的描述；`SKILL.md` 旁边的文件用上才读，留在菜单里打开。内置工具按 provider 分组：`ToolsSection` 只从 store 选存储列表本身（`serverList`），再用 `useMemo` 造组，免得每次同步都重算；MCP 服务器名与 provider 名相同，一个组就是一台服务器，参数说明收在展开项里。

## 设置页

设置在一页（`SettingsScreen`），路由标签按 `settingsTabs` 排列：`profiles`、`general`、`servers`、`environments`、`redaction`、`notifications`、`appearance`、`language`、`permissions`。模型和用量现在是 `Screen` 里的独立页面，不在 `settingsTabs` 中。

### 用量

`UsageSection` 只读引擎记下的用量，不写库也不缓存。`useUsage` 用同一段时间并行查询 `day`、`workspace`、`provider` 和 `model`。默认近 7 天，另有今天、近 30 天、本月及自定义日期。日期按本地时间计算，查询上界是结束日期的下一天零点。

- 总量是一条四段条：缓存输入（`bg-chart-1/45`）、写入缓存的输入（`bg-chart-1/70`）、未缓存的输入（`bg-chart-1`）、输出（`bg-chart-2`）；`tokensOf` 只加输入和输出，缓存已算在 `inputTokens` 里。
- 每日柱按最忙的一天定高，输入在下、输出在上，只有当天标"今天"；30 天视图每 5 天标一次日期。按工作区、API 和模型的列表按用量降序，空 key 表示没记下。
- 没有记录是空状态；后端没运行是离线提示加重启；查询失败可重试。

字段和错误码见 [用量协议](https://github.com/ollupi/ollupi/blob/v0.35.39/gateway/protocol.go)。

## 语言与本地存储

界面有 `en` 和 `zh-CN` 两份词表，放在 `i18n/messages/` 下按区域分文件；中文词表的类型是 `typeof en`，少一个键编译不过。组件用 `useT()`，React 之外用 `t()`，切换立即生效。语言跟随系统时 `zh` 开头对应中文，其余英文。偏好只属于这台机器，存在 `localStorage`：`ollupi.theme`、`ollupi.colorScheme`、`ollupi.language`、`ollupi.notifications`、`ollupi.panelWidths`。

## 代码位置

| 位置 | 职责 |
|---|---|
| ollupi-desktop `apps/desktop/src/renderer/src/views/App.tsx` | 屏幕切换 |
| ollupi-desktop `apps/desktop/src/renderer/src/gateway/session.ts` | 连接、重连、跑各域 |
| ollupi-desktop `apps/desktop/src/renderer/src/domains/navigation.ts` | 屏幕、面板、重载去处 |
| ollupi-desktop `apps/desktop/src/renderer/src/domains/` | 各域 store 与动作（`conversation`、`requests`、`usage` 等） |
| ollupi-desktop `apps/desktop/src/renderer/src/views/conversation/`、`views/common/` | 时间线、工具视图、提示、贴底、Markdown 与图、定位 |
| ollupi-desktop `apps/desktop/src/renderer/src/views/settings/`、`views/capabilities/`、`views/search/` | 设置、能力、搜索 |
| ollupi-desktop `apps/desktop/src/renderer/src/i18n/` | 词表 |
| ollupi-desktop `packages/core/src/timeline.ts`、`calls.ts` | 归并、工具分类 |
| ollupi-desktop `packages/protocol/scripts/generate.mjs` | 生成协议类型 |
| ollupi-desktop `packages/client/src/client.ts` | 类型化客户端 |

[风景主题](/zh/app/appearance#scenery)由渲染进程管理。`domains/scenery.ts` 独立保存这台 Mac 的风景偏好。新会话和已有会话共用 `Backdrop`。「远方」在 Web Worker 中绘制插画，「人间」读取安装包中的图片。选「默认」时，对话区不加载风景，也不启用气泡样式。
