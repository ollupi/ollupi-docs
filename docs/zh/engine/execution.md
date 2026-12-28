# 执行模型

一条会话可以持续几天，执行槽位只在推进工作时分配。排查请求迟迟没有返回时，要分清会话在等调度、模型连接、工具结果，还是用户决定。

[调度粒度与多用户隔离](/zh/engine/scheduling)图解一个轮次如何借用不同资源。[事件流](/zh/engine/event-flow#turn)跟踪从提交到完成的通知。[计划与派发](/zh/engine/delegation)解释子任务怎样回到原轮次。

## 调度器和槽位

会话调度器处理用户消息、子 agent 和定时消息。工具调度器处理前台和后台调用。两者都先订阅 Feed，再读取 SQLite 快照，只应用快照序号之后的通知。启动、积压补充和事件溢出后都能从持久化状态重建就绪队列。

| 资源 | 库默认值 | 限制范围 |
|---|---:|---|
| 会话执行槽位 | 32 | 正在推进的会话，`UserSlots` 默认等于总数 |
| 模型名额 | 4 | 每个内置模型连接，配置可覆盖 |
| 工具执行槽位 | 100 | 前台和后台共用，单用户默认上限也是 100 |
| 就绪队列 | 1,024 | 每个调度器各自维护，至少等于对应槽位数 |
| 已接管工作 | 1,280 | 各自限制，至少等于对应槽位数 |

模型或工具交接成功后，等待连接、调用模型和等待前台工具的会话仍计入接管总数，但已让出执行槽位。v0.35.57 的[共享窗口实验](/zh/runtime#limits)和当前 [main 的用户隔离策略](/zh/engine/scheduling)适用不同版本。

## 轮次状态机

| 当前轮次的条目 | 等什么 | 会话状态 | 可运行 |
|---|---|---|---|
| 有调用在等审批 | 用户的审批 | `waitingOnApproval` | 否 |
| 有调用在等回答 | 用户的回答 | `waitingOnUserInput` | 否 |
| 有 `ClientAsked` 在等设备描述或执行结果 | 选中的在线客户端 | `waitingOnClient` | 否 |
| 已回答，它启动的子 agent 或后台调用还没全部汇报 | 汇报 | `active` | 否 |
| 都不是 | 不等 | `active` | 是 |

等汇报只在已经回答之后才算，回答之前子 agent 和父轮次一起跑；`Item.AwaitsReport` 认的是带 `Child` 或 `Task`、`Reported` 仍为假的工具调用。

父会话的汇总状态只传播子 agent 的 `waitingOnApproval` 和 `waitingOnUserInput`，不会传播 `waitingOnClient`；设备等待要看实际发起调用的子会话。

## 循环的每一步

1. `thread/start` 可以同时提交新会话和首轮消息。`turn/start` 把后续消息放入已有会话。同一会话每次推进最早的未结束轮次，后面最多排 20 轮。
2. 会话调度器取得槽位，调用 `Execution.Advance`。运行时基于已提交的状态判断下一步，按需构建[模型上下文](/zh/engine/context)。
3. 模型请求交给连接调度。收到结果后恢复会话，提交回答、用量和提出的工具调用。需要审批时保存请求，等待用户决定。
4. 获准的前台工具交给工具调度器，每批最多 8 个调用。结果按顺序提交。工具等待和模型请求分别计数。
5. 回答结束前重新检查新输入和待收报告。轮次完成后，下一个已排队轮次才有机会成为当前轮次。

### 后台调用

支持后台模式的工具可以把结果作为报告送回原轮次。未完成的工作由发起调用的条目保存。默认 `TaskLimit` 是 1 小时。后台调用仍占用共享工具池，调参前先看[容量与限流](/zh/integrate/capacity)。

## 首条消息和断线重试 {#retry}

`thread/start` 可在一个事务中建会话、设置审批策略并提交首条消息。Desktop 为 `firstMessage.threadId` 生成小写 UUID v4。断线重试同一个意图时沿用它，更换内容时使用新 UUID。没有首条消息时不能单独传审批策略。

后续 `turn/start` 与 `turn/steer` 用非空的 `clientRequestId`（最多 128 字节）去重。前者定位轮次，后者定位插话条目，并核对目标轮次。重连时通过 `thread/resume` 核对结果。消息去重不保证外部副作用只发生一次。

## 排队、插话和中断

插话用 `turn/steer`，带上 `expectedTurnId`。如果插话先提交，正常结束事务会重新检查未回答的输入。如果目标刚刚正常完成，服务端按普通发送规则把插话排为新的队尾轮次，返回实际的 `turnId`。已失败或中断的轮次不会因插话自动重开。断线后用原来的 `expectedTurnId` 和 `clientRequestId` 重试。

`turn/interrupt` 针对指定轮次停止工作。已经写入的文件或送达外部系统的请求仍需检查。

## 子 agent

子 agent 使用普通会话和轮次。启动工具需要 `step_id`、`description`（1–80 字）和 `prompt`（最多 20,000 字）。父 agent 先在计划里声明步骤和负责人。多个调用可以并行准备，按模型给出的顺序提交。见[计划与派发](/zh/engine/delegation)。

工具只返回要启动什么（`tool.Launch`），`run.launch` 在写结果的同一次提交里建子会话：`Parent`、`ParentItem` 指回父会话与调用，工作区、执行环境与 `Settings` 取启动它的会话（权限继承、之后各改各的），并追加 `TurnQueued`、任务消息、`ChildLaunched` 与 `Launched{Subagent, Description, Note}`。

子会话的轮次结束时 `run.End` 向父轮次追加 `ChildReported`，形成 `agentReport` 条目；父轮次写完回答后还有子 agent 没汇报就等汇报、让出槽位，全部汇报完才结束，见[性能基准](/zh/benchmarks/history#混合负载与子-agent)。

[基础角色](https://github.com/ollupi/ollupi/blob/v0.35.57/agent/agent.go)与[应用策略](https://github.com/ollupi/ollupi/blob/v0.35.57/products/roles.go)共同决定工具范围。部署和会话策略还可进一步限制。

| 角色 | 可用的 provider | `Limits` |
|---|---|---|
| `general-sub-agent` | 除 `subagents`、`cron`、`conversations`、`hub` 以外的全部 | `deep` |
| `explore-sub-agent` | `workspace`、`web`、`browser`、`context`、`skills`、`plan`、`deferred_tools`。拒绝 `edit_file`、`write_file`、`claude` | `deep` |
| `verify-sub-agent` | `workspace`、`browser`、`context`、`skills`、`plan`、`deferred_tools`。拒绝 `edit_file`、`write_file`、`claude` | `standard` |

`standard` 每轮上限为 200 次模型调用和 400 次工具调用，`deep` 为 400 次和 1,200 次。压缩请求不计入模型调用次数。两种配置都在连续 10 次工具错误时停止。

`explore` 和 `verify` 都能调用非交互式 `run_command`，并通过 `load_tools` 发现允许的工具。角色拒绝直接编辑工具，命令的实际写入能力仍由审批规则和沙箱决定。只有 `explore` 的工具范围包含 `web`。

子 agent 的角色层没有 `subagents`、`cron`、`hub`，不能再派子 agent；`Role.Kind` 分 `main` 与 `reporting`，`agent.Launchable` 在某角色没有可工作的工具时隐藏对应启动工具。子会话之后和普通会话一样接受 `turn/start`、`turn/steer`，新开一轮沿用会话上的 `Role`；列表与搜索只看顶层会话（`parent_id IS NULL`）。要让工作在别的工作区里发生，用的是中枢的 `start_conversation`，见[中枢（hub）](/zh/engine/hub)。

## 定时任务与重启

定时任务到点向现有会话提交一条消息。它与人工消息共享调度路径。服务停机后错过多次触发时，恢复时最多补发一次。见[定时任务](/zh/engine/cron)。

## 错误处理与边界

模型达到输出上限或正常结束却没有正文和工具调用时，运行时可在预算内[恢复生成](/zh/engine/models#recovery)。截断的工具批次整批不执行。

对工具超时，命令结果可携带 `timed_out_after_sec`。对已经登记开始但没有提交结果的调用，先检查副作用，见[崩溃恢复](/zh/engine/persistence#崩溃恢复)。进程内等待分布可以从 `Host.SchedulerStats()` 读取，具体字段见[容量与限流](/zh/integrate/capacity)。

[调度器源码](https://github.com/ollupi/ollupi/tree/v0.35.57/schedule) · [宿主默认值](https://github.com/ollupi/ollupi/blob/v0.35.57/host/host.go)
