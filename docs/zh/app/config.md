# 更新、备份与换机 {#备份-ollupi-或更换-mac}

只想安装新版？查看[检查更新与重启安装](/zh/app/#updates)。换机或回退版本前，先确认需要备份哪些数据。

Desktop 可以使用自己启动的本机 Ollupi，也可以连接远端 Ollupi。先分清数据属于哪一边：会话、模型与 Sandbox 配置属于当前 Ollupi 部署；服务器列表、这台 Mac 的浏览器和界面偏好属于 Desktop 设备。

## 换机前先做什么

1. 在 **设置 → 服务器** 确认当前连接。如果只用远端，向管理员确认[服务器备份](/zh/operate/backup)，在新 Mac 上重新连接即可读取远端会话。
2. 使用本机服务时，按 **⌘Q** 完全退出 Ollupi。一起保存下表中的数据库、附件和项目文件。仅关闭窗口，进程还在写入。
3. 在新 Mac 上退出应用，把备份放回对应的数据目录。保留原来那份备份，启动后先检查最近一条消息、一个附件和一份未提交的文件。
4. 检查定时任务的下一次发送时间。确认新机器能接手前，避免两台机器同时启动同一份本机数据。

## 本机服务的数据

本机模式默认使用 `~/.ollupi`，可在启动 Desktop 前用 `OLLUPI_HOME` 改到别处：

| 位置 | 内容 |
| --- | --- |
| `data/store.sqlite` | 身份、会话、轮次、记忆、待办、技能、MCP、用户设置和运行状态 |
| `data/deployment.sqlite` | 所有身份共用的模型目录、API key、Sandbox endpoint、token 与基目录 |
| `attachments/` | 消息附件 |
| `users/` | Desktop 管理的 Mac runner 默认基目录；环境和 GitHub checkout 在这里按身份与环境分开 |

两个 SQLite 在运行时可能有 `-wal` 和 `-shm`，不要只复制主文件做热备份。要备份或搬迁，先退出 Desktop 或停止独立 Ollupi，再一起复制 `data/` 与 `attachments/`。另行备份 Sandbox 的工作目录和本地文件夹。只还原数据库和附件，找不回项目里未提交的修改。

`deployment.sqlite` 要是权限 `0600` 的普通文件。模型 API key 与 Sandbox token 在其中以明文保存；`~/.ollupi/data` 应只让运行 Ollupi 的账户读取，也不能放进任何工作区。

## 检查连接与本机数据

打开 **设置 → 通用**，在版本号下查看更新进度，在 **连接状态** 一行核对服务器名称。显示「正在重新连接」时，可以等待自动恢复，或点 **重新连接**。

**本机缓存** 只统计当前身份在此服务器上的[离线副本](/zh/app/sessions)。**浏览器历史** 由这台 Mac 上的所有身份共用。清除历史会移除地址栏的访问建议，保留[收藏](/zh/app/browser)。

## Desktop 设备数据

这些文件在 `~/Library/Application Support/Ollupi`，不随 `OLLUPI_HOME` 移动：

| 位置 | 内容 |
| --- | --- |
| `settings.sqlite` | 已保存的 Ollupi 服务器、当前服务器、网关与 Access 凭据、device id |
| `browser-permissions.json` | 各站点的浏览器权限 |
| `bookmarks.json` / `history.json` | 内置浏览器收藏与历史 |
| `Partitions/browser/` | 内置浏览器 Cookie 和登录状态 |
| `update/` | 下载中的更新 |

主题、配色、语言、通知开关、面板宽度和部分草稿状态存在 Renderer 的本地存储，也只属于这台 Mac。

远端网关 token 与 Cloudflare Access Client Secret 在 `settings.sqlite` 中也是明文。它们不会写入远端 `deployment.sqlite`；反过来，远端的模型 key 和 Sandbox token 也不会复制到 Desktop 数据库。

## 升级与迁移

Desktop v0.8.134 内置 Ollupi v0.35.60。升级前请停止服务，备份上述目录。首次启动本机服务时，引擎会把数据库升级到第 49 版，给技能增加可选短描述。

如果更新后停在连接页，打开 `~/Library/Logs/Ollupi/local-server.log` 查看最后一次启动记录。如果日志显示数据库版本为 49，而程序只支持到 48，请退出应用，安装 Desktop v0.8.134 或更新版本，再重新打开。保留现有数据目录和服务器设置。

beta.40 起，部署配置的权威文件是 `data/deployment.sqlite`：

- 旧 `store.sqlite` 里的模型目录会迁出到部署库；
- 旧 `sandbox-settings.sqlite` 的 endpoint 一次性导入，源文件保留；
- 更早的 `data/cloudflare-sandbox.json` 和 Desktop Safe Storage 记录在能解密时迁入，再删除旧凭据副本。

迁移前先备份。需要回退旧版本时，恢复升级前的整套数据库，不要让新旧程序交替写同一份库。

## 从头开始

若确实要重置本机部署：退出 Desktop，把 `~/.ollupi` 整体改名为备份，再重新打开并点 **在这台 Mac 上开始**。这会让本机身份、会话、模型、Sandbox endpoint 和附件都暂时消失，但不会删除 Electron 的服务器列表与浏览器登录态。要连同设备状态重置，必须另行备份并处理 `~/Library/Application Support/Ollupi`，不要混为同一个操作。
