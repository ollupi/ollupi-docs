---
description: First attempts, targeted reruns and per-task results for Ollupi with Qwen4 on Terminal-Bench 4.1.0, 2.1 and 2.0, with a downloadable CSV.
---

# Ollupi on Terminal-Bench

Ollupi used Qwen4 to run commands and edit files in containers. Each task’s verifier checked the final result. The table covers attempts through **December 27, 2026**. Reruns targeted failed and ungraded tasks, and the engine builds and model settings varied across runs. These results cannot be compared directly with official leaderboard scores.

| Suite version | [4.1.0](#tb41) | [2.1](#tb21) | [2.0](#tb20) |
| --- | ---: | ---: | ---: |
| Tasks covered | 49 | 78/89 | 81/89 |
| First attempts passed / graded | 2/47 | 43/75 | 28/70 |
| First attempt pass rate | 4.26% | 57.33% | 40.00% |
| Reruns | 8 | 64 | 14 |
| Latest attempts passed / graded | 3/49 | 60/76 | 30/77 |
| Latest pass rate | 6.12% | 78.95% | 38.96% |
| Still ungraded | 0 | 2 | 4 |

**The 2.0 evaluation is incomplete.** The two builds covered 81 of 89 tasks, leaving 8 untested. The latest pass rate of **38.96%** counts only the 77 graded tasks, of which 30 passed.

**Each task counts once in each pass rate.** A rerun replaces the previous result in the latest tally, even if the task regressed or went ungraded. Pass rates exclude ungraded tasks. Passing individual tests may still leave a task short of the verifier’s requirements.

[Download all 294 attempts (CSV)](/examples/terminal-bench-2026-12-27.csv) · [How to run the evaluations](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/README.md)

## 4.1.0 ran with half the time budget {#tb41}

The [first run of 49 tasks](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-4.1/README.md) yielded 2 passes, 45 failures and 2 ungraded tasks. Among the [8 targeted reruns](https://github.com/ollupi/ollupi/actions/runs/52043032217), `mp-checkpoint-consolidation` passed and both previously ungraded tasks failed. Keeping the first results for the other 41 tasks gives **3 passes and 46 failures**.

Both runs used `qwen4-35b-a3b` on Ubuntu 24.04 (amd64) in GitHub Actions with **50% of each task’s original agent time limit**. The rerun switched Ollupi from `de33975` to `8d7c172` and increased the context window from 131,072 to 1,000,000 tokens.

## How 2.1 reached 78.95% {#tb21}

Of the [78 selected tasks](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-2.1/attempts.md), 43 ran once and 35 accounted for 64 reruns. The latest attempts yielded **60 passes and 16 failures**. Two tasks remain ungraded, `qemu-alpine-ssh` and `qemu-startup`. The 60 passes represent **78.95%** of the 76 graded tasks or **76.92%** of all 78 selected tasks.

The [local queue](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-2.1/local/README.md) used an arm64 runner with Ollupi `9d6e482`, running the first 37 tasks with `local/qwen4` and the last 3 with `qwen4-35b-a3b`. [Four GitHub Actions runs](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-2.1/ci/README.md) used the latter model on Ubuntu 24.04 (amd64) with the original time limits across three engine builds.

## 2.0 stopped after 16 of 54 planned tasks on v0.35.47 {#tb20}

When the [v0.35.47 run paused](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-2.0/recovery/status.md), Ollupi had finished **16 of 54 planned tasks** (2 first attempts and 14 reruns). Three tasks were interrupted and 35 had yet to start. The latest tally keeps the v0.35.41 results for those 38 tasks and for 27 tasks that had already passed and were left out of the rerun.

The [local Qwen4 runs](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-2.0/README.md) used a Linux arm64 runner and amd64 task images on an Apple M6. Ollupi v0.35.41 and v0.35.47 both included a working directory adjustment for the evaluation and used the original time limits.

The [14 reruns](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-2.0/attempts.md) resolved 7 previously ungraded tasks. Two passed and five failed. The graded total grew from 70 to 77, leaving **30 passes, 47 failures and 4 ungraded tasks**.

## Other measurements {#other}

The [offline Qwen4 report](/benchmarks/offline) covers verdicts, timing and repeated attempts for 10 in-house tasks. See [runtime performance](/benchmarks/) for throughput and latency.

For grading coverage, reruns and token costs, see [agent evaluation methods](/benchmarks/agent-method).
