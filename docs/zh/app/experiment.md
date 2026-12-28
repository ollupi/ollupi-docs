# 一台机器，五个用户，十六个槽位

只改一个参数 `UserSlots`，比较同一个用户最多占 16 个或 4 个执行槽位时，另外四个人的请求要等多久才能抵达模型。

## 准备

在 macOS 或 Linux 上，准备 Git、支持 [go.mod](https://github.com/ollupi/ollupi/blob/v0.35.57/go.mod) 的 Go 工具链、CGO 和 C 编译器。已有对应版本的源码可直接进入仓库。首次编译可能需要联网下载依赖。

```sh
git clone --branch v0.35.57 --depth 1 https://github.com/ollupi/ollupi.git
cd ollupi
go test -tags sqlite_fts5 ./bench -run '^TestParked$' -count=1 -v
```

看到 `TestParked` 通过，就已经用真实的调度器和 SQLite 运行了 200 个停放会话和旁边的 8 轮工作。驱动在本机模拟模型和工具，使用临时目录，无需 API 密钥、额外的沙箱服务或桌面应用。

## 先共享，再限制

复制到同一个终端运行。重度用户维持 64 个会话，另外 4 人各维持 2 个。每把密钥允许 2 个在途请求。总池有 16 个槽位。`0` 表示沿用总上限，`4` 表示每人最多占 4 个。共跑三组，第二组交换顺序。

```sh
go build -tags sqlite_fts5 -o runner ./bench
for cap in 0 4 4 0 0 4; do
  ./runner users -users 4 -c 2 -heavy 64 \
    -slots 16 -user-slots "$cap" -calls 2 -heavy-calls 2 \
    -latency 80ms -jitter 0s -tool 10ms -d 4s
done
```

`-d 4s` 控制持续提交的时间，之后还要等已提交的工作完成。每次输出都找 `class=others` 和 `class=heavy`。`wait_p50_ms` 是提交到模拟模型首次收到请求的中位耗时，`took_p50_s` 则包括后续调用和工具执行。

## 怎样读结果

2026 年 12 月 28 日，Apple M6（32 GiB）、macOS 27.2.1、Go 1.27.5 arm64、Ollupi v0.35.57。每种设置各跑三次。下表按配对顺序列出[六次输出](/examples/v0.35.57/users-5.txt)中其他四人的数据。

| 组别 | 每人上限 | 首次请求等待 P50 | 完成轮数 |
| --- | ---: | ---: | ---: |
| 1 | 16 | 9 ms | 104 |
| 1 | 4 | 9 ms | 112 |
| 2 | 4 | 11 ms | 104 |
| 2 | 16 | 10 ms | 104 |
| 3 | 16 | 10 ms | 104 |
| 3 | 4 | 11 ms | 108 |

**这次降低上限没有缩短其他四人的等待中位数。** 两种设置下，重负载用户每次都完成了 64 轮，首次请求等待中位数在 1,515–1,631 毫秒之间。每个会话上一轮结束才提交下一轮，完成轮数会随等待时间变化。

[旧版 v0.35.39](/examples/users-v0.35.39.txt) 的一次对照中，其他四人的等待中位数从 5,694 毫秒降至 9 毫秒。[v0.35.41 的六组对照](https://github.com/ollupi/ollupi/blob/v0.35.57/bench/results/v0.35.41/fairness/README.md)也观察到了下降。当前版本在等待模型时交还执行槽位，这 72 个会话也远低于接管上限。想观察接管名额用尽时会发生什么，见[九用户实验](/zh/runtime#limits)。

若提示缺少 `fts5`，检查命令是否带标签，`go env CGO_ENABLED` 是否输出 `1`。若本机回环监听失败，请检查运行环境能否启动本地 HTTP 测试服务。

[原版 33 用户实验](/zh/journal/fairness) · [容量规划](/zh/integrate/capacity)
