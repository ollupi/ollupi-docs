# 浏览器架构与生命周期 {#内置浏览器}

内置浏览器是应用自带的 Chromium 标签页，放在会话右侧，agent 和用户共用：agent 能打开网页、读内容、点击、粘贴、上传文件，用户看得到它在做什么，也能随时接手，比如登录一个 agent 进不去的站点。

浏览器属于 Desktop 设备，不属于 Ollupi 或 Sandbox。Renderer 在网关 `initialize` 时声明这台 Mac 的 device id 与 `browser_*` 工具；主进程拥有全部 `WebContentsView`，agent 的动作由主进程里的 Playwright 读页面、执行，经进程内的 CDP 代理连到标签页，不开调试端口。agent 看的就是用户看的同一个页面，远端 Ollupi 也不会接触窗口。

## 标签页归属

每个会话有一组标签页，由主进程的 `AgentBrowser` 按会话 ID 保管；`Strip` 记着会话、标签页数组和当前活动的那一个。

```ts
interface Strip {
  thread: string
  tabs: WebContentsView[]
  active: WebContentsView | undefined
}
```

所有动作都作用于 `strip.active`，换标签页改的就是它；页面要 `window.open` 时拒绝新窗口，在同一会话里 `newTab`，只开 http 和 https，并把新标签设为 `active`；关闭当前标签页时下一个顶上，没有下一个就取最后一个。子 agent 的工具调用带它自己的会话 ID，所以它有自己的标签页。

**草稿的标签页。** 草稿页的会话还不存在，标签页挂在固定 ID `draft` 下；发出第一条消息时 `startThread` 在第一轮开始前调用 `handOver('draft', threadId)`，标签页移到这个会话。

**显示。** 同一时间最多一个标签页可见。`shown` 记录当前显示哪个会话、在哪块区域；`layAll` 把这个会话的 `active` 设为可见并放到指定位置，其余隐藏并给 0×0 的边界——只隐藏而不改尺寸的视图会继续在旧位置画。隐藏的标签页继续运行；面板跟着各自的会话切换，见[侧边面板](/zh/desktop/side-panels)。

标签页只活在主进程内存里，随 Desktop 进程存在，不跨应用重启；Ollupi 后端重启不影响它们。

## 视图的放置

网页不是 DOM 的一部分，是主进程盖在窗口上的原生视图。`BrowserPanel` 把内容区的矩形上报给主进程：

```ts
void desktop.browser.place(thread, { x: r.left, y: r.top, width: r.width, height: r.height })
```

矩形每帧读一次，变了才重新上报：窗口变窄、旁边的列换了份额时区域会移动，而移动不触发 `ResizeObserver`，留在原处的页面会画到面板外面。区域没有面积时上报 `undefined`，页面不显示。还没打开页面、拖动面板边缘、收藏/历史/地址补全列表打开、有对话框压在窗口上（`useDialogOpen`）时也不上报，页面随之隐藏。

<span id="工具调用的路径"></span><span id="工具"></span><span id="粘贴"></span><span id="按网站审批"></span><span id="动作的实现"></span><span id="snapshot-格式"></span><span id="playwright-怎么连到标签页"></span>

设备请求、网站审批、快照格式和 Playwright 连接见[浏览器工具与自动化](/zh/desktop/browser-tools)。

## 地址栏

新标签页、以及没有标签页时打开的浏览器，都从 `START_PAGE`（`https://www.google.com/`）开始。地址栏输入交给主进程的 `typedPage`：像地址就当地址开（有协议，或没有空格且 host 是 localhost、IP、带端口、带字母顶级域的名字），否则拼成 `https://www.google.com/search?q=…`；`normalize` 为 `localhost`、IP、`[::1]` 补 `http://`，其余补 `https://`，只开 http 和 https——主进程能加载页面自己不能加载的东西（如 `file:`），所以不管谁发起都不放行。

地址栏右侧依次是回退、前进、刷新、收藏星标，以及收藏和历史两个列表（`listing`）。历史按最近访问列出，可筛选，能删单条（`removeVisit`）或清空（`clearHistory`）；收藏先列用户自己的，再按 Chrome 个人资料分组。输入时最多补 8 条（`LIMIT`），来源是历史和收藏：地址或标题要包含输入的每个词，地址以输入开头的排最前，其次每个词都是某个词的开头；同层按 `visits × 时效系数 + (已收藏 ? 1 : 0)` 排，再按最近访问（4 天内 1，14 天内 0.7，31 天内 0.5，90 天内 0.3，更久 0.1）。第一条在最前层时补进输入框、补上的部分选中，下一次按键替换它；删除字符时不补。方向键选择，回车打开，Esc 先收列表再放弃输入。

## 设备权限

页面要用的东西分三类（`asking()`）：每站点问一次并记住的，是 `clipboard-read`、`clipboard-sanitized-write`、`notifications`、`fullscreen`、`pointerLock`、`mediaKeySystem`；每次都问、会碰到 Mac 自己东西的，是 `geolocation`、`media`、`display-capture`、`midi`、`midiSysex`、`hid`、`serial`、`usb`、`idle-detection`、`openExternal`、`speaker-selection`；其余不问，直接拒绝。答案存在 `browser-permissions.json`，形如 `{ "example.com": { "notifications": true } }`，按站点分、串行写入。

问题画在面板顶部一条 `PermissionNotice`（`role="alertdialog"`）：「`example.com` 想使用通知。」第二行说明这次是否记住，按钮是「拒绝」和「允许」，页面等着答案。60 秒（`ASK_TIMEOUT`）没人回答就算拒绝，问题撤掉（`permissionClosed`）。只有面板正在显示的标签页能问，因为问题只能画在一处；记住的答案在别处也生效。

## 登录分区

所有标签页共用一个分区 `persist:browser`，和应用自身的 session 分开并持久化，登录状态在 `~/Library/Application Support/Ollupi/Partitions/browser`，不和 Chrome 共用。配置在第一次创建标签页时做一次：

| 配置 | 值 | 原因 |
|---|---|---|
| User-Agent | Chromium 默认值去掉 `Electron/...` 和应用名 | Google 登录这类站点拒绝标着嵌入式浏览器的 UA |
| 下载 | 问存到哪里 | `will-download` 弹保存对话框，默认在「下载」；结束后面板顶部一条 `DownloadNotice` 报路径，可在 Finder 里显示 |
| `webPreferences` | `sandbox`、`contextIsolation` 开，`nodeIntegration` 关 | |

## 历史与收藏

`History` 记下每个标签页打开过的网页，用户和 agent 打开的都算，文件是 `~/Library/Application Support/Ollupi/history.json`。一次访问是标签页到达另一个地址（`did-navigate` 和主框架的 `did-navigate-in-page`），刷新不算；每个网页一条 `url`、`title`、`visits`、`last`，最多 5000 条（`LIMIT`），超过时删掉最久没访问的。改动 1 秒后批量写入（`SAVE_DELAY`），退出时 `flush`；写文件经 `.tmp` 再改名，读不了时抛错而不是当成空，否则下一次保存会覆盖原内容（`readKept`）。设置 → 通用能看到网页数并清除。

`bookmarks.json` 存用户自己的收藏，加入时放到最前，已存在的移到最前并更新标题。Chrome 的收藏只读：从 `Local State` 的 `profile.info_cache` 得到个人资料和显示名，再读每个资料的 `Bookmarks`，只留 http 和 https 并记下文件夹路径；读不到就返回空。

## 边界与已知问题

- 标签页不跨应用重启，窗口关掉就没了；草稿的标签页在会话建好后移交。
- 同一时间只有一个会话的浏览器可见，其他会话的标签页还在跑，但尺寸是 0，动作要靠焦点模拟和尺寸覆盖才动得起来。
- 只有当前显示的标签页能弹权限问题，后台标签页的请求直接被拒。
- 调试端口全程不开，标签页只经进程内的 CDP 代理被 Playwright 操作。

## 代码位置

| 位置 | 职责 |
|---|---|
| ollupi-desktop `apps/desktop/src/shared/browserTools.ts` | Desktop 声明给 Ollupi 的工具目录、schema 与注解 |
| ollupi-desktop `apps/desktop/src/renderer/src/domains/device.ts` | device wait、`clientTool/describe` 与 `clientTool/result` |
| ollupi-desktop `apps/desktop/src/main/browser/browser.ts` | `AgentBrowser`：标签页、动作、粘贴、快照、权限、分区 |
| ollupi-desktop `apps/desktop/src/main/browser/playwright.ts`、`cdp.ts` | `Pages` 加载连接 Playwright、动作期间唤醒；`TabsOverCDP` 把标签页拼成 CDP 浏览器 |
| ollupi-desktop `apps/desktop/src/main/ipc.ts`、`preload/index.ts` | Renderer 到主进程的 describe / act IPC |
| ollupi-desktop `apps/desktop/src/main/browser/address.ts` | `START_PAGE`、`normalize`、`typedPage` |
| ollupi-desktop `apps/desktop/src/main/browser/permissions.ts` | 三类问法与记住的答案 |
| ollupi-desktop `apps/desktop/src/main/browser/history.ts`、`bookmarks.ts`、`suggest.ts`、`file.ts` | 历史、收藏、地址栏补全、JSON 文件的安全读写 |
| ollupi-desktop `apps/desktop/src/renderer/src/views/conversation/BrowserPanel.tsx` | 面板、标签栏、地址栏、权限与下载提示 |
