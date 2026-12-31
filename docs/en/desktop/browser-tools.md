# Browser tools and automation

The agent acts on [the same tab as the user](/desktop/browser). Trace the device request, approval and snapshot for a single call.

## Device call sequence

Ollupi stores each browser call as a durable device wait. Desktop receives it from `item/changed` or `clientTool/list`, sends `clientTool/describe` so permissions can be judged by host, calls the main process over IPC, and sends `clientTool/result`. Calls survive a reconnect and expire on the server; a call interrupted by app termination is not blindly repeated.

The main process checks the host again before acting. A completed result can wait in memory for a new connection. Sending the result again does not repeat the action.

## Tools

`browser` is reserved for the device provider. Calls are serial within a conversation because they share an active tab.

| Tool | Arguments | Read-only | Open world | Describe host |
|---|---|---|---|---|
| `browser_navigate` | `url` | Yes | Yes | Yes |
| `browser_open` | `url` | Yes | Yes | Yes |
| `browser_tabs` | `select` | Yes | No | No |
| `browser_screenshot` | `full` | Yes | No | No |
| `browser_snapshot` | `page` | Yes | No | No |
| `browser_click` | `ref`, `snapshot` | No | Yes | Yes |
| `browser_type` | `ref`, `text`, `submit`, `snapshot` | No | Yes | Yes |
| `browser_paste` | `text`, `html`, `ref`, `snapshot` | No | Yes | Yes |
| `browser_press_key` | `key`, `snapshot` | No | Yes | Yes |
| `browser_scroll` | `direction`, `snapshot` | Yes | No | No |
| `browser_upload` | `files`, `ref`, `snapshot` | No | Yes | Yes |
| `browser_back` | `snapshot` | Yes | Yes | Yes |

Most actions return a snapshot unless `snapshot: false` is set. Paste skips it by default. Navigate uses the active tab, open creates one, and tabs selects one. Screenshots return a temporary PNG path and dimensions. Upload targets a file input.

### Paste

Send plain text and optional HTML to the focused field or the supplied reference. Desktop dispatches a paste event in the page. After two seconds without a change it tries text insertion, then reports refusal if the field still did not change. It neither submits the form nor drives the system clipboard.

### Site approval

Navigate and open describe the destination host. Other actions use the current page. References come from the latest snapshot. A changed site requires another check. Missing references and back navigation without history are refused. See [permissions](/engine/permissions).

### Actions

Playwright acts on the selected tab. Use one snapshot after a sequence of edits to check the result. Hidden tabs may require emulated focus and a size override.

## Snapshot format

Wait up to 15 seconds for load, then inspect the available accessibility tree. `page.ariaSnapshot({ mode: 'ai' })` returns YAML with references such as `e2` and frame-qualified `f1e2`. A snapshot includes the title and URL. The latest snapshot is paginated at line boundaries around 40,000 characters. Request another page with `browser_snapshot`. A fresh snapshot replaces old references. Scroll to load additional content.

## How Playwright reaches tabs

`TabsOverCDP` bridges Playwright to Electron’s per-tab `webContents.debugger`. It tracks child sessions for cross-site frames and reports detached targets. Playwright loads on the first action. The in-process transport uses no remote debugging port.
