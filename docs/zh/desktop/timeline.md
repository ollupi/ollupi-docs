# 对话时间线与消息渲染

从[渲染进程](/zh/desktop/renderer)收到网关事件开始，沿着一条消息检查事件归并、分页和界面更新。

## 时间线

`Timeline` 是客户端手里的一份会话副本（`thread`、`turns`、`items`、`hasMore`）。每个函数返回新对象，未变的部分保持引用，所以任何状态容器都能放，`memo` 也能生效。

断线后保留已读时间线，重连后重新读取可能过期的页。`domains/conversation.ts` 的 `submit` 只在连接关闭或请求超时后尝试恢复一次，要求仍为同一后端且协议摘要一致。首条消息使用会话 UUID，后续消息和插话带独立请求键。[断线恢复](/zh/journal/submission)。附件内存缓存预算为 64 MiB，见 `domains/attachments.ts`。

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

### 从时间线到屏幕

`groupByTurn` 把条目挂到各自的轮次下（排队中的轮次用 `queuedTurns` 取）。`groupReads` 把相邻两个以上的 `read_file`、`glob`、`grep` 合成一行，等审批的调用不合并。`ItemView` 按 `item.type` 分派并 `memo` 包住。`callOf` 分 `command`、`file`、`read`、`glob`、`grep`、`plan`、`question`、`subagent`、`tool`，`views` 按种类穷举。

`run_command`、`edit_file`、`write_file` 读的是 `preparedExecution`（审批前冻结的内容），那才是实际执行的。每轮结果由 `TurnOutcome` 画：失败红字，停止灰字，完成时一行写模型、耗时和用量。

`turnStatus` 只读取当前轮次。小狼跳到对话里玩球，工具切换时更新球心图标和旁边的步骤说明。过程默认折叠，点击小狼才展开。审批和提问在折叠区域外显示。等待用户操作或本轮结束时，小狼回到输入框。并行调用中，最近开始且仍在执行的调用决定球心图标。命令按 `preparedExecution.program` 的文件名识别。球与小狼共用投影和轮廓渲染，球面旋转时图标保持正向。

### 审批和提问

`requests` 域按条目 ID 存待处理请求，每项持有 JSON-RPC 请求的 `resolve`；工具调用的行用 `usePendingRequest(item.id)` 找到它，卡片画在行下面，`item/changed` 带来的条目不再等审批或回答时把它移除。子 agent 的请求画在父会话的 `Agent` 调用下面，子 agent 的会话只读。

需要全权（full access）的调用是危险级别（`fullAccess` 取自冻结执行里的 `escalated`）：不提供临时的“本次会话允许”，一次性主按钮是“允许完全访问”，回车也不会替人确认这一下。若请求带 `suggestedRules`，展开细节还能选 `acceptAlways`；引擎会把这些规则写进工作区或父会话的 `escalate` 层。

### 发送消息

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
