---
description: Ollupi 使用 Qwen4 在 Terminal-Bench 4.1.0、2.1 和 2.0 上的首次作答、定向复测与逐题判分，含 CSV 下载。
---

# Ollupi 在 Terminal-Bench 上的表现

Ollupi 使用 Qwen4 在容器里执行命令、修改文件，由每道题的验证器检查最终结果。下表汇总截至 **2026 年 12 月 27 日** 的正式作答。复测集中在未通过和未判分的题目，各批次的引擎和模型配置也有变化，因此这些结果不能直接与官方榜单比较。

| 题库版本 | [4.1.0](#tb41) | [2.1](#tb21) | [2.0](#tb20) |
| --- | ---: | ---: | ---: |
| 覆盖题数 | 49 | 78/89 | 81/89 |
| 首次通过 / 已判分 | 2/47 | 43/75 | 28/70 |
| 首次通过率 | 4.26% | 57.33% | 40.00% |
| 重跑次数 | 8 | 64 | 14 |
| 最新通过 / 已判分 | 3/49 | 60/76 | 30/77 |
| 最新通过率 | 6.12% | 78.95% | 38.96% |
| 仍未判分 | 0 | 2 | 4 |

**2.0 评测尚未完成。** 89 题中，两版引擎共测了 81 题，另有 8 题未测。最新通过率 **38.96%** 只计入已判分的 77 题，其中 30 题通过。

**每题只计一次。** 首次取最早一次作答，最新取最后一次，即使退步或未判分也会覆盖旧结果。通过率只计算已判分的题。部分测试用例通过，整题仍可能未通过。

[下载全部 294 次作答记录（CSV）](/examples/terminal-bench-2026-12-27.csv) · [评测运行方法](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/README.md)

## 4.1.0 的作答时限减半 {#tb41}

[首轮 49 题](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-4.1/README.md)有 2 题通过、45 题未通过、2 题未判分。[定向复测 8 题](https://github.com/ollupi/ollupi/actions/runs/52043032217)后，新增通过 `mp-checkpoint-consolidation`，两道原先未判分的题均判为未通过。其余 41 题沿用首轮记录，合计 **3 题通过、46 题未通过**。

两轮都在 GitHub Actions 的 Ubuntu 24.04（amd64）上使用 `qwen4-35b-a3b`，作答时限均为原题的 **50%**。复测时 Ollupi 从 `de33975` 换到 `8d7c172`，上下文窗口从 131,072 增至 1,000,000 tokens。

## 2.1 的 78.95% 如何计算 {#tb21}

[78 道题](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-2.1/attempts.md)中，43 题只跑一次，35 题共重跑 64 次。按每题最新记录，**60 题通过、16 题未通过**。`qemu-alpine-ssh` 和 `qemu-startup` 仍未判分。按已判分的 76 题算，通过率为 **78.95%**。按全部 78 道入选题算，通过率为 **76.92%**。

[本地队列](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-2.1/local/README.md)使用 arm64 运行器和 Ollupi `9d6e482`，前 37 题用 `local/qwen4`，后 3 题用 `qwen4-35b-a3b`。[四批 GitHub Actions 评测](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-2.1/ci/README.md)在 Ubuntu 24.04（amd64）上使用后者，按原题时限运行，涉及三个引擎构建。

## 2.0 新版评测在完成 16 题后暂停 {#tb20}

Ollupi v0.35.47 [暂停评测时](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-2.0/recovery/status.md)，计划中的 54 题只完成了 **16 题**（2 题首次作答、14 题重跑）。其余 38 题中，3 题中断，35 题尚未开始。汇总表沿用这 38 题在 v0.35.41 上的结果，另有 27 题在旧版已通过，未安排重跑。

[本地 Qwen4 评测](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-2.0/README.md)在 Apple M6 上使用 Linux arm64 运行器和 amd64 任务镜像，先后测试了带评测工作目录适配的 Ollupi v0.35.41 和 v0.35.47，沿用原题时限。

[14 次重跑](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/terminal-bench-2.0/attempts.md)让 7 道原先未判分的题得到判分，其中 2 题通过、5 题未通过。已判分题数从 70 增至 77，最新结果为 **30 题通过、47 题未通过、4 题未判分**。

## 其他测量 {#other}

[本地 Qwen4 离线任务](/zh/benchmarks/offline)单独报告 10 道自建任务的判分、耗时和重复作答差异。运行时的并发与延迟见[性能基准](/zh/benchmarks/)。

解读通过率、复测和 token 消耗，见 [Agent 任务评测方法](/zh/benchmarks/agent-method)。
