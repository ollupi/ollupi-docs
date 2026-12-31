# Ollupi 官网与文档

[中文站](https://ollupi.app/zh/) · [English](https://ollupi.app/) · [Engine](https://github.com/ollupi/ollupi) · [Desktop](https://github.com/ollupi/ollupi-desktop)

[产品首页](docs/.vitepress/theme/product/Product.vue)介绍 Mac 和 iPhone 上的个人助手。[交互演示](docs/.vitepress/theme/product/Demo.vue)使用本地示例数据，不会连接网关、调用模型或读写用户文件。iPhone 截图来自 [ollupi-ios](https://github.com/ollupi/ollupi-ios/tree/main/docs/screenshots)。[评测总览](docs/zh/eval/index.md)汇集 Agent 任务评测与运行时性能，包含[调度实验](docs/zh/runtime.md)。

| 读者的问题 | 中文 | English |
|---|---|---|
| 第一次使用，从哪里开始？ | [使用指南](docs/zh/guide/index.md) | [Get started](docs/en/guide/index.md) |
| 怎样在 Mac 上安装和使用？ | [macOS 桌面端](docs/zh/app/index.md) | [macOS](docs/en/app/index.md) |
| 怎样在 iPhone 上安装、续签和跟进任务？ | [下载 IPA 与自签](docs/zh/iphone/index.md) · [连接服务器](docs/zh/iphone/connect.md) | [Install and renew](docs/en/iphone/index.md) · [Connect](docs/en/iphone/connect.md) |
| 怎样在家部署 Ollupi？ | [家庭局域网部署](docs/zh/operate/access.md) | [Home network deployment](docs/en/operate/access.md) |
| 离开家怎么安全访问 Ollupi？ | [Cloudflare Tunnel 安全接入](docs/zh/operate/cloudflare-tunnel.md) | [Secure remote access](docs/en/operate/cloudflare-tunnel.md) |
| 怎样让服务持续运行？ | [选择部署方案](docs/zh/integrate/index.md) | [Deployment options](docs/en/integrate/index.md) |
| 怎样接入 Go 服务或修改桌面端？ | [开发指南](docs/zh/develop/index.md) | [Developer guide](docs/en/develop/index.md) |
| 引擎、宿主和客户端怎样配合？ | [Ollupi 架构设计](docs/zh/architecture/index.md) | [Architecture](docs/en/architecture/index.md) |
| 一轮对话怎样占用执行槽、模型名额和工具槽？ | [调度粒度](docs/zh/engine/scheduling.md) · [事件流](docs/zh/engine/event-flow.md) | [Scheduling](docs/en/engine/scheduling.md) · [Events](docs/en/engine/event-flow.md) |
| 父子任务怎样分工和验收？ | [计划与派发](docs/zh/engine/delegation.md) | [Plans and subagents](docs/en/engine/delegation.md) |
| 如何配置独立网关？ | [服务参数](docs/zh/operate/serve.md) | [Server options](docs/en/operate/serve.md) |
| 怎样复现和判读压测？ | [任务评测](docs/zh/benchmarks/agent-method.md) · [运行时测量](docs/zh/benchmarks/method.md) | [Agent tasks](docs/en/benchmarks/agent-method.md) · [Runtime measurements](docs/en/benchmarks/method.md) |
| 任务通过率和运行时性能如何？ | [评测总览](docs/zh/eval/index.md) | [Benchmark overview](docs/en/eval/index.md) |
| 有哪些工程取舍可以验证？ | [开发手记](docs/zh/journal/index.md) | [Journal](docs/en/journal/index.md) |

## 引擎文档维护

[引擎开发地图](https://github.com/ollupi/ollupi/blob/main/docs/README.md)负责指向源码、测试和原始结果。公开的行为说明在本站双语页面维护。调度图与页面同目录，运行 `python3 scripts/figures/scheduling.py zh` 和 `python3 scripts/figures/scheduling.py en` 可重新生成。引擎 README 和压测报告引用[本站维护的共享图表](#figures)。

[设计评审与实验草案](notes/design/README.md)保留原始讨论背景，放在 VitePress 源目录之外。发布行为说明前先核对代码与版本，再更新对应的双语主题。

## iPhone 下载与更新

[最新 GitHub Release](https://github.com/ollupi/ollupi-ios/releases/latest) 提供真机用的未签名 IPA、Apple 芯片 Mac 用的模拟器 ZIP 和 `SHA256SUMS`。iPhone 需要 iOS 27 或更高版本。用 Mac 或 Windows 电脑和免费 Apple 账户签名安装，每 7 天续签一次。[中文用户指南](https://ollupi.app/zh/iphone/) · [English guide](https://ollupi.app/iphone/)

[站点部署](.github/workflows/deploy.yml)在每次构建时读取最新正式版，检查三个附件，再用 `VITE_IOS_TAG` 给中英文页面生成同一版本的下载链接。发布新 IPA 后，可等待每日部署或手动运行 Deploy。本地离线构建默认使用 [engine.json](docs/.vitepress/engine.json) 的 `ios` 版本。更新本地基线时，先确认三个附件都能下载。

## Local development

Use the pnpm version in [package.json](package.json). Keep the `ollupi` and `ollupi-desktop` checkouts beside this repository or in the ignored `.sources/` directory. To override the location, set `OLLUPI_SOURCES` to their common parent. The build checks engine tags and the protocol schema, and reads Desktop branding and version information. It uses the SVGs committed here. Only regenerating or verifying the shared charts requires the engine benchmark archives.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

## 站点地址

本地开发与默认构建使用根路径，英文在 `/`，中文在 `/zh/`。默认正式地址为 `https://ollupi.app/`。构建产物位于 `docs/.vitepress/dist/`。

GitHub Actions 在未配置仓库变量时使用项目路径 `/ollupi-docs/`。切换域名时，在 Pages 配置自定义域名和对应 DNS，将 Actions 仓库变量 `OLLUPI_SITE_URL` 设为 `https://ollupi.app/`，再运行 Deploy。变量只用于生成资源链接、规范网址和站点地图，不会配置 DNS。可在本机用 `OLLUPI_SITE_URL=https://ollupi.app/ pnpm build` 验证子路径。

<a id="figures"></a>

## 引擎与压测图表

[共享 SVG](docs/public/images/) 和[绘图脚本](scripts/figures/engine.py)由本仓库维护。站内用 `/images/<文件名>.svg`，引擎的 README 和压测报告用 `https://ollupi.app/images/<文件名>.svg`。已发布的文件名保持稳定。只在单篇文档使用的插图放在文章旁边。

测量记录保存在引擎仓库的 [bench/results](https://github.com/ollupi/ollupi/tree/main/bench/results)。将引擎检出到相邻目录或 `.sources/ollupi`，也可用 `OLLUPI_SOURCES` 指定包含 `ollupi` 的父目录。更新测量数据或图表设计后，在文档仓库根目录执行以下命令。

```bash
pnpm figures:engine
pnpm check:figures
```

第一条用 Python 3 标准库生成图表，第二条只比较输出。早期图表使用脚本中记录的测量值。[队列图](docs/public/images/queues.svg)直接编辑 SVG。提交时同时检查脚本、数据来源和生成的图表。`pnpm sync` 和站点构建都不会改写这个目录。

## 品牌和客户端素材

Desktop 维护 `assets/brand/` 和小狼渲染器。`pnpm sync` 从 Desktop 准备站点的 `docs/public/logo/`，并检查版本基线。iOS 截图由本仓库的 `docs/public/screenshots/ios/` 维护，分发给 `ollupi-ios/docs/screenshots/` 和站点产品页。

更新品牌、渲染器或 iOS 截图时，先用 `pnpm check:assets` 检查差异。`pnpm sync:assets` 会写入对应的目标目录，支持用 `OLLUPI_SOURCES` 指定各仓库的父目录。

## Before publishing

1. Read the [version baseline](docs/.vitepress/engine.json). Compare changes in both source repositories since those tags. The Mac download URL uses the reviewed Desktop version. Verify the arm64 DMG is available on the stable release before updating that version. Check UI labels in Desktop’s renderer messages, runtime behavior against the scheduler and store, and deployment examples against the launcher. Preserve benchmark versions and historical articles.
2. Update the paired pages under `docs/zh` and `docs/en`. Keep published URLs. Register new topics in [navigation](docs/.vitepress/navigation.ts) and update the relevant index. Keep benchmark inputs, raw outputs and conclusions together.
3. After reviewing the changes, record the engine tag, schema SHA-256 and Desktop tag in the baseline. Run the checks below. The schema digest detects changes that can affect applications.

```bash
DOCS_STRICT=1 pnpm build
pnpm preview
```

The build checks matching source paths, rendered internal links and anchors. Each article must belong to one tab. Every sidebar in a section must list the same articles in the same order, with cross-section links kept in the body. Section entries are ordinary articles with the same navigation, search, outline and pagination as their detail pages. Use `reading: 'start'` for a group that starts a new reading path and `reading: 'choices'` for mutually exclusive options. Link directly to the alternatives in the article that introduces them. Strict mode also fails on version or schema drift. A push to main publishes the site. The scheduled build reports drift without changing the reviewed baseline. See [deployment workflow](.github/workflows/deploy.yml).


## 续写开发手记

先写一个能被反例推翻的判断，例如“旧持有者恢复后无法再写分片库”。再写清故障如何发生、在哪一层阻止、仍然挡不住什么。附带固定的提交链接和能单独运行的测试。在两种语言的年表和侧栏登记。可以沿用[分片接管](docs/zh/journal/takeover.md)的结构。

新增测量时记录版本、机器、负载、重复次数、计时起止点与原始输出。保留退化的一方。小规模复现实验单列，避免覆盖历史基线。开发者页的两种上限对应同一版本的两份原始结果，不在实测点之间插值。

在两个源码仓库都有完整提交和版本标签时运行 `pnpm check:evidence`。它在本地 Git 中检查手记与开发者页引用的提交、文件和手记中的测试名称，并比对中英文引用。实际执行仍需在引擎仓库运行文中的测试命令。
