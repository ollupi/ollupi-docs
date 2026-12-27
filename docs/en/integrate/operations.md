# Monitor and troubleshoot a running server

| Symptom | First check |
|---|---|
| The local `/healthz` check fails | Process, listening port and [execution provider](/operate/providers) |
| Local health passes but the phone cannot connect | [LAN address and certificate](/operate/access) or [Tunnel and Access checks](/operate/cloudflare-tunnel#verify) |
| Replies work but files cannot be read | Runner URL and token, workspace and mount permissions |
| Messages arrive but a turn takes a long time to start | Look for a pending approval, then check [capacity limits](/integrate/capacity) |

## Logs and metrics

The engine has no metrics endpoint and intentionally sparse logs, but it is not log-free: catalog reload failures and stale-upload cleanup failures use the process's default `slog` logger. Hosts must also record returned errors. The store feed is dispatched from its own serial goroutine after commit; callbacks must be fast because one slow callback delays later events, but they do not execute on the transaction's goroutine. Wrap `host.Config.Dial` (and `ClientFor` when used) to time model calls.

## After a restart

Check the last tool result before repeating a write. A lost response can leave an operation with an unknown outcome. If a profile or project disappeared, confirm the mounted home directory and [restore procedure](/operate/backup).

[Detailed log, query and error reference in Chinese](/zh/integrate/operations)
