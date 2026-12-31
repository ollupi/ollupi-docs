# Scheduling and user quotas {#scheduling-and-user-isolation}

Ollupi divides capacity among users, keeps ownership of individual threads and assigns slots to individual steps, model requests and tool calls. Turns in one thread run in order. Two tools in one turn can run at the same time.

> The sharing rules here describe [development build fc82499](https://github.com/ollupi/ollupi/commit/fc82499da50e036ae22fe8bedcedecf0d7669eae). For v0.35.57, see [capacity and limits](/integrate/capacity) and the [release measurements](/runtime#limits).

![Two users own three threads. Turn C1 takes three agent steps, makes two model requests and reads two files in one batch.](./scheduling-granularity.svg)

Thread C has an active turn C1, a queued turn C2 and a scheduled message C3. To answer C1, the model asks to read two files in parallel. The runtime collects both results and asks the model for a final answer. In this example C holds **one place in the ownership window**, acquires an agent slot three times, uses two successive model permits and briefly occupies two tool slots at once.

[Host](https://github.com/ollupi/ollupi/blob/fc82499/host/host.go) runs two event loops. The [thread scheduler](https://github.com/ollupi/ollupi/blob/fc82499/schedule/schedule.go) maintains separate queues and counters for agent steps and [model requests](https://github.com/ollupi/ollupi/blob/fc82499/schedule/models.go). The [tool scheduler](https://github.com/ollupi/ollupi/blob/fc82499/schedule/tools.go) runs foreground calls and background jobs. Calling `Runner.Run` directly remains synchronous.

## How one turn hands off resources

![Agent slots are available to others during model and tool waits. Thread C retains ownership until the answer is complete.](./scheduling-handoff.svg)

A successful handoff releases the agent slot. If the tool inbox is full, the sender holds that slot until the handoff succeeds. A thread queued for inference counts toward `Owned` and `WaitingModel`. Lowering `UserSlots` limits simultaneous agent steps but does not cap the number of waiting model requests.

The [runner](https://github.com/ollupi/ollupi/blob/fc82499/run/run.go) reads committed state and asks `agent.Next` what to do. After inference or a foreground batch, `Settle` checks whether to resume. In C1, the first model response and the tool results each trigger a new step. The final response completes the turn directly.

If a read needs approval, the thread gives up ownership too. SQLite keeps the pending turn until a decision makes it runnable. See the [waiting conditions](/engine/execution) for user input, device responses and outstanding reports.

## How each queue selects work

![Six owned threads occupy three agent slots. Users A and B rotate within pool X while pool Y progresses separately. Foreground and background work compete for four tool slots.](./scheduling-fairness.svg)

| Unit | Decision | Rule |
|---|---|---|
| Scheduled job | Submit a turn? | Skip a duplicate if the same job already has a queued turn. |
| Turn | Which turn advances? | One active turn per thread, up to 20 more queued. Steering joins the current turn. |
| Thread | Which thread enters memory? | Roots precede children. Recovery orders peers by runnable time and ID. Later arrivals follow notification order. |
| User | Who gets a place in the ownership window? | Under pressure, offer each user a soft share and lend unused places. |
| Agent step | Which thread can execute? | Resume existing owners first, subject to `Slots` and `UserSlots`. |
| Model request | Who gets a permit? | Rotate users sharing the same `CallSlots`. Keep each user's requests in order. |
| Foreground batch | Which calls can travel together? | Group up to eight consecutive eligible read-only calls. Commit results in model order. |
| Tool invocation | Who gets one tool slot? | Prefer fewer occupied slots, then the user who has waited longest since receiving one. |
| Interactive inference | Can memory extraction continue? | Interactive work can cancel learning on the same connection. Learning must wait for two quiet seconds before retrying. |

### Ready queue and ownership

The [ready queue](https://github.com/ollupi/ollupi/blob/fc82499/schedule/queue.go) deduplicates by work ID. At capacity a root can displace the last child. If only roots remain, the first half stays in place. The scheduler looks in the second half for a user with at least two more queued threads than the newcomer, counting the entire queue. It leaves the most recent thread of the largest eligible user in SQLite. That user's newer submissions wait behind older work on disk.

With ownership capacity available, the scheduler refills at half depth. If the first query may have missed roots, a second query in the same snapshot excludes known backlogs and users already holding multiple ready roots. If that still leaves uncertainty or the bounded list of backlogged users fills up, new arrivals wait for the next refill. Each query reads at most the ready limit plus the number of owners plus one row.

The [admission policy](https://github.com/ollupi/ollupi/blob/fc82499/schedule/policy.go) normally looks at up to `Slots` eligible candidates. It considers the whole in-memory queue when remaining ownership capacity is at most `Slots` and smaller than the ready queue.

1. Count distinct users with owned or ready threads. Divide the ownership limit by that count, round down and use at least one.
2. Within a priority class, give users below their shares a first pass. Lend remaining places in queue order. Finish both passes for roots before considering children.
3. Respect global and per-user execution limits in both passes. Existing owners keep their places until they release them.

With 1,280 places, A alone can use all 1,280. When B joins, the share becomes 640 each. If A already holds every place, B still waits for a release. With equal priority and an available execution slot, B gets the next place.

### Shared model capacity {#models}

A user has one position in the rotation for each shared limiter. If A has three requests and B has two waiting in the same pool, starting with A gives **A1 → B1 → A2 → B2 → A3**. Requests behind a separate limiter can proceed independently.

A failed reservation leaves the head in place. Cancellation removes the affected request. An empty user queue leaves the rotation. `Chat` releases its permit on return, before the response is committed. The scheduler shares opportunities to start a request. Generation time and token consumption can still vary widely.

### Tool slots and slow calls

Foreground batches keep thread ownership. Background tasks can continue independently. The scheduler interleaves both queues, counts slots already assigned in the current batch and breaks remaining ties in interleaved order. Each user's order within each queue is preserved.

While work is queued, the scheduler tracks the duration of each user's last call. If one user's last call took at least one second and another finishes in under 500 ms, a 500 ms grace period allows a short caller to return after inference. The combined ceiling for users with long calls becomes the pool size minus one quarter rounded down. Another qualifying completion can extend the period.

In a pool of 16, a first short call may still wait for a long call to finish. During the grace period, users already holding 12 or more long-call slots collectively get no additional slots. In-flight calls continue. A timer wakes the scheduler when the period ends, even without new arrivals. Empty queues clear the history.

## Capacity and deadlines

[Host defaults](/integrate/capacity) allow 32 agent steps and 100 tool calls. `UserSlots` follows `Slots` by default. `UserTaskSlots` defaults to 100. Built-in clients use their connection limiter. Clients without one use the catalog's `Calls` value, falling back to four.

`RunLimit` starts at thread admission and includes model and foreground tool waits and execution. It defaults to four hours. `TaskLimit` starts when a background job gets a slot and defaults to one hour. Each scheduler's ready and ownership limits are respectively `max(1024, slots)` and `max(1280, slots)`. Pending foreground batches also occupy memory.

### Per-user slots {#user-limits}

`UserSlots` counts both parent and child conversations for a user. Work remains ready when this limit is reached and resumes as slots become available. Foreground and background tools share `TaskSlots` and also obey `UserTaskSlots`. Identify whether a delay is in agent execution, the model connection or tools before lowering the limit. See [user isolation](/engine/isolation) for data access.

## Finding the queue {#diagnostics}

Compare [multi-user measurements](/runtime#cohorts) with `Host.SchedulerStats()` and per-user completions.

| Symptom | Check |
|---|---|
| Persistent `Backlog` and high `Owned` | Work remains in SQLite. Check which waits retain ownership. |
| Full `Active` and growing `WaitingResume` | Existing owners need agent slots. Check global and per-user limits. |
| Low `Active` and high `WaitingModel` | Inspect shared permits and call duration. `RunningModel` counts active `Chat` calls. |
| Rising `WaitingTool` with high `RunningTool` | Inspect slow calls, user caps and initial short-call waits. |
| All queues empty with an unfinished turn | Check approval, input, device and report waits. |

The two schedulers sample independently. Counters overlap. A waiting model request already counts toward thread ownership. For restarts and missed notifications see [event delivery](/engine/event-flow) and [recovery](/engine/persistence). The [isolation tests](https://github.com/ollupi/ollupi/blob/fc82499/schedule/isolation_test.go) cover rotation, cancellations and slot lending.
