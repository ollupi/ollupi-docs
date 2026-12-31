# Execution model

A conversation can last days while occupying execution slots only when it can advance. To diagnose a slow first response, distinguish admission, model connections, tool execution and human decisions.

[Scheduling and isolation](/engine/scheduling) tracks resources within a turn. [Event delivery](/engine/event-flow#turn) traces notifications. [Plans and subagents](/engine/delegation) explains how child results rejoin the parent turn.

## Two schedulers

The conversation scheduler handles ordinary turns, subagents and scheduled messages. The tool scheduler handles foreground and background calls. Both subscribe to the feed before reading a SQLite snapshot, apply subsequent notifications and replenish their queues from storage after overflow or restart.

| Resource | Default | Scope |
|---|---:|---|
| Conversation slots | 32 | Active execution, with the same default per user |
| Model permits | 4 | Per built-in model connection unless overridden |
| Tool slots | 100 | Foreground and background together, also 100 per user by default |
| Ready queue | 1,024 | Per scheduler, at least its slot count |
| Owned work | 1,280 | Per scheduler, at least its slot count |

After handoff, a thread awaiting a permit, running a model request or waiting for foreground tools remains owned and releases its step slot. See the [v0.35.57 shared window experiment](/runtime#limits) and the [isolation policy on main](/engine/scheduling) for their respective versions.

## Follow a turn

1. `thread/start` can create the thread and its first turn together. `turn/start` queues a later message. Only the first open turn advances. Up to 20 more turns can queue.
2. The scheduler calls `Execution.Advance`. The runtime checks committed state and prepares the [model context](/engine/context).
3. Model responses resume the conversation. Proposed tool calls go through policy checks. A thread can wait for approval, user input or a connected device.
4. Foreground batches contain up to eight calls. Results commit in order. Background calls use the same pool, store pending work on the launching item and send reports to the original turn.
5. The runtime checks new input and outstanding reports before completing the turn. Scheduled messages use the same path.

## Subagent tool access

[Role definitions](https://github.com/ollupi/ollupi/blob/v0.35.64/agent/agent.go) and [application policy](https://github.com/ollupi/ollupi/blob/v0.35.64/products/roles.go) keep subagents from launching more children, scheduling jobs or using the hub and conversation providers. General handles investigation and implementation. Verify can discover permitted tools through `load_tools` and run non-interactive commands subject to sandbox and approval policy. Its role excludes `web`, `edit_file` and `write_file`.

New plans use `general` for investigations. Older `explore-sub-agent` threads retain their original permission restrictions when resumed.

General uses the deep limits of 400 model calls and 1,200 tool calls per turn. Verify uses the standard limits of 200 and 400. Compaction requests are excluded from the model call count. Ten consecutive tool failures stop either configuration.

## First messages and retries {#retry}

Desktop supplies a lowercase UUID v4 in `firstMessage.threadId`. A single `thread/start` transaction can create the thread, apply an approval policy and submit the first message. Reuse the UUID when retrying the same intent after a disconnect. Changed content requires a fresh UUID. Setting a policy at creation requires a first message.

Later `turn/start` and `turn/steer` requests accept a nonempty `clientRequestId` of up to 128 bytes. The former identifies a turn and the latter a steering item with an expected turn. Reconcile with `thread/resume`. Message deduplication does not guarantee exactly-once effects in another system.

## Steering and interruption

An explicit output limit or a normal empty stop can trigger [bounded recovery](/engine/models#recovery). The runner discards a truncated tool batch before execution.

If steering commits first, normal completion checks for unanswered input. If the target completed normally, the message can become a new turn at the tail of the queue. Use the returned `turnId`. Failed or interrupted turns stay closed. Retry with the original `expectedTurnId` and `clientRequestId`.

Interrupting work cannot roll back external effects. Timed-out commands can include `timed_out_after_sec`. Check [recovery rules](/engine/persistence) before retrying.

[Scheduler source](https://github.com/ollupi/ollupi/tree/v0.35.57/schedule) · [Capacity planning](/integrate/capacity)
