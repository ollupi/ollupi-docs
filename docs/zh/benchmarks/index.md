# 并发、吞吐与延迟

把模型并发上限设为 32，向一万个对话各发一条消息，**Ollupi v0.35.57** 平均每秒完成 **100.2 轮**。换成每轮三次模型请求、两次工具调用的负载，128 个并发会话每秒完成 **38.1 轮**，整轮延迟 **P50 为 3.1 秒，P99 为 3.5 秒**。

[运行时测量方法](/zh/benchmarks/method)说明首次请求等待和整轮耗时。每次通过成本见 [Agent 任务评测方法](/zh/benchmarks/agent-method#cost)。

2026 年 12 月 28 日，在 Apple M6（12 逻辑核、32 GiB）、macOS 27.2.1、Go 1.27.5 arm64 上串行运行。每次使用独立的 SQLite 数据库，经过真实调度器与 HTTP 模型客户端。模型和工具耗时均为模拟值，未经过网关。真实模型的任务完成情况见 [Terminal-Bench](/zh/benchmarks/terminal-bench)。

## 一万个对话同时等待回复 {#burst-10k}

**放行后 99.8 秒，10,000 轮全部完成，平均每秒 100.2 轮。** 每个对话只提交一条消息，模拟模型延迟 300 ± 50 毫秒，不调用工具。会话执行槽位、模型连接和模拟服务的并发上限均为 32。

| 观测项 | 本次结果 |
| --- | ---: |
| 提交全部消息，计时单列 | 8.80 秒 |
| 从提交各自的消息到该轮结束，P50 / P99 | 55.2 / 98.9 秒 |
| 模拟服务收到的请求 / HTTP 429 | 10,005 / 4 |
| 瞬时在途请求峰值 | 33 |
| 失败轮次 | 0 |
| 压测进程采样峰值常驻内存 | 87 MiB |

`-hold` 让模拟模型等到全部消息提交后才开始返回结果。服务端先统计在途请求，再检查上限，所以峰值可以超过 32。请求被限流和整轮失败分别计数。

[首页回放](/zh/#concurrency)使用约每 250 毫秒记录一次的[采样数据](/examples/v0.35.57/burst-10k.csv)，放行时归零，最后一帧取自[本轮汇总](/examples/v0.35.57/burst-10k.txt)。[v0.35.49 同条件记录](/zh/benchmarks/history#burst-10k)为 95.6 秒。两版各跑一次，无法单独判断版本变化的影响。

## 加入工具后，增加会话数有什么代价 {#mixed}

**从 128 增至 512 个会话，吞吐从每秒 38.1 轮增至 39.4 轮，整轮 P50 从 3.1 秒升至 12.7 秒，P99 从 3.5 秒升至 13.0 秒。** 做[容量规划](/zh/integrate/capacity)时，应同时看每秒完成的轮数和用户能接受的等待时间。

单用户，每个会话连续跑两轮。每轮发起 3 次模拟模型请求（各 250 ± 20 毫秒），执行 2 次前台工具调用（各 100 毫秒）。会话槽位 32 个，工具槽位 100 个。每轮从提交消息前计时，直到收到 `TurnEnded`。

| 并发会话 | 轮/秒 | 整轮 P50 | 整轮 P99 |
| ---: | ---: | ---: | ---: |
| 32 | 27.1 | 1.3 秒 | 1.4 秒 |
| 128 | 38.1 | 3.1 秒 | 3.5 秒 |
| 512 | 39.4 | 12.7 秒 | 13.0 秒 |

128 档各列取三次测量的中位数，吞吐范围为每秒 37.4–38.7 轮，P99 为 3.5–3.9 秒。其余两档各跑一次。五次共完成 1,856 轮，失败 0 轮。[五次原始输出](/examples/v0.35.57/steady.txt)

### 开发版的五档并发 {#development}

同日的[开发版 `fc82499`](https://github.com/ollupi/ollupi/commit/fc82499da50e036ae22fe8bedcedecf0d7669eae)调整了会话、模型请求和工具调用的调度。沿用上述混合负载，各档各测一次。五档共完成 1,984 轮，失败 0 轮。机器同时有其他活动，部分测量期间有编译任务。各次测量不能单独说明代码改动带来的性能差异。

| 并发会话 | 轮/秒 | 整轮 P50 | 整轮 P99 |
| ---: | ---: | ---: | ---: |
| 32 | 27.4 | 1.3 秒 | 1.3 秒 |
| 64 | 36.4 | 1.6 秒 | 1.9 秒 |
| 128 | 37.6 | 3.1 秒 | 3.8 秒 |
| 256 | 39.1 | 6.2 秒 | 6.8 秒 |
| 512 | 38.0 | 12.4 秒 | 14.5 秒 |

[开发版压测日志](/examples/fc82499/steady.txt) · [多用户共享额度与长工具实验](/zh/runtime#cohorts)

## 复测方法

正式版在 [v0.35.57 源码](https://github.com/ollupi/ollupi/tree/v0.35.57/bench)根目录运行。首次编译环境见[本机实验](/zh/app/experiment)。`-probe 1h` 避免短测中插入额外对话。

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

## 其他负载与历史数据

- <span id="shared-window"></span>[多用户排队时间](/zh/runtime#limits)测量一名用户增加会话时，其他八人要等多久才能发出首次请求。
- <span id="connections"></span>[WebSocket 容量与重连](/zh/benchmarks/connections)分别记录空闲连接和分片重启后的恢复时间。
- <span id="async"></span>[12 月 18 日的异步调度压测](/zh/benchmarks/history#async)包含<span id="stress-cases"></span>[长工具、突发与持续运行](/zh/benchmarks/history#stress-cases)。
- <span id="v0-35-19-原生基准"></span>[v0.35.19 原生基准](/zh/benchmarks/history#v0-35-19-原生基准)包含 50,000 个等待输入的会话和 30 次进程中断实验。
- <span id="v0-18-0-历史基线与横向对比"></span>[v0.18.0 历史基线与横向对比](/zh/benchmarks/history#v0-18-0-历史基线与横向对比)

::: details 按主题查找 v0.18.0 数据

**资源与并发**　<span id="对比"></span>[对比](/zh/benchmarks/history#对比) · <span id="容量"></span>[容量](/zh/benchmarks/history#容量) · <span id="内存"></span>[内存](/zh/benchmarks/history#内存) · <span id="突发"></span>[突发](/zh/benchmarks/history#突发)

**调度与恢复**　<span id="后台调用"></span>[后台调用](/zh/benchmarks/history#后台调用) · <span id="恢复"></span>[恢复](/zh/benchmarks/history#恢复) · <span id="多用户"></span>[多用户](/zh/benchmarks/history#多用户) · <span id="分片"></span>[分片](/zh/benchmarks/history#分片)

**其他负载**　<span id="故障与长尾"></span>[故障与长尾](/zh/benchmarks/history#故障与长尾) · <span id="沙箱里的命令"></span>[沙箱里的命令](/zh/benchmarks/history#沙箱里的命令) · <span id="混合负载与子-agent"></span>[混合负载与子 agent](/zh/benchmarks/history#混合负载与子-agent) · <span id="长跑"></span>[长跑](/zh/benchmarks/history#长跑) · <span id="连接"></span>[连接](/zh/benchmarks/history#连接)

**复核方法**　<span id="推不出的"></span>[推不出的](/zh/benchmarks/history#推不出的) · <span id="复现"></span>[复现](/zh/benchmarks/history#复现) · <span id="代码位置"></span>[代码位置](/zh/benchmarks/history#代码位置)

:::
