# 选择接入方式

如果你希望 Mac 关机后任务照常执行，把 Ollupi 部署在常开的机器上。如果你已经有自己的 Go 服务，可以在进程里直接调用引擎，由宿主管理用户、工具和执行环境。

## 让 Mac 和 iPhone 连接同一台服务器

1. 按[独立部署](/zh/operate/server)准备工作目录和执行环境，启动网关。
2. 用 Desktop 连接，添加模型，让它只列出目录内容。断开再连接，确认能读到刚才的对话。
3. 配置手机可达的服务地址，再[连接 iPhone](/zh/iphone/)。使用同一个身份，检查两端能否看到同一条消息。

## 嵌入现有 Go 服务

从[最小宿主示例](/zh/integrate/embed)开始。提交一条消息，在事件流里等到轮次结束，再读取结果。仓库里的 Go quickstart 使用 Cloudflare 沙箱，需要凭据。

准备接入自己的模型、工具或执行环境时，先看[扩展点](/zh/integrate/extend)，再对照[宿主配置](/zh/integrate/config)设定上限。要为互不信任的用户提供服务，宿主还要处理身份认证、执行隔离和资源限制。

## 上线前验证

| 问题 | 怎么验证 |
|---|---|
| 一个用户的请求会拖慢其他人吗？ | [本机调度实验](/zh/app/experiment)用模拟模型和临时目录，比较五个用户等到首次模型请求的时间。 |
| 进程退出后会重复执行吗？ | 用[恢复测试](/zh/journal/takeover)检查未结束的轮次、已开始的调用与过期写入。 |
| 怎样确定并发上限？ | 先看[容量与限流](/zh/integrate/capacity)，再用[基准数据](/zh/benchmarks/)对照自己的负载。 |
| 怎样扩到多台机器？ | 先[验证备份与恢复](/zh/integrate/operations)，再看[分片部署](/zh/integrate/deploy)。 |

想看一次请求怎样经过整个系统，可以从[运行时概览](/zh/runtime)和[Desktop 架构](/zh/desktop/architecture)开始。
