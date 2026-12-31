# Browser architecture and lifecycle {#built-in-browser}

The built-in browser is a Chromium tab inside the app, to the right of the conversation, shared by the agent and the user. The agent can open pages, read them, click, paste and upload files; the user sees what it is doing and can take over at any time, for example to sign in to a site the agent cannot get into.

The browser belongs to the desktop app, not the Ollupi or Sandbox process. The renderer declares this Mac and the `browser_*` tool catalog during gateway initialization. The main process owns every `WebContentsView`; Playwright reads and acts on the same tab the user sees through an in-process CDP proxy, without opening a debugging port.

## Tab ownership

`AgentBrowser` keeps a `Strip` per conversation with the tabs and active view. New HTTP or HTTPS windows become tabs in that strip. Child conversations have separate strips. The first draft message transfers the draft tabs to the new thread ID. Desktop owns the tabs in memory, so restarting the backend preserves them while quitting Desktop closes them.

## View placement

The renderer measures the native view rectangle each frame and reports changes through `desktop.browser.place`. Only one active view is visible. Hidden views continue running at 0 × 0. Dragging a divider, opening a dialog or showing a suggestion list hides the native view until the panel is ready again.

See [browser tools and automation](/desktop/browser-tools) for device requests, site approval, snapshots and Playwright.

## Address bar

`typedPage` recognizes addresses and sends other input to Google Search. Local addresses default to HTTP and other hosts to HTTPS. History and bookmarks provide up to eight suggestions ranked by prefix, visits, recency and bookmark status.

## Device permissions

A visible tab can show a `PermissionNotice`. The request expires after 60 seconds. Some decisions such as notifications are stored per site in `browser-permissions.json`. Access to location, media and attached devices requires a fresh decision. Unsupported permissions are denied.

## Sign-in partition

All tabs share `persist:browser`, a persistent partition separate from the app session and Chrome. The page runs with sandboxing and context isolation enabled and Node integration disabled. Downloads prompt for a destination.

## History and bookmarks

`history.json` keeps up to 5,000 URLs with titles, visit counts and last visit times. Reloads do not count. Writes are batched and flushed on exit. `bookmarks.json` stores local bookmarks. Chrome bookmarks are read-only and limited to HTTP and HTTPS URLs.

## Known limits

Only a visible tab can ask for a new permission. Background tabs have no visible area. The automation transport stays inside the application.

## Source locations

Trace the selected `Strip` in `AgentBrowser`, the bounds in `BrowserPanel`, and the in-process transport in `TabsOverCDP`.
