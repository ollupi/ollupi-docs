# 工具系统

工具是模型能调用的动作。`tool` 包是运行时端口：`tool.Set` 为一个用户描述一组工具——给权限判定提供内容、冻结要执行的内容、执行；`tool/kit` 是写工具的方式，提供者列出并执行自己的工具，注册表把它们合成 `tool.Set`。内置工具在 `tool/builtin/*`，MCP 服务器的工具在 `tool/mcp`。

一次调用是一个条目（item），保存调用、审批、开始和结果信息，重启后可以判断调用进度，见[执行模型](/zh/engine/execution)与[持久化](/zh/engine/persistence)。

## 为什么这样设计

- **工具只给模型用。** 协议有 `tool/list`，没有直接调用工具的方法；界面要做的事走专门方法（如 `cron/list`），工具层也没有跳过权限的直调路径。见[网关协议](https://github.com/ollupi/ollupi/blob/v0.35.57/gateway/protocol.go)。
- **审批绑定执行内容。** 两段式工具先 `Prepare` 冻结要执行的内容再判定，批准的就是这一份。见[审批流程](/zh/engine/permissions#审批流程)。
- **失败交还模型。** 参数无效、被规则拒绝、执行出错都变成工具结果；panic 由注册表接住，只让这次调用失败。
- **并行有条件。** 每批最多 8 个符合条件的前台只读调用。引擎不采信 MCP 服务自行声明的只读标记。
- **长调用可以离开本轮。** 标了后台可选的工具带 `background` 参数，为真的调用写成任务，结果以报告回到会话。

代价：界面操作都要有专门方法；工具要自己给 `Content` 和 `Prepare`，没有的只能按名字管、也不冻结；只读标注写错的内置工具会被错误地并行。

## 工具接口

写工具时实现 `kit.Provider`（`Name`、`Tools`、`Invoke`），每个工具用 `kit.Spec` 声明；`tool.Set` 的方法是 `Specs`、`Unavailable`、`Content`、`Prepare`、`Invoke`。下表是需要解释的字段（另有 `Name`、`Description`）。

| 字段 | 作用 |
| --- | --- |
| `InputSchema` | JSON Schema，参数校验和发给模型都用它；`kit.InputSchema[T]()` 从 Go 结构体生成，`Constrainer` 可补长度、范围、枚举 |
| `Annotations` | MCP 同款五个 hint；审批策略读 `ReadOnlyHint` 与 `OpenWorldHint`（未设时当作真），并行只读 `ReadOnlyHint` |
| `Content` | 把参数变成规则能匹配的内容（`policy.Content` 的 `Text`、`Match`、`Parts`、`Opaque`、`Folded`）；没有它的工具，规则只能按工具名写 |
| `Prepare` | 判定前冻结要执行的内容，得到 `tool.Plan`（`Data`、`Sandboxed`、`Escalated`），记进 `ToolCall.Prepared`、在审批卡片里显示（协议 `preparedExecution`）；批准后 `Invoke` 拿到的就是这份，见[工作区工具](/zh/engine/workspace#审批前冻结的内容) |
| `Serial` | 只读也不并行，桌面端的浏览器工具用它 |
| `Background` | `BackgroundNever`（零值）、`BackgroundOptional`、`BackgroundAlways`，见[后台调用](#后台调用) |

`tool.Call` 带参数、冻结内容与 `tool.Caller`（`User`、`Thread`、`Workspace`、`Environment`、`Root`、`Subagent`、`Role`、`Item`、`Deferred`）。`kit.Result` 的 `Output` 编码成 JSON 写进条目，`Artifacts` 放内容进上下文，`Ask` 要问用户，`Launch` 启动子 agent。

## 后台调用

`BackgroundOptional` 的工具在 schema 里多一个布尔参数 `background`（`kit.New` 用 `withBackground` 加上）；`tool.Spec.InBackground` 在 `BackgroundAlways` 或它为真时返回真。内置工具里 `run_command`（`tool/builtin/workspace/execution.go`）和 `claude`（`claude.go`）是 `BackgroundOptional`，没有工具用 `BackgroundAlways`。

启动后台调用时，同一事务提交 `ToolStarted`、`TaskLaunched` 和启动回执。排队信息保存在发起调用的条目上。工具调度器按实际调用给前台与后台分配共享槽位。完成时 `TaskReported` 把结果送回原轮次并清除排队信息。见[事件流](/zh/engine/event-flow)。

## 注册表

`kit.New(ctx, unavailable, providers...)` 把一组提供者合成 `kit.Registry`（实现 `tool.Set`），并加上自省提供者 `tool_registry`。提供者 ID 与工具名不能为空也不能重复；`InputSchema` 在装配时解析一次；工具按提供者 ID、再按工具名排序。`Content`、`Prepare`、`Invoke` 先检查工具与参数，失败分别是 `ErrUnknownTool`、`ErrInvalidArguments`；panic 被接住，只让这次调用失败（`the tool crashed: ...`）。

运行时按用户取工具：`mcp.Users.Tools` 交给 `run` 和 `app`，每个用户一个注册表，里面是共享内置提供者加该用户的 MCP 服务器；连不上的列在 `Unavailable` 里，引用它们的规则不算错；用户改了服务器后，`mcp.Users` 从 store 的 feed 得知并重建。一次运行只在第一步取一次工具。

`host.New` 总会注册 `skills`，技能按用户保存在 SQLite 中。`hub` 只在 `host.Config.Hub` 为真时注册。`host.New` 根据 `host.Config.Commands` 创建 `workspace`。宿主通过 `host.Config.Tools` 添加自定义工具。

## 一次调用的生命周期

模型的一次回答可以带多个调用，`run` 在写下回答的同一个事务里逐个判定（`run.decide`），这一轮再按步骤执行：工具不可用或参数不是 JSON 对象时直接 `failed`；否则 `Content` → `Prepare` 冻结，再由 `Decide` 给出 `Deny`（`failed`）、`Ask`（先 `pending` 等用户，拒绝则 `declined` 并停掉本轮工具）或 `Run`（`pending`），进入执行时 `background: true` 的走任务，其余 `ToolStarted` 后 `Invoke`。

结果分四种：`completed`、`failed`、`Ask`（保持 `inProgress`，这一轮等回答）、`Launch`（启动子 agent，调用即完成）。只列了名字、还没载入的工具被调用时失败，提示先调 `load_tools`；不在这一轮列表里的，提示用列表里的确切名字。

### 并行

连续且允许并行的前台只读调用每批最多 8 个。`Serial`、设备调用和后台任务单独处理。前台批次里的每次调用分别取得工具槽，再登记 `ToolStarted`。最后一个调用返回后按模型给出的顺序提交整批结果。见[调度图解](/zh/engine/scheduling)。

## 内置工具

| 提供者 | 工具 | 只读 | 说明 |
| --- | --- | --- | --- |
| `workspace` | `run_command`、`claude`、`edit_file`、`write_file` | 否 | 两段式；前两个后台可选 |
| `workspace` | `command_session` | 否 | 串行管理同一对话里的后台命令 |
| `workspace` | `read_file`、`glob`、`grep` | 是 | 见[读文件和搜索](#读文件和搜索) |
| `web` | `web_fetch`、`web_search` | 否 | 设置 `OLLUPI_SEARCH_URL=off` 后只保留抓取。见[网页](#网页) |
| `plan` | `update_plan` | 是 | `explanation`（≤500）、`plan[]`（1 到 12 步），委派步骤须有 `id`、`owner` |
| `user_input` | `request_user_input` | 是 | 1 到 4 个问题，见[提问的请求与类型](https://github.com/ollupi/ollupi/blob/v0.35.57/gateway/protocol.go) |
| `subagents` | `general-sub-agent`、`explore-sub-agent`、`verify-sub-agent` | 是 | `step_id`、`description`（1 到 80）、`prompt`（1 到 20000） |
| `context` | `read_tool_output` | 是 | `output_id`、`offset`、`length`（默认 8000，上限 20000） |
| `deferred_tools` | `load_tools` | 是 | `names[]` 或 `query`，见[延迟加载](#延迟加载) |
| `memory` | `memory_search` | 是 | 见[记忆](/zh/engine/memory) |
| `conversations` | `find_conversations`、`read_conversation_trace` | 是 | [默认 Host](https://github.com/ollupi/ollupi/blob/v0.35.57/host/builtins.go) 未注册。宿主提供该工具组后，主 agent 和中枢可按权限使用 |
| `hub` | `list_workspaces`、`read_workspace_readme`、`list_models`、`set_conversation_model`、`start_conversation`、`send_message`、`list_conversations`、`read_conversation`、`add_todo`、`update_todo`、`list_todos` | `list_*`、`read_conversation`、`read_workspace_readme` | 只在 `host.Config.Hub` 为真时装配，见[中枢](/zh/engine/hub) |
| `skills` | `list_skills`、`activate_skill`、`read_skill_resource` | 是 | 见[技能与 MCP](/zh/engine/skills-mcp) |
| `cron` | `create_scheduled_job`、`pause_scheduled_job`、`delete_scheduled_job`、`list_scheduled_jobs` | `list_scheduled_jobs` | 见[定时任务](/zh/engine/cron) |
| `tool_registry` | `list_tool_providers`、`list_tools_for_provider` | 是 | 自省 |

[计划与派发](/zh/engine/delegation)给出了完整的调用示例。主 agent 须能使用 `update_plan`，且子角色有可用的工作工具，才会看到对应的派发工具。先写计划，再以 `step_id` 派发给计划中标记的 `general`、`explore` 或 `verify` 角色。两次调用可在同一回复中按顺序提交。委派步骤在主方验收前保持 `pending`。子 agent 都看不到 `subagents`、`cron`、`hub`。

### 后台命令

`run_command` 设置 `background=true`，使用返回的 `task` 调用 `command_session`。完成报告仍由原来的持久化任务系统发送。

| action | 用途 |
|---|---|
| `status` | 获取运行状态、输入是否开放和已知退出码 |
| `read` | 续读标准输出与错误的合并日志。`offset` 是字节位置，下次传回 `next_offset`。每次最多 16 KiB，保留最近 256 KiB，`dropped` 标明已丢弃的字节数 |
| `cancel` | 发出取消请求。已有的文件或网络副作用仍需核对 |
| `write` | 把 `input` 原样送入已开启的标准输入，换行需要显式提供 |
| `eof` | 关闭标准输入 |

标准输入还需要启动时显式设置 `interactive=true`。需要支持流式命令的沙箱，禁止对提权命令、只读子角色或启用命令黑名单的环境开放交互输入。控制操作独立走工具权限检查。句柄绑定用户、会话、工作区、目录、角色与环境。退出后保留 10 分钟，进程重启不恢复实时句柄。不支持流接口的运行器可以执行普通后台命令，日志在结束后提供。命令仍受原有超时限制。

### 读文件和搜索

`read_file`、`glob`、`grep` 只读、不冻结，按 `ReadOnlyHint` 并行；参数、上限、`.gitignore` 处理和路径规则见[工作区工具](/zh/engine/workspace#读文件和搜索)。

`glob` 只走模式能到达的目录（`tool/builtin/workspace/patterns.go` 的 `reaches`）：花括号里出现 `/` 时不做这个判断；否则按 `/` 切段，逐段比对进入的目录名，某一段含 `**` 就放行，最后一段是文件名、不参与比对。所以 `cmd/**/*.go` 不会进 `docs/`，`*.go` 则直接跳过所有子目录。

`edit_file` 失败时告诉模型差在哪里：`old_text` 找不到时给最接近的位置与那一行的原文（`looseMatch`，至少要 8 个字符对得上），出现多次时给最多 5 个行号并提示 `replace_all`；一批里第几个编辑失败就停在第几个，后缀是 `; none of the N edits were applied`。编辑后内容没变时返回 `workspace: the edits leave … unchanged`。成功的返回带 `Path`、`Created`、`Added`、`Removed`，`edit_file` 另带 `Diff`；批准后执行时重算比对，文件在此期间变了就什么都不写。

- `read_file` 对可编辑大小的文本返回全文件 `version`。`edit_file` 继续支持有序的精确替换。整行替换使用一次编辑和同次读取的版本，如 `{"path":"a.txt","version":"从 read_file 复制","edits":[{"start_line":2,"end_line":4,"new_text":"更新后的内容\n"}]}`。行号从 1 开始，包含末行，调用方负责所需换行符。版本过期时重新读取。`grep` 可传 `literal=true` 查找字面量。
- 支持图像的连接读取 JPEG、PNG、GIF、WebP 时获得第一帧的静态预览。macOS 的 cgo 构建使用 CoreGraphics 渲染 PDF，如 `{"path":"report.pdf","pages":[3,4]}`。默认第 1 页，每次至多 3 页。输入文件上限 20 MiB，位图上限 3200 万像素，预览最长边 1568 像素。原件保持不变。预览作为附件交给下一次推理，避免每轮重复发送。无图像能力时返回元数据和提示。

### 网页

- `web_search` 接收公开检索词 `query` 与可选 `limit`，默认返回 5 条，最多 10 条。默认请求 Bing RSS，只允许同路径、同查询的 HTTPS 区域跳转至 cn.bing.com。可设置引擎环境变量 `OLLUPI_SEARCH_URL` 指向提供 SearXNG 兼容 JSON 的公开 HTTPS 端点，如 `https://search.example.org/search`，也可设为 `off` 关闭。自定义端点不跟随跳转。检索词会发送给服务商，请勿传入机密信息。服务可用性与覆盖范围取决于网络和服务商。
- `web_fetch` 读取已有网址。请求超时最多额外尝试一次，重试上限 8 秒，仍服从上层超时与取消。对于拒绝、失效或限速返回不同提示。搜索摘要及网页内容都是外部资料，需核实来源。

`web_fetch`（`tool/builtin/web`）的参数只有 `url`。同域跳转最多跟随 10 次，跨域不跟随、返回 `redirectedTo`，新域名按新调用过权限；超时 30 秒，响应体上限 10 MiB，文本上限 200000 字符；出站限制见[本机请求走系统代理](/zh/engine/sandbox#本机请求走系统代理)。它没有标只读：URL 能把数据带给网站，所以每个新站点都要批准，规则按主机名匹配。

## 输出交给模型

工具的输出原样进入提示词：`prompt.OutputText` 把字符串去掉首尾空白后照原样给出，其他 JSON 缩进排版后给出，不加引号与围栏。

写进条目的结果在渲染给模型时可能进一步裁剪，见[工具输出裁剪](/zh/engine/context#工具输出裁剪)。截断提示示例：

```text
[... characters 8000-52000 of this output omitted; call read_tool_output with output_id "<条目 ID>" and offset 8000 to read them ...]
```

条目里的内容不变，同一个结果下次可以显示得更长；`read_tool_output` 按字符读完整结果，只接受当前会话的工具调用和子 agent 报告。切点怎么避开脱敏范围见[上下文管理](/zh/engine/context#工具输出裁剪)。工具层也截一次：命令的 stdout、stderr 各认 沙箱的 `MaxOutputBytes`（默认 1 MiB），保留头尾，中间换成 `[… N bytes omitted …]`。

## 延迟加载

角色有核心工具且能调用 `load_tools` 时，引擎先提供核心工具，再根据对话记录补上当前需要和已加载的工具。其余内置工具和 MCP 工具按需加载。缺少核心集合或加载器时，引擎直接提供全部可见工具。没有待加载的工具时，加载器也会从列表中移除。见[上下文管理](/zh/engine/context#延迟加载工具)。

### 首轮与发现

| 场景 | 提供的能力 |
|---|---|
| 普通工作区 | `run_command`、`read_file`、`write_file`、`edit_file`、`grep`、`glob` |
| 存在延迟项 | `load_tools` 支持精确名称或短查询，搜索当前可见的工具名、提供方、说明与中英文别名，最多返回 4 个搜索命中 |
| 有网址、明确联网、提问、规划或浏览器意图 | 根据文字线索追加相关工具。没有命中时仍可通过 `load_tools` 请求 |
| 明确提及某个 Skill | 提供 `activate_skill`。成功激活后提供 `read_skill_resource` |
| 长输出、后台命令、搜索命中 | 分别提供 `read_tool_output`、`command_session`、`web_fetch` |
| 请求子代理 | 追加 `update_plan`，保留原有的步骤和归属校验 |
| X 与 Claude Code | 按明确的任务线索动态选择。外部 CLI 仍需单独安装和配置 |

工具发现先经过角色、工作区、账户策略、模型与设备能力限制。精确加载示例为 `{"names":["web_fetch"]}`，查询示例为 `{"query":"搜索互联网"}`。两种参数选其一。关键词查询只搜索延迟项。加载后等下一次模型请求拿到参数定义再调用。目录最多展示 64 个延迟名称，仍可搜索未展示的候选。每步重新筛选，加载成功不代表获得调用授权。新任务不必继承上一轮加载的全部工具。没有加载器或核心清单时仍能使用获准的工具。

在支持混合名称的开发版本中，按名称加载时可混入已展示的工具，同名只返回一次。若含未知或无权使用的名称，整批拒绝。

### 测量工具定义的成本

生产默认使用按需模式。`OLLUPI_TOOL_MODE=all` 为对照开关，在当前权限范围内发送全量定义。固定调用顺序的调度基准与协议录制使用该模式，工具发现由专门的单元测试和主机集成测试验证。比较真实任务时需同时看模型、输入窗口、任务类型、缓存、成功率、重试次数和时延。首轮定义减少不能直接推出整轮成本下降。

## 边界与已知问题

- **只读标注由工具自己声明。** 引擎不核对；MCP 的标注不采信，所以 MCP 工具从不并行、`on-request` 下也要问，见[技能与 MCP](/zh/engine/skills-mcp#权限与工作区)。
- **没有 `Content` 的工具只能按名字管。** 规则写不了说明符，也没有审批前冻结，MCP 工具都属于这一类。
- **注册表截断会切坏 JSON。** 超过 1 MiB 时按字节截前 1 MiB，结果变成一段不完整的 JSON 文本；错误信息超过 16 KiB 时同样截断。
- **一个回答里有调用要审批，整批都等。** 判定在写下回答时一起做，不需要审批的调用也要等全部有了决定才执行。
- **后台调用的结果不在本轮里。** 本轮只看到 `Started{task, note}`，输出在之后回来的报告里；载入过的延迟工具也不能卸下。

## 代码位置

| 位置 | 职责 |
| --- | --- |
| ollupi `tool/tool.go` | `Set`、`Spec`、`Background`、`Annotations`、`Caller`、`Call`、`Plan`、`Result`、`Launch` |
| ollupi `tool/kit/kit.go`、`tool/kit/schema.go`、`tool/mcp/` | `Provider`、`kit.Spec`、注册表、`background` 参数注入、输出上限、panic 保护、`tool_registry`；Schema 生成与校验；每个用户的 MCP 服务器 |
| ollupi `tool/builtin/workspace/`、`tool/builtin/web/` | 命令、文件、读取工具、`claude`、`web_fetch` 与 HTML 转 Markdown；`patterns.go` 的 `reaches` |
| ollupi `tool/builtin/plan/`、`ask/`、`subagent/`、`loader/`、`outputs/`、`hub/`、`cronjobs/` | 计划、提问、子 agent、`load_tools`、`read_tool_output`、中枢、定时任务工具 |
| ollupi `run/tools.go` | 判定调用、并行执行、`launchTask` 与 `ReportTask`、启动子 agent |
| ollupi `prompt/tools.go`、`prompt/render.go`、`prompt/observation.go` | `Offer` 与延迟加载、`OutputText`、输出裁剪 |
| ollupi `host/host.go` | 内置提供者的装配、`host.Config.Hub` |
