<script setup>
import SchedulingChart from '../.vitepress/theme/SchedulingChart.vue'
</script>

# Multi-user queueing

How long do eight users wait to reach the model as a ninth user adds sessions? On Ollupi v0.35.57, **1,152 sessions** on the heavy account left the others waiting a median **10 ms**, or 14 ms on repeat. With **1,408 sessions** on that account, the two medians reached **1,339 and 1,355 ms**. [Compare the development build](#comparison)

## First request wait on v0.35.57 {#time-to-the-first-request}

The chart measures only the other eight users, from submission until the simulated provider receives the first request. P50 shows the median. P99 shows how long the slower requests waited. An asterisk marks a second run with the same settings.

<SchedulingChart />

At 1,408 heavy sessions, the other eight users finished 165 and 113 turns in the two runs. P99 reached 2,368 and 4,973 ms respectively. Each session submits again only after its previous turn finishes. Longer waits produce fewer observations, making P99 more sensitive to individual requests. [All nine runs](/examples/v0.35.57/users-9.txt)

## How two limits affect waiting {#limits}

<span id="where-work-waits"></span>

The [v0.35.57 scheduler](https://github.com/ollupi/ollupi/blob/v0.35.57/schedule/schedule.go) buffers **1,024** ready sessions and can own **1,280** sessions by default. A session waiting for a model releases its execution slot but still counts toward the ownership limit. Even users with independent model quotas can wait for the scheduler to take ownership.

The eight other users kept 32 sessions active in total. With 1,248 heavy sessions, the total reached 1,280 and median wait for the others was 24 ms. Adding another 32 sessions raised the median to 182 ms. Results varied across runs and cannot establish a capacity limit for other deployments.

The [December 18 development snapshot](/benchmarks/history#shared-window) set both limits to 1,024. [Follow-up tests](https://github.com/ollupi/ollupi/blob/v0.35.57/bench/results/owner-limit-2026-12-18.txt) held the ready queue constant and raised only the ownership limit from 1,024 to 1,280. At 1,184 total sessions, median waits dropped from 1,287 and 1,334 ms to 7 ms in both pairs.

## Same workload on the development build {#comparison}

The [development build `fc82499`](https://github.com/ollupi/ollupi/commit/fc82499da50e036ae22fe8bedcedecf0d7669eae) ran on the same Mac with matching settings. Each cell shows both measurements for the other eight users in run order. With 1,408 heavy sessions the development build recorded lower median waits in both runs. The builds ran in separate batches with other processes active. These results cannot predict production waits.

| Heavy sessions | Build | Wait P50 (ms) | Wait P99 (ms) | Turns |
| ---: | --- | ---: | ---: | ---: |
| 1,152 | `v0.35.57` | 10 / 14 | 631 / 643 | 1,423 / 1,092 |
| 1,152 | `fc82499` | 10 / 12 | 665 / 644 | 1,451 / 1,235 |
| 1,408 | `v0.35.57` | 1,339 / 1,355 | 2,368 / 4,973 | 165 / 113 |
| 1,408 | `fc82499` | 113 / 22 | 1,718 / 812 | 634 / 1,049 |

[Four development runs](/examples/fc82499/users-9.txt) used the nine-user command below with the loop list changed to `1152 1408 1408 1152`.

## Shared quotas and slow tools on the development build {#cohorts}

A separate suite on December 28, 2026 used the [scheduler in development build `fc82499`](https://github.com/ollupi/ollupi/blob/fc82499da50e036ae22fe8bedcedecf0d7669eae/docs/scheduling.md). Four heavy users started three seconds before eight regular users joined with four sessions each. All users submitted for eight seconds together, then the driver drained the remaining work. Each turn made one simulated request lasting 150 ± 20 ms.

**Regular users’ waits** cover every turn, while completions count only the eight seconds of joint submissions. Separate quotas gave each heavy user eight permits and each regular user four. The shared case pooled 64 permits across all 12 users.

| Sessions per heavy user | Quota | Wait P50 / P99 (ms) | Turns in 8 s |
| ---: | --- | ---: | ---: |
| 512 | Separate | 50.1 / 736.6 | 999 |
| 512 | Shared | 55.2 / 2,775.1 | 584 |
| 768 | Separate | 44.3 / 989.8 | 731 |
| 768 | Shared | 80.7 / 1,992.4 | 552 |

**The slow-tool test** shared 16 tool slots with a cap of 12 per user. Four heavy users kept 12 sessions each calling four-second tools. Four others used 50 ms tools and four only chatted. The short-tool group finished 286 turns in eight seconds. Full turn times reached 369.7 ms at P50 and 1,605.1 ms at P99, including queueing and model requests before and after each call.

These five workloads ran once each on an Apple M6 (32 GiB, macOS 27.2.1, Go 1.27.5 arm64) with other processes active. All 21,780 turns including warm-up and drain completed without failures or HTTP 429 responses. [Group results](/examples/fc82499/cohorts.csv) · [Run totals](/examples/fc82499/runs.csv)

## Reproduce the nine-user runs

The tests ran on December 28, 2026 on an Apple M6 (32 GiB), macOS 27.2.1 and Go 1.27.5 arm64. Eight users each held four sessions with four model permits apiece. The heavy account had 16 separate permits. All shared 32 execution slots. Each turn made one simulated model request lasting 150 ± 20 ms. The driver submitted for eight seconds per run and then waited for all outstanding turns.

```sh
go build -tags sqlite_fts5 -o runner ./bench
for h in 128 960 1056 1152 1152 1248 1280 1408 1408; do
  ./runner users -users 8 -c 4 -heavy "$h" -calls 4 -heavy-calls 16 \
    -slots 32 -d 8s -latency 150ms -jitter 20ms -rounds 0
done
```

<span id="single-machine-throughput-and-recovery"></span>[Local lab and prerequisites](/app/experiment) · [Capacity planning](/integrate/capacity) · [Throughput and latency](/benchmarks/) · [Single-machine recovery](/benchmarks/history#v0-35-19-native-suite)
