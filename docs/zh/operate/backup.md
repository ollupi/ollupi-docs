# 备份、升级和恢复服务器

备份前先找到实际的服务目录。Docker 示例挂载在 `/var/lib/ollupi`，常开 Mac 示例使用 `~/.ollupi-server`。如果使用的是桌面端自动启动的服务，按[备份与换机](/zh/app/config)操作。

## 单机备份

1. 记录服务版本、启动参数和运行账户。先停止新请求，再停止网关和运行时，确认进程管理器没有自动重启它们。
2. 一起复制 `data/` 和 `attachments/`，保留原有权限。只复制正在写入的 SQLite 主文件可能漏掉未合并的写入。
3. 单独备份执行环境中的项目目录、未提交的文件、服务配置和凭据。会话库里没有完整的工作区文件。

服务目录里的 `data/store.sqlite` 保存用户数据，`data/deployment.sqlite` 保存共享模型、明文密钥和执行服务凭据。部署库应为权限不宽于 `0600` 的普通文件。运行中对两个数据库分别做快照，无法保证版本一致。多分片部署还要备份分片目录库。

## 验证恢复结果

用独立目录恢复，确认原服务不会和副本同时执行定时任务。检查身份列表、最近的会话和附件，再打开工作区验证项目路径。最后核对定时任务的下次运行时间。看到会话却打不开文件时，先检查 runner 和挂载目录。

## 升级与回退

升级到 v0.35.49 前先备份。关于会话表迁移和回退，请看[升级数据库](/zh/engine/persistence#migration)。 `store.sqlite` 打开时按 `PRAGMA user_version` 执行 `store/sqlite/migrations` 的编号步骤，只往前走，没有回滚；`deployment.sqlite` 用自己的 `deployment_migrations` 标记部署配置迁移。main 库版本高于程序知道的步数时打开直接失败：

```
store: /srv/ollupi/data/store.sqlite: the database is at schema version 3, from a newer version of this program; this one knows up to 2
```

升级前先备份库，回退二进制时也要恢复升级前的库。新版首次打开旧数据时会把模型目录从 `store.sqlite` 迁入 `deployment.sqlite`，并一次性导入旧的 `sandbox-settings.sqlite`。升级分片时先停掉它的全部进程，因为 `host.New` 在 `member.Run` 取得租约之前就打开并迁移库。

::: details 仍在使用早期版本的数据目录？
v0.16.0 把引擎重建为以对话日志为中心，库换成 `data/store.sqlite`，不从旧库迁移。`c6a54b2`（v0.16.1）补上导入：一个 `Home` 第一次被新引擎打开、旁边有旧的 `data/ollupi.sqlite` 时，从它的只读快照里在一个事务中导入用户、设置、工作区、执行环境、MCP 服务器、定时任务、记忆和每个会话的日志，旧文件原样留着；旧引擎没结束的轮次以 interrupted 结束，不重跑。`d43d78b`（v0.17.2）去掉了这个导入：现在只有旧库的 `Home` 打开后是空的，要带过旧数据得先用 v0.16.1 到 v0.17.1 之间的版本打开一次（从代码推断）。
:::

## 自定义宿主与多分片的停机顺序

关闭顺序：先让 `Run` 和 `Serve` 停下，再放掉分片租约，最后关库。用 [最小宿主](/zh/integrate/embed#最小宿主程序)和[分片部署](/zh/integrate/deploy#最小的多进程部署)的写法，取消一个 ctx 就按这个顺序走完：

| 顺序 | 动作 | 原因 |
|---|---|---|
| 1 | 取消 `h.Run` 和 `h.Gateway.Serve` 共用的 ctx | 网关关掉入口，以 1001 `server shutting down` 关掉现有连接，最多等 5 秒；调度器取消正在跑的轮次，等它们的 goroutine 退出；定时任务和记忆提炼停下 |
| 2 | 等两者都返回 | 被取消的轮次原样留在库里，下次启动由调度器接着跑；在 ctx 结束后才停下的运行不会把轮次判成失败 |
| 3 | `member.Run` 返回（分片部署时） | 它在返回前 `Release` 租约，备用进程最多等一次轮询（TTL/3）就能接管 |
| 4 | `h.Close()` | 关掉每个用户的 MCP 服务器和所有打开的执行环境的 Box，最后关库。`Config.Tools` 里有资源的 provider 由宿主自己关 |

顺序错了后果很具体：先关库，还在跑的运行写不进去，以错误结束；不等 `member.Run` 返回就退出进程，租约没放掉，备用要等它过期才接管。
