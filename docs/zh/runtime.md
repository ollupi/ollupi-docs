<script setup>
import SchedulingChart from '../.vitepress/theme/SchedulingChart.vue'
</script>

# 多用户调度实验

一名用户不断增加会话，其他八人要等多久才能发出第一次模型请求？在开发快照 `d1f258b` 的模拟负载下，即使每人有独立的模型额度，一个用户的积压也会占用共享的会话名额。

## 首次请求要等多久

下图显示其他八名用户从提交消息到模型收到首次请求的等待时间。选 P50 看中位数，选 P99 看等待较长的那部分请求。

<SchedulingChart />

总会话数从 992 增加到 1,184 时，跨过了调度器默认的 1,024 个接管名额。其他用户的首次请求等待中位数从 7 毫秒升至 1,325 毫秒，复测为 1,306 毫秒。[实验方法与原始数据](/zh/benchmarks/#shared-window)

## 会话在哪里等待

[调度器](/zh/engine/execution)把会话状态和可运行时间保存在 SQLite 中。空闲槽位出现时再分配工作。会话等待模型期间会让出执行槽位，仍占用一个接管名额。重负载用户积压的会话可能用完这些名额。

慢工具的影响要单独测。在同一开发快照上，256 个模拟工具调用各耗时 1.5 秒，前后台共用 100 个工具槽位。前台与后台模式下，新会话首次请求的等待中位数分别为 17 和 16 毫秒，整轮耗时中位数分别为 1.2 和 1.1 秒。[查看慢工具实验](/zh/benchmarks/#stress-cases)

## 单机吞吐和恢复

- **[128 个并发会话](/zh/benchmarks/#mixed)**。32 路模拟模型，每轮 3 次请求和 2 次前台工具调用。吞吐为每秒 38.5 轮，三次测量的整轮 P99 中位数为 3.5 秒。
- **[50,000 个等待输入的会话](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/parked.txt)**。引擎进程驻留内存为 68.3 MiB，数据库为 393.8 MiB。
- **[30 次随机中断](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/crash.txt)**。600 轮全部完成。700 次工具执行中记录了 124 次中断，未观察到重复执行。工具已启动但结果未记录时，恢复仍需[核对外部结果](/zh/journal/recovery)。

多用户和吞吐实验使用 Apple M6 与开发快照 `d1f258b`。等待会话和恢复数据来自 Apple M1 与 v0.35.19，各测一次。以上均为模拟负载。

[在本机复现实验](/zh/app/experiment) · [全部基准](/zh/benchmarks/) · [分片接管的边界](/zh/journal/takeover)
