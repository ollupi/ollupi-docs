# 浏览器工具与自动化

用户与 agent 操作[同一个标签页](/zh/desktop/browser)。从一次调用出发，依次检查设备请求、网站权限和页面快照。

## 工具调用的路径

```mermaid
sequenceDiagram
  participant O as Ollupi
  participant R as Renderer device domain
  participant B as AgentBrowser
  O-->>R: item/changed 或 clientTool/list
  R->>B: IPC describe(thread, action, args)
  B-->>R: host, text
  R->>O: clientTool/describe
  O-->>R: item/changed(stage=call)
  R->>B: IPC act(thread, action, args, match)
  B-->>R: text / files / refusal
  R->>O: clientTool/result
```

Ollupi 把工具调用作为 device wait 记在调用条目上，不对 Desktop 发同步回调。在线时 Renderer 从 `item/changed` 看到；重连后用 `clientTool/list` 补回。需要按站点审批的动作先用 `clientTool/describe` 提交 host 和说明，执行时主进程再次核对 tab 仍在同一 host。结果用 `clientTool/result` 返回；连接断开时结果在内存里保留并在下一条连接发送，但动作不会重复执行。应用在动作中退出时，本地标记会让下一次连接报告“是否执行未知”，而不是冒险再做一次。

## 工具

工具名是 `browser_<action>`，提供方 `browser`，所以 MCP 服务器不能用这个名字。所有工具都标 `Serial: true`：同一会话的调用共用一个活动标签页，不能并行。

| 工具 | 参数 | 只读 | 开放世界 | 描述 host |
|---|---|---|---|---|
| `browser_navigate` | `url` | 是 | 是 | 是 |
| `browser_open` | `url` | 是 | 是 | 是 |
| `browser_tabs` | `select` | 是 | 否 | 否 |
| `browser_screenshot` | `full` | 是 | 否 | 否 |
| `browser_snapshot` | `page` | 是 | 否 | 否 |
| `browser_click` | `ref`、`snapshot` | 否 | 是 | 是 |
| `browser_type` | `ref`、`text`、`submit`、`snapshot` | 否 | 是 | 是 |
| `browser_paste` | `text`、`html`、`ref`、`snapshot` | 否 | 是 | 是 |
| `browser_press_key` | `key`、`snapshot` | 否 | 是 | 是 |
| `browser_scroll` | `direction`、`snapshot` | 是 | 否 | 否 |
| `browser_upload` | `files`、`ref`、`snapshot` | 否 | 是 | 是 |
| `browser_back` | `snapshot` | 是 | 是 | 是 |

`snapshot` 是共享参数：动作之后默认把页面读回来，`snapshot: false` 就不要，连续几次编辑只在最后读一次；粘贴默认不读回。`navigate` 在活动标签页打开，`open` 另开一个并留在新页，`tabs` 列出标签页并指定以后在哪一个里操作；`screenshot` 把页面截成 PNG 存到临时目录，回答路径和尺寸；`upload` 按路径把本机文件放进 file input。

### 粘贴

`browser_paste` 让 agent 往富文本编辑器里放东西：帖子框、评论框这样的编辑器不收逐字输入，只认粘贴事件。`text` 原样放进光标处，`html` 把同一段文字作为标记一起带上，编辑器会保留标题、粗体、列表和链接；`ref` 指定字段，不写就是当前聚焦的字段。它不提交任何东西。

实现是先在该元素上派发带 `text/plain`（和 `text/html`）的 `ClipboardEvent('paste')`，让页面自己的粘贴处理拿走它；2 秒内字段没变化，就把光标放到末尾用 `keyboard.insertText` 插入，这只适用于不处理粘贴事件的输入框；仍没变化就返回 `Refusal`（`the field did not take the text; click it first, or name its ref in the snapshot`）。默认不读回，回答是 `Pasted N characters in M block(s) into … The page was not read back; browser_snapshot reads it.`，节数按非空行算。agent 因此能读工作区里的文件、直接把内容粘进页面（`desktop@532d208`）；它不能驱动 Mac 的剪贴板——`paste` 只在页面里造一个粘贴事件。

### 按网站审批

带「描述 host」的工具在执行前或审批前调用 `/describe`，得到动作的文字描述和标签页的 host。host 是权限内容的匹配值，规则和审批都按网站走；引擎在已批准的调用执行前再算一遍，标签页换了站点就重新询问。`navigate`、`open` 的 host 取目标地址，其余取当前页面，描述如 `Click button "Sign in" on example.com`。

`click`、`type`、`paste` 的元素名取自这个标签页最新的那份快照，不临时重拍，因为拍一次会给整帧重编 ref，审批完 agent 手里的 ref 就失效了。ref 不在最新快照里，或 `back` 没有更早的页面，直接拒绝。

审批策略由工具注解决定（[权限](/zh/engine/permissions)）：

| 策略 | 需要审批的工具 |
|---|---|
| 严格（`untrusted`） | 非只读或开放世界：`navigate`、`open`、`click`、`type`、`paste`、`press_key`、`upload`、`back` |
| 适中（`on-request`） | 非只读：`click`、`type`、`paste`、`press_key`、`upload` |
| 宽松（`never`） | 无 |

这张表是没有规则时的结果，allow、ask、deny 规则可以改变它。

### 动作的实现

- `navigate`：`normalize` 后 `loadURL`，没有标签页时新建；加载失败不算错，页面显示错误页。
- `screenshot`：Playwright 在内存中生成 PNG，Desktop 把它作为 `clientTool/result.files` 返回；Ollupi 再保存到会话环境为 `browser` provider 保留的目录，并把实际路径追加到工具结果，不会在 Desktop 本机临时目录留下路径。
- `click`：`page.getByRef(ref).click()`，先滚进视野，等它可见、可用、位置稳定、没被挡住，再发 CDP 鼠标事件。
- `type`：输入框用 `fill`；contenteditable 不能 `fill`（会折掉换行、也清不空），先 `ControlOrMeta+A` 再 `Delete`，最后 `insertText`。`submit` 时补一个 `Enter`。
- `press_key`：`page.keyboard.press`，键名按 Playwright（`Enter`、`PageDown`），可组合（`Control+A`）。
- `scroll`：鼠标移到页面中央，滚轮滚一屏的 80%；页面里自己滚的列表也会滚。
- `back`：`page.goBack`，只等到提交，加载交给之后的读取。

`click`、`type`、`paste`、`upload` 先用 `count()` 确认 ref 还指向页面上的元素，不在就立即拒绝（`no element eN on the page now; take a new snapshot`），不先查会等满 Playwright 的 10 秒超时。动作出错时，Playwright 的错误信息加调用日志的前 12 行作为 `Refusal` 返回。

**不在屏幕上的标签页。** 会话不在屏幕上时标签页尺寸是 0、不跑动画帧，Playwright 判断元素是否稳定要等动画帧，于是一直等下去。每个动作期间 `Pages.act` 用 CDP 打开焦点模拟（`Emulation.setFocusEmulationEnabled`），并按面板上次显示的尺寸设置 `Emulation.setDeviceMetricsOverride`（没显示过用 1280×800），动作结束后两者都清掉。

`call` 开始时发 `used` 事件，渲染进程收到后打开这个会话的浏览器面板（`showBrowser`），让用户看到 agent 在做什么。

## Snapshot 格式

每个动作都以页面文本作答，`snapshot` 不做动作直接读。读之前先等页面的 `load`，最多 15 秒（`LOAD_TIMEOUT`），超时按已经加载出来的内容读；刚被链接打开、还没有地址的新标签页，先等它停止加载。

快照是 Playwright 的 `page.ariaSnapshot({ mode: 'ai' })`：按无障碍树写成 YAML，能操作的元素带 `[ref=eN]`，iframe 展开在 `iframe` 节点下，里面的 ref 带帧前缀（`f1e2`），跨站的 iframe 和 Shadow DOM 里的元素都在内。返回的文本是标题、地址和快照：

```
E2E
http://example.com:8765/

- generic [active] [ref=e1]:
  - heading "Hello" [level=1] [ref=e2]
  - iframe [ref=e9]:
    - button "frame button" [ref=f1e2]
```

页面为空时写 `(the page shows nothing)`。超过 40000 字符（`SNAPSHOT_PAGE`，约 1 万 token）时按行切成几页，结尾写 `[page 1 of 6 of this snapshot; snapshot with page 2 reads on]`；`browser_snapshot` 带 `page` 时从最新的那份快照里取那一页，ref 到下一次拍快照前都有效。已经在 DOM 里的内容都在各页里，`scroll` 用于滚到才加载的内容。

## Playwright 怎么连到标签页

Electron 给每个页面一个 CDP 通道（`webContents.debugger`），Playwright 连的却是整个浏览器，`TabsOverCDP` 在两者之间：连接时的四个浏览器级命令直接作答（`Browser.getVersion`、`Target.setAutoAttach` 随即把已有标签页报成 `Target.attachedToTarget`、`Target.getTargetInfo`、`Browser.setDownloadBehavior`），其余拒绝；标签页会话的命令转给那个标签页的 debugger，跨站 iframe 是 Chromium 另开的子会话，按 `attachedToTarget` 记下归属；debugger 断开时向 Playwright 报 `Target.detachedFromTarget`。`chromium.connectOverCDP(transport)` 不走 socket，连接带 `noDefaults`。

不开 `--remote-debugging-port`：调试端口没有认证，本机任何程序都能接管所有标签页和登录状态。Playwright 在第一次动作时才加载，标签页也在那时接入，一次一个，用户没在用的页面从不被自动化。子会话的 `Target.setAutoAttach` 用 `waitForDebuggerOnStart: false`：接入之后才出现的跨站 iframe 若暂停等调试器，恢复命令经 Electron 的 debugger 发不过去，整个页面停在加载中。
