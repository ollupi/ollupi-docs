# Runtime measurement {#measurement-and-reproduction}

Use [bench](https://github.com/ollupi/ollupi/tree/b1ef71faf3095395f2989deca698c7a7209e0fe1/bench) with controlled model and tool delays to compare scheduling, storage and limits. For pass rates, tokens or tool disclosure, see [agent evaluation methods](/benchmarks/agent-method).

| Question | Hold constant | Check first | Then compare |
|---|---|---|---|
| Connection capacity | Placement, routes, ports, admission and duration | Both live counts, drops, rejected handshakes and failed reconnects | Heartbeats, close codes, memory and file descriptors |
| Runtime performance | Hardware, delays, quotas, workload and starting database | Completions, errors, 429 responses, starvation and lost tasks | Throughput, waits, P95/P99, CPU, memory and writes |

## What the clock measures

| Measurement | Start and end | Check first |
|---|---|---|
| [Idle connections](/benchmarks/connections) | After WebSocket `initialize` through the end of the hold | Compare both live counts with cumulative drops. Reconnects can hide drops. Heartbeats do not measure sustained business traffic. |
| [Turn latency](/benchmarks/#mixed) | Just before `App.Send` to `TurnEnded` | Record model calls per turn, tool durations and quotas. Gateway tests also include transport and notifications. |
| [First model request wait](/runtime#cohorts) | Just before `App.Send` until the provider receives the first request | Includes persistence and prompt preparation. Generation of the first token happens later. |

In the [fc82499 workload](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/bench/results/scheduling-2026-12-28/README.md), four heavy users had a three-second head start. Eight regular users joined for eight seconds. Completion counts cover that common window. Latency includes the drain. In the [cohort data](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/bench/results/scheduling-2026-12-28/cohorts.csv), `heavy` denotes heavy users, `chat` conversation-only users and `short` short-tool users. With just 76 long-tool turns, P99 was the maximum sample. See [scheduling](/engine/scheduling) for the allocation rules.

## Reproduce

Run the small regression suite from the [engine repository](https://github.com/ollupi/ollupi). See [bench experiments](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/bench/README.md) for the full workload parameters.

```sh
go test -tags sqlite_fts5 ./bench
```

<span id="cost-per-pass"></span><span id="tool-disclosure-and-caching"></span>

For a queueing experiment, vary `UserSlots` in the [local lab](/app/experiment). Use task records for [cost per pass](/benchmarks/agent-method#cost) and [tool disclosure and caching](/benchmarks/agent-method#tools).

## SQLite turn writes

A synthetic open turn received 100 model responses. Each iteration committed a response with a tool call, a start and a 4 KiB result in three transactions. Each response reported 1,000 input and 100 output tokens. Temporary triggers measured `length(CAST(new.body AS BLOB))` after queueing the turn.

| Metric | Schema 46 | Schema 48 |
|---|---:|---:|
| Turn updates | 300 | 100 |
| Updates with identical body | 200 | 0 |
| Total JSON bytes | 4,351,152 | 24,784 |
| Last JSON write in bytes | 28,465 | 250 |

This measures logical bytes in `turns.body` only. Items, responses, indexes and the WAL also contribute to disk traffic. See the [regression test](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/store/sqlite/responses_test.go).

On schema 48, `EXPLAIN QUERY PLAN` identified two general indexes for pagination and turn reads, three partial indexes for calls, attachments and checkpoints, two for background tasks and six for prompt reconstruction. Check production query frequency, write overhead and database size before removing an index.
