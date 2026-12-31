# 引擎设计评审与实验草案

本目录收录新设计，以及从 [Ollupi 引擎文档](https://github.com/ollupi/ollupi/tree/b1ef71faf3095395f2989deca698c7a7209e0fe1/docs)迁入的材料，保留评审时的版本、示例与验收条件。它们不参与 VitePress 构建。了解现有行为请读右列。

| 评审材料 | 讨论范围 | 现有行为 |
|---|---|---|
| [记忆系统](memory.md) · [技术路线调研](memory-landscape.md) | 跨端续接、偏好与项目决定、召回实验和上线验收 | [引擎记忆](../../docs/zh/engine/memory.md) |
| [跨项目交付](hub-delivery.md) | 派发记录、证据核对和交付提醒 | [中枢](../../docs/zh/engine/hub.md) |
| [多 agent 编排](multi-agent-orchestration.md) | 如何划分职责、减少重复调查、验证交付 | [计划与派发](../../docs/zh/engine/delegation.md) |
| [RSI 实验](rsi.md) | 自身轨迹、任务回放、候选经验与人审 | [路线图](../../docs/zh/roadmap.md) |

草案中的相对源码路径以引擎仓库为根，早期设计可能与当前实现不同。评测原始记录仍由引擎仓库的 [bench](https://github.com/ollupi/ollupi/tree/main/bench) 和 [eval](https://github.com/ollupi/ollupi/tree/main/eval) 维护。
