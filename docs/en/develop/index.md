# Developer guide

To manage Ollupi from your own Go process, start with the embedded engine. To change the Mac app, first identify the process that owns the behavior. If you only need a server for your devices, [deploy a standalone gateway](/integrate/).

## Run the engine in a Go service

1. Follow the [minimal host example](/integrate/embed) to prepare the data directory and execution provider. Enable SQLite FTS5. Start with `server.New` for the standard gateway.
2. Check that `/healthz` returns 200, sign in with a client, ask for a reply and read a known file. This tests gateway availability, model access and the execution environment separately.
3. To supply model clients, tools or sandboxes, see [extension points](/integrate/extend). Look up concurrency, timeouts and connection options in the [Go configuration reference](/integrate/config). Services launched from the command line use [ollupi serve options](/operate/serve).
4. For custom routing and failover, test a change of shard holder with the [multi-process Go example](/integrate/shard-example).

## Change the Mac app

Start with [desktop architecture](/desktop/architecture). Check whether the issue occurs in local mode, remote mode or both.

| Behavior to trace | Where to look |
|---|---|
| Services starting and stopping with the app | [Local runtime](/desktop/sidecar) |
| Messages traveling from the gateway to the window | Follow events through the [main process](/desktop/main-process) and [renderer](/desktop/renderer) to the [timeline](/desktop/timeline). |
| Restoring settings after a restart | [Configuration storage](/desktop/config) |
| Displaying files, terminals or web pages | [Side panels](/desktop/side-panels) and the [built-in browser](/desktop/browser) |
| Authorizing and performing page actions | [Browser tools and automation](/desktop/browser-tools) |

Once the gateway has received the message, trace server behavior from [turn execution](/engine/execution) to [event delivery](/engine/event-flow).
