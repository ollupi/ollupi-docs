# Offline tasks with local Qwen4

Ollupi used a local Qwen4 server to search code, aggregate data, investigate logs and answer follow-up questions. **All 10 in-house tasks passed all 30 checks on the first attempt.** The checks cover selected facts, numbers, file structure and unit tests. Keyword matches can miss substantive errors, so these scores cannot predict success on everyday work.

## Time per task

The tasks ran serially on an Apple M6 on December 13, 2026. Ollupi v0.35.41 included a working directory adjustment for evaluation. Each task had a fresh workspace and a 300-second time limit. Model cache entries could persist between tasks. The first attempts took 174.98 seconds of agent time in total, with 42 model responses and 68 tool calls.

| Task | Checks passed | Agent time (s) |
| --- | ---: | ---: |
| Explain code across files | 2 | 25.82 |
| Locate a constant | 2 | 12.83 |
| Aggregate 20,000 sales rows | 6 | 6.32 |
| Fix invoice tests | 2 | 16.65 |
| Follow a three-message thread | 3 | 13.40 |
| Diagnose a 30,000-line log | 4 | 29.76 |
| Answer without tools | 1 | 8.93 |
| Compare three notes | 5 | 8.97 |
| Find a fact in 30 notes | 4 | 7.57 |
| Write a summary of 30 notes | 1 | 44.73 |

[First attempts](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/offline-qwen4/offline.json) · [Task definitions and commands](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/README.md#local-offline-probe-on-macos)

## Three repeats per task

Three selected tasks ran three more times each. **All nine attempts passed.** The ranges exclude the first attempts. Input tokens include cache hits.

| Task | Agent time (s) | Input tokens |
| --- | ---: | ---: |
| Fix invoice tests | 13.12–16.41 | 51,772–80,384 |
| Aggregate sales data | 7.17–20.25 | 25,665–80,826 |
| Follow a three-message thread | 10.11–12.48 | 51,142–60,817 |

The file tool read 30, 20 and 2,000 lines across the three sales runs. The last run also retried a command and took the longest. Three observations cannot isolate how much time either change added.

[Repeat data](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/offline-qwen4/repeat.json) · [Full report](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/offline-qwen4/README.md) · [Separate Terminal-Bench results](/benchmarks/terminal-bench)

For grading coverage, reruns and token costs, see [agent evaluation methods](/benchmarks/agent-method).
