# 渲染进程

断线后保留已读时间线，重连后重新读取可能过期的页。`domains/conversation.ts` 的 `submit` 只在连接关闭或请求超时后尝试恢复一次，要求仍为同一后端且协议摘要一致。首条消息使用会话 UUID，后续消息和插话带独立请求键。[断线恢复](/zh/journal/submission)。附件缓存预算为 64 MiB，见 `domains/attachments.ts`。

React 19 写的界面，运行在沙箱里。它把引擎的状态镜像到本地，再把镜像画出来：服务器状态都来自网关，按领域分成若干 Zustand store；纯逻辑放在 `@ollupi/core`，组件只读 store。

## 屏幕和路由

`App.tsx` 根据 `navigation` 里的 `Screen` 选择组件。首次同步完成后，`DesktopShell` 负责侧栏和当前页面。`draft` 等第一条消息发出后才创建会话，`thread` 显示已有会话。`search` 负责搜索，`found` 标识需要定位的项目。`radar` 打开 Radar 工作区。侧栏底部的六个入口分别对应 `models`、`usage`、`capabilities`、`memory`、`cron`、`settings`。

`Sidebar` 折叠时保留挂载，工作区的展开状态和列表位置随之保留。**等我处理** 筛出 `useThreads` 中状态为 `waitingOnApproval` 或 `waitingOnUserInput` 的会话。只有一个时直接调用 `openThread`，多个时用 `Picker` 展示工作区和请求类型。文件预览期间的临时折叠见[侧边面板](/zh/desktop/side-panels)。

`DraftScreen` 可以为仓库工作区选择环境。`useCheckoutRoot` 根据项目和环境解析 checkout。没有选择项目时使用该环境的 scratch workspace，绑定本地目录的工作区保留原环境。

- 第一次同步完成前，或后端 `failed` 时，显示 `BackendScreen`；同步过一次之后，重连和重启期间界面保持原样，连接状态只在侧边栏底部。
- 协议版本不一致时，窗口顶部加一条横幅。
- `Toasts` 最多 3 条（`MAX_SHOWN`），新的挤掉最旧的；info 4 秒消失，错误 1 分钟后消失（`ERROR_TTL_MS`），都能手动关。提示画在输入框上方（`ToastHost`，`absolute right-4 bottom-4 w-90`）：输入框是后面的定位元素，放在列的最底就会被它盖住。
- 对话框、菜单和 `Picker` 用 `createPortal` 画到根节点（带 `data-region`、`data-overlay`），在侧栏里打开的对话框因此不被遮罩和裁剪切掉；有对话框打开时（`useDialogOpen`），浏览器面板里的系统页面先让开。

`navigation` 保存当前环境、模型、草稿审批策略、各会话的 `panels` 和搜索目标 `focus`。从会话进入管理页时，`go()` 在 `previous` 暂存原屏幕和选择。`returnToConversation()` 显式返回时恢复它们，新建草稿另行初始化。当前会话 ID 写入 `sessionStorage` 的 `ollupi.openThread`，窗口重载后可重新打开。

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

同步按数组顺序串行执行，`workspaces` 先于 `threads`。工作区、定时任务和设置等写操作由引擎的变更通知更新 store，其他客户端发起的改动也走这条路径。用户动作包在 `run()` 里，失败时显示提示。`UsageScreen` 在打开时查询只读用量。

### 连接

`gateway/session.ts` 跟随主进程上报的后端状态：

- 后端每换一次状态 `epoch` 加一，旧循环看到就退出——重启后地址和令牌都换了。
- `ready` 就进 connect 循环：连接、`initialize`、比较 `protocolSha256`、各域 `bind` 后依次 `sync`，最后置 `connected`。
- 失败后退避 `min(5000, 250 * 2^attempt)` 毫秒。
- `watchClose` 在同步之后才挂：同步中途断开由它重试。此时再开一个循环，两条连接会在网关互相顶替（默认每用户最多四条连接）。

断开后 `requests` 清空，新连接初始化时网关重发全部待处理请求。

## 协议类型

`packages/protocol/scripts/generate.mjs` 从 ollupi 的 `gateway/protocol.schema.json` 生成全部类型：`types.ts`、方法名与通知名（`messages.ts`，含 `PROTOCOL_SHA256`）、内置工具的 ajv 校验器（`tools.validate.js`，提前编译成普通 JS，因为 CSP 禁止 eval）和类型守卫（`tools.ts`）。契约与网关分发给客户端的是同一张表，见 [协议](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/gateway/protocol.go)；`pnpm protocol:generate` 写入，`pnpm protocol:check` 在过期时失败。

三道检查守着类型和实际流量：测试时 `contract.test.ts` 拿录下的 `fixtures/session.json` 校验两个方向；开发构建（`gateway/contract.ts`）用 `Inspector` 校验每条消息，不符就弹 toast，生产包不带；每次连接比较 `initialize` 的 `protocolSha256` 与 `PROTOCOL_SHA256`，不同就挂横幅。

## 时间线

`Timeline` 是客户端手里的一份会话副本（`thread`、`turns`、`items`、`hasMore`）。每个函数返回新对象，未变的部分保持引用，所以任何状态容器都能放，`memo` 也能生效。

### 事件归并

`applyEvent` 是唯一入口。通知带落库后的完整行，所以多是替换，不是打补丁：`turn/changed` 用 `upsertTurn`；`item/changed` 用 `upsertItem` 按 ID 替换再按 `seq` 排序，比手里那份更旧（`updated` 更小）的行不覆盖；三种 `changed` 都只应用 `seq` 比时间线新的。条目从开始、未完成时的变化（比如审批前冻结的执行内容）到结束都走 `item/changed`，每次带完整的一行。

流式正文和思考统一走 `item/delta`，载荷用 `type` 的 `agentMessage` / `reasoning` 区分两类文本，`offset` 按 UTF-16 code unit 计数。`appendDelta` 在 offset 指定的位置写入：重复收到同一增量不会把文字再追加一遍；条目还没到时先建临时条目，直到 `item/changed` 带着落库全文替换它。旧的两种专用 delta 通知已不在当前协议里。`thread/changed` 有行时 `setThread`，没行是会话已删除，从 store 移除并回草稿页。

### 分页

打开会话用 `thread/resume`，每页 100 条（`PAGE_SIZE`）；网关还会在约 4 MB 处截断并报 `hasMore`，这个调用同时让网关重发这个会话里还在等的请求。

| 情况 | 函数 |
|---|---|
| 首次打开 | `timelineFromPage` |
| 加载更早 | `thread/read` 带 `beforeSeq`，`prependPage` 合并去重 |
| 重连后 | `refreshFromPage`：新页替换活动尾部，更早的已加载条目保留 |
| 定位到某条 | `openThreadAt` 循环读更早的页，进入范围后设 `focus` |
| 导出 | `readWhole` |

### 从时间线到屏幕

`groupByTurn` 把条目挂到各自的轮次下（排队中的轮次用 `queuedTurns` 取）。`groupReads` 把相邻两个以上的 `read_file`、`glob`、`grep` 合成一行，等审批的调用不合并。`ItemView` 按 `item.type` 分派并 `memo` 包住。`callOf` 分 `command`、`file`、`read`、`glob`、`grep`、`plan`、`question`、`subagent`、`tool`，`views` 按种类穷举。

`TurnSection` 把已结束轮次的回复和产物放在折叠的过程之前。用户中途插话时保留原顺序。`TurnOutcome` 显示结果、耗时与用量。

`scheduledRuns` 只在显示时合并相邻的重复定时轮次。它检查会话、任务、agent、模型、指令、工具参数、完整读取结果和回复。审批、提问、错误、附件和新产物会打断合并。`TimelineRun` 默认保留最新一次，搜索定位到早期条目时展开原记录。

### 审批和提问

`requests` 域按条目 ID 存待处理请求，每项持有 JSON-RPC 请求的 `resolve`；工具调用的行用 `usePendingRequest(item.id)` 找到它，卡片画在行下面，`item/changed` 带来的条目不再等审批或回答时把它移除。子 agent 的请求画在父会话的 `Agent` 调用下面，子 agent 的会话只读。

`ApprovalDiff` 展示冻结请求里的 `change.diff`，默认显示前 12 行。点击可用的路径会打开当前文件供核对，文件内容不会替换审批差异。`run_command`、`edit_file` 和 `write_file` 的执行依据是 `preparedExecution`。

需要全权（full access）的命令以冻结请求中的 `escalated` 为准。`ApprovalCard` 的一次允许和保存长期规则都需要二次确认，无法临时放行整个会话。断开连接时不能提交决定。带 `suggestedRules` 的请求可以选择 `acceptAlways`，引擎将规则写入对应层的 `escalate`。

### 发送消息

`ModelPicker` 和 `ApprovalPicker` 使用贴近输入框控件的 `Picker`。模型菜单按提供方分组，超过 8 个模型时可筛选，**管理模型** 打开 `models` 页。会话中的策略改动保留已有的规则，规则编辑入口打开 `permissions` 面板。

空闲时 Enter 和 ⌥Enter 都是 `turn/start`；运行中 Enter 是 `turn/steer`（插话），⌥Enter 是 `turn/start`（排队）；插话输给轮次结束时（`noActiveTurn`、`turnMismatch`）改发 `turn/start`。

输入法组合期间的 Enter 不发送，Shift+Enter 换行。草稿页先生成 UUID 并移交浏览器标签，再用一次 `thread/start` 提交 `firstMessage` 和审批策略，成功后打开会话。`titleFromMessage` 取第一条非空行，空白折叠，最多 60 字符，没有文字时用第一个附件的文件名。

## 滚动

时间线没有虚拟化，靠 `ItemView` 的 `memo` 和分页控量。`useStickToBottom` 负责贴底：离底部 80 像素（`NEAR_PX`）以内算贴底，往上滚后不再跟随并出现"回到最新"；监听用 `ResizeObserver` 和 `MutationObserver`，流式文字、展开的输出、异步加载的图都跟得上。滚动区用 `.scroll-centered`（`scrollbar-gutter: stable both-edges`），让列内容和输入框对齐。

## Markdown

回复由 `Streamdown` 解析，流式时先把没闭合的代码块、表格、强调补全；样式只来自 `.markdown` 里基于 token 的规则。代码块用 Shiki，`github-light` 和 `github-dark` 同时生成（`defaultColor: false`），跟随明暗，语言用时才加载，用 JavaScript 正则引擎，因为 CSP 不允许 WebAssembly。diff 由 transformer 给 `+`、`-` 开头的整行着色；脚注每条消息都从 1 编号，id 会重复，点击时在当前 `.markdown` 内滚动。

### Mermaid

`flowchart`、`graph`、`stateDiagram`、`sequenceDiagram`、`classDiagram`、`erDiagram`、`xychart-beta` 由 `beautiful-mermaid` 同步绘制，颜色是 CSS 变量，换配色不用重画；其他类型和它画失败的交给 `mermaid`，用时动态加载，`securityLevel: 'strict'`，主题变量从 token 解析成不透明的 `#rrggbb`，换配色或明暗时重画。流式中（`useIsCodeFenceIncomplete`）显示源码；都解析不了时保留源码并写原因。

`balanceDecisions` 处理判断节点：按标签宽度定边长，没换行的标签按词断行（中文用 `Intl.Segmenter`），取接近最小正方形、行数最少的方案。

图按自身尺寸绘制：`mermaid` 初始化时各类图都传同一份 `natural` 选项（`useMaxWidth: false`），`fontSize: 13`，宽图不会为了塞进列而把字缩小、窄图也不会被放大。图能原地缩放：`ctrl` 或 `meta` 按住滚轮，以及触控板双指捏合（Chromium 报成带 `ctrlKey` 的 `wheel`），都在滚动容器上以 `passive: false` 监听 `wheel`，`exp(-deltaY * unit * 0.002)` 求倍率，夹在 `least`（0.5）到 `most`（4）之间；没有修饰键的滚轮直接放行，页面照常滚动。`paint` 改的是 SVG 的 `width`、`height` 而不是 `transform`，线条按最终尺寸重画，容器的滚动条覆盖整张图；指针落在图上的相对位置先换算成比例（`fx`、`fy`），缩放后据此修正 `scrollLeft`、`scrollTop`，指着哪里就停在哪里。`Block` 的动作区有百分比胶囊 `ScaleReadout`，100% 时也在，因为它是发现图能缩放的入口；点一下回 100%，双击图面同样复位。倍率不是 1 时容器改成 `overflow-auto` 并以 `maxHeight: 70vh` 限高，超出部分横竖滚动，按住左键拖动平移（`setPointerCapture`）；1× 时不拦指针，图里的文字仍可选中。换工作区配色或明暗会换一张新 SVG，`useEffect` 先量出原始尺寸再按保留的倍率重画，量出零尺寸时直接跳过。

### 工作区文件链接

`workspacePath` 判断一段文字是不是工作区路径：相对路径或当前 checkout 根目录下的绝对路径，去掉开头的 `./` 和结尾的 `:行号`；不含 `/` 又没有扩展名的词不算。渲染历史消息时只识别路径。单击后文件面板才读取文件，无法读取时在面板显示提示；工作区可能在另一台机器或云 Sandbox，所以不提供「用本机默认应用打开」。

## 搜索

⌘K 从任何界面打开（`useSearchShortcut`）。输入停顿 250 ms 才发请求（`PAUSE_MS`），每组最多 20 条（`LIMIT`）。结果按会话、消息、任务、记忆分组，只列非空分组并标条数；点会话打开它，点消息打开并定位，点任务或记忆跳到列出它的页面（`focus` 与 `useFound`）。记忆页的搜索框用同一个 `search`，`workspaceId` 传当前标签页的范围。

## 能力页

技能按 agent 分组，每个技能是一张卡片（`grid-cols-[repeat(auto-fill,minmax(17.5rem,1fr))]`），只写该 agent 实际收到的东西：名字，和它据以判断要不要用的描述；`SKILL.md` 旁边的文件用上才读，留在菜单里打开。内置工具按 provider 分组：`ToolsSection` 只从 store 选存储列表本身（`serverList`），再用 `useMemo` 造组，免得每次同步都重算；MCP 服务器名与 provider 名相同，一个组就是一台服务器，参数说明收在展开项里。

## 设置页

`SettingsScreen` 按 `settingsTabs` 显示九个分区，依次是 `profiles`、`general`、`servers`、`environments`、`redaction`、`notifications`、`appearance`、`language`、`permissions`。模型和用量各有独立入口。

`domains/appearance.ts` 仍把默认主题记为 `dusk`，沿用已有偏好和 Dock 图标。界面名称为「专注」。主题通过 `data-theme` 切换，窗口配色和明暗独立生效。

### 用量

`UsageScreen` 通过 `useUsage` 并行请求四次 `usage/query`。四个请求使用同一日期范围，`groupBy` 分别为 `day`、`workspace`、`provider` 和 `model`。周期为近 7 天或近 30 天，包含今天，按本地日期计算 `offsetMinutes`。

总量为输入加输出。命中缓存和写入缓存的 token 都已计入输入。默认按工作区显示，还能切换到 API、模型或日期。每日记录按时间倒序，每页最多 7 天，同一周期的各页共用量程。

字段和错误码见 [用量协议](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/gateway/protocol.go)。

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
