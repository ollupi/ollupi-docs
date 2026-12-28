# WebSocket 容量与重连

## 单分片直连能维持多少空闲连接 {#connections}

2026 年 12 月 18 日，**单个分片（shard）维持了 85,000 个空闲 WebSocket 连接，连续 180 秒零掉线。** 压测端与网关在同一台 Apple M6（12 个逻辑核心、32 GiB）上运行，使用 macOS arm64 和 Go 1.27.5。[被测源码](https://github.com/ollupi/ollupi/commit/2ea605bb6bfa3d96ca0d439b5fac3c48bd23b32f)保留默认准入和心跳配置。测试未启用 TLS 或模型推理。

![单分片在线连接增至 85,000 后连续 180 秒零掉线，90,000 档累计掉线 143 次](/images/bench-connections-zh.svg)

每个测试用户通过本机回环直连网关，完成 WebSocket 握手和 JSON-RPC `initialize` 请求与响应后才计为在线。驻留期间客户端持续读取消息，网关每 30 秒发一次 Ping，客户端自动回复 Pong。压测端未发起对话，也未模拟持续的业务消息或流式输出。

| 目标连接数 | 驻留结束在线数（客户端 / 网关） | 掉线次数 | 分片常驻内存 | 成功心跳 P99 上界峰值 |
| ---: | ---: | ---: | ---: | ---: |
| 80,000 | 80,000 / 80,000 | 0 | 4,825.3 MiB | 32.8 ms |
| 85,000 | 85,000 / 85,000 | 0 | 4,937.1 MiB | 1.31 s |
| 90,000 | 89,998 / 89,999 | 143 | 5,163.9 MiB | 6.29 s |

每档驻留 180 秒。心跳列取各采样窗口 P99 所在直方图区间上界的最大值。85,000 档已有部分成功心跳接近 15 秒的超时阈值。90,000 档的 143 次掉线全部对应网关心跳超时关闭，重连恢复了大部分连接。两端结束快照分别采集，因未恢复满额，压测在这一档结束。单次短测无法确定长期容量上限。

[完整报告与复现命令](https://github.com/ollupi/ollupi/blob/b6faaa86be167b26de5e1c6427d3b94198b60bc2/bench/results/conns-2026-12-18/ladder.md) · [压测日志](https://github.com/ollupi/ollupi/blob/2864e66a12ffbb46da389d78c97727eb65c45acd/bench/results/conns-2026-12-18/ladder.log) · [宿主机采样](https://github.com/ollupi/ollupi/blob/2864e66a12ffbb46da389d78c97727eb65c45acd/bench/results/conns-2026-12-18/ladder-host.log)

[另一次业务消息实验](https://github.com/ollupi/ollupi/blob/2864e66a12ffbb46da389d78c97727eb65c45acd/bench/results/v0.35.19/shards.txt)在 Apple M1 上运行 v0.35.19。64 名测试用户各用一条 WebSocket 连接，每条承载 64 个会话。单分片直连时，在模拟模型和工具负载下共完成 12,288 轮对话，吞吐为 95.1 轮/秒。85,000 条连接同时收发消息时的吞吐量仍待测量。

## 分片重启后，用户多久能重新上线 {#reconnect}

同一天的[路由实验](https://github.com/ollupi/ollupi/blob/v0.35.57/bench/results/conns-2026-12-18/README.md)使用 `3be794d` 加当时的压测改动。10,000 名用户通过路由器连接同一分片，驻留 65 秒后只重启分片，路由器保持在线。分片重启用了 **65 毫秒**，最后一名用户重新完成初始化用了 **51.2 秒**。

| 从重启开始计时 | 首次恢复用时 |
| --- | ---: |
| 50% 的用户 | 23.6 秒 |
| 95% 的用户 | 46.0 秒 |
| 99% 的用户 | 48.9 秒 |

网关保留每秒 200 个新连接的默认持续准入速率，允许突发 400 个。恢复期间共记录 76,230 次带重试提示的拒绝，同一用户可能多次重试。按用户去重后，10,000 人全部恢复。此项只跑了一次，时间包含故障检测和重新握手。

[路由与重连日志](https://github.com/ollupi/ollupi/blob/v0.35.57/bench/results/conns-2026-12-18/router.log) · [会话吞吐与延迟](/zh/benchmarks/) · [分片接管](/zh/journal/takeover)
