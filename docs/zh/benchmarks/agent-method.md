# Agent 任务评测方法

比较[终端任务](/zh/benchmarks/terminal-bench)和[本机离线任务](/zh/benchmarks/offline)的不同版本时，固定模型、任务集、验证器、重试次数、预算、沙箱和缓存条件。先核对哪些题完成了判分，再比较通过率与逐题回退。把首次作答与定向复测分开报告。

## 复核归档结果

在[引擎仓库](https://github.com/ollupi/ollupi)根目录运行下面两条命令。它们读取已有记录，不会重新调用模型。

```sh
python3 eval/efficiency.py eval/results/offline-qwen4/offline.json
python3 eval/efficiency.py eval/results/terminal-bench-2.0/baseline/progress.json
```

新任务按 [eval 运行说明](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/eval/README.md) 完成后，用 `python3 eval/report.py --job JOB_NAME --export metrics.json` 导出，再运行 `python3 eval/efficiency.py metrics.json`。同一任务多次尝试按次计数。多份文件独立报告，比较前核对任务集合和每题尝试次数。

## 每次通过的消耗 {#cost}

`tokens/pass = 所有已验证尝试的 (输入 + 输出) 之和 ÷ 通过次数`。失败尝试也计入分子。缓存命中已包含在输入中，另列未命中输入和输出。这个指标衡量记录的 token 量，折算费用需要供应商价格。响应数按已记录的模型响应计，无法覆盖没有响应的网络重试。时间按各次 Agent 执行秒数相加，不能据此推导并发吞吐量。

- 缺少验证的尝试单列数量和可见消耗。通过数为零、已验证尝试的成本不全或统计范围混用时，每次通过的消耗显示为 `n/a`。
- 新版 eval 在任务结束时沿工具启动记录汇总主线程和子线程，单独保存到 `cost.tree`，包含压缩响应。未结束的子线程、读取失败或有响应但缺少输入用量均标为不完整。原有 `cost` 字段保留主线程口径，旧版响应数按可见条目的响应 ID 去重。两种口径不能直接比较。
- [12 月 13 日 Terminal-Bench 快照](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/eval/results/terminal-bench-2.0/baseline/progress.json) 的主线程记录中，68 次已验证尝试通过 27 次，共 26,879,876 token，失败占 19,249,432（71.6%）。另有 11 次未验证。应结合轨迹检查失败原因，不能把所有失败消耗都视为可节省的开销。

## 工具披露与缓存 {#tools}

[工具选择](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/prompt/tools.go)使用统一的按需披露策略，主角色默认发送六个工作区工具和发现入口。窗口大小只参与预算与压缩。可用 `OLLUPI_TOOL_MODE=all` 对比全量模式。两种模式应使用相同模型和任务，分别记录首轮工具定义和延迟目录开销、完整任务的 token、加载往返、命中率和验收结果。详见[工具设计](/zh/engine/tools)。

[Skill 目录](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/prompt/system.go)按名称和描述列出，预算为 `max(256, 4% × 可用输入)`。正文按需激活。任务内即使没有安装新 Skill，调用 `load_tools` 也可能改变后续请求的 Tools 和 System。

比较披露策略时固定模型、上下文和任务，只改变工具策略。分别记录首轮定义大小、前缀变化、缓存命中输入、额外加载轮次和最终通过率。前缀相同只说明具备复用条件，实际命中看供应商返回的用量。


若改动也影响调度和存储，请另按[运行时测量方法](/zh/benchmarks/method)报告吞吐和延迟。
