# 多用户隔离与资源归属

同一分片可服务多个用户。连接先确定用户，读写操作再检查数据归属。访问权限和[调度限额](/zh/engine/scheduling#user-limits)分别控制可见范围和资源占用。分片选择与故障接管见[分片路由与租约](/zh/engine/sharding)。

## 令牌认证 {#authentication}

Ollupi 不做登录。登录在它之前完成，`auth.Authenticate(ctx, token)` 只回答"这是谁的令牌"。`auth.TokenOf` 先读 `Authorization: Bearer <token>`，再读 WebSocket 子协议 `["ollupi.token", token]`；令牌不进 URL，因为访问日志会记录 URL。认证服务暂时不可用时网关回 503 并带 `Retry-After`，路由器回 503 `no shard can take this user now`。

`gateway.NewServer` 要求设置 `Options.Authenticate`。使用标准令牌和身份时可以由 `server.New` 装配，见[宿主配置](/zh/integrate/config)。网关在令牌之前还校验 `Host`（`localhost`、`127.0.0.1`、`::1`、`AllowedHosts`）和 `Origin`（`localhost:*`、`127.0.0.1:*`、`[::1]:*`、`AllowedOrigins`），不在其中回 403。握手和子协议协商见[网关协议](https://github.com/ollupi/ollupi/blob/v0.35.49/gateway/protocol.go)。

## 多用户隔离 {#ownership}

用户隔离在同一张表里完成，不是一人一个库。

### 数据归属

工作区、会话、环境、MCP 服务器、记忆、待办自带 `user_id`，设置和 `memory_state` 以 `user_id` 为主键；`turns`、`items`、`responses`、`cron_jobs` 经 `thread_id` 归属，`tasks` 也自带 `user_id`。`usage` 自带 `user_id` 和 `workspace_id`，没有外键：会话删掉后行还在，行的 id 是 `<会话>:<seq>`。唯一约束与表结构见[持久化](/zh/engine/persistence#表和关系)。

### 入口检查

调用方拥有什么，在 `app` 的入口检查。不属于这个用户的东西一律当作不存在，返回 `store.ErrNotFound`，到协议层是 `notFound`。

| 检查 | 用在 |
|---|---|
| `thread(r, user, id)`（`app/app.go`） | 按用户读会话；`th.User != user` 时返回包了 `store.ErrNotFound` 的错误 |
| `Reader.Workspace(user, id)`、`Reader.Environment(user, id)` | 按用户读工作区和执行环境 |
| `Reader.Threads(user, ...)`、`Reader.Search(user, ...)`、`Reader.CronJobs(user, ...)`、`Reader.Memories(user, ...)`、`Reader.Settings(user)`、`Reader.MCPServers(user)` | 列表、搜索、记忆、设置、MCP 服务器都带用户条件 |

发消息、插话、中断、改名、归档、删除、改权限、定时任务、待办都先经 `thread` 拿会话。`read_tool_output` 只读调用者所在会话的视图，模型读不到别的会话的输出。定时任务的轮次没有调用方，在所属会话里运行，按会话主人算。

### 事件和连接

网关的每条连接在 `initialize` 之后用 `Feed.Subscribe(user, ...)` 订阅自己用户的事件，事件只发给本人；没有用户的事件不发给任何人。一个用户最多同时有四条连接（`wshub.Options.PerKey` 默认 4），每条都收到这个用户的全部事件；第五条建立时最早的一条被顶掉，关闭码是 `StatusReplaced`（4000）。连接默认最长 `MaxAge` 20 小时，实际在 20 小时减去最多四分之一之间随机到点，以 `StatusGoingAway` 关闭。关闭码与重连见[断线恢复](/zh/journal/submission)。

心跳每 `PingEvery`（默认 30 秒）发一次 `ws.Ping`，最多等 `PongWithin`（15 秒）。ping 失败不一定断开：只有 `jsonrpc.Conn.Silent(sent)` 为真时 `wshub` 才 `CloseNow()`，而 `Silent` 只在读协程从发 ping 之前起就停在 `ws.Read` 上时为真。读协程等 pace 令牌（`messagesPerSecond` 50、`messageBurst` 200）或在满 inbox（`maxInboxMessages` 64、`maxInboxBytes` 8 MiB）上阻塞时不算沉默——这是服务端放慢读取，不是对端消失，连接不会被心跳断掉。

一个用户第一次连到这个进程时，网关先做分片这一侧的校验，再调用 `EnsureUser`，建 `users`、`settings` 和用户的第一个执行环境（`host.Config.Sandbox` 那个提供者的，沙箱等第一次用到时才建）；之后这个进程记住这个用户，重连不再写库。

## 每用户资源 {#resources}

模型目录是部署级共享资源：provider、API key、模型能力与默认客户端来自 `deployment.sqlite`，每个用户只用 `Settings.Model`、`Settings.LearnModel` 从同一目录选择会话模型和记忆学习模型。默认情况下所有用户共用目录中每个 provider/model 的客户端和并发名额。嵌入引擎的宿主可选配置 `host.Config.ClientFor(user, connection)`，把某个用户的调用（包括记忆提炼）改走自己的客户端；可选择的模型和窗口能力仍以共享目录为准，钩子应为同一用户和连接复用客户端，才能保留它自己的并发限制。`ClientFor` 返回错误时只有这次模型调用失败。

沙箱按执行环境隔离：宿主在 `Sandboxes` 里给出提供者，每个用户的每个环境是一个提供者的一个沙箱，命令、文件和本地 MCP 服务器都经环境的 Box 访问，见[提供者与执行环境](/zh/engine/sandbox#提供者与执行环境)。

每个用户的 MCP 服务器存在 `mcp_servers` 里，由 `mcp.Users` 按用户连接；用户改了服务器后，下次取工具时重新连接，见[技能与 MCP](/zh/engine/skills-mcp)。沙箱见[沙箱](/zh/engine/sandbox)。
