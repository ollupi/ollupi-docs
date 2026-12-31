# 运行时性能测量方法 {#评测口径与复现}

测量调度、存储和资源限额时，用模拟提供者固定模型和工具的延迟。比较真实任务的通过率、token 消耗或工具披露策略，请看 [Agent 任务评测方法](/zh/benchmarks/agent-method)。

| 要回答的问题 | 固定条件 | 首先检查 | 再比较 |
|---|---|---|---|
| [连接容量](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/bench/README.md#websocket-connection-capacity) · 单个分片能维持多少空闲连接 | 客户端与网关位置、路由、端口、准入、握手并发与驻留时长 | 两端在线数、掉线、拒绝、重连失败 | 心跳延迟、关闭原因、分片与客户端各自的 RSS 和文件描述符 |
| [运行时性能](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/bench/README.md) · 同一台机器能承载多少工作 | 硬件、模拟模型与工具延迟、配额、负载和数据库起点 | 完成数、失败、429、饥饿或丢任务 | 吞吐量、首次请求等待、整轮 P95/P99、CPU、RSS、数据库读写 |

## 三种计时从哪里开始

| 读数 | 起止点 | 解读时要核对 |
|---|---|---|
| [空闲连接](/zh/benchmarks/connections) | WebSocket 完成 `initialize` 后到驻留结束 | 看两端在线数和累计掉线。重连会恢复在线数，心跳没有覆盖持续业务流量 |
| [整轮耗时](/zh/benchmarks/#mixed) | `App.Send` 调用前到 `TurnEnded` | 看每轮模型请求、工具次数和并发额度。经网关的测试还包含传输与通知 |
| [首次模型请求等待](/zh/runtime#cohorts) | 调用 `App.Send` 前到模拟服务收到首个请求 | 包含写库与构造请求，首个 token 的生成时间另计 |

在 [fc82499 的多用户实验](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/bench/results/scheduling-2026-12-28/README.md)中，4 名重用户先提交 3 秒，8 名普通用户再加入。完成量只计共同提交的 8 秒，延迟包含停止提交后才结束的轮次。读[分组数据](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/bench/results/scheduling-2026-12-28/cohorts.csv)时，`heavy` 为重用户，`chat` 为纯对话用户，`short` 为短工具用户。长工具组只有 76 轮，P99 等于当次最大值。名额分配见[调度粒度](/zh/engine/scheduling)。

## 重现

在[引擎仓库](https://github.com/ollupi/ollupi)根目录运行小规模回归检查。完整负载参数见 [bench 实验](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/bench/README.md)。

```sh
go test -tags sqlite_fts5 ./bench
```

<span id="每次通过的消耗"></span><span id="工具披露与缓存"></span>

要复现用户排队，按[本机实验](/zh/app/experiment)调整 `UserSlots`。复核[每次通过的消耗](/zh/benchmarks/agent-method#cost)或[工具披露与缓存](/zh/benchmarks/agent-method#tools)时使用真实任务记录。

## 单轮多次工具调用的写入量

同一轮内模拟 100 次模型响应。每次用三个事务分别提交模型响应和工具调用、工具启动、4 KiB 工具结果。模型每次使用 1,000 个输入 token 和 100 个输出 token。轮次入队后开始计数，测量结束时轮次仍在运行。用 SQLite 临时触发器统计每次更新的 `length(CAST(new.body AS BLOB))`，并比较新旧正文。

| 指标 | 迁移前（v46） | 四表实现（v48） |
|---|---:|---:|
| 更新 `turns` 的次数 | 300 | 100 |
| 其中正文没有变化的次数 | 200 | 0 |
| 累计写入的轮次 JSON 字节数 | 4,351,152 | 24,784 |
| 最后一次写入的轮次 JSON 字节数 | 28,465 | 250 |

这里仅统计 `turns.body` 的逻辑字节数。时间戳长度可能带来少量波动。表中没有计入条目、响应、索引和 WAL，不能直接据此推断磁盘写入量或吞吐提升。回归测试 [TestTurnHeaderWritesAndResponseHistory](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/store/sqlite/responses_test.go) 同时检查工具事件和零用量响应不会重写轮次，重启、分页和重试仍能取得响应明细。

### 条目索引

在 v48 测试库上用 `EXPLAIN QUERY PLAN` 核对各类查询，保留以下 13 个显式索引。前两个覆盖所有条目，其余 11 个只索引满足条件的条目。

| 查询 | 索引 |
|---|---|
| 会话分页、按轮次读取 | `items_thread_seq`、`items_turn_seq` |
| 按工具名查调用、检查用户附件、定位压缩边界 | `items_calls`、`messages_with_files`、`items_checkpoints` |
| 定位后台调用、按排队时间取任务 | `items_task_id`、`items_task_queue` |
| 压缩后找回用户请求、记忆、设备、会话授权、产物和已加载工具 | `prompt_users`、`prompt_memories`、`prompt_devices`、`prompt_grants`、`prompt_artifacts`、`prompt_loads` |

这些查询计划说明索引有对应的读取路径。评估是否删减索引，还需要对比实际负载下的查询频率、写入开销和数据库体积。
