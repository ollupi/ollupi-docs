# Execution model

A conversation can last days while occupying execution slots only when it can advance. To diagnose a slow first response, distinguish admission, model connections, tool execution and human decisions.

## Two schedulers

The conversation scheduler handles ordinary turns, subagents and scheduled messages. The tool scheduler handles foreground and background calls. Both subscribe to the feed before reading a SQLite snapshot, apply subsequent notifications and replenish their queues from storage after overflow or restart.

| Resource | Default | Scope |
|---|---:|---|
| Conversation slots | 32 | Active execution, with the same default per user |
| Model permits | 4 | Per built-in model connection unless overridden |
| Tool slots | 100 | Foreground and background together, also 100 per user by default |
| Ready queue | 1,024 | Per scheduler, at least its slot count |
| Owned work | 1,280 | Per scheduler, at least its slot count |

Waiting for a model permit, running a model call and waiting for a foreground tool release the execution slot but still count toward the owned-work limit. One user's backlog can still delay others. See the [shared window experiment](/benchmarks/#shared-window).

## Follow a turn

1. `thread/start` can create the thread and its first turn together. `turn/start` queues a later message. Only the first open turn advances. Up to 20 more turns can queue.
2. The scheduler calls `Execution.Advance`. The runtime checks committed state and prepares the [model context](/engine/context).
3. Model responses resume the conversation. Proposed tool calls go through policy checks. A thread can wait for approval, user input or a connected device.
4. Foreground batches contain up to eight calls. Results commit in order. Background calls use the same pool, store pending work on the launching item and send reports to the original turn.
5. The runtime checks new input and outstanding reports before completing the turn. Scheduled messages use the same path.

## Steering and interruption

If steering commits first, normal completion checks for unanswered input. If the target completed normally, the message can become a new turn at the tail of the queue. Use the returned `turnId`. Failed or interrupted turns stay closed. Retry with the original `expectedTurnId` and `clientRequestId`.

Interrupting work cannot roll back external effects. Timed-out commands can include `timed_out_after_sec`. Check [recovery rules](/engine/persistence) before retrying.

[Scheduler source](https://github.com/0xfakeSpike/ollupi/tree/v0.35.49/schedule) · [Capacity planning](/integrate/capacity)
