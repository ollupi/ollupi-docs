# 开发指南

要让自己的 Go 程序启动和管理 Ollupi，从嵌入引擎开始。要改 Mac 应用，先定位负责这项功能的进程。如果只需要给设备提供一个连接地址，可以直接[部署独立网关](/zh/integrate/)。

## 在 Go 服务中运行引擎

1. 按[最小宿主示例](/zh/integrate/embed)准备数据目录和执行环境，启用 SQLite FTS5。使用标准网关时，从 `server.New` 开始。
2. 验证网关的 `/healthz` 返回 200，再用客户端登录，发送一条消息并读取一个已知文件。这三步分别检查网关、模型和执行环境。
3. 需要自定义模型客户端、工具或沙箱时，查[扩展点](/zh/integrate/extend)。要设置并发、超时和连接选项，查 [Go 宿主配置](/zh/integrate/config)。命令行启动的服务另有 [ollupi serve 参数参考](/zh/operate/serve)。
4. 需要自己的路由和故障接管时，用[多进程 Go 示例](/zh/integrate/shard-example)验证分片切换。

## 修改 Mac 应用

先看[桌面端架构](/zh/desktop/architecture)，确认问题发生在本机模式、远程模式还是两者都有。

| 要追踪的行为 | 从哪里读起 |
|---|---|
| 启动或退出应用时，哪些服务跟着启停 | [本机运行时](/zh/desktop/sidecar) |
| 消息如何从网关到达界面 | [主进程](/zh/desktop/main-process)接收事件，再看[渲染进程](/zh/desktop/renderer)如何更新[对话时间线](/zh/desktop/timeline) |
| 重启后设置从哪里恢复 | [配置存储](/zh/desktop/config) |
| 文件、终端或网页如何显示 | [侧边面板](/zh/desktop/side-panels)与[内置浏览器](/zh/desktop/browser) |
| 网页操作怎样审批和执行 | [浏览器工具与自动化](/zh/desktop/browser-tools) |

如果网关已经收到消息，需要跟踪服务端处理过程，沿着[一轮对话的执行过程](/zh/engine/execution)查到[事件流](/zh/engine/event-flow)。
