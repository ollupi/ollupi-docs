<script setup>
import { withBase } from 'vitepress'
</script>

# 多进程 Go 示例

这个示例在一台机器上运行一个路由器、两个分片和一个备用进程。先读[分片拓扑与故障接管](/zh/integrate/deploy)，确认哪些进程共享目录库和分片数据。示例的令牌映射只适合本机实验。

## 装配宿主

<a :href="withBase('/examples/shard-host.go')" download>下载 shard-host.go</a>，放到引擎仓库下的独立临时子目录，在该目录运行后面的命令。`router` 代理 WebSocket，`callout` 为负载均衡器选分片，`shard` 持有租约后运行引擎。

<<< ../../public/examples/shard-host.go

## 在本机启动

将 <a :href="withBase('/examples/start-shards.sh')" download>start-shards.sh</a> 和 Go 源码放在同一目录。请先检查脚本，确认本机端口 8080、9001、9002、9011 空闲。需要 Go、C 编译器、curl 和可用的模型及 Cloudflare bridge 凭据。

在当前 shell 设置 `OPENAI_API_KEY`、`SANDBOX_API_URL` 和 `SANDBOX_API_KEY`，然后运行 `sh start-shards.sh`。这些变量供示例自行读取，独立的 `ollupi serve` 从[部署配置库](/zh/operate/storage)读取 bridge。

脚本在新的临时目录里创建数据库，只监听回环地址。先等路由器和两个分片分别就绪，再启动备用进程，避免多个进程同时初始化 SQLite。备用进程取得租约前不监听端口。

<<< ../../public/examples/start-shards.sh

客户端连 `ws://127.0.0.1:8080/`，带 `Authorization: Bearer tok-a`，之后照[网关协议](https://github.com/ollupi/ollupi/blob/v0.35.49/gateway/protocol.go)握手。有负载均衡器时，把 callout 配成它的外部处理服务，按请求头 `x-ollupi-shard` 把连接路由到对应分片的后端组，默认后端指向路由器。

## 验证接管

另开终端检查 `http://127.0.0.1:9001/healthz` 返回 200，9011 此时还不接受连接。核对脚本输出中 9001 对应的 PID，向这个示例进程发送 `SIGTERM`。等 9011 的 `/healthz` 返回 200，重新连接并核对原会话。回到脚本终端按 Ctrl+C 结束实验。临时目录保留在脚本打印的位置，包含模型凭据，请妥善处理。

| 地方 | 为什么 |
|---|---|
| `member.Run` 包住 `Listen`、`h.Run` 和 `Serve` | 备用进程在 `Run` 里等租约。先监听就会有连接直接打到它上面，而它还没在运行这个分片；只在持有时监听，健康检查也就只认持有者 |
| `Admit: member.Admit` | 用户放在别的分片时回 503 加 `Retry-After`，绕过路由层直连错分片的连接不会在这里建出第二份用户数据 |
| `AllowedHosts` | `router.Router` 转发时把 `Host` 改成分片地址的主机名；不在名单里时分片回 403 `host not allowed`。浏览器客户端还要在 `AllowedOrigins` 里写前端来源 |
| `Address` 用路由层连得到的地址 | 它随租约写进目录库，`router.Router` 照它转发 |
| 绝对路径 | `Home` 和目录库路径都拼成 SQLite 的 `file:` URI，相对路径会失败：`storage: open run/catalog.sqlite: invalid uri authority: run` |
| 进程守护 | 失去租约时 `member.Run` 取消 `serve` 的 ctx，等它返回，然后返回 `shard s1: store: a later holder of the shard writes to it now`，进程以错误退出。要靠 systemd 之类的守护把它重新拉起来，它重启后就成了新的备用 |

示例使用 Cloudflare 提供者。持有者和备用进程使用同一份分片数据和 bridge 配置，接管后按库里的环境状态找回沙箱。
