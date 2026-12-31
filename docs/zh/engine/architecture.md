# 引擎架构

Ollupi 是一个 Go 库。宿主负责装配存储、模型、调度器和工具。网关把消息交给应用层，调度器从已提交的会话状态中挑选工作，文件和命令由选定环境的沙箱执行。

![单分片架构图。网关通过 app 提交消息，Feed 唤醒会话和工具调度器。模型和工具分别申请名额，结果写回 SQLite。](/images/message-path-zh.svg)

[查看各组件与订阅关系](/images/architecture.svg) · [查看运行时调度实验](/zh/runtime)

## 为什么这样设计

- **核心是库，宿主负责装配。** 独立进程入口 `cmd/ollupi` 通过 `server.New` 装配 `host.New`。`host.New` 按 `host.Config` 打开存储，装起 app、run、调度器（会话和工具各一个）、extract、usage、cron 和网关，配了 `Hub` 时装上中枢工具；`Host.Run` 运行后台流程，`Gateway.Serve` 在宿主给的监听器上接客户端。`bench/`、`eval/` 和自定义服务也可直接嵌入。Desktop 是网关客户端：本地模式启动随应用发布的独立 `ollupi serve` 二进制，也可连接外部部署，不在 Electron 进程里嵌入引擎。分片租约同样在引擎外面：`shard.Member.Run` 拿到租约后才调用宿主交给它的函数，引擎本身不知道分片的存在。
- **一条路写，快照池读，dispatcher 通知。** 一切变化都经过 `store.Update` 的串行写事务；普通 `Read` 走四条只读连接的快照。事务提交后，事件进入有界 feed 队列，由一个 dispatcher 按提交顺序串行交给订阅者。网关、调度器、记忆提取都从同一 feed 得知变化。见[持久化与通知](/zh/engine/persistence)。
- **规则是纯函数，不碰存储。** `conversation`（记录能不能追加）、`agent`（下一步做什么）、`policy`（调用能不能执行）只读传进来的 `View`，都不导入 `store`。读写数据库、调模型、执行工具的是 `run`、`app` 这些流程包。规则因此可以只用内存里的视图测试，`agent` 的测试只导入 `conversation`。
- **内存队列有上限。** SQLite 持久化未完成的工作，调度器保留有限的就绪、接管和等待恢复集合。重启或通知溢出时从快照重建。
- **一个进程可以承载整个分片。** 等审批和用户输入时，恢复所需的状态保存在数据库里。已交接给模型或工具的工作仍占会话接管名额，交接后让出执行槽位。见[调度图解](/zh/engine/scheduling)。
- **中枢和项目会话共用宿主。** `host.Config.Hub` 控制中枢工具注册。`server.New` 启用中枢。`products.ForWorkspace` 为中枢工作区指定 `hub-main-agent`。关闭中枢时，创建请求返回 `noHub`。

代价有三处。feed 回调虽不在提交 goroutine 上，却都由一个 dispatcher 串行执行；慢回调会拖住后续事件，`Update` 也要等本批通知完成。写仍只有一条串行连接，长写事务会挡住后续写，所以附件复制、检出仓库、模型调用和工具执行都放在事务之外。执行步骤先读 `WorkingView`，需要历史时再按压缩边界加载 `PromptView`。

## 分层

| 层 | 包 | 负责什么 |
|---|---|---|
| 装配 | `host` | `host.Config`、`host.New`：把下面各层装进一个进程 |
| 网关 | `gateway`、`auth` | WebSocket 上的 JSON-RPC 2.0；认证（`auth.Authenticate`）；把 feed 上的事件翻译成通知；协议契约（`gateway/protocol.go`） |
| 流程 | `app` | 用户能做的每件事：先检查，再在一个事务里写下（发消息、插话、中断、审批、回答，工作区、环境、定时任务、记忆的增删改） |
| | `run` | 一轮的每一步：读会话状态，问 `agent.Next`，调模型或执行工具，把结果提交到数据库；`run.End` 结束一轮 |
| | `schedule` | 会话调度器管理执行槽位和模型等待，工具调度器管理前台批次和后台任务 |
| | `usage` | 用量：后台从 feed 醒来，把 `ModelResponded` 派生进 `usage` 表，供 `app.Usage` 查询 |
| | `extract` | 记忆提取：从 feed 得知结束的轮次，提炼成记忆 |
| | `cron` | 定时任务的日历；到点经 `app.Scheduled` 给会话排一轮 |
| 核心 | `conversation` | 状态变更（`Entry`）、`Check`、`View` 投影 |
| | `agent` | 普通主角色、两个子角色和 `Next` 决策。中枢由 `products/hub` 装配 |
| | `prompt` | 上下文窗口、系统提示、压缩、渲染 |
| | `policy` | 权限判定 |
| | `account` | 工作区、会话、执行环境、用户设置，权限分层 |
| | `memory`、`ask` | 记忆条目与召回；结构化提问 |
| 端口与适配器 | `store`、`store/sqlite` | `Store`、`Reader`、`Tx` 接口和 feed；SQLite 实现 |
| | `tool`、`tool/kit`、`tool/builtin/*`、`tool/mcp` | 工具端口；注册表；内置工具（`Hub` 打开时含中枢工具）；MCP |
| | `blob`、`skill` | 附件存储；每用户技能 package |
| 分布式 | `shard`、`catalog`、`router`、`router/extproc` | 分片租约、目录、路由，见[分片与租约](/zh/engine/sharding) |
| 基础包 | `pkg/llm`、`pkg/sandbox`、`pkg/redact`、`pkg/jsonrpc`、`pkg/sqlitedb`、`pkg/wshub` | 模型客户端、沙箱、脱敏、JSON-RPC 连接、SQLite 的打开与迁移、WebSocket 连接管理 |

本页用到的术语：

- 会话（thread）：一段对话，`threads` 表的一行，关联轮次、条目和模型响应。
- 记录（entry）用于校验会话状态变化、计算新状态和通知订阅者。
- 轮次（turn，口语"一轮"）：交给 agent 的一件事，由 `TurnQueued` 记录开始、`TurnEnded` 记录结束，保存在 `turns` 表。
- 条目（item）：轮次里的一步，比如一条消息、一段思考、一次工具调用，由一条或几条记录折叠而成，保存在 `items` 表。
- 槽位（slot）限制并发执行。会话等待模型或前台工具时会让出 Agent 槽，仍占用接管名额。
- 宿主（host）：导入引擎、负责装配和启动的程序；`host` 包是引擎替它写好的装配。

记录和持久化的细节见[持久化](/zh/engine/persistence)。

## 依赖方向

依赖只朝下走。下面是用 `go list` 查到的导入关系，只列主干。

```mermaid
flowchart TD
  host["host"] --> gateway["gateway"]
  host --> extract["extract"]
  host --> schedule["schedule"]
  host --> usage["usage"]
  usage --> store["store"]
  host --> sqlite["store/sqlite"]
  host --> tools["tool/mcp、tool/builtin/*"]
  gateway --> app["app"]
  gateway --> auth["auth"]
  app --> run["run"]
  app --> cron["cron"]
  schedule --> run
  run --> prompt["prompt"]
  run --> agent["agent"]
  run --> tool["tool"]
  run --> store["store"]
  app --> store
  schedule --> store
  extract --> store
  cron --> store
  gateway --> store
  sqlite --> store
  prompt --> agent
  agent --> policy["policy"]
  agent --> conversation["conversation"]
  policy --> conversation
  store --> conversation
  store --> account["account"]
  tool --> conversation
  conversation --> llm["pkg/llm"]
```

几条从导入关系能直接看出的约束：

- `pkg/*`、`auth`、`ask`、`blob`、`skill` 不导入仓库里的其他包，是最底层。
- 核心很窄：`conversation` 只导入 `pkg/llm`，`policy` 只导入 `conversation`，`agent` 只导入 `conversation` 和 `policy`。它们都不导入 `store`。
- `store` 只是接口，只导入 `account`、`conversation`、`memory`；只有 `store/sqlite` 实现它，也只有 `host` 导入 `store/sqlite`。
- `run` 不导入 `schedule`、`app`、`gateway`。`schedule` 通过 `Runner` 接口调用 `run`，`app` 只为中断用到 `run.End`。
- 网关只经 `app` 和 feed 接触引擎：它不导入 `run`、`schedule`、`store/sqlite`，导入 `store` 只为事件和视图的类型。
- 除了 `host`，没有包导入 `gateway`；`server`、`bench`、`eval` 等宿主导入 `host`，Desktop 只通过网关协议连接独立进程。
- `shard` 只导入 `catalog` 和 `store`，`router` 只导入 `auth` 和 `catalog`：分布式部分不依赖引擎的其余部分。

## 宿主装配

`host.New(ctx, cfg)` 按这个顺序装：

1. 检查 `Name` 和部署权限；审批策略没写时取 `on-request`。
2. `sqlite.Open(Home)` 打开 `store.sqlite`，附加私有的 `deployment.sqlite`，跑 migration，创建串行 writer、四连接 reader pool 和 feed。
3. `newModels` 从部署库读取目录。目录可以为空；非空时每个 `ProviderModel` 由 `Dial` 创建客户端，并订阅目录变更。
4. `environment.New(store, Sandboxes, Sandbox)` 校验外部 sandbox provider 与默认 provider；`workspace.New` 建命令和文件工具。
5. 建附件存储、cron calendar、在线设备 registry；注册宿主 provider 与内置 `workspace`、`plan`、`user_input`、`deferred_tools`、`subagents`、`context`、`memory`、`web`、`skills`、`cron`，`Hub` 打开时再加 `hub`。`skills` 总会注册，技能来自 store。
6. `mcp.NewUsers` 把内置工具、在线设备工具和每用户 MCP 合成工具集；创建 `app` 后清理上次进程留下的 pending uploads。
7. 创建 `usage`、`run` 与两个调度器。默认同时执行 32 个 agent 步骤，单用户上限跟随总数。接管时限为 4 小时。前后台工具共用 100 个槽位，单用户默认 100，后台任务时限 1 小时。
8. 总是创建 `extract.Extractor`；它只在用户启用学习且 `LearnModel` 指向目录中模型时调用模型。`Gateway` 非 nil 时创建 gateway，并接入设备 registry。

`Host.Run(ctx)` 在一个 errgroup 里运行会话与任务调度器、cron、用量、记忆提取和设备调用过期处理；任何一个返回错误，其余跟着停，`ctx` 取消时返回 `nil`。网关不在 `Run` 里，宿主另外调用 `Gateway.Serve(ctx, ln)`。`Host.Close` 关终端、模型订阅、每用户 MCP、所有打开的 Box 和 store。

```go
h, err := host.New(ctx, host.Config{
	Home: home, Name: "ollupi",
	Permissions: policy.Settings{ApprovalPolicy: string(policy.Never)},
	Sandboxes: map[string]sandbox.Provider{"harness": harnessbox.Provider{Dir: filepath.Join(home, "users")}},
	Sandbox: "harness",
})
if err != nil {
	log.Fatalf("eval: %v", err)
}
defer h.Close()
running := make(chan error, 1)
go func() { running <- h.Run(ctx) }()
```

这段取自 `eval/main.go`。每个参数的默认值和调大调小的后果见[把引擎嵌进服务](/zh/integrate/embed)。

作为分片运行时，宿主把 `h.Run` 和 `Gateway.Serve` 包进一个函数，交给 `shard.Member.Run(ctx, h.Store, serve)`：它先拿租约，用 epoch 给 store 加围栏（`Store.Fence`），然后才调用这个函数；失去租约时取消它的 `ctx`。见[分片与租约](/zh/engine/sharding)。

## 一次请求的完整路径

### 连接和认证

客户端用 WebSocket 连到网关（`GET /`）。`Server.ServeHTTP` 依次做：

1. `/healthz` 直接回 200。
2. `authorize`：`r.Host` 不在允许名单时回 403；`auth.Authenticate` 认不出令牌时回 401，暂时查不了时回 503 带 `Retry-After`。查询最多等 10 秒。令牌怎么读见[令牌认证](/zh/engine/isolation#authentication)。
3. `hub.Admit`：连接按速率准入，超过时回 503 带 `Retry-After`。
4. 这个用户在本进程第一次连上时，先问 `Options.Admit`（分片部署里是 `shard.Member.Admit`）这个用户是否归这里，再 `app.EnsureUser` 建好用户的行。
5. `websocket.Accept`，`Origin` 按 `localhost:*`、`127.0.0.1:*`、`[::1]:*` 和 `AllowedOrigins` 校验；单条消息上限 4 MiB。
6. `wshub.Hub.Serve`：每个用户最多 4 条连接，第五条进来时最旧的一条以 4000 关闭；每 30 秒 ping 一次；连接在打开后 15 到 20 小时之间的随机时刻以 1001 关闭。
7. `jsonrpc.Conn.Serve` 读消息、逐条处理，同一连接上的请求按顺序执行。

客户端的第一个调用必须是 `initialize`，其他方法在它之前都返回 `notInitialized`。`initialize` 的响应发出之后，连接订阅这个用户在 feed 上的事件（`Feed.Subscribe(user, c.event)`），再把这个用户所有等待处理的审批和提问重新发一遍（`app.Requests`）。所以断线重连不会漏掉请求。连接的各项上限和重连规则见[断线恢复](/zh/journal/submission)。

### 提交消息

`turn/start` 经 `conn.Call` 查 `protocol.methods`，解码参数后调用 `conn.turnStart`，再到 `app.Send(ctx, user, thread, in)`。

`Send` 分两段：

1. 在事务之外执行 `attach`：上传输入从 pending upload 取一次，`workspaceFile` 输入从指定工作区的 checkout 读取，再复制进附件存储。最多 10 个，总共最多等 1 分钟。
2. 在 `store.Update` 里执行 `queue`，检查用户、归档状态和排队上限。普通会话依次使用本次指定的连接、待生效的 `NextConnection`、上一轮连接和用户或目录默认值。校验输入与图片后，按会话和工作区选择角色，追加 `TurnQueued` 和 `UserMessage`。详见[模型选择](/zh/engine/models#启动检查和选择模型)。

返回的轮次如果就是会话的当前轮次，`turn/start` 结果里的状态是 `inProgress`，否则是 `queued`。

### 提交与调度

`Tx.Append` 用 `conversation.Check` 校验事件，用 `View.Apply` 更新状态。[四张表](/zh/engine/persistence#表和关系)保存结果。事务成功后 feed 按提交顺序通知订阅者。

调度器先订阅再取快照。会话取得一个执行槽位后，`Execution.Advance` 判断下一步。需要模型或工具时，交给对应的调度路径，等待期间释放会话执行槽位，保留接管名额。详见[执行模型](/zh/engine/execution)。

### 运行和回到界面

模型的流式输出这样回到界面：

1. `run.send` 调用模型客户端的 `Chat`。客户端回调的每个增量先经 `redactor.Stream` 把占位符还原成真实值。
2. `callModel` 把增量包成 `store.Delta`，直接交给 `Feed.Publish`，不进事务，也不落库。
3. 网关的 `conn.event` 统一翻译成 `item/delta`；`type` 区分 `agentMessage` 与 `reasoning`，`offset` 让客户端检测重复或缺口。
4. `jsonrpc.Conn.Notify` 把消息放进发件箱，由单独的写 goroutine 发送，所以写 socket 不阻塞引擎。发件箱积压超过 16 MiB 时连接以 1008 关闭；单次写超时 10 秒。

模型调用结束后，`ModelResponded`、思考、回答正文和每个工具调用在一次提交里写下，网关随之发出 `turn/changed` 和 `item/changed`。一轮结束时，`run.End` 追加 `TurnEnded`；调度器在 feed 上看到这一轮结束，取消对应的运行，槽位放出后再 `admit` 一次。会话后面还排着轮次的话，下一个轮次在同一次提交里成为当前轮次，会话仍然可运行，照常排队。

支持后台运行的工具可以先把任务登记到发起调用的条目上。结果通过报告回到原轮次。已开始却没有结果的任务在恢复时报告中断。

## 工作在哪里排队

![SQLite 保存已排队的轮次与后台任务。事件总线、连接收发队列和前台工具交接位于内存中。](/images/queues.svg)

按[引擎实现](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/schedule/schedule.go)，两个调度器各有一个容量为 1,024 的事件通道。通道满时，工作协程等待空位或停机。Feed 回调标记需要重新读取快照后立即返回，避免阻塞其他订阅方。容量为 1 的唤醒通道合并重复提示。前台工具批次另有容量为 1,024 的提交通道。

[事件流](/zh/engine/event-flow)解释订阅、快照与重连顺序。[调度粒度](/zh/engine/scheduling)说明谁能接管会话、何时交还执行槽，以及模型和工具如何分别排队。

## 执行视图与产品边界

- `WorkingView` 只取未结束的轮次及上一已结束轮次的头信息。审批、回答、中断与任务报告都可以据此校验。需要历史的模型和工具再读 `PromptView`，按[压缩边界](/zh/engine/context)补齐相关消息、记忆、授权和产物。
- 宿主用 `products.Profile` 注入工作区策略。`products/hub` 负责中枢角色、当前会话选择和首条消息的重试绑定。应用层通过 `products.ForWorkspace` 选择策略，通用运行时不依赖中枢实现。直接构造 Runner 时用 `run.Deployment.Profile` 安装策略。
- 中枢按轮次倒序取最近的会话内容，再按时间正序返回。排队轮次也计算在内。读取历史工具输出按会话和条目 ID 定位。见[中枢](/zh/engine/hub)与[依赖边界测试](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/products/boundary_test.go)。

## 运行边界

- **单写连接。** 同一个分片内的写事务串行提交。长事务会拖慢后续写入。
- **通知只在内存中交付。** 客户端重连后需要读取快照，不能依赖重放。
- **服务和设备可以分离。** 远端网关能继续调度，但设备浏览器操作依赖在线的 Desktop。
- **容量由多种资源共同决定。** 观察 [Host.SchedulerStats()](/zh/integrate/capacity) 和模型连接的占用情况，再决定是否加槽位。

## 代码位置

| 仓库 | 路径 | 职责 |
|---|---|---|
| ollupi | `host/host.go` | `Config`、`New`、`Run`、`Close` |
| ollupi | `host/models.go`、`account/models.go` | 部署模型目录、`Dial`、用户模型选择 |
| ollupi | `store/store.go` | `Store`、`Reader`、`Tx`、`Event` |
| ollupi | `store/feed.go` | feed 的订阅和发布 |
| ollupi | `store/sqlite/sqlite.go`、`deployment.go`、`catalog.go` | 双 SQLite、读写连接、目录 revision、`Update` 和围栏 |
| ollupi | `store/sqlite/conversations.go` | `Append`、状态更新、`Runnable` |
| ollupi | `app/turns.go` | 发消息、插话、中断、审批、回答 |
| ollupi | `app/attachments.go` | 附件复制 |
| ollupi | `schedule/schedule.go` | 调度器（会话、工具两个实例） |
| ollupi | `usage/usage.go` | 用量记录器：从 `ModelResponded` 派生 `usage` 表 |
| ollupi | `app/usage.go` | `App.Usage`：按时间段查用量 |
| ollupi | `run/run.go` | 一次运行的循环 |
| ollupi | `run/model.go` | 模型调用、流式增量 |
| ollupi | `run/tools.go` | 工具执行、后台任务的启动（`launchTask`）与交回（`Task`） |
| ollupi | `gateway/server.go` | 连接、方法分发、事件翻译 |
| ollupi | `gateway/serve.go` | 选项、监听、连接上限的默认值 |
| ollupi | `gateway/auth.go`、`auth/auth.go` | Host 校验、令牌 |
| ollupi | `gateway/protocol.go` | 方法表、通知名、错误码 |
| ollupi | `products/hub/` | 中枢工具（`Hub` 打开时注册） |
| ollupi | `gateway/threads.go` | `thread/*`、`turn/*` 方法 |
| ollupi | `pkg/jsonrpc/jsonrpc.go` | JSON-RPC 连接和发件箱 |
| ollupi | `pkg/wshub/wshub.go` | 每用户连接数、保活、到龄关闭、准入速率 |
| ollupi | `eval/main_test.go` | 评测宿主装配与任务执行 |
| ollupi | `server/server.go`、`cmd/ollupi/main.go` | 通用 server 装配与独立 `ollupi serve` 入口 |
