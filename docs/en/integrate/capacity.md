# Capacity planning and concurrency limits

A delayed first token can mean either a scheduling backlog or a busy model connection. Identify the blocked resource before raising a limit.

Use the [scheduler diagrams and diagnostics](/engine/scheduling#diagnostics) to interpret queue counters and development-build policies.

## Locate each limit

These library defaults come from [host.New](https://github.com/ollupi/ollupi/blob/v0.35.57/host/host.go) and [model connections](https://github.com/ollupi/ollupi/blob/v0.35.57/pkg/llm/connection.go). Check the configuration your host supplies.

| Setting | Default | Scope |
|---|---:|---|
| `Slots` | 32 | Concurrent agent steps, including child threads and scheduled work |
| `UserSlots` | Same as `Slots` | Concurrent steps per user |
| `RunLimit` | 4 hours | From thread admission, including model and foreground tool waits. Restarts on readmission after approval |
| `calls` | 4 | Built-in client concurrency, subject to the configured model |
| `TaskSlots` | 100 | Shared foreground and background tools |
| `UserTaskSlots` | 100 | Tool slots per user |
| `TaskLimit` | 1 hour | Time for one background task |

## Trade-offs

**Models.** Users share a model connection by default. A custom `ClientFor` can choose clients per account. Reuse each instance for its quota. Fresh instances defeat shared limits. Multiple processes using one key can exceed its quota in aggregate. Also account for request and token limits per minute.

**Conversations.** After a successful handoff to the model or foreground tool queue, the thread releases its step slot but retains ownership. `UserSlots` caps executing steps. In the [v0.35.57 experiment](/runtime#limits), one user could fill the shared ownership window. The [main branch policy](/engine/scheduling) also apportions ownership by user and rotates users on a contested model connection.

**Tools.** Moving a call into the background lets the turn continue. The two modes share one tool pool.

## Read scheduler samples

`agents, tasks := h.SchedulerStats()` samples the conversation and tool schedulers. `Ready` counts work in the in-memory ready queue, `Owned` counts admitted work and `Active` counts occupied execution slots. A thread awaiting a model permit is already in `Owned`. The counters are sampled independently and cannot be summed into a total.

For rising `agents.WaitingModel`, check permits and provider quotas. For `tasks.WaitingTool`, inspect foreground calls and ready background tasks. Retries can extend permit occupancy. See [request timing](/integrate/operations#model-time).

## Diagnose a bottleneck

| Observation | Check |
|---|---|
| More runnable conversations than slots | Group non-null `threads.runnable_since` by user. Running conversations are included, so the oldest timestamp alone cannot measure queue time |
| Delays concentrated in one account | Compare occupancy, permits and wait to first model request across users |
| Slower model calls | Compare elapsed `Chat` time with provider latency, throttling and token volume |
| Background backlog | Inspect job limits, command latency and sandbox resources |
| Throughput plateaus | Measure writer, reader pool, history size and model queues. Each shard has a single writer and separate readers |

## Measure before choosing values

Start with real model quotas, [try the five-user lab](/app/experiment) and increase concurrency under representative workloads. Track median and tail waits for both user classes, failures, throughput and peak memory. The v0.35.19 capacity run set slots and simulated provider concurrency to 4,096 for 4,096 sessions. Production sizing needs its own workload.

[Benchmarks](/benchmarks/) · [Operations](/integrate/operations) · [Deployment](/integrate/deploy)
