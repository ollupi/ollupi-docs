# Measurement and reproduction

Use [bench](https://github.com/ollupi/ollupi/tree/b1ef71faf3095395f2989deca698c7a7209e0fe1/bench) to measure the runtime with a controlled provider. Use [eval](https://github.com/ollupi/ollupi/tree/b1ef71faf3095395f2989deca698c7a7209e0fe1/eval) to test a real model against verified tasks. Changes to the scheduler, SQLite or resource limits usually need the former. Tool disclosure, prompt, context and delegation changes need the latter. Report both when a change affects both paths.

## What the clock measures

| Measurement | Start and end | Check first |
|---|---|---|
| [Idle connections](/benchmarks/connections) | After WebSocket `initialize` through the end of the hold | Compare both live counts with cumulative drops. Reconnects can hide drops. Heartbeats do not measure sustained business traffic. |
| [Turn latency](/benchmarks/#mixed) | Just before `App.Send` to `TurnEnded` | Record model calls per turn, tool durations and quotas. Gateway tests also include transport and notifications. |
| [First model request wait](/runtime#cohorts) | Just before `App.Send` until the provider receives the first request | Includes persistence and prompt preparation. Generation of the first token happens later. |

In the [fc82499 workload](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/bench/results/scheduling-2026-12-28/README.md), four heavy users had a three-second head start. Eight regular users joined for eight seconds. Completion counts cover that common window. Latency includes the drain. In the [cohort data](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/bench/results/scheduling-2026-12-28/cohorts.csv), `heavy` denotes heavy users, `chat` conversation-only users and `short` short-tool users. With just 76 long-tool turns, P99 was the maximum sample. See [scheduling](/engine/scheduling) for the allocation rules.

## Reproduce

From the [engine repository](https://github.com/ollupi/ollupi), run the small regression suite and inspect two archived sets of measurements.

```sh
go test -tags sqlite_fts5 ./bench
python3 eval/efficiency.py eval/results/offline-qwen4/offline.json
python3 eval/efficiency.py eval/results/terminal-bench-2.0/baseline/progress.json
```

For a new job, export `python3 eval/report.py --job JOB_NAME --export metrics.json` and run `python3 eval/efficiency.py metrics.json`. Confirm task sets and attempt counts before comparing files.

## Cost per pass

Divide the input and output tokens of **all verified attempts**, including failures, by the number of passes. Input includes cache hits. Report uncached input and output separately. Missing cost, mixed scopes or zero passes yield `n/a`. Keep unverified attempts separate. Response counts exclude network retries that produced no recorded response. Summed agent seconds cannot establish concurrent throughput.

New exports can include `cost.tree` for the root and its descendants, including compression. Open children, failed reads and missing input usage make the tree incomplete. Legacy `cost` covers the root only. In the [December 13 snapshot](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/eval/results/terminal-bench-2.0/baseline/progress.json), 27 of 68 verified attempts passed. Failures accounted for 19,249,432 of 26,879,876 recorded root tokens. Eleven attempts lacked verification. Inspect traces before treating failure costs as avoidable.

## Tool disclosure and caching

Hold the model, window and tasks fixed. Compare [on-demand tools](/engine/tools) against `OLLUPI_TOOL_MODE=all`. Count initial schema and directory tokens, extra loading calls, prefix changes, provider cache hits, total usage and pass rate. The skill directory budget is the larger of 256 tokens and 4% of available input. A stable prefix permits reuse but only the provider can report a hit.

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
