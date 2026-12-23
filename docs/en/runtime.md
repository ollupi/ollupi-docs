<script setup>
import SchedulingChart from '../.vitepress/theme/SchedulingChart.vue'
</script>

# Scheduling under load

When one user adds conversations, how long do the other eight wait for their first model request? In a simulated workload on development snapshot `d1f258b`, one user’s backlog could fill the shared admission window even with separate model quotas.

## Time to the first request

The chart measures the time from submission until the first request reaches the model for the other eight users. Choose P50 for the median or P99 for the long tail.

<SchedulingChart />

Total sessions rose from 992 to 1,184, crossing the default window of 1,024. The median wait rose from 7 ms to 1,325 ms. A repeat measured 1,306 ms. [Method and raw data](/benchmarks/#shared-window)

## Where work waits

The [scheduler](/engine/execution) records state and readiness in SQLite and assigns work when execution slots open. While waiting for the model, a session releases its execution slot but still counts toward the admission window. One backlog can fill that window.

Slow tools need a separate measurement. On the same snapshot, 256 simulated calls took 1.5 seconds each. Foreground and background work shared 100 tool slots. Median waits to the first model request in a new session were 17 and 16 ms respectively. Median turn times were 1.2 and 1.1 seconds. [Slow tool experiment](/benchmarks/#stress-cases)

## Single-machine throughput and recovery

- **[128 concurrent sessions](/benchmarks/#mixed)**. With 32 model permits, three simulated requests and two foreground tool calls per turn, throughput reached 38.5 turns per second. Median turn P99 across three runs was 3.5 seconds.
- **[50,000 sessions awaiting input](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/parked.txt)**. The engine used 68.3 MiB of resident memory. Its database occupied 393.8 MiB.
- **[30 process interruptions](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/crash.txt)**. All 600 turns completed. Of 700 tool calls, 124 were interrupted and no duplicate executions were observed. A missing result can still require [checking external state](/journal/recovery).

Multi-user and throughput experiments used an Apple M6 and snapshot `d1f258b`. Idle-session and recovery figures come from single runs on Apple M1 with v0.35.19. All used simulated workloads.

[Run the local lab](/app/experiment) · [All benchmarks](/benchmarks/) · [Shard takeover](/journal/takeover)
