# Engineering journal

You press Send and lose the connection. Should you press it again? The answer depends on whether the server received the message, whether a tool ran and whether its result reached storage.

## Follow a disconnect

**[Did the message get through?](/journal/submission)** The server committed the message but its acknowledgment went missing. Follow the identity of one click to see how a retry can avoid creating a second job.

**[What cannot be retried after a crash?](/journal/recovery)** A form submission changes the problem. A record that says “started” can hide a successful external action. Thirty process interruptions explore the limits of recovery.

**[Can a stale writer still commit?](/journal/takeover)** A paused process may still hold a database connection after its standby takes over. Leases and storage epochs protect different boundaries.

## How an assistant misunderstands a request

- [Read the project before routing](/journal/routing) — The engine, desktop app and website all have installation instructions. Which repository should an update touch?
- [Keep new attachments through compaction](/journal/context) — A follow-up instruction can survive while the spreadsheet it refers to disappears.
- [Memory needs review](/journal/memory) — Resolve conflicting preferences and keep a late background job from overwriting a manual correction.

## Where time goes

- [Why wait four minutes with separate quotas?](/journal/fairness) — How one backlog affects 32 other users sharing a service.
- [Keep slow commands off the critical path](/journal/slots) — Measure command completion separately from the wait for another conversation’s first model request.
- [A single writer and a slow subscriber](/journal/ordering) — A blocked callback separates the commit, the first visible read and the caller’s return.

## Further reading

Browse the [project timeline](/journal/library) for dated commits, [essays](/articles/) for product questions and [open questions](/roadmap) for experiments that still need evidence.
