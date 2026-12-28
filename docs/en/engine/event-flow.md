# Event delivery and recovery

A disconnect can lose streamed text while the committed conversation remains in SQLite. On reconnect, read a snapshot, then reconcile later notifications. The [feed](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/store/feed.go) delivers changes after commit. See [persistence and recovery](/engine/persistence) for restart behavior.

## Three consumers that drive work

- **Threads.** A runnable thread header wakes the scheduler. An approval, answer, child report or background result can make a turn runnable again.
- **Tools.** Foreground batches arrive in memory. A committed `TaskLaunched` makes a background task eligible. `TaskReported` delivers its result.
- **Memory.** A completed turn marks its user for learning. When the model is idle, extraction checks candidates against the source and commits memory and progress together.

## Follow a turn {#turn}

This example starts with an existing thread. For atomic creation of a thread and its first turn, see [submission and retries](/engine/execution#retry).

```mermaid
sequenceDiagram
  autonumber
  participant C as Client
  participant G as Gateway
  participant S as Store + feed
  participant Q as Thread scheduler
  participant R as Runner
  participant T as Tool scheduler
  participant M as Model
  C->>G: turn/start
  G->>S: App.Send commits TurnQueued and UserMessage
  S-->>G: Change(seq)
  G-->>C: thread/changed, turn/changed, item/changed
  S-->>Q: Runnable thread
  Q->>R: Advance on an agent slot
  R->>S: Read WorkingView
  R-->>Q: Hand off model request and release agent slot
  Q->>R: Reserve permit, then Infer
  R->>S: Recheck turn and read PromptView
  R->>M: Chat
  M-->>R: Stream
  R-->>S: Delta
  S-->>G: Forward after earlier commits
  G-->>C: item/delta
  R-->>Q: Release permit when Chat returns
  R->>S: Commit model response and approval request
  R-->>Q: Release thread ownership while waiting
  S-->>G: Approval requested
  G-->>C: Request decision
  C->>G: Approve
  G->>S: Commit Decided
  S-->>Q: Thread runnable again
  Q->>R: Advance
  R->>T: Hand off foreground batch
  R-->>Q: Release agent slot
  T->>S: Record ToolStarted per admitted call
  T->>S: Commit ordered results after final call
  T-->>Q: Resume if another step is needed
  Note over Q,M: Model supplies a final answer
  R->>S: Commit TurnEnded
  S-->>Q: Consider the next turn
  S-->>G: turn/changed
  G-->>C: Completed
```

The [scheduler](/engine/scheduling) retains thread ownership during model and foreground tool waits. Approval, input, device and report waits can release ownership too.

### Steering, interruption and deadlines

Steering that commits before inference joins the prompt. If it arrives during inference, the response transaction discards stale output and proposed calls while retaining known usage. A committed response survives restart. An uncommitted request may run again.

Steering cancels calls awaiting device descriptions. After a description returns, the runtime rechecks input before requesting approval or dispatching to the device. A call already dispatched keeps its actual report.

`Interrupt` commits `TurnEnded`. The scheduler cancels the matching thread and turn, including pending model and foreground work. Background cancellations use `TaskReported`. At timeout the write transaction rechecks the current turn. A valid final answer can finish normally and suspended turns keep waiting. Other expired turns fail and expired tasks report an error.

## Child threads and background tasks

Both start and finish in transactions that update the caller as well as the work it launched. Changes in one commit share one sequence number.

```mermaid
flowchart TB
  subgraph child["Child thread"]
    c1["Launch result"] --> c2["Create child and queue first turn<br/>Record ChildLaunched and ToolResult on parent"]
    c2 --> c3["Run child thread"] --> c4["Child TurnEnded and parent ChildReported"]
  end
  subgraph task["Background task"]
    t1["Background call"] --> t2["ToolStarted, TaskLaunched and receipt on item"]
    t2 --> t3["Reserve tool slot, StartTask and invoke"] --> t4["TaskReported clears pending fields"]
  end
  c4 --> r["Resume parent when its waits clear"]
  t4 --> r
  stop["Parent interrupted or failed"] -. "Interrupt child" .-> c3
  stop -. "Report cancellation" .-> t3
```

If a parent ends early, the end transaction recursively interrupts running children and reports errors for unfinished tasks. The corresponding events stop the workers.

## Subscribers

| Event | Consumer and effect |
|---|---|
| `Change` with a thread header | The gateway notifies clients. The scheduler updates readiness or cancels a matching run. |
| `TaskLaunched` or `TaskReported` | The tool scheduler adds or removes work. Deleting the thread cancels its work. |
| `TurnEnded` or `ModelResponded` | Extraction revisits completed turns. Usage fills missing rows by thread and response sequence. |
| MCP server or cron changes | Drop affected client connections or recalculate the next deadline. |
| Catalog changes | The host replaces changed clients. Operators receive catalog changes. All connections receive model changes. |
| User and resource changes | Operators and the affected user receive identity changes. Other notifications follow resource ownership. |
| `Delta` | The gateway sends `item/delta` for answer or reasoning text. |

Reads and request replies bypass the feed. `StartTask` and bookkeeping writes such as `PutUsage` and `PutPrompt` do not publish additional notifications.

## Reconnect and ordering

1. Subscribe before taking a snapshot. Buffer notifications during the read. Replace the local view with the snapshot and replay only notifications newer than its `seq`. Several changes can share a sequence number.
2. Treat a write response as an acknowledgement. The client may already have queued the matching notifications when the write returns.
3. A delta has no sequence number. Its `offset` counts UTF-16 code units. If the offset fits the local string, truncate to that offset and append the chunk. Discard chunks beyond the current length. Once `item/changed` supplies the final text, ignore late deltas. Use `thread/read` after a gap.
4. Feed subscribers run serially. A callback may record pending work or wake its loop. Calling `store.Update` inside a callback would wait on the same dispatcher. A slow callback can stall delivery and eventually the writer.

The writer queues each committed batch and continues. `Update` waits for that batch to finish dispatching. A full scheduler inbox triggers a snapshot refresh. Existing owners keep progressing. Usage and extraction also recover work from durable records. For a concrete ordering failure see [ordered delivery](/journal/ordering).
