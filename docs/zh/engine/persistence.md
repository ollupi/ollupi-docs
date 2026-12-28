# 持久化与崩溃恢复

一个写入外部系统的工具已经开始，服务却在收到结果前退出。重启时能确认的是调用已经开始，外部操作是否成功仍要核对。Ollupi 先提交开始状态，再调用工具，恢复时据此区分可以继续的步骤和结果未知的步骤。

## 表和关系

从 v0.35.49 开始，服务直接从四张表恢复会话。执行路径只需要未结束的轮次和上一轮的头信息。历史记录按条目分页读取，响应明细按轮次成批读取。

| 表 | 保存什么 | 什么时候写 |
|---|---|---|
| `threads` | 会话归属、最新序号、等待状态与可运行时间 | 会话变化或序号推进 |
| `turns` | 轮次顺序、模型、结束状态和累计用量 | 入队、用量变化或结束 |
| `items` | 消息、工具调用、审批、结果与未完成的后台任务 | 新增或更新对应条目 |
| `responses` | 模型响应、轮次、序号、时间、用量与上下文统计 | 提交响应，包括压缩和仅保留用量的响应 |

## 先落库再执行

在 `store.Update` 事务里，`Tx.Append` 给会话变化分配序号，`conversation.Check` 校验变化，`View.Apply` 计算新状态。事务失败则整组变化回滚。`conversation.Entry` 参与校验和通知。新库不再为每次变化另写一行日志，因此无法逐步回放工具调用的所有中间状态。

## feed 与 seq

两种序号：每个会话的 `Seq`（`threads.head` 最新，条目 `seq`、`updated`、分页 `beforeSeq` 用它）；整个分片的提交计数在 `feed` 表，有事件的事务提交前加一，本次事件都带它。事件是 `Change`（会话）、`Owned`（设置、工作区、环境、模型目录等）和 `Delta`（流式增量，不落库、不带提交序号）。

`Feed.Publish` 把事件批次放进容量 1024 的队列，一个专用 dispatcher 按入队顺序串行调用 `Subscribe`/`SubscribeAll` 的回调。写事务已经提交才入队；`Update` 要等本批回调结束后才返回，但 writer 可在批次入队后处理下一项写。提交批次按串行 writer 的顺序交付，不会在订阅者处倒序。回调不在提交 goroutine 上，仍必须很快：慢回调会挡住所有后续 feed 事件。feed 只在内存里，错过的不重发。

## 崩溃恢复

| 恢复时读到的状态 | 接下来的动作 |
|---|---|
| 已提交消息，尚未调度 | 调度器从 SQLite 补充就绪队列，推进当前轮次 |
| 等审批、回答或设备响应 | 保留等待，收到结果后再决定下一步 |
| 工具尚未登记开始 | 依照已提交的权限和调用状态继续 |
| 本地工具已经开始，缺少结果 | 报告中断，先核实外部系统再决定是否重试 |
| 已收到流式片段，尚未提交完整回答 | 客户端重读已提交的状态，片段本身不能恢复 |

[分片接管](/zh/engine/sharding#启动和接管)还要防止旧进程继续写入。数据库的写入保护无法撤回已经发出的外部请求。见[重启实验](/zh/journal/recovery)。

## 后台调用

未结束的后台调用保存在发起调用的 `items` 条目上。`TaskLaunched` 登记待执行的任务，工具调度器获取执行权，结束时通过 `TaskReported` 把结果交还原轮次。任务执行前后都与条目状态一起提交。重启时，已登记开始但没有结果的任务也会报告中断。

## SQLite 配置

`sqlite.Open` 先准备 `<home>/data/deployment.sqlite`：数据目录以 `0700` 创建，新文件 `0600`，已有文件必须是普通文件且 group/other 没有任何权限。随后 writer 打开 `store.sqlite` 并在每条连接上把部署库 attach 为 `deployment`；reader pool 以只读方式 attach 同一文件。

两个库都用 WAL、`_busy_timeout=5000`、外键和 UTC 时间。writer 是一条 `_txlock=immediate` 连接，由写 goroutine 串行使用；reader 是四条 `_query_only=on`、`_txlock=deferred` 连接。`deployment.catalog_revision` 与 main 的 witness 保证跨两个 WAL 文件读到同一版目录；遇到 `store.ErrCatalogSnapshot` 时 `App` 重试目录快照。构建必须带 `-tags sqlite_fts5`。

## 升级数据库 {#migration}

先停止服务并[备份数据库、附件和工作目录](/zh/operate/backup)。v0.35.60 使用 schema 49，旧版本无法打开升级后的库。

- **0047** 按会话和序号核对旧事件与响应，保留响应时间与用量键。缺少对应记录时迁移回滚。旧事件保留在 `legacy_entries`，删除会话时一并删除。新库没有这张表。
- **0048** 把中枢当前会话的选择移至 `workspace_thread_selection`。普通工作区无需额外写入选择记录。
- **0049** 在 `skills` 表新增 `short_description` 列，已有技能的短描述默认为空。

需要回退时，恢复升级前备份。可对照[迁移脚本](https://github.com/ollupi/ollupi/tree/v0.35.60/store/sqlite/migrations)和[存储设计](https://github.com/ollupi/ollupi/blob/v0.35.49/docs/architecture.md)。

## 附件存储

附件不进数据库。`UserMessage.Attachments` 只记元数据和键，文件在 `<home>/attachments`，键是 `<会话 id>/<附件 id>.<扩展名>`，目录 `0700`、文件 `0600`。客户端文件先经认证的 `POST /uploads` 写成 `uploads/<user>/<id>`，内存里保留最多一小时的 pending id；一条消息用 `{type:"upload", uploadId}` 取走一次并移入会话前缀。重启时 pending 映射消失，`Host.New` 清理上次留下的 `uploads/`。`workspaceFile` 则从指定工作区当前环境的 checkout 读取。消息提交失败会删新附件；删会话后按前缀删除。已提交附件由认证的 `GET /attachments/{thread}/{attachment}` 读取。
