# 监控服务并定位故障

客户端连不上时先检查网关。能对话却不能操作文件时，直接检查执行环境。<span id="关闭、备份与升级"></span>升级和恢复步骤见[服务器备份](/zh/operate/backup)。

| 现象 | 从哪里查 |
|---|---|
| 主机上的 `/healthz` 没有返回 200 | 检查网关进程、监听端口和[执行环境配置](/zh/operate/providers) |
| 主机正常，手机连不上 | 检查 [局域网证书和地址](/zh/operate/access)或[公网入口与 Access 凭据](/zh/operate/cloudflare-tunnel#verify) |
| 能收到文字，无法读写文件 | 检查 runner 地址、令牌、工作区和挂载权限 |
| 能接收消息，迟迟不开始执行 | 区分等待审批和排队，再检查[容量与限流](/zh/integrate/capacity) |

## 日志

引擎通过 Go 默认 `slog` 记录模型请求失败、模型目录更新失败、旧上传清理失败和用量补写失败等事件。宿主控制日志级别和输出位置。定位故障时还可以检查以下记录。

- **返回的错误。** `host.New`、`h.Run`、`h.Gateway.Serve`、`member.Run` 的错误都要由宿主记下。`h.Run` 返回非 nil 多半是读写库失败，`member.Run` 返回 `store: a later holder of the shard writes to it now` 是失去了租约；这两种都该让进程退出、由守护重启，并报警。
- **库里的记录。** 一轮失败的原因写在它的 `TurnEnded` 里，模型调用失败写成一个 `error` 条目，被切断的工具调用写在它的结果里。它们和对话一起存着，客户端也看得到。
- **feed。** 每次提交改变了什么，都发到 `h.Store.Feed()` 上，见下一节。

**分享前检查日志和错误详情。** [模型错误](/zh/engine/models#一次调用)可能带服务商消息或响应片段，原始错误也会写入 `slog`。排查限流通常只需状态码、尝试次数和耗时，避免直接转发原文。

## 监控

可以从以下三个地方查看引擎运行状态。

**feed。** `h.Store.Feed().SubscribeAll(fn)` 收到每一次提交的事件（`store.Event`）：`Change.Entries` 是这次提交的变更，`Change.Header` 是会话的最新状态。回调由 feed 的单一 dispatcher 串行执行，不在写事务 goroutine 上；但慢回调会阻塞所有后续事件，并延迟正在等待本批通知完成的 `Update`。回调只做快速、无阻塞的计数或入队：

```go
type counters struct {
	queued, completed, failed, interrupted, modelFailed, asked atomic.Int64
}

func (c *counters) hear(e store.Event) {
	if e.Change == nil {
		return
	}
	for _, entry := range e.Change.Entries {
		switch b := entry.Body.(type) {
		case conversation.TurnQueued:
			c.queued.Add(1)
		case conversation.TurnEnded:
			switch b.Status {
			case conversation.Completed:
				c.completed.Add(1)
			case conversation.Failed:
				c.failed.Add(1)
			case conversation.Interrupted:
				c.interrupted.Add(1)
			}
		case conversation.ModelFailed:
			c.modelFailed.Add(1)
		case conversation.ApprovalAsked, conversation.InputAsked:
			c.asked.Add(1)
		}
	}
}

// 装配后：sub := h.Store.Feed().SubscribeAll(c.hear)；退出时 sub.Close()
```

### 区分排队和模型耗时 {#model-time}

`agents, tasks := h.SchedulerStats()` 返回两组独立采样。`agents.WaitingModel` 统计等待连接名额的请求，`agents.RunningModel` 统计运行中的模型调用。`tasks.WaitingTool` 同时包含等待的前台调用和已进入就绪队列的后台任务。采样值无法还原某一次请求的排队时长。

使用内置 OpenAI 兼容客户端时，可以在传给 `h.Run` 的上下文上注册[请求指标](https://github.com/ollupi/ollupi/blob/v0.35.57/pkg/llm/metrics.go)。回调可能并发执行，收集端应快速返回。

```go
ctx = llm.WithRequestMetrics(ctx, func(m llm.RequestMetrics) {
    if m.Outcome == "started" {
        return
    }
    select {
    case samples <- m:
    default: // 消费者跟不上时丢弃本次样本
    }
})
```

这里的 `samples` 是宿主创建的带缓冲 `chan llm.RequestMetrics`。示例只保留结束事件，可直接读 `DurationMS`、`FirstChunkMS`、`Attempts` 与 `Outcome`。如需关联开始和结束事件，保留两种事件并按 `ID` 匹配。`Attempts` 中的 0 表示没有 HTTP 响应。计时从客户端取得名额并组装请求之后开始，含 SDK 重试。该接口不覆盖 Anthropic 和 Gemini 原生客户端。

自行包装 `Chat` 只能测到进入方法之后的时间。Host 先预约名额，再调用 `Chat`。仅嵌入 `llm.Client` 的包装器还会改变[限制器选择](/zh/integrate/extend)，可能引入第二次等待。要量首个请求等待时间，需另记提交时间和模型服务收到请求的时间。

### 只读查询

运行库记录持久化的可运行状态。内存中的接管、排队和执行计数请查 `SchedulerStats`。以下命令以只读方式打开库。

```sh
sqlite3 "file:/srv/ollupi/data/store.sqlite?mode=ro"
```

处理运行中的库时，保持 `-wal`、`-shm` 与主库的关系完整。只读打开失败时，先按照[备份步骤](/zh/operate/backup)取得一致的副本。

```sql
-- 顶层会话的状态：idle、active、waitingOnApproval、waitingOnUserInput、waitingOnClient
SELECT status, count(*) FROM threads WHERE parent_id IS NULL GROUP BY status;

-- 可运行的会话（在槽位里跑的，加上等槽位的），按用户
SELECT user_id, count(*) FROM threads WHERE runnable_since IS NOT NULL GROUP BY user_id;

-- 根会话优先的候选顺序。实际派发还受当前接管、恢复和用户上限影响
SELECT id, user_id, parent_id IS NOT NULL AS subagent, runnable_since FROM threads
WHERE runnable_since IS NOT NULL ORDER BY parent_id IS NOT NULL, runnable_since, id LIMIT 20;

-- 自己在等审批、用户回答或客户端设备的会话，按用户
SELECT user_id, own_status, count(*) FROM threads
WHERE own_status IN ('waitingOnApproval', 'waitingOnUserInput', 'waitingOnClient') GROUP BY user_id, own_status;

-- 最近失败的轮次和原因
SELECT thread_id, id, json_extract(body, '$.Ended.Reason'), json_extract(body, '$.Ended.At') FROM turns
WHERE json_extract(body, '$.Ended.Status') = 'failed' ORDER BY ended_seq DESC LIMIT 20;

-- 还没结束的轮次（当前的加排队的）
SELECT count(*) FROM turns WHERE ended_seq IS NULL;

-- 这个库认的 epoch：最后一次拿到这个分片的持有者写下的
SELECT epoch FROM shard_epoch;
```

目录库：

```sql
-- 每个分片的地址、是否接新用户、报的负载、有没有持有者、租约还剩多少毫秒（只在有持有者时有意义）
SELECT id, address, accepting, load, owner <> '' AS held, epoch,
  expires_at - CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER) AS ms_left
FROM shards;

-- 每个分片放了多少用户
SELECT shard_id, count(*) FROM placements GROUP BY shard_id;
```

以上 9 条查询已在[引擎 cc0d144](https://github.com/ollupi/ollupi/commit/cc0d14421338a76740b0dc95de596d5cf90ee581)新建的运行库和目录库上只读执行通过。查询只展示数据库中的记录。判断瓶颈还需结合[调度器采样](/zh/integrate/capacity#判断哪个上限在卡)。

## 故障排查

启动阶段的报错（名字、外部 sandbox provider、权限、SQLite、模型目录 dial、网关认证）列在[把引擎嵌进服务](/zh/integrate/embed#启动校验与常见错误)，这里不重复。

| 现象 | 原因 | 处理 |
|---|---|---|
| 启动报 `storage: open <路径>: invalid uri authority: ...` | `Home` 或目录库给的是相对路径 | 传绝对路径 |
| 启动报 `... the database is at schema version N, from a newer version of this program; this one knows up to M` | 用旧二进制打开了新版本升级过的库 | 换回新二进制；没有回滚，见上文"升级" |
| `member.Run` 一直不返回，进程不监听 | 另一个进程持有这个分片的租约，这个进程在当备用 | 正常的备用状态。查目录库的 `shards`：持有者已经死了时，要等租约过期 |
| `member.Run` 返回 `shard <id>: store: a later holder of the shard writes to it now`，进程退出 | 续约失败超过 0.9 TTL，或别的进程拿走了分片 | 让守护进程把它重启成备用；查目录库为什么写不进（磁盘、锁、卡住的进程） |
| `h.Run` 或某一轮的错误里出现 `store: a later holder of the shard writes to it now` | 进程失去租约后还在写，被 epoch 围栏挡住 | 说明 `member.Run` 取消 ctx 之后还有组件在用这个库，宿主要把它们放进 `serve` 里一起停 |
| 客户端 403 `host not allowed` | 请求的 `Host` 不在本机名字和 `AllowedHosts` 里；经路由器转发时是分片地址的主机名 | 把对外域名或分片地址的主机名加进 `AllowedHosts` |
| 客户端 401 `invalid or missing gateway token` | 没带令牌、令牌放在了 URL 里，或 `Authenticate` 返回 `auth.ErrUnknownToken` | 用 `Authorization: Bearer`，浏览器用 `ollupi.token` 子协议，见[网关协议](https://github.com/ollupi/ollupi/blob/v0.35.57/gateway/protocol.go) |
| 分片回 503 `the token cannot be checked now; try again` | `Authenticate` 返回了 `ErrUnknownToken` 以外的错误，或超过 10 秒 | 查登录系统 |
| 分片回 503 `this user is not served here now; try again` | `Admit` 拒绝：用户放在别的分片，或目录库查不了 | 客户端只连路由层；核对分片进程的 `ID` 和目录库 |
| 分片回 503 `too many connections are starting; try again` | 新连接超过准入速率（默认每秒 200，突发 400），常见于重启后 | 客户端按 `Retry-After` 回来即可；要更快可调 `Gateway.Connections`，见 [Config 参考](/zh/integrate/config#gateway-options) |
| 分片回 500 `the user could not be made ready` | 第一次连接时建用户的写入失败 | 查库：磁盘、文件权限、是否已失去租约 |
| 路由器回 503 `no shard can take this user now` | 新用户没有可放的分片（没有分片接新用户），或令牌查不了，或目录库查不了 | 起一个 `Accepting: true` 的分片进程；查登录系统和目录库 |
| 路由器回 503 `no process holds the user's shard now; try again` | 用户的分片没有持有者 | 起那个分片的进程，或等备用接管 |
| 路由器回 503 `the user's shard cannot be reached now; try again` | 持有者死了而租约还没过期，或地址不通 | 换手时等备用接管，客户端退避重连；持续出现时查 `shards.address` 和进程 |
| 连接被关，4000 `replaced by a newer connection` | 同一用户开了第 5 条连接，最老的一条被顶掉 | 协议规定客户端不自动重连，见[断线恢复](/zh/journal/submission) |
| 连接被关，1008 `client is not reading fast enough` | 发给客户端的待发数据超过 16 MiB | 客户端要持续读连接，不要在读循环里做慢操作 |
| 连接被关，1001 `connection reached its age; reconnect` | 连接到了寿命（15 到 20 小时之间随机） | 正常，客户端重连 |
| 发消息被拒：`the conversation has 20 messages waiting already; ...` | 这个会话已有 20 轮排在当前轮次后面 | 等前面的开始，或中断 |
| 一轮失败：`the turn reached its time limit of ...` | 从接管起超过 `RunLimit`，含模型和前台工具等待 | 见[容量规划与限流](/zh/integrate/capacity#调大调小的后果) |
| `model request failed (HTTP 429)` | 服务商拒绝该次请求 | 查看 `Attempts`、请求与 token 速率、账户余额及并发上限。单凭 429 无法推断重试次数 |
| 一轮失败：`... (HTTP 401)` 或 `(HTTP 404)` | 密钥或模型名不对 | 核对连接的密钥、`baseURL` 和模型名 |
| 一轮失败：`run: model call: model request failed; check the selected connection and try again` | 请求没拿到 HTTP 状态码，比如网络不通 | 查到服务商的网络 |
| 一轮失败：`run: model call: llm: the provider sent nothing for 3m0s` | 服务商 3 分钟没有发回任何字节 | 查服务商状态；这次尝试被放弃 |
| 一轮失败：`run: the permission settings: ...` | 某一层权限规则提到了这个用户没有的工具 | 部署层的规则在 `Permissions` 里改；用户、工作区、会话层由客户端改 |
| 一轮失败：`run: the tools of the user: ...` | 建这个用户的工具注册表失败：provider 或工具重名，或他的第一个执行环境打不开（`mcp: the first environment of the user: ...`） | 见[扩展点](/zh/integrate/extend#工具-provider)和[云沙箱](/zh/integrate/extend#sandbox-provider) |
| 一轮失败：`run: the environment of the conversation: ...` | 会话所在执行环境的沙箱打不开，提供者的 `Open` 返回了错误 | 查提供者；下次用到时会重新打开，见[云沙箱](/zh/integrate/extend#sandbox-provider) |
| 重启后一些工具调用失败，提示 `the call was cut off when the run that made it stopped; ...` | 上个进程退出时它们正在执行，可能已生效，引擎不重跑 | 按设计如此，见[持久化](/zh/engine/persistence) |

## 代码位置

| 路径 | 职责 |
|---|---|
| `host/host.go` | `Run` 怎样把调度、定时任务、记忆提炼放进一个 errgroup，`Close` 关什么 |
| `schedule/schedule.go` | 关闭时等运行退出；运行失败或超时时把轮次判成失败 |
| `shard/shard.go` | 续约、失去租约、`Release` |
| `store/feed.go`、`store/store.go` | `Feed`、`Event`、`Change`、`ErrShardLost` |
| `store/sqlite/sqlite.go`、`store/sqlite/migrations/` | 打开、迁移、epoch 检查 |
| `run/run.go`、`run/model.go` | 被切断的调用、模型失败的条目和轮次失败的原因 |
| `pkg/llm/connection.go`、`idle.go` | `requestError`、3 分钟空闲超时 |
| `pkg/wshub/wshub.go`、`pkg/jsonrpc/jsonrpc.go` | 准入、顶替、寿命、心跳；待发数据上限 16 MiB |
| `gateway/auth.go`、`gateway/server.go`、`router/router.go` | 握手时各种 HTTP 回复 |
