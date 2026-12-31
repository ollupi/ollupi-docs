# 在常开的 Mac 上启动网关

适合希望退出 Desktop 后任务继续运行的人。只在本机使用时，[Desktop 自带两个服务](/zh/app/#install)，无需另装。下面先在一台 Mac 上跑通单机部署，再决定是否需要常驻或远程访问。

网关参数、身份密钥和部署库详见 [ollupi serve 参考](/zh/operate/serve#options)。

## 1. 准备执行环境

这里假定你已按 [Mac runner 配置示例](https://github.com/ollupi/ollupi-desktop/blob/main/docs/remote-mac-mini.md) 启动独立 runner，开启 `manageWorkspaces`，监听回环地址 59191。让 runner 拒绝读取本例的 `~/.ollupi-server/data`，把工作目录放在数据目录外。不要同时启动占用同一端口的 Desktop 本机服务。

在启动引擎的终端设置 `OLLUPI_SANDBOX_TOKEN` 为 runner 使用的同一个密钥。用下面的命令检查，预期 HTTP 200。失败时先修 runner 配置。使用 Cloudflare bridge 的部署改看[提供者配置](/zh/operate/providers)。

```bash
curl -i -H "Authorization: Bearer $OLLUPI_SANDBOX_TOKEN" http://127.0.0.1:59191/health
```

## 2. 启动网关

需要 Go、C 编译器、OpenSSL，且 Go 安装目录在 PATH 中。下面创建独立的服务目录，使用两个不同的随机密钥。**运行最后一行前**把两个密钥保存到私密的凭据管理器。重启时复用原值，重复生成会让已保存的连接失效。

```bash
go install -tags sqlite_fts5 github.com/ollupi/ollupi/cmd/ollupi@main
export OLLUPI_MAC_SANDBOX_URL=http://127.0.0.1:59191
export OLLUPI_MAC_SANDBOX_MODE=workspace
export OLLUPI_MAC_SANDBOX_TOKEN="${OLLUPI_SANDBOX_TOKEN:?Set the runner token}"
export OLLUPI_GATEWAY_TOKEN="$(openssl rand -hex 32)"
export OLLUPI_OPERATOR_TOKEN="$(openssl rand -hex 32)"
ollupi serve --home "$HOME/.ollupi-server" --listen 127.0.0.1:7777 --allow-origin ollupi
```

成功时会看到网关地址和身份列表。保持进程运行，另开终端执行 `curl -i http://127.0.0.1:7777/healthz`。收到 200 只说明网关在监听。出现多个提供者时用 `--default-sandbox mac` 指定默认值。

## 3. 验证服务并设为常驻

选择[局域网访问](/zh/operate/access)或[通过 Cloudflare Tunnel 从外网连接](/zh/operate/cloudflare-tunnel)，按指南验证连接。能收到回复、列出工作区文件并在重新连接后找到原会话，再设为常驻。

退出桌面端后也要运行时，先停掉手工进程，再用 [launchd](https://github.com/ollupi/ollupi/tree/main/examples/launchd) 分别托管 runner 和网关。保持主机唤醒。检查服务账户、数据目录、密钥和端口与刚才的设置一致。重启后再检查一次 `/healthz` 和工作区文件。

使用内置浏览器的操作仍需相应的桌面端在线。日常维护见[备份与升级](/zh/operate/backup)和[监控与排错](/zh/integrate/operations)。
