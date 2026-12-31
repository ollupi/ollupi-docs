# 本地 Qwen4 离线任务

Ollupi 连接本机 Qwen4，完成代码检索、表格计算、日志排查和连续追问等 10 道自建任务。**首次作答通过了 10 道题的全部 30 项检查**。检查覆盖指定事实、数值、文件结构和单元测试。关键词命中仍可能漏掉内容错误，不能据此估计日常任务的成功率。

## 每道题花了多久

2026 年 12 月 13 日，在 Apple M6 上串行运行。Ollupi 使用 v0.35.41 加评测工作目录适配，每题使用独立工作区，作答时限 300 秒。模型服务的缓存可能跨题保留。首轮作答合计 174.98 秒，包含 42 次模型响应、68 次工具调用。

| 任务 | 通过检查数 | 作答秒数 |
| --- | ---: | ---: |
| 解释跨文件的代码逻辑 | 2 | 25.82 |
| 定位常量定义 | 2 | 12.83 |
| 汇总 2 万行销售数据 | 6 | 6.32 |
| 修复发票测试 | 2 | 16.65 |
| 连续三次对话 | 3 | 13.40 |
| 排查 3 万行日志 | 4 | 29.76 |
| 不调用工具回答问题 | 1 | 8.93 |
| 比较三份笔记 | 5 | 8.97 |
| 在 30 份笔记中查找事实 | 4 | 7.57 |
| 汇总 30 份笔记并写入文件 | 1 | 44.73 |

[首轮逐题数据](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/offline-qwen4/offline.json) · [任务定义与运行方法](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/README.md#local-offline-probe-on-macos)

## 同一题重复三次

从首轮选出 3 题，各重复 3 次，**9 次均通过**。下表只统计重复作答。输入 token 包含缓存命中。

| 任务 | 作答秒数 | 输入 token |
| --- | ---: | ---: |
| 修复发票测试 | 13.12–16.41 | 51,772–80,384 |
| 汇总销售数据 | 7.17–20.25 | 25,665–80,826 |
| 连续三次对话 | 10.11–12.48 | 51,142–60,817 |

销售数据汇总的三次作答分别用文件工具读取 30、20 和 2,000 行。最后一次还重试了命令，耗时最长。仅凭这三次记录无法区分读取行数和重试各占多少时间。

[重复作答数据](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/offline-qwen4/repeat.json) · [完整实验记录](https://github.com/ollupi/ollupi/blob/acc9cdc9249f56b8ba15d5176953b81d26d66977/eval/results/offline-qwen4/README.md) · [独立统计的 Terminal-Bench 结果](/zh/benchmarks/terminal-bench)

解读通过率、复测和 token 消耗，见 [Agent 任务评测方法](/zh/benchmarks/agent-method)。
