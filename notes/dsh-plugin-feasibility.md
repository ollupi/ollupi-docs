# ollupi 做成 DeepSeek Harness 插件的可行性调查（T006 / C5）

调查日期：2026-12-19。背景：ollupi T006 子项 C5——评估把 ollupi 接入 DeepSeek Harness（DSH）做成插件。用户已于 11-09 向 DeepSeek 方面提交申请表，等待官方联系；本文为补做的调研。

**结论先行：可行。** DSH 的插件机制原生支持"把一个轮次委派给另一个产品"的子代理形态，ollupi 网关已有完整的 JSON-RPC 契约，引擎侧无需改代码即可做一个 MVP 工具插件。主要风险是 DSH 处于开发者预览期（明示会有破坏性变更）以及没有官方审核/上架保障。建议先做最小工具插件验证通路，再决定是否投入工作台级 UI。以下逐条展开，未核实的地方均已标注。

---

## 1. DeepSeek Harness 插件机制

### 1.1 DSH 是什么

DeepSeek Harness（`dsh`）是 DeepSeek AI 开发的开源 agent harness，MIT 协议，架构口号"一切皆插件"，底层由 [Cordis](https://github.com/cordiverse/cordis) 驱动。产品每一部分——模型适配器、工具注册表、会话日志、agent loop 本身——都是插件，可从配置替换，没有需要打补丁的特权内核。（来源：[deepseek-ai/deepseek-harness README](https://github.com/deepseek-ai/deepseek-harness)，`docs/architecture.zh.md`）

**当前状态：开发者预览。** README 明确写着"正在快速迭代，未来将出现破坏兼容性的变更"。这直接影响插件的版本策略（见 §3 风险）。

### 1.2 插件怎么写

插件是一个 npm 包（或 GitHub Release 的 `.tgz`），关键结构（以样板插件 `@hithink-tech/dsh-finance` 的真实 `package.json` 为准）：

- **`dsh` 清单字段**：`manifestVersion: 1`；`bundle.patch` 指向 `cordis.patch.yml`——一个极简 YAML，把插件按 id 插入 DSH 启动时的 Cordis 配置树（样板里只有 3 行：`insert: [{id: hithink-finance, name: '@hithink-tech/dsh-finance'}]`）；`client.platform: "web"` 声明带浏览器端代码。
- **宿主端（Node）**：`main` 指向宿主入口（样板为 `src/host/index.js`）。入口导出 Cordis 插件形态的 `name`、`inject`（依赖的服务，如 `['tools', 'skills']`）和 `apply(ctx)`。在 `apply` 里：
  - `ctx.tools.register(defineTool({...}))` 注册面向模型的工具，schema 自动进入系统提示词组装，可设 `timeoutMs`；
  - `ctx.inject(['typert'], ...)` 经 `@deepseek-ai/dsh-typert-protocol` 注册远程服务，供插件的设置页、工作台等 UI 调用（样板用它做账号连接、本地数据同步、看板存储）；
  - 可注册钩子监听 `tools/pre-execute` 等事件做权限门禁，注册 skills、shell、后台任务、会话投影、Web Client 聊天节点（`ConversationNodeDefinition` + keyed renderer）等。（来源：[architecture.zh.md](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/architecture.zh.md)、[extension-cookbook.zh.md](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/cookbook/extension-cookbook.zh.md)、样板源码 `src/host/index.js`）
- **客户端（浏览器）**：`exports["./client"]` 指向打包产物（样板用 esbuild 打成 `dist/client.js`），在 DSH Web / Desktop 里渲染右侧工作台、对话卡片、案例游廊等。
- **版本约束**：样板声明 `engines.node: ^22.13.0 || >=24.0.0`、`engines.dsh: ">=0.2.0-rc.1 || ^0.3.0-rc.2"`，peerDependencies 锁定 `@deepseek-ai/dsh-tools` 与 `@deepseek-ai/dsh-typert-protocol` 的兼容范围——这是应对预览期破坏性变更的实际做法。
- **本地构建**：`npm ci --ignore-scripts && npm test && npm pack` 产出安装包；维护者用插件专属 CI 和版本标签发布。

### 1.3 如何分发、如何"审核"

安装方式（样板 README 实测口径）：

```sh
# DSH Web
dsh plugin --profile web add @scope/pkg@0.1.4 --ignore-scripts
# Windows Desktop（用 Desktop 自带 CLI，先完全退出应用）
& 'C:\Program Files\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd' plugin --profile desktop add '<pkg 或 .tgz>' --ignore-scripts
```

装完重启 DSH，在「插件 → 已安装」启用。分发渠道有三层：

1. **npm 公共 registry**（样板发在 `@hithink-tech/dsh-finance`）或 **GitHub Release `.tgz`**；
2. **社区目录 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)**：提 PR 加一个 `data/plugins/<owner>__<repo>.yml` 文件即完成投稿。审核是"CI 自动检查（文件名、URL 形状、分类、英文描述、icon 必须 GitHub 托管位图）+ 维护者人工读（描述是否属实、分类是否贴切）"，有 merge queue、`held: author` 标签、仓库年龄 gate 等流程；npm 包不是必需，但发布后市场可显示下载量，且包的 `repository` 字段必须指回被收录仓库；
3. **dsh-market**（基于上述目录的插件市场）与 **dsh-plugin-catalog** 自定义索引（DSH「插件 → 发现 → 添加索引源」）。

**没有查到 DSH 官方的插件审核/认证流程。** 发布 npm 即可被安装，"审核"只发生在社区目录收录这一层。官方是否有推荐位、认证或合作通道，与用户 11-09 已提交的申请表相关，结果未知——如实标注，不做猜测。

### 1.4 能力边界

插件运行在 DSH 宿主进程内（Node.js），能做的事由 Cordis 扩展点决定，均有文档：模型适配器（`ctx.llm`）、工具（`ctx.tools`）、钩子/策略（`tools/*`、`agent/*` 事件）、shell 后端（`ctx.shell`）、沙箱（`ctx.sandbox`）、审批（`ctx.approval`）、终端（`ctx.terminals`）、后台任务（`ctx.jobs`）、webhook 入口（`ctx.webhookRuntime`）、子代理提供方（`ctx.subagents`，现有 `dsh-subagent-acp` / `dsh-subagent-codex` / `dsh-subagent-claude-code` / `dsh-subagent-dsh-sdk` 等实现）、MCP 服务器（每个 MCP server 一个插件，发现后 `ctx.tools.register()`）、UI（Web Client 聊天节点、设置页、工作台）。不能做的：绕开 DSH 直接替换其内核；插件本体是 Node/TypeScript 生态，不能把 Go 代码直接塞进宿主进程（只能作为子进程或远程服务对接）。

---

## 2. ollupi 与 Harness 的对接点

### 2.1 ollupi 侧现成的接口

ollupi 是 Go 运行时，对外契约集中在网关：`gateway/protocol.schema.json`（本机 `0xfakespike/ollupi` 源码实测，145 KB、264 个类型定义），JSON-RPC over WebSocket，Desktop 和 iOS 都走它。与插件对接相关的方法面包括：

- **会话/轮次**：`ThreadStartParams`、`TurnStartParams`、`TurnSteerParams`、`TurnInterruptParams`、`ThreadList/Page/...`；
- **流与状态**：`DeltaNotification`、`ThreadChangedNotification`、`TurnChangedNotification`、`ItemChangedNotification`；
- **人机交互**：`Approval`/`ApprovalRequestParams`、`UserInputRequest/Response`——审批和提问本来就会让出执行槽位，天然是"远程等用户"模型；
- **工作区与执行**：`Workspace*`（文件、diff、commit）、`Terminal*`、`MCPServer*`、`Skill*`、`Memory*`、`Cron*`、`Usage*`、`Environment*`、`Model*`、`Device*`、`SubagentCall/Launched`，另有 Hub 系列（`HubStartConversation`、`HubSendMessage` 等）。

### 2.2 三种对接形态（由浅到深）

**形态 A：工具插件（MVP，推荐先做）。** 插件在 DSH 宿主里做一个薄的 TypeScript 网关客户端：设置页存网关地址 + 令牌（走 typert 远程服务，凭据不进模型上下文）；注册 `ollupi_*` 工具（创建/列出会话、发消息、取轮次状态、响应审批），用 WS 通知把流式增量转成工具结果或聊天节点。DSH 的模型选择、沙箱、审批全部留在 DSH 侧，ollupi 云端 agent 作为"一个能干活的远程代理"被 DSH 的 agent 调用。**引擎零改动**——协议、schema 和契约测试都已存在。

**形态 B：子代理提供方（中等深度）。** DSH 的 `ctx.subagents` 注册表明确支持"把一个轮次委派给另一个产品"（架构文档原文；现有 codex/claude-code/acp 提供方是现成参照）。把 ollupi 注册为一个 subagent provider 后，用户在 DSH 里说"派个子任务给 ollupi"即整轮委派，ollupi 的会话生命周期（多天、等审批、定时任务）完整保留。比 A 深，但仍是插件层适配，不改引擎。

**形态 C：工作台级 UI（对标样板）。** 客户端 bundle 做 ollupi 会话浏览器、审批卡片、工作区文件/diff 查看，配合 `ConversationNodeDefinition` 在对话里渲染 ollupi 轮次的卡片。这是工作量最大的部分，可后置。

### 2.3 与现有架构的适配成本

- **不需要动引擎**：ollupi 的设计目标就是多客户端接同一网关（Desktop、iOS 皆然），DSH 插件只是又一个网关客户端。协议契约测试已覆盖入口/操作/数据/错误恢复。
- **语言鸿沟在插件层消化**：插件是 Node/TS，通过 JSON-RPC/WS 对 Go 网关，无 FFI 需求。
- **认证**：网关有 `initialize` 握手与设备/令牌体系（`InitializeParams`、`ClientInfo`、Device 系列），插件需要一条适合"桌面插件"的凭据流（长期令牌 vs 交互登录）——这是产品决策点，不是技术障碍。
- **模型与沙箱错位**：委派给 ollupi 的轮次用 ollupi 云端自己的模型配置和沙箱，DSH 侧的模型选择与审批策略不直接生效；用户体感上"这个子任务归 ollupi 管"，文档要说清边界。
- **审批回路**：ollupi 的 Approval/UserInput 事件要映射回 DSH 的 UI（`ctx.approval` / 聊天节点），形态 A 可先用工具轮询简化。

---

## 3. 工作量估算与技术风险

### 3.1 工作量（估算，未经实测验证，仅供排期参考）

| 阶段 | 内容 | 估算 |
|---|---|---|
| MVP（形态 A 精简版） | npm 包骨架 + 设置页（网关地址/令牌）+ 3~4 个工具（开会话、发消息、查轮次、审批）+ README | 2–3 周（1 人） |
| 可用版（形态 A 完整） | 流式输出进对话、审批回路、错误/断线重试、双语 README、awesome-dsh-plugin 投稿 + dsh-market 上架 | 再加 2–3 周 |
| 形态 B（子代理委派） | 参照 `dsh-subagent-*` 提供方写 ollupi provider | 再加 2–4 周（取决于对 DSH subagent 契约的熟悉度） |
| 形态 C（工作台 UI） | 对标样板的工作台、会话浏览、卡片渲染、本地化、发布 CI | 1–2 个月以上 |

参照系：样板插件宿主端有 24 个源文件（account、cli、data-management、render、skills、shell、workbench 系列等）外加 esbuild 客户端、locale、samples、维护者发布 CI，是一个成熟商业团队长期迭代的产物；上表已按"薄适配"口径压缩。

### 3.2 技术风险

1. **DSH 开发者预览期的破坏性变更**（高，确定存在）：官方明示未来不兼容；样板不得不在 `engines.dsh` 里同时声明 0.2 系列和 0.3.0-rc.2 两段兼容范围。插件要跟进 DSH 版本节奏，`@deepseek-ai/dsh-tools`、`dsh-typert-protocol` 的 API 可能变。
2. **无官方审核/上架保障**（中）：npm 发布自助，社区目录收录靠 CI + 志愿者维护者（有仓库年龄 gate、merge queue 排队）；官方合作（用户已交申请表）能否带来推荐位或支持，未知。
3. **凭据与安全**（中）：网关令牌存在 DSH 宿主进程，插件代码以 `--ignore-scripts` 安装但运行时权限完整；ollupi 网关若暴露公网，令牌泄露面变大。需要设计最小权限令牌。
4. **协议版本漂移**（中低）：ollupi 协议自身在演进（schema 有契约测试兜底），插件要跟着网关版本走，类似文档站 `engine.json` 基线机制。
5. **语义错位**（低）：ollupi 的槽位/分片/租约等概念对 DSH 用户不可见也不应可见；插件文案要把 ollupi 表述为"远程代理"而非暴露运行时细节。

### 3.3 未核实事项（如实标注）

- DSH 官方对第三方插件是否有未公开的审核、认证或合作流程——未查到，仅见 npm + 社区目录两层。
- 官方申请表（11-09 提交）的进展与可能的官方支持形式——未知。
- 各阶段工作量为估算，未做 spike 实测；本次调查未在本机实际运行 DSH 验证插件加载。
- 样板插件的代码行数未精确统计（未克隆仓库），仅按文件清单与功能面判断规模。

---

## 4. 参考案例：同花顺 `@hithink-tech/dsh-finance`

仓库 [Hithink-Tech-Org/Financial-API](https://github.com/Hithink-Tech-Org/Financial-API)（7.1k star，MIT），插件在 `dsh-plugins/hithink-finance/`，当前 0.1.4，声明支持 DSH 0.2 系列及 0.3.0-rc.2。它给出的样板价值：

- **"CLI + Skill"取数模式**：插件依赖 `@hithink-tech/hithink-finance-cli`（npm `latest`），把 CLI 的 Skill 挂进 DSH，让 agent 通过 bash 调 CLI 取数；插件自己只注册 `render`（行情/K 线卡片，`timeoutMs: 10_000`）和 workbench import 两个工具。**对 ollupi 的启示：不必把所有能力做成工具，"捆绑一个 CLI + skill 说明"是更省的暴露方式**——ollupi 也可捆绑一个薄 CLI 或直接走网关客户端。
- **typert 远程服务承载设置与数据管理**：账号连接（OAuth 扫码 / API Key，凭据与 CLI 共用）、本地 DuckDB 数据同步（15 秒 tick + 每日定时）、看板目录管理，全部走 `TypertRemoteService`，且用 `this.ctx.invocation?.peer.id` 校验"只能从插件 UI 调用"——这是凭据操作防模型注入的现成范式，ollupi 的令牌管理应照此办理。
- **UI 全家桶**：左侧插件入口 + 右侧工作台（我的看板、案例游廊、接口文档、设置），对话内行情/K 线卡片（Lightweight Charts、ECharts 打包进 `dist/third-party/`），locale 目录做双语。
- **分发打法**：npm 包 + GitHub Release `.tgz`（`dsh-finance-v0.1.4` 标签、专属 CI、`verify-release-package` 脚本）双通道；awesome-dsh-plugin 投稿（PR #18962）进 dsh-market；README 里给"复制给 Agent"的安装引导语——值得照抄的获客细节。
- **`--ignore-scripts` 安装惯例**：所有安装命令都带此参数，说明社区默认不信任插件的 install 钩子，ollupi 插件应保持无 install 脚本。

---

## 5. 结论与建议

**结论：可行。** 关键理由：

1. DSH 插件机制有文档化的"委派给另一个产品"扩展点（subagent provider）和完整的工具/UI/设置扩展面，ollupi 这类远程 agent 正是其设计内的场景；
2. ollupi 网关契约（264 个类型、JSON-RPC/WS、契约测试）已经支撑 Desktop 和 iOS 两个客户端，DSH 插件是第三个同类客户端，**引擎侧零改动**；
3. 有同花顺官方插件这个完整样板可循，从包结构到分发到上架路径都是现成的。

**建议下一步**（按序）：

1. 等官方联系期间，先做 2–3 周的形态 A MVP：npm 包骨架 + 网关客户端 + 4 个工具，在本地 DSH（`npx @deepseek-ai/dsh web`）跑通"DSH 对话里派活给 ollupi 网关"；
2. MVP 验证后投 awesome-dsh-plugin 收录，占住 `@0xfakespike/`（或商定 scope）命名；
3. 若官方联系落地（推荐位/联合发布），再评估形态 B（子代理委派）和工作台 UI 的投入；
4. 插件从第一天就锁 `engines.dsh` 兼容范围并跟 DSH 版本走，把破坏性变更成本控制在小步适配。