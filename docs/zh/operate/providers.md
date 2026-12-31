# 让服务器能访问项目文件

Ollupi 存会话、调度工作，但命令和文件工具必须经 `sandbox.Provider` 在
外部执行环境里运行。启动独立服务前，先按项目文件的位置选一个提供者。

| 提供者 ID | 配置来源 | 隔离边界 |
| --- | --- | --- |
| `cloudflare` | `<home>/data/deployment.sqlite` 中保存的 `cloudflare` 行 | 每个 Ollupi 环境一个远端沙箱 |
| `mac` | 保存的 `mac` 行，或显式传入 Mac runner URL 与 token | 独立的 `ollupi-sandbox-macos` 进程 |
| `linux` | 本次进程的 Linux runner 地址与令牌 | 一个身份、一个环境独占任务目录 |

只有一个提供者时自动选择。配置多个提供者时，用 `--default-sandbox` 指定 `cloudflare`、`mac` 或 `linux`。网关主机和执行环境可以分开选择，例如 Linux 上的 Docker 网关可以连接 Mac runner。

保存连接时请核对[部署配置库的权限](/zh/operate/storage#catalog)。Linux runner 的连接只在当前进程生效。

## Cloudflare bridge

独立 `ollupi serve` 只从保存的 `cloudflare` 行加载 bridge。可先在 Desktop
的「设置 → 环境 → Sandbox 服务」保存 URL、Bearer token 和可选基目录，
再把生成的 `data/deployment.sqlite` 放进服务器的 Ollupi home，并保留私有
权限。默认沙箱根是 `/workspace`；保存的 `root_path` 或
`--cloudflare-root` 只能选择 `/workspace` 下的目录。

独立命令不再读取旧的 `SANDBOX_API_URL`、`SANDBOX_API_KEY`。嵌入 Ollupi
的应用仍可从自己的配置源读取并直接构造 `cloudflare.Provider`，[多进程 Go 示例](/zh/integrate/shard-example)就是这种情况。

provider 为每个 Ollupi 环境创建一个 bridge sandbox，并把 ID 放进环境
state。分片重启后凭 ID 接回；删除环境会删除远端 sandbox。命令和文件的
隔离边界在 bridge sandbox，不在 Ollupi 进程。

## 独立 Mac runner

`ollupi-sandbox-macos` 应由 macOS 上专用的非 root 账号运行。token 必须是
64 位小写十六进制（`openssl rand -hex 32`）。runner 与 Ollupi 不在同一
台机器时，runner 自身必须服务 HTTPS：证书 SAN 匹配 endpoint 主机名，
Ollupi 宿主或容器信任签发 CA。引擎只允许回环地址使用明文 HTTP，也不
跟随重定向。

首次启动可传：

```sh
OLLUPI_MAC_SANDBOX_URL=https://mac-mini.lan:59191
OLLUPI_MAC_SANDBOX_TOKEN=<64位小写十六进制>
OLLUPI_MAC_SANDBOX_MODE=workspace
```

`workspace` 模式要求 runner JSON 中有 `"manageWorkspaces": true`，支持
每身份环境、文件、命令和 GitHub 检出。不写
`OLLUPI_MAC_SANDBOX_MODE` 时注册的是能力较窄的预配置作业 driver。

显式 URL 对本次启动生效，默认也会写入 `mac` 行；以后可把全部 Mac
变量都省略，整行读取保存值。只给 token 或 mode 不会局部覆盖保存值。
只有不想改保存行时才设 `OLLUPI_MAC_SANDBOX_EPHEMERAL=1`；Desktop 用它
传自己管理的回环 runner。

## 独立 Linux 工作区 {#linux}

使用包含 Linux 提供者的引擎构建和 [ollupi-sandbox-linux](https://github.com/ollupi/ollupi-sandbox-linux) 的默认构建。为单个身份和环境分配独立容器或虚拟机、私有任务目录及资源上限。先按 runner 文档设置随机的 `OLLUPI_SANDBOX_TOKEN`，启动 `ollupi-sandbox-linux -root /app -port 59192`。在同一网络命名空间内启动引擎，先设置不同的 `OLLUPI_GATEWAY_TOKEN` 和 `OLLUPI_OPERATOR_TOKEN`，再配置 runner 连接。

```bash
export OLLUPI_LINUX_SANDBOX_URL=http://127.0.0.1:59192
export OLLUPI_LINUX_SANDBOX_TOKEN="${OLLUPI_SANDBOX_TOKEN:?Set the runner token}"
export OLLUPI_LINUX_SANDBOX_USER=admin
ollupi serve --default-sandbox linux --home "$HOME/.ollupi-linux" --listen 127.0.0.1:7777
```

连接仅在当前进程有效，不写入部署库。远程地址需 HTTPS。允许的身份默认为 `admin`，runner 启动后绑定第一个环境 ID。目录不会随会话关闭而删除。不要把同一目录交给多个身份或环境。此模式不提供桌面本地目录选择、交互终端或自动克隆。只使用严格模式，Harbor 一次性容器模式仅供隔离评测。

## 接下来启动网关

执行环境和网关在同一台 Mac 上，按[常开 Mac 部署](/zh/operate/server)检查 runner 后启动网关。网关跑在 Linux 或 NAS 上，按[云主机与 Docker](/zh/operate/docker)挂载数据目录。连接成功后，还要在项目工作区验证能读取文件。

如果上面的 Linux 示例已启动网关，直接[验证任务](/zh/integrate/#部署顺序)，无需重复启动。
