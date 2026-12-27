# 在云端部署 Ollupi

想让 Mac 合盖后任务继续运行，需要让**服务器和执行环境都能独立工作**。Ollupi 服务器保存会话、调度任务，执行环境负责读写项目文件和运行命令。Mac 和 iPhone 各自连接服务器，任何一端都可以离线。

## 选择部署方案

| 你手上的设备 | 从这里开始 |
|---|---|
| Linux 云主机或支持 Docker 的 NAS | [用 Docker 部署网关](/zh/operate/docker)，接入独立的执行环境。 |
| 一台常开的 Mac mini | [在同一台 Mac 上启动网关与执行服务](/zh/operate/server)，用这台机器上的项目目录工作。 |
| 已有 Ollupi 服务地址和令牌 | 直接[连接 Mac 和 iPhone](/zh/iphone/connect)，无需再部署一套。 |

只在当前 Mac 上使用，直接[安装桌面端](/zh/app/install)即可。需要决定文件放在哪里，可以先看[本机与远端](/zh/intro/overview)。

## 在家和外出时怎么连

服务器可以一直放在家里。只在家用，可以[在家庭局域网部署 Ollupi](/zh/operate/access)，无需公网域名。有域名、出门也要用，按[Cloudflare Tunnel 配置](/zh/operate/cloudflare-tunnel)给 Mac 和 iPhone 一个通用地址，无需家庭公网 IP。

## 部署顺序

1. [选执行环境](/zh/operate/providers)。根据文件所在的位置配置 Mac runner 或 Cloudflare 沙箱。只有网关镜像还不能处理文件。
2. 启动上面所选的网关。先在服务器本机检查健康状态，再按所选连接方式配置设备地址与用户令牌。
3. 分别验证模型回复、文件访问、手机接手。最后按[合盖检查表](/zh/intro/overview)核对有没有步骤仍依赖笔记本。

## 日常维护

- **准备升级**。先[备份并试恢复](/zh/operate/backup)，包括执行环境中的工作目录。
- **服务异常**。按[故障现象](/zh/integrate/operations)区分网关、模型和执行环境。
- **用户增加后出现排队**。先检查[限流与容量](/zh/integrate/capacity)。需要跨进程分担负载或故障接管时再考虑[多分片部署](/zh/integrate/deploy)。
