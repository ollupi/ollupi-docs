# 让 Mac 和 iPhone 连接网关

网关负责接收客户端连接。Mac 和 iPhone 各自登录同一台网关，用同一身份查看会话。执行文件操作的 runner 有自己的地址和密钥，客户端用不到它们。

## 先从服务器本机检查

按本站示例启动网关后，在服务器上执行 `curl -i http://127.0.0.1:7777/healthz`。应返回 HTTP 200。没有响应时先检查监听端口、启动日志和[执行环境](/zh/operate/providers)。

## 选择客户端能访问的地址

| 使用方式 | 连接地址 |
|---|---|
| 在服务器所在的 Mac 上验证 | `ws://127.0.0.1:7777` |
| 另一台 Mac 通过 SSH 转发 | 在客户端运行 `ssh -N -L 7777:127.0.0.1:7777 user@server`，替换用户名和主机名，保持隧道打开。仍填上面的回环地址 |
| Mac 与 iPhone 都要访问 | 通过支持 WebSocket 的 HTTPS 反向代理或隧道提供独立域名，例如 `wss://ws.example.com`，转发到网关 |

手机无法借用 Mac 的本机端口。使用独立域名时保留网关的回环监听，确认入口支持 WebSocket 升级，并核对允许的 Host、Origin 和 TLS 设置。[网关参数](https://github.com/0xfakeSpike/ollupi/blob/main/docs/serve.md)

## 选对令牌

新部署的第一个身份是 `admin`。客户端令牌由密钥、一个点和已有身份名组成。下面是格式示意，实际填写时替换尖括号内的内容并去掉尖括号。

| 用途 | 令牌格式 |
|---|---|
| 添加模型、管理身份 | `<operator-secret>.admin`，使用 `OLLUPI_OPERATOR_TOKEN` |
| 日常对话和审批 | `<gateway-secret>.admin`，使用 `OLLUPI_GATEWAY_TOKEN` |

同一个密钥的持有人可以更换已有身份后缀。只在互信范围内分发，不要用不同的后缀隔离互不信任的用户。若入口启用 Cloudflare Access，两个客户端还要分别配置 Access 服务令牌的 Client ID 和 Client Secret。

## 分三步验收

1. [在 Mac 上连接](/zh/app/connection#remote)。首次配置用运营者令牌添加模型，日常使用切回普通连接。确认能收到模型的文字回复。
2. 在目标工作区要求只列出当前目录的文件名。能对话但不能列文件，优先排查 runner、挂载路径和权限。
3. [在 iPhone 上登录](/zh/iphone/connect)，找到相同工作区和最新消息。手机发出追问后，确认 Mac 上的原会话也收到结果。
