# 模型接入

`pkg/llm` 把三种模型 API 收拢成一个接口。引擎的其余部分只看到 `Chat` 和 `Limits`：发一组消息，拿回一段流式文本和一条结果。每种 API 在思考内容、缓存、回答上限上的差异都留在各自的客户端里。

```go
type Client interface {
	Chat(ctx context.Context, req ChatRequest, onDelta func(Delta)) (ChatResponse, error)
	Limits(model string) (Limits, error)
}
```

模型由部署目录驱动。`account.ModelProvider` 保存 API 类型、Base URL、密钥和有序的 `ProviderModel`；每个模型保存调用并发、思考、图片能力和 `Limits`。一轮用 `<provider-id>/<model-name>` 作为 connection。目录持久化在私有的 `data/deployment.sqlite`，`host.New` 启动时读取，并在 `catalog/set` 或 `App.SetCatalog` 产生 feed 事件后热更新客户端。

## 为什么这样设计

- **原生接口，而不是只走 OpenAI 兼容层。** Anthropic 和 Gemini 的思考内容带签名，要按服务商自己的格式原样送回，兼容层表达不了，所以它们各有原生客户端 `NewAnthropic`、`NewGemini`，每次回答另存一份服务商格式的原始消息。见[模型客户端](/zh/engine/models#三种客户端)。
- **上限由目录中的模型声明，引擎不猜。** `ProviderModel.Limits` 保存时就校验，引擎不按模型名内置窗口表。见[错误处理](/zh/engine/execution#错误处理与边界)。
- **并发名额按 provider/model 算，不按步骤算。** `host` 为目录中的每个模型 dial 一个客户端；只有模型调用占名额，工具执行不占。见[连接与并发限制](/zh/engine/models#连接与并发限制)。
- **一次请求最多重试 8 次。** SDK 根据错误和响应头决定是否重试。模型输出被截断时，运行时另有恢复预算。
- **一次 HTTP 尝试的空闲上限为 3 分钟。** 持续收到数据的长回答可以超过 3 分钟。
- **连接只发自己的密钥和地址。** 三个 SDK 默认会读进程的环境变量；客户端把这些默认关掉，连接没填密钥时不会把服务自己的凭据发到别人的地址。
- **报错可能包含服务商原文。** 排障时先看状态码和尝试次数，分享错误与日志前检查是否包含对话内容。

代价：三个客户端在思考、缓存、回答上限、结束原因上的行为要各自对齐和测试；原始消息随每次回答存进响应表，体积大；实际窗口可能需要手动校正；重试期间调用仍占用模型名额。

## 三种客户端

| 项 | `OpenAI` | `Anthropic` | `Gemini` |
| --- | --- | --- | --- |
| 接口 | Chat Completions，流式 | Beta Messages，流式 | `GenerateContentStream` |
| 构造 | `NewOpenAI(baseURL, apiKey, calls, limits)`，空密钥时去掉 `Authorization` 头 | `NewAnthropic(...)` | `NewGemini(...)`，返回 `error`，必须有密钥 |
| 地址 | 没填时用生产地址 | 没填时用生产地址 | 没填时用 `https://generativelanguage.googleapis.com/` |
| 系统提示词 | `system` 消息 | 请求的 `system` 块 | `SystemInstruction` |
| 回答上限 | `max_tokens` | `max_tokens` | `MaxOutputTokens` |
| 思考开关 | `Thinking` 不为空时发 `enable_thinking` | 开：`adaptive`；关：`disabled` | 开：`IncludeThoughts`；关：`ThinkingBudget: 0` |
| 思考默认 | 不发字段，由服务商决定 | 开 | 开 |
| 思考回放 | `reasoning_content` 字段 | 原样回放 Native，含签名 | 原样回放 Native，含签名 |
| 缓存 | 不主动设置，只读 `cached_tokens` | 请求级 `cache_control` | 不主动设置，只读 `CachedContentTokenCount` |
| 工具调用 ID | 服务商给 | 服务商给 | 可能没有，补 `gemini-<uuid>`，回传时去掉 |
| 并行工具结果 | 分开的 `tool` 消息 | 并进同一个 user 回合 | 并进同一个 user 回合 |

`ToolChoice` 只有 `auto` 和 `none` 两种，引擎自己只会传这两个值。OpenAI 客户端在有工具时总是打开 `parallel_tool_calls`，并且去掉 `OpenAI-Organization` 和 `OpenAI-Project` 头。Anthropic 客户端用 `WithoutEnvironmentDefaults`，不读进程的环境变量。

### 结束原因

Anthropic 和 Gemini 客户端映射结束原因，OpenAI 兼容客户端保留服务端的 `finish_reason`。运行时结合结束原因、文本和工具调用决定下一步。

| 客户端 | `stop` | `tool_calls` | `length` | 报错 |
| --- | --- | --- | --- | --- |
| Anthropic | `end_turn`、`stop_sequence` | `tool_use` | `max_tokens`、`model_context_window_exceeded` | `refusal`（"the model declined to answer"）、空值、其他值 |
| Gemini | `STOP` 且没有函数调用 | `STOP` 且有函数调用 | `MAX_TOKENS` | 空值、其他值（"the model stopped with ..."） |
| OpenAI | 原样透传 `finish_reason` | 同左 | 同左 | 没有任何 choice、`finish_reason` 为空、调用缺 ID 或名字 |

### 输出截断与恢复 {#recovery}

| 模型返回 | 普通轮次的处理 |
|---|---|
| 明确达到输出上限，例如 `length` 或 `max_tokens` | 记录截断。已有正文时尝试续写并合并重复片段。包含工具调用时整批不执行，由模型重新生成 |
| 正常 `stop`，没有正文和工具调用 | 尝试重新生成。连续两次空答且没有进展时停止 |
| 流中断、缺少结束原因或请求失败 | 不凭残缺内容推断模型已达长度上限。模型调用失败时记录 `ModelFailed`，可在会话中查看错误 |

[恢复逻辑](https://github.com/ollupi/ollupi/blob/v0.35.57/run/recovery.go)限制连续恢复最多 3 次，每轮累计最多 6 次，恢复输出总预算为单次输出上限的 4 倍。没有用量数据时按一次完整输出上限扣减。无进展、轮次超时或调用次数耗尽都可能提前停止。连续两次仅思考就耗尽输出且没有可续写正文时，只再给一次最多 4,096 token 的短尝试。

恢复次数从已提交的回答重建。进程重启不会重置预算，新用户输入则会取代待续写的片段。恢复会发起新的模型请求，与同一次 HTTP 请求的 [SDK 重试](#重试)分开计数。

## 一次调用

```mermaid
flowchart TD
  A["Host 调度的请求"] --> B["会话调度器预留连接名额"]
  B --> C["进入 Chat，检查模型上限"]
  D["直接调用 Chat"] --> C
  C --> E{"已有同一连接的预约？"}
  E -->|有| F["复用预约"]
  E -->|无| G["在客户端等待名额"]
  F --> H["计算输出上限，发送请求并读取响应"]
  G --> H
  H --> I["完成或失败，释放名额"]
```

内置客户端的 `connection.begin` 先读取模型上限，再复用或取得名额，最后计算回答预算。`Limits.Answer` 给出常规上限，正数 `ChatRequest.OutputLimit` 可以进一步收紧它。

流里的文本经 `onDelta` 逐段送出，`Delta` 只有 `Content` 和 `Reasoning` 两个字段，空的不发（`llm.Emit`）。结束后 `ChatResponse.Message` 里是完整文本、完整思考和工具调用。失败的调用不返回用量，`run` 丢掉失败的回答，它不计入这一轮的 token。

[错误处理](https://github.com/ollupi/ollupi/blob/v0.35.57/pkg/llm/connection.go)会将服务商消息合并为一行，超过 300 个字符时截短并附加省略号。无法解析响应时，错误里也可能带响应片段。原始错误会写入 `slog`。取消、截止时间与空闲超时保留对应的错误类型。

`run` 发请求前把系统提示词、消息、工具参数按用户的设置脱敏，流式文本和最终回答再还原，见[脱敏](/zh/engine/redaction)。

## 连接与并发限制

默认情况下，`host` 为每个目录模型创建一个内置客户端。`ProviderModel.Calls` 为 0 时使用 `llm.DefaultCalls`（4），负数无法通过目录校验。

- 调度器按实际的 `*llm.CallSlots` 申请名额。共享同一限制器的调用竞争同一份额度。用自定义客户端时还要检查[宿主的回退限制器](/zh/integrate/extend)。
- 调度器预约成功后才调用 `Chat`，等待期间会话让出 Agent 槽。直接调用内置客户端时，等待发生在 `Chat` 内。
- HTTP 重试期间仍占用同一个模型名额。执行工具时使用[工具槽位](/zh/engine/execution)。

三个内置客户端都用 `idleTransport` 检查空闲时间。Anthropic 与 Gemini 共用 `httpClient`，OpenAI 兼容客户端通过 `openAIHTTP` 额外处理错误响应。每次 HTTP 尝试等待响应头或后续数据超过 3 分钟时，返回 `llm: the provider sent nothing for 3m0s`。持续输出可以超过 3 分钟，仍受本次接管的 `RunLimit` 约束。

## 重试

首次请求加上最多 8 次 SDK 重试，共至多 9 次尝试。实际等待取决于错误类型、退避、服务商响应头和剩余时限。

| 客户端 | 配置 | 重试条件 | 退避 |
| --- | --- | --- | --- |
| OpenAI | `option.WithMaxRetries(8)` | 连接错误、408、409、429、5xx，服务商的 `x-should-retry` 优先 | 0.5 秒翻倍到 8 秒，带抖动；服务商给 `Retry-After` 时按它等 |
| Anthropic | 同上 | 同上 | 同上 |
| Gemini | `HTTPRetryOptions{Attempts: 9, InitialDelay: 0.5, MaxDelay: 8}` | 连接错误、408、429、500、502、503、504 | 0.5 秒翻倍到 8 秒，带抖动 |

Gemini 的 SDK 默认只发一次，不配 `RetryOptions` 就没有重试，所以 Gemini 客户端显式配了它。

流已经开始后发生传输错误，SDK 不会自动重放已生成的内容。已提交的记录会保留。只有拿到明确的截断或正常空答信号，才进入[输出恢复](#recovery)。

## 思考内容和签名回放

`ChatMessage.Native` 是服务商自己格式的助手消息。Anthropic 和 Gemini 的思考块带签名，服务商校验签名，所以这两个客户端把整条回答保存下来，下次原样发回，不从 `Content`、`ReasoningContent`、`ToolCalls` 重建。

```go
type native struct {
	Provider string          `json:"provider"`
	Message  json.RawMessage `json:"message"`
	Prefix   string          `json:"prefix,omitempty"`
}
```

`run` 把 Native 存在这次回答的 `ModelResponded` 记录里，一次回答一份。下次组装请求时，`prompt` 把它放回同一回答的助手消息。`nativeOf` 检查 `Provider`，会话中途换了服务商时，旧记录被忽略，退回用 `Content` 和 `ToolCalls` 重建，签名丢弃。

OpenAI 兼容接口没有 Native，思考内容从流里的 `reasoning_content` 读出，回放时放回同名字段。

### Gemini

Gemini 的签名挂在 `Part` 上。流式文本是碎片，客户端把连续的同类文本合并成一个 part 以减小存储，但带签名的 part 到此结束，后面的文本另起一个。回放时直接解码 `genai.Content` 放回请求。

### Anthropic

Anthropic 的思考块绑定在它之前发送的全部内容上。之前的内容一变（工具列表变长、工具结果被截短、系统提示词变了），这个块就失效。服务商允许从前面删除思考块，所以 `replayable` 做的事是：找到最后一个失效的记录，把它和它之前的思考块都删掉，后面的保留。

判断失效用哈希链：

1. 头部哈希：`system` 和 `tools` 的 JSON 做 SHA-256。
2. 之后每条消息去掉 `thinking`、`redacted_thinking` 块后接到链上。
3. 每次回答把这次请求的整条链哈希存进 `native.Prefix`。
4. 下次请求重新算链，第 i 条消息前的哈希和该位置 Native 记录的 `Prefix` 不等，就是失效。

请求同时开启了 `prefix_mismatch_behavior: drop_block`（beta `thinking-binding-controls-2026-08-01`），`replayable` 漏掉的失效块由服务商丢弃，不让请求失败。思考展示方式是 `summarized`。

测试 `TestAnthropicReplaysThinkingUntilThePrefixChanges` 和 `TestAnthropicKeepsThinkingAfterTheLastChange` 覆盖了这两种情形：工具列表变长后旧签名被删，变长之后产生的新签名保留。

## 缓存断点

Anthropic 请求带顶层 `cache_control: ephemeral`，断点由服务商决定，消息上不做标记。

OpenAI 兼容接口和 Gemini 用服务商的隐式前缀缓存，客户端不做任何设置。三种情况都依赖请求前缀稳定：系统提示词按从最稳定到最不稳定的顺序拼接，延迟加载的工具只追加到列表末尾，见[工具系统](/zh/engine/tools#延迟加载)和[上下文管理](/zh/engine/context#前缀缓存的稳定性)。

## Token 计数

### 估算

`pkg/llm` 的 `EstimateTokens` 不用分词器，`prompt` 再按服务商上报的真实用量校准，得到的 `CalibratedTokens` 作为 `ChatRequest.InputTokens` 传给客户端，用来算回答上限。公式和校准方法见[上下文管理](/zh/engine/context#token-估算)。

### 上报

`Usage` 把三种服务商的字段归一，`run` 再换成会话中的 `conversation.Usage`：

| `llm.Usage` | 存储与协议 | OpenAI | Anthropic | Gemini |
| --- | --- | --- | --- | --- |
| `PromptTokens` | `inputTokens` | `prompt_tokens` | `input + cache_read + cache_creation` | `PromptTokenCount` |
| `CachedPromptTokens` | `cachedInputTokens` | `prompt_tokens_details.cached_tokens` | `cache_read_input_tokens` | `CachedContentTokenCount` |
| `CacheWritePromptTokens` | `cacheWriteInputTokens` | 无 | `cache_creation_input_tokens` | 无 |
| `CompletionTokens` | `outputTokens` | `completion_tokens` | `output_tokens` | `CandidatesTokenCount + ThoughtsTokenCount` |

服务商没上报用量的回答，用量就是 0。OpenAI 请求设置了 `stream_options.include_usage`。用量记在每次回答的 `ModelResponded` 上，轮次的用量是它们的和；后台再从这些条目派生出一张用量表，见[用量](#用量)。

## 用量

`usage.Recorder` 从 `responses` 补齐缺失的用量行。一次模型响应对应一行。重启后可以按原序号和响应时间恢复记录。

### 记录器怎么工作

记录器在宿主启动时创建（`host/host.go`），在同一个 errgroup 里跑 `Run`，收到 `ModelResponded` 时被唤醒：

- 订阅存储的变更事件（`Feed().SubscribeAll`），事件里带新的 `ModelResponded` 就把这个会话标脏并唤醒循环。回调由 feed 的单一 dispatcher 串行调用，所以仍只做记名和唤醒，不做阻塞 I/O。
- 循环按会话补齐：一页 `batchSize` = 256 条，位置是 `(thread, seq)` 键而不是 rowid（删掉末行后 SQLite 会复用 rowid，会跳过条目）。
- `stale` 刚开始为真，先扫全部会话；标脏的会话排满 256 个（`maxQueued`）时也退回全量扫。某个会话写失败时把它放回标脏队列（队列满或失败的就是全量扫时才置 `stale`）。
- 写失败只记一条警告（`usage: a model response's tokens are not recorded yet; retrying`），`retryAfter` = 30 秒后重试。记录器不让宿主失败。

### 一行是什么

| 列 | 来源 |
|---|---|
| `thread_id`、`seq`、`user_id`、`workspace_id`、`turn_id`、`item_id`、`at` | 条目自身的字段 |
| `source` | `response`；压缩的回答是 `compaction`（`store.UsageResponse` / `store.UsageCompaction`） |
| `model` | 这次回答的 `Stats.Model` |
| `input_tokens`、`cached_input_tokens`、`cache_write_input_tokens`、`output_tokens` | `ModelResponded.Usage`，四种 token 的归一见[上报](#上报) |

`usage_at`、`usage_user_at` 上的索引支撑按时间查询。

记忆提炼的调用不写 `ModelResponded`，所以不进这张表；它的花费只在服务商的账单里。

`usage/query` 按 `from`（含）、`to`（不含）查当前用户的行，可按 `day`、`workspace`、`provider`、`connection`、`model` 五种方式分组，`offsetMinutes` 决定按天分组时的时区。`connection` 用 provider 加模型名区分同名模型，`model` 会跨 provider 合并同名模型。行永不删除：删掉会话之后，它的用量仍然计入。参数和返回格式见[用量查询](https://github.com/ollupi/ollupi/blob/v0.35.49/gateway/protocol.go)。

::: info 演进
来自 `d2e0f0c`：以前用量只存在于每次回答的 `ModelResponded` 条目里，统计要自己扫日志求和；迁移 `0011_usage.sql` 加了 `usage` 表和三个索引，由后台记录器派生。
:::

## 每模型配置项

| 项 | 所在类型 | 含义 | 默认 |
| --- | --- | --- | --- |
| `Name` | `account.ProviderModel` | 发给服务商的模型名 | 必填 |
| `Calls` | `account.ProviderModel` | 这个 provider/model 的并发调用数 | 0，客户端取 4 |
| `Thinking` | `account.ProviderModel` | `*bool`，思考开关 | 空，见上表 |
| `Images` | `account.ProviderModel` | 是否接受图片 | `false` |
| `Context` | `ProviderModel.Limits` | 上下文窗口 | 未指定且服务未报告时取 128,000 |
| `Output` | `ProviderModel.Limits` | 回答上限 | 0 表示自动分配 |
| `MaxInput` | `ProviderModel.Limits` | 模型自己的输入上限，JSON 名 `input` | 0，表示没有 |

provider 还保存 `ID`、`API`、`BaseURL`、`APIKey`。`APIKey` 以明文保存在权限不宽于 `0600` 的 `deployment.sqlite`，备份与日志都要按密钥处理。引擎不内置模型窗口表；桌面端怎么填见[连接模型](/zh/app/models)，嵌入方见[配置项](/zh/integrate/config)。

<span id="limits"></span>

### 窗口怎么分

[目录校验](https://github.com/ollupi/ollupi/blob/v0.35.57/account/models.go)允许 `Context` 和 `Output` 为 0。未指定上下文时先取 128,000。未指定输出且没有服务端信息时，取上下文的四分之一，至少 1、最多 8,192 token。

[OpenAI 兼容客户端](https://github.com/ollupi/ollupi/blob/v0.35.57/pkg/llm/discovery.go)可以查询模型列表。服务报告的上下文、输入和输出上限会收紧预算。若输出设为自动，且检测到输出上限或识别出 Splash，初始输出预算改为上下文的四分之一，最多 32,768 token，再受实际窗口和服务上限约束。例如，窗口为 128,000、服务报告输出上限为 16,384 时，自动输出上限为 16,384。

`Limits` 有两个方法：`Input()` 是输入预算，窗口减去为回答预留的 `min(Output, Context/4)`，有 `MaxInput` 时再取较小值；`Answer(input)` 是三个客户端使用的回答上限，按估算输入收紧，但不低于预留量。公式、例子和从输入预算派生的各项份额见[上下文管理](/zh/engine/context#窗口预算)。

### 启动检查和选择模型

`host.New` 打开 store 后读取部署目录，再由 `newModels` 校验并 dial。空目录是合法状态；这时网关能启动，但发送新一轮会得到“deployment serves none”。目录整体替换时先校验，未变化的模型复用已有客户端；某个新客户端 dial 失败时，运行中的旧目录保留并写一条 `slog` 错误。

[普通会话入队](https://github.com/ollupi/ollupi/blob/v0.35.57/app/turns.go)时先看本次请求指定的连接。未指定时依次查会话待生效的 `NextConnection`、上一轮连接、可用的用户默认模型和目录首项。指定或继承的连接已失效时，提交会被拒绝。换模型只影响后续轮次，已排队的轮次保留原模型。工作区产品可以另行指定连接。

`TurnQueued` 同时保存角色。先用会话已有角色，再看工作区产品的角色，最后回退到 `full-main-agent`。中枢使用 `hub-main-agent`。`compact-main-agent` 兼容已有记录，输入窗口大小不再决定主角色。

`Settings.LearnModel` 独立选择提炼记忆的模型；为空、学习关闭或 connection 已不在目录时不发学习请求。`host.Config.ClientFor(user, connection)` 可以让调用走用户自己的客户端；目录声明决定可选模型和图片能力，窗口还可能按客户端发现的限制收紧。`host.Config.Dial` 则替换目录模型的客户端构造过程。

## 附件

用户消息可以带图片和文本文件。它们的内容不进数据库，存在附件存储里，条目上只有元数据，存储方式和大小限制见[持久化](/zh/engine/persistence)。这里只讲它们怎样到达模型。

Token 估算在加附件时算好，记在附件的 `Tokens` 上（`app/attachments.go`）：图片按长边缩到 1568 后每 750 像素 1 个 token，最少 85；读不出尺寸的图片直接拒绝。文本文件按 `EstimateTokens` 算内容和文件名，再加 8。

发送时 `run` 从存储读出内容（`run.parts`）：图片放进 `Data`，文本加上 `--- file: <名字> ---` 头放进 `Text`，脱敏打开时一起脱敏。模型 `Images` 为假时，消息带图片或会话里已有图片都拒绝，不丢弃内容（`this conversation shows the model images, and model ... does not accept them; pick a model that does`）。

## 边界与已知问题

- **用量行滞后于响应。** 记录器异步补行，还在跑的轮次要等它的条目提交、记录器扫到之后才出现在 `usage` 里；记忆提炼的调用不写 `ModelResponded`，不计入用量。
- **流开始之后断开不重试。** 重试只覆盖拿到响应之前；流中途断开时这一轮失败，见[重试](#重试)。
- **重试期间仍占用模型名额。** 等待全部算上约 40 秒，每次尝试最多再等 3 分钟空闲，同一连接上的其他调用要排队等。
- **会话中途换服务商会丢掉签名。** 旧的原始消息被忽略，按 `Content` 和 `ToolCalls` 重建，思考内容的签名不再回放，见[思考内容和签名回放](#思考内容和签名回放)。
- **OpenAI 兼容接口会声明回答上限。** 遇到输出上限相关的拒绝，先核对模型目录里的 Output 和服务端支持的参数。
- **覆盖客户端时核对实际窗口。** `ClientFor` 保留目录中的模型选择和图片能力。模型调用前还可能根据客户端返回的信息收紧窗口。
- **目录可以为空。** 服务能启动和配置，但新轮次没有模型可运行。
- **有图片的会话不能换到不接受图片的模型。** 新消息会被拒绝，不会去掉旧图片再发。

## 代码位置

| 仓库 | 路径 | 职责 |
| --- | --- | --- |
| ollupi | `pkg/llm/chat.go` | `Client` 接口、消息、模型、用量、Native 封装 |
| ollupi | `pkg/llm/connection.go` | 调用名额、`begin`、重试次数、错误过滤 |
| ollupi | `pkg/llm/limits.go` | `Limits`、`Input`、`Answer`、上限检查 |
| ollupi | `pkg/llm/idle.go` | 每次尝试的空闲超时 |
| ollupi | `pkg/llm/openai.go` | OpenAI 兼容客户端 |
| ollupi | `pkg/llm/anthropic.go` | Anthropic 客户端、`replayable` 哈希链 |
| ollupi | `pkg/llm/gemini.go` | Gemini 客户端 |
| ollupi | `pkg/llm/tokens.go` | `EstimateTokens` |
| ollupi | `host/models.go`、`account/models.go` | 部署目录、`Dial`、按 connection 取 limits/client、`ClientFor` |
| ollupi | `store/sqlite/deployment.go`、`catalog.go` | `deployment.sqlite`、目录 revision、provider/model 读写 |
| ollupi | `app/app.go`、`app/turns.go` | 选择模型、消息大小和图片检查、选择角色 |
| ollupi | `app/attachments.go` | 附件校验、token 估算 |
| ollupi | `run/model.go` | 发送请求、脱敏、检查回答、记录用量和 Native |
| ollupi | `usage/usage.go` | `Recorder`：从 `ModelResponded` 条目派生 `usage` 表 |
| ollupi | `app/usage.go` | `usage/query` 的参数校验 |
| ollupi | `store/sqlite/usage.go` | `UsageBuckets`、`MissingUsage` 的 SQL |
| ollupi | `store/sqlite/migrations/0011_usage.sql` | `usage` 表、索引 |
