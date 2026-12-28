<script setup>
import RequestFlow from '../../.vitepress/theme/RequestFlow.vue'
</script>

# Ollupi 架构设计

在 Mac 上要求修改文件，离开后用 iPhone 批准。两台设备可以先后离线，因为**会话和待审批操作保存在服务器上**。下面的任务使用独立运行的服务器和执行环境。切换阶段，看看哪一端需要在线。

沿着一个轮次，查看[调度粒度](/zh/engine/scheduling)、[事件流](/zh/engine/event-flow)和[子 agent 派发](/zh/engine/delegation)。

<RequestFlow />

## 一条消息经过哪些组件

1. **网关识别身份**。Mac 和 iPhone 分别通过 WebSocket 连接网关。身份确定可读的会话范围。桌面端还能向服务声明本机浏览器等设备工具。[网关与引擎的分层](/zh/engine/architecture) · [桌面端进程](/zh/desktop/architecture)
2. **存储提交消息**。消息写入 SQLite 后，事件通知唤醒调度器。会话可以长期存在，推进一轮工作时才需要执行槽位。[持久化与恢复](/zh/engine/persistence) · [为什么共享执行池](/zh/intro/why)
3. **模型提出操作**。引擎组装上下文，调用模型。模型提出写入文件时，权限规则决定直接执行、等待批准或拒绝。[上下文管理](/zh/engine/context) · [工具调用](/zh/engine/tools) · [权限判定](/zh/engine/permissions)
4. **执行环境返回结果**。批准后，文件工具在会话选定的环境中执行。两端都能看到结果，但文件仍属于该环境。查看[工作区和环境](/zh/engine/workspace)与[沙箱边界](/zh/engine/sandbox)。

## 一万个对话如何共享一台服务器 {#concurrency}

**LLM 调用和工具调用都异步执行。** 例如，一个会话正在等工具读取文件，另一个会话可以同时向模型发起请求。需要文件内容的下一步会等待读取结果，其他会话可以继续推进。

Ollupi 把会话历史和待办状态保存在数据库里，分别控制三种工作的并发。

- **推进会话**。调度器按可用名额取出就绪的工作。等待模型或前台工具时，会话让出执行槽位，结果回来后再继续。
- **调用模型**。同一模型连接共用并发上限。假设上限是 32，已有 32 个请求在途时，后续请求要等名额空出来。
- **执行工具**。前台工具和后台任务共用另一组执行名额，避免长命令占满会话的执行槽位。

任务持续涌入时，队列和等待时间仍会增长。按实际模型配额、存储和机器资源做[容量规划](/zh/integrate/capacity)。两组实验分别展示了[一万个对话如何排队调用模型](/zh/benchmarks/#burst-10k)和[长工具调用期间新会话要等多久](/zh/benchmarks/history#stress-cases)。

## 为什么有时还要等 Mac

| 会话状态 | 当前缺少什么 | 能让任务继续的动作 |
|---|---|---|
| `waitingOnApproval` | 对具体工具调用的决定 | 在登录相同身份的设备上处理审批 |
| `waitingOnUserInput` | 用户补充的信息 | 在原会话回答问题 |
| `waitingOnClient` | 选定设备的能力描述或执行结果 | 检查提供[浏览器等工具](/zh/desktop/browser)的客户端是否在线 |

同一个项目也可能有多个执行环境。定位问题时，先检查[会话、轮次和条目](/zh/intro/concepts)，再看[执行模型](/zh/engine/execution)和[调用轨迹](/zh/engine/traces)。如果进程在文件写入后、结果落库前退出，服务可能无法断言写入是否完成。先核对文件，再决定是否重试。

## 按工程问题深入

- **Ollupi 能完成哪些终端任务？** 查看 [Terminal-Bench 任务评测](/zh/benchmarks/terminal-bench)，对照首次作答与复测。文件处理和连续追问见[本地 Qwen4 离线任务](/zh/benchmarks/offline)。
- **服务器能承载多少工作？** 分开看[空闲连接与重连](/zh/benchmarks/connections)和[活跃会话的吞吐与延迟](/zh/benchmarks/#mixed)。
- **多个用户互相影响**。从[调度实验](/zh/runtime)查看等待时间，结合[本机实验](/zh/app/experiment)和[测量条件](/zh/benchmarks/)判断瓶颈。
- **接入自己的产品**。从[最小 Go 宿主](/zh/integrate/embed)开始，按需替换[模型、工具或沙箱](/zh/integrate/extend)。现有服务的运行参数见[配置参考](/zh/integrate/config)。
- **改桌面端**。先看[本机服务生命周期](/zh/desktop/sidecar)，再跟踪[主进程](/zh/desktop/main-process)和[渲染进程](/zh/desktop/renderer)怎样接收和展示事件。
- **验证设计的边界**。阅读[开发手记](/zh/journal/)里的断线、接管和慢工具实验。查缩写与字段可以用[术语表](/zh/reference/glossary)。
