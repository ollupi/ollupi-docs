# 用 Cloudflare Tunnel 安全地把 Ollupi 网关接入公网

让家里的 Ollupi 服务器保持在线，Mac 和 iPhone 就能在家里和外面使用同一个地址，例如 `wss://ollupi.example.com`。你需要一个已接入 Cloudflare 的域名，无需家庭公网 IP，也不用在路由器上开放入站端口。只在家里用，见[局域网部署指南](/zh/operate/access)。

**只发布网关。** Cloudflare Access 先检查设备的服务令牌，Ollupi 再检查用户令牌和身份。Tunnel 负责转发流量，不能代替这两层认证。公网连接的 TLS 在 Cloudflare 终止，流量经过 Cloudflare。

```text
Desktop / iPhone  →  wss://ollupi.example.com
                  →  Cloudflare Access
                  →  Cloudflare Tunnel
                  →  服务器上的 cloudflared
                  →  http://127.0.0.1:7777
```

## 1. 确认网关只在本机开放 {#gateway}

先在[常开的 Mac](/zh/operate/server) 或 [Docker 主机 / NAS](/zh/operate/docker) 上启动独立的 Ollupi 服务。准备好两个不同的随机密钥 `OLLUPI_GATEWAY_TOKEN` 和 `OLLUPI_OPERATOR_TOKEN`。选择一个未使用的子域名，把下文所有 `ollupi.example.com` 换成它。

- 直接运行 `ollupi serve` 时，保留 `--listen 127.0.0.1:7777 --allow-origin ollupi`。后者允许 Desktop 发起 WebSocket 握手。
- Docker 保留 `--publish 127.0.0.1:7777:7777`，把 `cloudflared` 装在宿主机上。其他容器里的 `127.0.0.1` 指向容器自己。
- 不要把 runner、模型服务或管理面板加入这条路由。确认没有其他端口转发或代理能绕过 Access 直达网关。

在服务器上执行以下命令，应返回 HTTP 200。失败时先检查网关日志、端口和[执行环境](/zh/operate/providers)。

```sh
curl -i http://127.0.0.1:7777/healthz
```

## 2. 先用 Access 限制访问 {#access}

在发布公网路由之前完成以下设置，避免出现域名已经可达、Access 还没生效的空档。

1. 在 Cloudflare 控制台进入 **Zero Trust → Access controls → Service credentials → Service Tokens**。[为每台设备创建一个服务令牌](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/)，例如 `ollupi-mac` 和 `ollupi-iphone`，设置有效期。分别保存 Client ID 和只显示一次的 Client Secret。分开创建方便单独撤销。
2. 在 **Access controls → Applications** 创建[自托管应用](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/)，选择 **Self-hosted and private**，添加公共主机名 `ollupi.example.com`。路径留空，保护整个主机名，包括 `/healthz` 和附件路径。
3. 给应用绑定一条策略。Action 选 **Service Auth**，Include 选 **Service Token**，只选上一步创建的设备令牌。保存并确认策略已绑定。不要添加 Bypass 规则。客户端用服务令牌登录，无需交互式网页登录。

## 3. 创建隧道并发布网关 {#tunnel}

进入 **Networking → Tunnels**，[创建隧道](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/)，例如 `ollupi-home`。选择服务器的操作系统，在网关主机上执行控制台生成的安装命令。命令里包含**隧道令牌**，只保存在服务器上，不要发给客户端或贴到日志中。

等隧道连接成功，进入 **Routes → Add route → Published application**，按下表填写并保存。

| 设置 | 填什么 |
|---|---|
| Hostname | `ollupi.example.com`，与 Access 应用完全一致 |
| Path | 留空，转发根路径上的 WebSocket 和其他路径上的附件请求 |
| Service URL | `http://127.0.0.1:7777`，这是 `cloudflared` 到同机网关的地址 |
| Additional application settings → HTTP → [HTTP Host Header](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/origin-parameters/) | `127.0.0.1`，让网关接受请求，无需放宽 Host 限制 |

## 4. 分别验证两层认证 {#verify}

先从外部网络执行下面的命令。**不带凭据时应被 Access 拒绝或跳转到登录页**。如果直接返回 200，立即停用这条公网路由，检查 Access 的主机名、路径和策略后再试。

```sh
curl -q -i https://ollupi.example.com/healthz
```

再用 Mac 终端运行下面的检查。先把 `host` 换成自己的域名，按提示输入一台设备的 Access 凭据。Client Secret 输入时不会显示。这里不需要 Ollupi 密钥。

```bash
bash <<'BASH'
set -eu
host=ollupi.example.com
read -r -p 'Access Client ID: ' id </dev/tty
read -rs -p 'Access Client Secret: ' secret </dev/tty
printf '\n'
for path in /healthz /; do
  printf 'CF-Access-Client-Id: %s\nCF-Access-Client-Secret: %s\n' "$id" "$secret" |
    curl -q -sS -H @- -w 'HTTP %{http_code}\n' "https://$host$path"
done
BASH
```

| 请求 | 预期结果 | 说明 |
|---|---|---|
| 带 Access 凭据访问 `/healthz` | HTTP 200 | Access 已放行，隧道能到达网关 |
| 只带 Access 凭据访问 `/` | HTTP 401，正文为 `invalid or missing gateway token` | Ollupi 仍会拒绝没有用户令牌的请求 |

## 5. 连接 Desktop 和 iPhone {#clients}

在 [Desktop → 设置 → 服务器 → 添加服务器](/zh/app/connection#remote) 和 [iPhone 登录页](/zh/iphone/connect) 分别填写。

| 字段 | 填什么 |
|---|---|
| 地址 / 服务器地址 | `wss://ollupi.example.com`，不加 `:7777` 或 `/healthz` |
| 网关 token / 用户令牌 | `OLLUPI_GATEWAY_TOKEN` 的实际值加点和已有身份名。新服务器用 `<gateway-secret>.admin`，替换整个占位符，包括尖括号 |
| Cloudflare Access | 使用这台设备对应的 Client ID 和 Client Secret。iPhone 先打开 Access 开关 |

首次添加模型时，在受信任的 Mac 上临时使用 `OLLUPI_OPERATOR_TOKEN` 的值加 `.admin`，完成后切回普通令牌。持有同一网关密钥的人可以更换身份后缀，只在互信范围内分享。

在 Mac 上发一条消息。**关掉 iPhone 的 Wi-Fi**，用蜂窝网络打开同一工作区、同一会话，发一句追问并确认 Mac 收到新回复。再试一次附件传输，确认其他路径也能访问。

## 故障排查和撤销访问 {#revoke}

| 现象 | 处理方法 |
|---|---|
| 带凭据仍被 Access 拒绝 | 核对两项凭据是否配对、令牌是否过期、Service Auth 策略是否绑定到这个主机名 |
| `403 host not allowed` | 检查路由的 HTTP Host Header 是否为 `127.0.0.1` |
| 外网无法到达网关 | 检查主机是否唤醒、`cloudflared` 是否在线，再从宿主机重试第 1 步 |
| 健康检查通过但无法登录 | 核对用户令牌、身份后缀、`--allow-origin ollupi` 和 [WebSocket 设置](https://developers.cloudflare.com/network/websockets/) |

- **设备丢失**。立即[停用或删除该设备的 Access 服务令牌](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/)。若 Ollupi 密钥也可能泄露，更换受影响的密钥并重启网关，断开已有连接。其他使用旧密钥的客户端也要更新。
- **隧道安装命令泄露**。按官方步骤[轮换隧道令牌并断开所有现有副本](https://developers.cloudflare.com/tunnel/reference/tunnel-tokens/)，再用新令牌重新安装连接器。
- **不再需要外网访问**。先移除隧道的公网路由，确认域名无法到达网关后，再清理专用的 Access 应用和令牌。
