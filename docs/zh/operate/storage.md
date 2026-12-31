# 部署配置与数据存储

先确认服务实际使用的 `--home`。同一台主机上的两个网关可能使用不同目录。Docker 默认挂载点见[容器部署](/zh/operate/docker)。

## 部署配置库 {#catalog}

Desktop 托管的服务和独立 Ollupi 都使用 `--home` 下的 `data/deployment.sqlite`。数据库保存所有身份共用的模型目录（`providers`、`provider_models`）和沙箱连接（`sandbox_endpoints`）。

| 记录 ID | 驱动 | 使用场景 |
| --- | --- | --- |
| `cloudflare` | `cloudflare` | Cloudflare bridge，Desktop 和 NAS 都读取 |
| `mac` | `mac-workspace` 或 `mac-jobs` | Ollupi 访问 Mac runner |

沙箱连接保存 URL、token 和可选的根目录。模型 API key 和沙箱 token 以明文保存。迁移到 NAS 时，复制 `deployment.sqlite` 可沿用现有部署配置，保留 `0600` 权限并让 Ollupi 进程可读写。只想迁移用户数据时，可以为 NAS 单独准备部署配置库。

新版首次打开旧数据时，会从 `store.sqlite` 迁出模型目录，并一次性导入旧的 `sandbox-settings.sqlite`。旧沙箱配置文件会保留。更早的 `data/cloudflare-sandbox.json` 仍支持导入。升级前停止 Ollupi 并备份原数据库和附件。回退到旧版本时，恢复升级前的数据库备份。

Linux runner 的连接和临时 Mac runner 覆盖项不会写入部署库。切换主机时重新检查[执行环境](/zh/operate/providers)，再验证能否访问项目文件。

## 模型

空的部署配置库没有模型。运营者连上来后从侧边栏打开「模型」，添加模型服务和密钥；保存即生效，不用重启。在那之前新会话发不出去（没有可用的模型）。

## 数据与限制

- `data/store.sqlite` 保存用户数据和运行状态，`data/deployment.sqlite` 保存沙箱连接和模型目录，`attachments/` 保存附件。工作区路径由提供者决定。
- GitHub 项目不是固定在一个环境里的路径：第一次在某个环境使用时，会在该环境根目录的 `repositories/<owner>/<repository>` 下创建或复用受管检出；会话会固定使用它创建时所选环境的那一份。登记项目时导入的已有 checkout 会先复制到受管位置，原目录不会被删除。
- 沙箱的命令、文件和终端能力由提供者决定。Mac runner 的受限命令通过 macOS Seatbelt 执行。`mac-workspace` 模式支持 GitHub 工作区的检出、命令和文件操作，`mac-jobs` 模式支持预配置作业和工作区文件读取。
- 不要用 root 跑。
- `home/data` 里是模型密钥和所有身份的数据：备份它，别把它放进任何工作区。
- 服务器不会自己重启；在 Mac 上用 launchd 托管它，`SIGTERM` 会让它写完当前状态再退出。

升级前请[备份并验证恢复](/zh/operate/backup)。

## Cloudflare 沙箱

- 一个环境一个 Cloudflare sandbox；它的 id 存在环境的 state 里，服务重启后按 id 找回，删除环境会删掉它。
- 命令走 `/exec`（SSE，流式）；文件走 `/file/{path}` 的 GET/PUT（路径在 `/workspace` 内、不带前导斜杠）；`stat`、列目录、建目录、移动是在沙箱里跑 `stat`、`find`、`mkdir`、`mv`，镜像里要有 coreutils 和 findutils。
- 终端走 `/pty`（WebSocket：二进制帧是输入/输出，文本帧是 `resize`/`exit`）。环境基目录默认是 `/workspace`，可以设为 `/workspace` 下的子目录。自定义子目录会在环境首次打开时创建。
- 完全权限的命令可以跑（容器就是边界，`CanEscalate` 为 true）；MCP server 需要裸 stdin/stdout 的进程，PTY 不是合适的通道，仍不支持。
- bridge 还有 `/running`（探活）、`/session`（工作目录/环境变量作用域）、`/persist` 与 `/hydrate`（工作区 tar）。workspace 持久化可以先靠后两个。
- Cloudflare 的容器磁盘是临时的：sandbox 一旦没了，里面的工作区文件也就没了，重要文件不要只放在沙箱里。
