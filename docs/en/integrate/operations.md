# Monitor and troubleshoot a running server

| Symptom | First check |
|---|---|
| The local `/healthz` check fails | Process, listening port and [execution provider](/operate/providers) |
| Local health passes but the phone cannot connect | [LAN address and certificate](/operate/access) or [Tunnel and Access checks](/operate/cloudflare-tunnel#verify) |
| Replies work but files cannot be read | Runner URL and token, workspace and mount permissions |
| Messages arrive but a turn takes a long time to start | Look for a pending approval, then check [capacity limits](/integrate/capacity) |

## Logs and metrics

The default `slog` logger records model request failures, catalog reload errors and stale-upload cleanup failures. Returned errors may include provider text or response excerpts. Check logs and errors for conversation content before sharing. An HTTP 429 alone cannot tell you the number of retries. Check attempts, account balance and request, token and concurrency limits.

The store feed delivers committed changes serially. Keep callbacks short. A slow callback delays subsequent events and can delay the writer waiting for delivery.

### Queue time and request time {#model-time}

`agents, tasks := h.SchedulerStats()` samples the two schedulers independently. Model requests waiting for permits appear in `agents.WaitingModel`. Active calls appear in `agents.RunningModel`. `tasks.WaitingTool` combines pending foreground calls and ready background tasks. These counts cannot tell you one request's queue time.

For the built-in OpenAI-compatible client, pass a context with [request metrics](https://github.com/ollupi/ollupi/blob/v0.35.57/pkg/llm/metrics.go) to `h.Run`. The host supplies a buffered `chan llm.RequestMetrics` named `samples`. Callbacks may run concurrently.

```go
ctx = llm.WithRequestMetrics(ctx, func(m llm.RequestMetrics) {
    if m.Outcome == "started" {
        return
    }
    select {
    case samples <- m:
    default: // Drop this sample if the consumer falls behind.
    }
})
```

The sample keeps completion events. Inspect `DurationMS`, `FirstChunkMS`, `Attempts` and `Outcome`. Zero in `Attempts` means no HTTP response. To correlate starts and finishes, keep both events and match their `ID`. Timing starts after permit acquisition and request assembly, and includes SDK retries. This observer does not cover the native Anthropic and Gemini clients.

Timing `Chat` omits the scheduler's preceding wait. A [client wrapper](/integrate/extend) can introduce a second wait. To measure submission to first request, record both the submission and the arrival at the model server.

SQLite lists runnable candidates. It cannot show in-memory admissions, resumptions or the next actual dispatch. See the [read-only queries](/zh/integrate/operations#只读查询) and [capacity counters](/integrate/capacity).

## After a restart

Check the last tool result before repeating a write. A lost response can leave an operation with an unknown outcome. If a profile or project disappeared, confirm the mounted home directory and [restore procedure](/operate/backup).

[Detailed log, query and error reference in Chinese](/zh/integrate/operations)
