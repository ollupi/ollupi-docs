# WebSocket capacity and reconnection

## Idle connections on one shard {#connections}

On December 18, 2026, **one shard held 85,000 idle WebSocket connections for 180 seconds with zero observed disconnects.** The driver and gateway shared an Apple M6 (12 logical cores, 32 GiB) running macOS arm64 and Go 1.27.5. The [tested code](https://github.com/ollupi/ollupi/commit/2ea605bb6bfa3d96ca0d439b5fac3c48bd23b32f) used default admission and heartbeat settings. The run excluded TLS and model inference.

![One shard held 85,000 idle connections for 180 seconds without a drop. At 90,000 it recorded 143 disconnects.](/images/bench-connections.svg)

Each test user connected over loopback. The driver counted a socket as live only after the WebSocket handshake and a successful JSON-RPC `initialize` exchange. During each hold the client kept reading and answered gateway Pings every 30 seconds. The driver submitted no turns or sustained application messages. A reconnect repeated initialization.

| Target | Final client / gateway count | Disconnect events | Shard RSS | Peak window P99 for successful heartbeats |
| ---: | ---: | ---: | ---: | ---: |
| 80,000 | 80,000 / 80,000 | 0 | 4,825.3 MiB | 32.8 ms |
| 85,000 | 85,000 / 85,000 | 0 | 4,937.1 MiB | 1.31 s |
| 90,000 | 89,998 / 89,999 | 143 | 5,163.9 MiB | 6.29 s |

Each step lasted 180 seconds after connecting. The heartbeat column shows the highest P99 histogram bucket upper bound across sampling windows. At 85,000, some successful heartbeats already approached the 15 s timeout. At 90,000, the gateway attributed all 143 closures to heartbeat timeouts. Most connections recovered. The driver took the final snapshots separately and stopped because the counts had fallen short of the target. This short run did not establish a sustained capacity limit.

[Report and command in Chinese](https://github.com/ollupi/ollupi/blob/b6faaa86be167b26de5e1c6427d3b94198b60bc2/bench/results/conns-2026-12-18/ladder.md) · [Raw log](https://github.com/ollupi/ollupi/blob/2864e66a12ffbb46da389d78c97727eb65c45acd/bench/results/conns-2026-12-18/ladder.log) · [Host samples](https://github.com/ollupi/ollupi/blob/2864e66a12ffbb46da389d78c97727eb65c45acd/bench/results/conns-2026-12-18/ladder-host.log)

[A separate v0.35.19 test](https://github.com/ollupi/ollupi/blob/2864e66a12ffbb46da389d78c97727eb65c45acd/bench/results/v0.35.19/shards.txt) ran on an Apple M1 with simulated models and tools. Each of 64 users shared a single WebSocket across 64 sessions. One shard completed 12,288 turns at 95.1 turns/s over direct connections. Throughput at 85,000 active sockets remains unmeasured.

## How long did users take to reconnect? {#reconnect}

A separate [router test](https://github.com/ollupi/ollupi/blob/v0.35.57/bench/results/conns-2026-12-18/README.md) that day used `3be794d` plus the benchmark changes. After 10,000 users stayed connected through the router for 65 seconds, the driver restarted only the shard. The restart took **65 ms**. The last user finished reinitializing **51.2 seconds** after restart began.

| Share of users back online | Time since restart began |
| --- | ---: |
| 50% | 23.6 s |
| 95% | 46.0 s |
| 99% | 48.9 s |

The gateway admitted 200 new connections per second with a burst allowance of 400. It issued 76,230 refusals with retry instructions. One user could retry many times. All 10,000 distinct users reconnected. This single run includes failure detection and the new handshake.

[Router and reconnect log](https://github.com/ollupi/ollupi/blob/v0.35.57/bench/results/conns-2026-12-18/router.log) · [Throughput and latency](/benchmarks/) · [Shard takeover](/journal/takeover)
