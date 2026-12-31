# Throughput and latency

**Ollupi v0.35.57** averaged **100.2 turns/s** in a burst of 10,000 single-request turns. With three model requests and two tool calls per turn, 128 concurrent sessions delivered **38.1 turns/s** with **P50 latency of 3.1 s and P99 of 3.5 s** per turn. Both tests allowed 32 concurrent requests to a simulated model.

See [runtime measurements](/benchmarks/method) for first-request wait and turn latency, and [agent evaluation methods](/benchmarks/agent-method#cost) for cost per pass.

The runs took place serially on December 28, 2026 on an Apple M6 (12 logical cores, 32 GiB) with macOS 27.2.1 and Go 1.27.5 arm64. Each run used a fresh SQLite database, the real scheduler and the HTTP model client. Model and tool delays were simulated and the tests bypassed the gateway. For task completion with a real model, see [Terminal-Bench](/benchmarks/terminal-bench).

## A burst of 10,000 conversations {#burst-10k}

**All 10,000 turns finished in 99.8 seconds after release, averaging 100.2 turns/s.** Each conversation submitted one message. The mock provider responded after 300 ± 50 ms. There were no tool calls. The conversation pool, model connection and provider each allowed 32 concurrent operations.

| Measurement | Result |
| --- | ---: |
| Submission time, measured separately | 8.80 s |
| Individual submission to turn end, P50 / P99 | 55.2 / 98.9 s |
| Provider requests / HTTP 429 responses | 10,005 / 4 |
| Peak requests in flight | 33 |
| Failed turns | 0 |
| Sampled peak resident memory of the benchmark process | 87 MiB |

The `-hold` flag delayed all responses until submission finished. The provider counts requests before checking the limit, so the peak can exceed 32. Rate-limited requests and failed turns have separate counters.

The [homepage replay](/#concurrency) uses [samples](/examples/v0.35.57/burst-10k.csv) taken roughly every 250 ms. The clock resets at release. The final frame comes from the [run summary](/examples/v0.35.57/burst-10k.txt). [The same workload on v0.35.49](/benchmarks/history#burst-10k) took 95.6 seconds. A single run per build cannot isolate the effect of the version change.

## What more sessions cost when turns use tools {#mixed}

**Going from 128 to 512 sessions raised throughput from 38.1 to 39.4 turns/s while turn P50 rose from 3.1 to 12.7 seconds and P99 from 3.5 to 13.0 seconds.** For [capacity planning](/integrate/capacity), weigh throughput against the delay users can tolerate.

One user ran two consecutive turns per session. Each turn made three simulated model requests (250 ± 20 ms each) and two foreground tool calls (100 ms each). The pool had 32 conversation slots and 100 tool slots. Turn latency runs from just before submission to receipt of `TurnEnded`.

| Sessions | Turns/s | Turn P50 | Turn P99 |
| ---: | ---: | ---: | ---: |
| 32 | 27.1 | 1.3 s | 1.4 s |
| 128 | 38.1 | 3.1 s | 3.5 s |
| 512 | 39.4 | 12.7 s | 13.0 s |

The 128-session row shows the median of each metric across three runs. Throughput ranged from 37.4 to 38.7 turns/s and P99 from 3.5 to 3.9 seconds. The other two levels ran once each. All 1,856 turns across five runs completed without failure. [All five runs](/examples/v0.35.57/steady.txt)

### Five concurrency levels on the development build {#development}

The [development build `fc82499`](https://github.com/ollupi/ollupi/commit/fc82499da50e036ae22fe8bedcedecf0d7669eae) changed scheduling for sessions, model requests and tools. The same mixed workload ran once per level that day. All 1,984 turns completed without failure. Other processes, including compilation during some runs, were active on the machine. These observations cannot isolate the effect of the code changes.

| Sessions | Turns/s | Turn P50 | Turn P99 |
| ---: | ---: | ---: | ---: |
| 32 | 27.4 | 1.3 s | 1.3 s |
| 64 | 36.4 | 1.6 s | 1.9 s |
| 128 | 37.6 | 3.1 s | 3.8 s |
| 256 | 39.1 | 6.2 s | 6.8 s |
| 512 | 38.0 | 12.4 s | 14.5 s |

[Development build log](/examples/fc82499/steady.txt) · [Shared quotas and slow tools](/runtime#cohorts)

## Reproduce the run

For the release, run from the root of the [v0.35.57 checkout](https://github.com/ollupi/ollupi/tree/v0.35.57/bench). The [local lab](/app/experiment) covers prerequisites. Setting `-probe 1h` keeps extra probe conversations out of the short burst.

```sh
go build -tags sqlite_fts5 -o runner ./bench
./runner burst -n 10000 -slots 32 -calls 32 -limit 32 \
  -rounds 0 -latency 300ms -jitter 50ms \
  -hold -probe 1h -timeline burst-10k.csv

for c in 32 128 512 128 128; do
  ./runner steady -c "$c" -turns 2 -slots 32 -calls 32 \
    -latency 250ms -jitter 20ms -tool 100ms -rounds 2
done
```

## Other workloads and earlier runs

- <span id="shared-window"></span>[Multi-user queueing](/runtime#limits) measures the wait for eight users as another account adds sessions.
- <span id="connections"></span>[WebSocket capacity and reconnection](/benchmarks/connections) covers idle sockets and recovery after a shard restart.
- <span id="async"></span>[December 18 scheduler tests](/benchmarks/history#async) include <span id="stress-cases"></span>[slow tools, bursts and sustained load](/benchmarks/history#stress-cases).
- <span id="v0-35-19-native-suite"></span>[The v0.35.19 suite](/benchmarks/history#v0-35-19-native-suite) includes 50,000 parked sessions and 30 process interruptions.
- <span id="v0-18-0-baseline-and-harness-comparison"></span>[v0.18.0 baseline and harness comparison](/benchmarks/history#v0-18-0-baseline-and-harness-comparison)

::: details Browse v0.18.0 by topic

**Resources**　<span id="comparison"></span>[Comparison](/benchmarks/history#comparison) · <span id="capacity"></span>[Capacity](/benchmarks/history#capacity) · <span id="memory"></span>[Memory](/benchmarks/history#memory) · <span id="burst"></span>[Burst](/benchmarks/history#burst)

**Scheduling and recovery**　<span id="background-calls"></span>[Background calls](/benchmarks/history#background-calls) · <span id="recovery"></span>[Recovery](/benchmarks/history#recovery) · <span id="users"></span>[Users](/benchmarks/history#users) · <span id="shards"></span>[Shards](/benchmarks/history#shards)

**Other workloads**　<span id="faults-and-long-tail"></span>[Faults and long tail](/benchmarks/history#faults-and-long-tail) · <span id="commands-in-a-sandbox"></span>[Commands in a sandbox](/benchmarks/history#commands-in-a-sandbox) · <span id="mixed-load-and-subagents"></span>[Mixed load and subagents](/benchmarks/history#mixed-load-and-subagents) · <span id="long-run"></span>[Long run](/benchmarks/history#long-run) · <span id="connections-1"></span>[Connections](/benchmarks/history#connections-1)

**Methods**　<span id="what-these-numbers-do-not-show"></span>[What these numbers do not show](/benchmarks/history#what-these-numbers-do-not-show) · <span id="reproducing"></span>[Reproducing](/benchmarks/history#reproducing) · <span id="code"></span>[Code](/benchmarks/history#code)

:::
