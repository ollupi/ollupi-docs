# 在云主机或 NAS 上用 Docker 部署 Ollupi

以下示例适用于运行 Docker 的 Linux amd64 或 arm64 主机。容器运行网关和引擎，数据卷保存会话、配置和附件。命令执行和项目文件需要单独的执行环境。

## 准备执行环境

在主机上创建仅自己可读写的 `ollupi.env`，分别设置 `OLLUPI_GATEWAY_TOKEN` 和 `OLLUPI_OPERATOR_TOKEN`。使用两个不同的随机密钥，重启时复用。再选择一种执行环境。

- **独立 Mac runner**。在同一个文件中按 [Mac runner 配置](/zh/operate/providers#独立-mac-runner)填写服务地址、令牌和工作区模式。使用容器能访问的 HTTPS 地址，私有 CA 也要加入容器的信任库。合盖后仍要运行时，请用另一台常开的 Mac。
- **Cloudflare 沙箱**。按 [Cloudflare bridge 配置](/zh/operate/providers#cloudflare-bridge)准备部署库。首次启动前，确保容器内的 `/var/lib/ollupi/data/deployment.sqlite` 已包含该连接。可把下方的命名卷替换为已准备好的数据目录挂载。
- **独立 Linux runner**。按 [Linux 工作区](/zh/operate/providers#linux)设置进程变量。容器内的回环地址只指向容器本身，跨主机时使用容器可达的 HTTPS 地址。

## 启动容器

在 `ollupi.env` 所在目录执行。将 `OLLUPI_IMAGE` 设为[发布说明](https://github.com/ollupi/ollupi/releases)中列出的完整镜像名和版本标签。使用离线归档时，运行 `docker load -i` 加载镜像，使用输出中的镜像名和标签，跳过第一行。

```sh
docker pull "$OLLUPI_IMAGE"
docker volume create ollupi-data
docker run -d --name ollupi --restart unless-stopped \
  --publish 127.0.0.1:7777:7777 \
  --volume ollupi-data:/var/lib/ollupi \
  --env-file ./ollupi.env \
  --pull never "$OLLUPI_IMAGE"
```

使用宿主机目录时，容器的 UID/GID `10001:10001` 需要读写权限。部署库含密钥，目录权限保持 `0700`，数据库文件保持 `0600`。

## 验证与连接

1. 在主机上运行 `curl -i http://127.0.0.1:7777/healthz`。预期返回 200。启动失败时用 `docker logs ollupi` 检查执行环境和卷权限。
2. 保持端口只绑定到回环地址。在宿主机上按需配置[家庭局域网访问](/zh/operate/access)或[外出访问的 Cloudflare Tunnel](/zh/operate/cloudflare-tunnel)。
3. 按所选指南配置地址和用户令牌，在工作区验证能读取文件。健康检查只验证网关，文件读取还会用到执行环境。
