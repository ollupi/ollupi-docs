# 执行轨迹

先拿到会话 ID 和轮次 ID，检查条目里的工具参数、审批决定与最终结果。要追查模型看到了什么，再查看请求记录。v0.35.49 保存当前状态和响应历史，无法逐条回放工具的所有过渡状态。

## 记录了什么

`conversation.Entry` 用于校验和通知。[四张表](/zh/engine/persistence#表和关系)保存会话状态。`prompt_calls` 另存模型、时间和各段引用。`prompt_segments` 在会话内按哈希复用系统提示、消息和工具定义。两者都可能含有敏感信息。

### 条目

条目是从记录折叠出来的，九种类型：

| 类型 | 轨迹里能看到什么 |
|---|---|
| `userMessage` | 消息和插话的正文、附件元数据；`sentByThreadId` 指代发的 hub 会话 |
| `agentMessage` | 模型回答的正文 |
| `reasoning` | 模型的思考。`startedAt` 是第一个思考增量到达的时刻，`completedAt` 是随后第一个正文增量到达的时刻 |
| `toolCall` | 一次调用从记下到结束的全部信息，见下表 |
| `agentReport` | 一份报告：`ChildReported` 折叠出的带 `text`（任务）、`childThreadId`、`launchItemId`；`TaskReported` 折叠出的带 `taskId`、`launchItemId`、结果。两者都置原调用的 `reported` |
| `contextCompaction` | 一次压缩：`text` 是摘要，带 `contextStats` |
| `memoryContext` | 记忆快照：`text` 是放进上下文的全文，`memory` 列出每条记忆的 ID、主题、内容和范围 |
| `notice` | 运行时写给模型的通知，以 `[runtime]` 开头 |
| `error` | 模型调用失败的原因 |

条目状态有五种：`pending`、`inProgress`、`completed`、`failed`、`declined`。每条都有 `startedAt`，结束的有 `completedAt`，失败或被拒的有 `error`。会话状态另有 `waitingOnClient`：当前调用已经写下 `ClientAsked`，正在等设备用 `clientTool/describe` 或 `clientTool/result` 回答。

计划和提问没有单独的类型：`update_plan` 和 `request_user_input` 都是 `toolCall`，计划在参数里，回答就是工具结果。子 agent 的启动也是 `toolCall`，`childThreadId` 指向子会话（见[执行模型](/zh/engine/execution#子-agent)）。

`toolCall` 条目上的字段：

| 字段 | 内容 |
|---|---|
| `callId`、`tool`、`server` | 模型给的调用 ID、工具名、提供这个工具的 provider |
| `arguments` | 参数原文（JSON 字符串，已还原脱敏） |
| `annotations` | 写下时工具声明的注解快照（只读、开放世界等） |
| `preparedExecution` | `Prepare` 冻结的执行计划，内容由工具决定，例如命令的工作目录、程序与参数、环境、超时、沙箱，或文件的 diff |
| `approval` | `approvalId`、`reason`、`rule`、`content`、`suggestedRules`、`availableDecisions`、`escalated`、`askedAt`，决定后加上 `decision`、`decidedBy`、`decidedAt` |
| `input` | 向用户的提问：`request`、`askedAt`、`answered` |
| `result` | `output`（JSON）和 `artifacts`（例如激活的技能） |
| `childThreadId`、`taskId` | 启动的子会话；后台任务的 ID |
| `error` | 失败、被拒或被跳过的原因 |

### 每次模型调用

一次调用产生的 `reasoning`、`agentMessage` 和若干 `toolCall` 共用一个 `responseId`，由引擎生成，不是服务商返回的 ID。这次调用记在 `ModelResponded` 里，折叠进 `responses` 表，也进所属轮次的列表。

`usage` 是四个 token 数（`inputTokens`、`cachedInputTokens`、`cacheWriteInputTokens`、`outputTokens`）；`contextStats` 是这次请求的组成：模型显示名 `model`、部署目录连接 `connection`、`budgetTokens`、`compactAtTokens`、`systemTokens`、`messagesTokens`、`memoryTokens`、`toolsTokens`、`estimatedTokens`、`calibratedTokens`，以及 `globalMemory`、`localMemory` 各自的 token 数和记忆 ID。同一条记录还存服务商原生格式的回答（Anthropic、Gemini 原生接口），原样回放给同类服务商，思考的签名才有效，不发给客户端，见[模型接入](/zh/engine/models)；压缩的回答带标记，不算进这一轮的模型调用数。

这些 token 数也进派生表 `usage`：`usage.Recorder` 订阅 feed，从 `modelResponded` 记录补出，一条回复一行，行 ID 是 `<thread>:<seq>`，`source` 取 `response` 或 `compaction`。提交响应的路径不碰这张表，所以刚结束的一轮可能晚一点才出现在 `usage/query` 里；记录器用 `MissingUsage` 每批 256 条扫描缺失的行，线程出错后隔 30 秒再试。行从不删除。表结构与查询见[用量](https://github.com/ollupi/ollupi/blob/v0.35.49/gateway/protocol.go)。

### 轮次

轮次从 `TurnQueued` 和 `TurnEnded` 之间的记录折叠出来，协议里的 `TurnRow` 有 `status`（`queued`、`inProgress`、`completed`、`failed`、`interrupted`，见[执行模型](/zh/engine/execution#轮次状态机)）、`model` 与 `agent`、`usage`（所有回答含压缩的用量之和）、`responses`、`error`，以及 `cronJobId`、`queuedAt`、`completedAt`。用量和回答在同一次提交里折叠，进程中途退出也不会少记。

### 没有记录的

- **流式增量。** 正文和思考统一用 `item/delta` 通知，`type` 是 `agentMessage` 或 `reasoning`，`offset` 是这段增量在最终文本中的 UTF-16 码元位置（与 JavaScript `string.length` 一致）。完整文本在回答结束时一次写下。调用出错时只追加 `ModelFailed`，已推出的文本不在库里；进程中退出时这次调用什么也没留下。调用进行中用户插话时，这一批回答整批不写（工具调用也不写），下一步带着新消息重新调模型。
- **网络请求原始字节。** 模型输入分段记录不包含完整 HTTP 交换，不能从中还原服务商内部处理。
- **中间状态。** 不能依靠新库重放每次状态变更。排查等待时长需要额外记录起止时间。
- **槽位。** 会话什么时候拿到、放出槽位不写进数据库，排队和运行的时间从轨迹里分不开。
- **记忆提取的调用。** 后台提取不属于任何轮次，不写记录，也不留用量，`memory_state` 只记最近一次成功、失败和跳过，见[记忆](/zh/engine/memory#失败重试和跳过)。

### 脱敏前后各存在哪里

会话条目和模型响应可以含原值，模型调用分段也需要保护。不要把数据库或未经检查的会话导出作为公开诊断包。见[脱敏](/zh/engine/redaction)。

## 怎样读回

定位停滞时，先用 `thread/read` 或 `thread/resume` 核对项目会话的工具调用、结果和审批。宿主额外注册 [`conversations`](https://github.com/ollupi/ollupi/blob/v0.35.57/tool/builtin/conversations/conversations.go) 后，主 agent 和中枢还可用 `find_conversations` 按工作区找会话，用 `read_conversation_trace` 查看详情。后者默认读最近一轮的 20 条，最多 50 轮、200 条。

| 途径 | 读到什么 |
|---|---|
| `thread/read`、`thread/resume` | 会话行、一页条目、它们所属的轮次和没结束的轮次、`hasMore`、读取时的 `seq`。条目从新到旧取，按 `seq` 升序返回，`limit` 默认 100、最大 500，用 `beforeSeq` 往前翻；一页超过 4 MiB 时从旧的一端截断；不带原生回答。参数见[协议](https://github.com/ollupi/ollupi/blob/v0.35.49/gateway/protocol.go) |
| `turn/changed`、`item/changed`、`item/delta` | 提交后变了的轮次和条目带提交的 `seq`；`item/delta` 是不落库的临时流。事件不缓存，断线期间的要重读 |
| feed 和 `store.Reader` | 宿主可以 `Feed.Subscribe` 一个用户的事件，或在 `store.Read` 里调 `View`、`Page`、`Thread` |
| `read_tool_output` | 模型用的工具：按条目 ID 和字符偏移读回被截短的输出或子 agent 报告，只读本会话，见[工具系统](/zh/engine/tools#输出交给模型) |


评测时 `eval/main.go` 的 `-out` 把每一轮和它的条目写成 JSON，桌面端能导出 Markdown 或 JSON。

全文搜索只覆盖用户消息和回答，不搜工具调用和思考，见[搜索](/zh/engine/search)。

## 用在哪里

- **重启恢复。** 运行接手会话时按条目状态决定怎么处理：`pending` 的调用照常执行，已开始未结束的记为被切断。见[执行模型](/zh/engine/execution#定时任务与重启)。
- **继续运行与界面。** 引擎根据当前视图决定下一步，按需读取历史并组装提示词；桌面端的会话页就是条目按 `seq` 排出来的，重连时用 `thread/resume` 重读。
- **长期记忆。** 提取读已结束轮次里的条目，带上轮次的结束状态，每条记忆的来源指回这些条目。见[记忆](/zh/engine/memory#取证据)。
- **评测与自我改进。** `turn_snapshots` 保存提交与干净状态，独立实验工具 `ollupi-rsi` 可回放和比较候选经验。未提交内容无法从提交标识恢复，见[路线图](/zh/roadmap)。

## 留存与边界

- 分享评测记录前检查原文和附件。评测 JSON 只用于分析，恢复服务需要[完整备份](/zh/operate/backup)。
- 会话删除时移除相应轮次、条目与响应。用量记录独立留存。上下文压缩只影响后续请求，历史条目仍占用存储。
- `Host.SchedulerStats()` 给出调度器采样值。需要单次请求各阶段的等待时间时，在宿主补充计时。见[容量与限流](/zh/integrate/capacity)。
