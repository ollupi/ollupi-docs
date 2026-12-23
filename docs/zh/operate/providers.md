# 让服务器能访问项目文件

Ollupi 存会话、调度工作，但命令和文件工具必须经 `sandbox.Provider` 在
外部执行环境里运行。启动独立服务前，先按项目文件的位置选一个提供者。

| 提供者 ID | 配置来源 | 隔离边界 |
| --- | --- | --- |
| `cloudflare` | `<home>/data/deployment.sqlite` 中保存的 `cloudflare` 行 | 每个 Ollupi 环境一个远端沙箱 |
| `mac` | 保存的 `mac` 行，或显式传入 Mac runner URL 与 token | 独立的 `ollupi-sandbox-macos` 进程 |

只有一个提供者时自动选择；两者同时存在时必须传
`--default-sandbox cloudflare` 或 `--default-sandbox mac`，否则启动失败，
不会悄悄把新身份分到错误的执行服务。

`sandbox_endpoints` 表保存驱动、URL、token 和可选根目录。token 在库里是
明文；数据目录应保持 `0700`，`deployment.sqlite` 必须是权限 `0600` 的
普通文件。这份库还保存部署共用的模型目录与 API key，所以它属于部署
备份，不是可以公开的配置文件。

## Cloudflare bridge

独立 `ollupi serve` 只从保存的 `cloudflare` 行加载 bridge。可先在 Desktop
的「设置 → 环境 → Sandbox 服务」保存 URL、Bearer token 和可选基目录，
再把生成的 `data/deployment.sqlite` 放进服务器的 Ollupi home，并保留私有
权限。默认沙箱根是 `/workspace`；保存的 `root_path` 或
`--cloudflare-root` 只能选择 `/workspace` 下的目录。

独立命令不再读取旧的 `SANDBOX_API_URL`、`SANDBOX_API_KEY`。嵌入 Ollupi
的应用仍可从自己的配置源读取并直接构造 `cloudflare.Provider`，本页下面
的分片示例就是这种情况。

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


## 接下来启动网关

执行环境和网关在同一台 Mac 上，按[常开 Mac 部署](/zh/operate/server)检查 runner 后启动网关。网关跑在 Linux 或 NAS 上，按[云主机与 Docker](/zh/operate/docker)挂载数据目录。连接成功后，还要在项目工作区验证能读取文件。
