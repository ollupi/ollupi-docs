# User isolation and resource ownership

Multiple users share a shard. A connection establishes identity and each operation checks ownership. [Scheduling limits](/engine/scheduling#user-limits) control resource consumption. For placement and takeover see [shard routing and leases](/engine/sharding).

## Token authentication {#authentication}

Login happens upstream. `auth.TokenOf` checks the Bearer header, then the WebSocket subprotocol. Avoid tokens in URLs. The gateway checks allowed hosts and origins before authentication. `gateway.NewServer` requires `Options.Authenticate`. For standard profile tokens, use `server.New` as described in [host configuration](/integrate/config). A temporary failure returns 503, with `Retry-After` at the gateway. See the [gateway protocol](https://github.com/ollupi/ollupi/blob/v0.35.49/gateway/protocol.go).

## User isolation {#ownership}

### Data ownership

Workspaces, threads, environments, MCP servers, memories, todos, usage and tasks carry a user ID. Settings and memory state are keyed by user. Turns, items, responses and schedules inherit ownership through the thread. Usage can survive thread deletion. See [persistence](/engine/persistence).

### Entry checks

The app returns `store.ErrNotFound` for another user’s data. Thread mutations check ownership first. Workspace, environment, list, search and settings reads include the caller’s user ID. Scheduled turns use the owner of their thread. Tool output is scoped to the current thread view.

### Connections and events

After initialization, `Feed.Subscribe` sends each user only their own events. By default a fifth connection replaces the oldest of four with code 4000. The maximum age is randomized over the final quarter of 20 hours. The hub pings every 30 seconds with a 15-second pong window and distinguishes a silent peer from a reader delayed by rate limits or a full inbox. See [reconnection](/journal/submission).

On the first connection in a process, admission precedes `EnsureUser`. It prepares the user, settings and first environment. The sandbox is created on first use.

## Per-user resources {#resources}

The [deployment catalog](/operate/storage) supplies providers, credentials, capabilities and default clients. Users select `settings.model` and `settings.learnModel` from that catalog. By default the provider/model client and its concurrency limit are shared. `host.Config.ClientFor(user, connection)` can supply a dedicated client. Reuse it for the same pair to preserve limits. A lookup error fails the affected call.

A [sandbox](/engine/sandbox) belongs to a user and environment. Files, commands and local MCP processes use the environment’s Box. MCP server definitions are stored per user in `mcp_servers` and changes take effect on the next tool lookup. See [skills and MCP](/engine/skills-mcp).
