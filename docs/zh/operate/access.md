# 在家庭局域网部署 Ollupi

只在家用，无需公网域名。让服务器、Mac 和 iPhone 接入同一个家庭网络，用 Caddy 为网关提供加密连接。配置好后，两个客户端都可以填类似 `wss://192.168.1.20:8443` 的地址。

**出门也要用？** 直接按[用 Cloudflare Tunnel 安全地把 Ollupi 网关接入公网](/zh/operate/cloudflare-tunnel)操作，不用安装 Caddy 或局域网证书。

已有管理员提供的地址？直接[填写客户端凭据](#clients)。手机上的 `127.0.0.1` 指手机自己。两个客户端都只允许本机地址使用明文 `ws://`，即使连着同一个 Wi-Fi，也不能填 `ws://192.168.1.20:7777`。

## 先在服务器上确认网关已启动

Desktop 的「在这台 Mac 上开始」默认只供本机使用。要让其他设备连接，先在[常开的 Mac](/zh/operate/server) 或 [Docker 主机 / NAS](/zh/operate/docker) 上运行独立网关。切换服务器不会搬走 Desktop 的本机对话。

在服务器上运行 `curl -i http://127.0.0.1:7777/healthz`，应返回 HTTP 200。失败时先检查启动日志、端口和[执行环境](/zh/operate/providers)。

把 Caddy 装在网关所在的主机上。如果网关在 Docker 中运行，把 Caddy 装在宿主机上，保留 `--publish 127.0.0.1:7777:7777`。直接运行 `ollupi serve` 时保留 `--listen 127.0.0.1:7777 --allow-origin ollupi`。**只转发网关，别把 runner 端口或密钥提供给客户端。** 无需在路由器上做端口转发。

::: details 只想先在 Mac 上试连？
在服务器这台 Mac 上直接填 `ws://127.0.0.1:7777`。另一台 Mac 能通过 SSH 登录服务器时，在那台 Mac 上运行 `ssh -N -L 17777:127.0.0.1:7777 user@server`，换成实际用户名和主机名。保持终端打开，填 `ws://127.0.0.1:17777`。两种情况下 Access 都留空。
:::

## 用 Caddy 配置局域网加密连接 {#lan}

在路由器的设备列表里找到服务器的局域网 IP，建议为它保留这个地址。下例假设是 `192.168.1.20`。把下文所有 `192.168.1.20` 换成你的服务器地址，保留 `127.0.0.1` 不变。

1. 在服务器上[安装 Caddy](https://caddyserver.com/docs/install)。Mac 可用 `brew install caddy`。在一个新目录里将下面的配置保存为 `Caddyfile`。它只在指定的局域网地址上接收加密连接，再把请求转给本机网关。

   ```text
   {
       auto_https disable_redirects
       skip_install_trust
   }

   https://192.168.1.20:8443 {
       bind 192.168.1.20
       tls internal
       reverse_proxy 127.0.0.1:7777 {
           header_up Host 127.0.0.1
       }
   }
   ```

2. 在该目录运行以下命令，保持进程运行。防火墙只需允许家庭局域网访问 TCP 8443。若改成后台服务，沿用相同的账户和[数据目录](https://caddyserver.com/docs/conventions#data-directory)。

   ```sh
   XDG_DATA_HOME="$HOME/.ollupi-lan" caddy run --config ./Caddyfile
   ```

3. 用隔空投送等可信方式把服务器上的 `~/.ollupi-lan/caddy/pki/authorities/local/root.crt` 传到要连接的设备。**只信任自己生成并核实来源的根证书**。它能为其他网站签发证书。不要传输任何 `.key` 私钥，也不要让 runner 读取证书目录。
   - **Mac**。在[钥匙串访问](https://support.apple.com/zh-cn/guide/keychain-access/kyca11871/mac)中导入根证书，双击证书，展开「信任」，将 SSL 设为「始终信任」。
   - **iPhone**。打开证书，在「设置」里安装已下载的描述文件，再到[设置 → 通用 → 关于本机 → 证书信任设置](https://support.apple.com/zh-cn/102390)为这张根证书开启完全信任。
4. 让设备连上家庭网络，在客户端填 `wss://192.168.1.20:8443`，Access 留空，继续[填写用户令牌](#clients)。iPhone 提示访问本地网络时点「允许」。离开家庭网络后，这个地址通常就连不上了。

## 在两端填写地址和令牌 {#clients}

在 [Desktop → 设置 → 服务器 → 添加服务器](/zh/app/connection#remote) 和 [iPhone 登录页](/zh/iphone/connect) 分别填写。以下以新服务器自带的 `admin` 身份为例。

| 字段 | 填写内容 |
|---|---|
| 地址 / 服务器地址 | `wss://192.168.1.20:8443`，换成实际的局域网 IP，不加 `/healthz` 或其他路径 |
| 网关 token / 用户令牌 | 日常使用 `OLLUPI_GATEWAY_TOKEN` 的实际值，紧接 `.admin`，例如 `<gateway-secret>.admin`。替换整个占位符，包括尖括号 |
| Cloudflare Access | 留空，iPhone 上保持关闭 |

首次添加模型或管理身份时，在受信任的 Mac 上用 `OLLUPI_OPERATOR_TOKEN` 的值加 `.admin`，配置完换回普通令牌。两端使用同一个已有身份和工作区，才能看到同一组对话。持有同一密钥的人可以更换身份后缀，只在互信范围内分享。

## 确认连接成功

在 Mac 上发一条消息，收到回复后让 Ollupi 只列出当前工作区的文件名。在 iPhone 打开同一会话，发一句追问，确认 Mac 上能看到新回复。

| 现象 | 先检查什么 |
|---|---|
| 家里连不上或提示证书错误 | 检查服务器 IP、证书信任和 8443 端口。避开隔离设备的访客 Wi-Fi，在 iPhone 的[设置 → 隐私与安全性 → 本地网络](https://support.apple.com/zh-cn/102229)允许 Ollupi 访问 |
| `403 host not allowed` | 检查 Caddy 的 `header_up Host` 是否设成 `127.0.0.1` |
| 健康检查通过，客户端仍连不上 | 核对 Ollupi 令牌后缀、`--allow-origin ollupi` 和 Caddy 转发配置。`/healthz` 不检查登录凭据 |
| 能对话但无法列文件 | 检查 [runner、挂载路径和权限](/zh/operate/providers) |
