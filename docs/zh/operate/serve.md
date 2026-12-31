# ollupi serve 参数参考 {#ollupi-serve-参数与部署配置}

`ollupi serve` 在同一进程启动网关和调度器。启动前至少配置一个[执行环境](/zh/operate/providers)。请用当前版本的 `ollupi serve --help` 核对参数。

<span id="启动"></span><span id="首次启动"></span><span id="在本机常驻-launchd"></span><span id="nas-docker"></span><span id="独立-linux-工作区"></span>

首次部署可按平台查看 [Mac 启动与常驻](/zh/operate/server)或 [Docker 与 NAS](/zh/operate/docker)。使用独立 Linux runner 时，参阅 [Linux 工作区](/zh/operate/providers#linux)。

## 参数 {#options}

| 参数 | 默认 | 说明 |
| --- | --- | --- |
| `--home` | `$OLLUPI_HOME` 或 `~/.ollupi` | 用户与运行状态、部署配置和附件；工作区文件由外部 Sandbox Provider 保存 |
| `--listen` | `127.0.0.1:7777` | 网关监听的地址。默认只监听本机；要直接对外就换成 `0.0.0.0:7777` 或具体的网卡地址，并用 `--allow-host` 放行访问它的 Host |
| `--allow-host` | 空 | 除 `localhost`、`127.0.0.1`、`::1` 之外，还接受哪些 Host 名（不带端口），逗号分隔；反向代理不改写 Host 时用 |
| `--allow-origin` | 空 | 除本机之外，还接受哪些 WebSocket Origin，逗号分隔。桌面端的页面 Origin 是 `app://ollupi`，所以填 `ollupi` |
| `--tls-cert` / `--tls-key` | 空 | PEM 证书和私钥；两个都给时直接服务 `wss://`，否则是 `ws://` |
| `--gateway-token` / `--operator-token` | 读同名环境变量 | 也可以从参数给；当前实现中参数优先于环境变量。命令行参数在进程列表里能被别的用户看到，因此部署时应使用环境变量 |
| `--starter-skills` | 内置目录 | 指定文件夹可替换默认目录。每个子文件夹包含一个技能，新身份仅给主 agent 分配自定义目录的技能。示例见 `examples/skills` |
| `--no-starter-skills` | 关闭 | 新身份从空目录开始。不能和 `--starter-skills` 同时使用 |
| `--cloudflare-root` | `sandbox_endpoints` 表（根目录缺省为 `/workspace`） | 仅覆盖本次运行的 Cloudflare 工作目录 |
| `--default-sandbox` | 自动选择唯一提供者 | 同时配置多个提供者时指定新身份默认使用的提供者，可选 `mac`、`linux` 或 `cloudflare` |

### 新身份的默认技能

`ollupi serve` 在创建首个管理员和后续新身份时，离线写入[内置目录](https://github.com/ollupi/ollupi/blob/main/internal/starters/README.md)的 60 项技能。完整和紧凑主角色共用全部技能。探索、通用、验收子代理分别分配 13、26、9 项，合计覆盖 28 个不同技能。Super Agent 的设置保持不变。使用 `server.New` 嵌入服务时，`Config.StarterSkills` 仍由调用方指定。

启动或升级不会覆盖已有身份、补回已删除的技能或修改角色。可在 Desktop 的「能力 → 技能」中导入、修改或删除。默认安装不会运行脚本或配置外部账号。激活后才把资源放到沙箱，脚本所需运行库、网络服务和权限须另行满足。

### 导入技能资源

**开发分支的短描述字段。** 仅在网关 schema 已包含 `shortDescription` 时，`SKILL.md` 的 YAML 头部可选填 `short_description`，用一句话说明技能用途。必填的 `description` 保留适用场景和详细说明。两项各最多 1,024 个字符。缺少短描述的旧技能沿用完整描述，升级不会重写已安装的内容。网关将短描述映射为 `shortDescription`，调用 `skill/set` 整体替换技能时请一并传回。

`--starter-skills` 和 `skill/parse` 接受任意格式的普通资源文件，扩展名不限，也可以没有扩展名。只有入口 `SKILL.md` 必须是 UTF-8 文本。导入目录时忽略隐藏路径，不跟随符号链接。资源必须使用技能目录内的相对路径。根目录的 `.digest` 留给沙箱缓存使用。

`skill/parse` 接收 Base64 文件，返回可直接交给 `skill/set` 的字段以及跳过的路径。`skill/read` 和 `skill/set` 对每个文件使用 `text` 或 `data` 二选一。前者传 UTF-8 文本，后者传 Base64 原始字节。编辑技能时请保留每个文件的内容、路径和可执行标记。之前版本跳过的文件需要从原始目录重新导入。

激活时文件按原路径写入沙箱。`read_skill_resource` 只分页返回可读文本。图片、字体、Office 模板等二进制文件由脚本或相应的工具直接从沙箱读取。导入和激活不会自动执行文件。

每个技能最多 200 个资源文件，正文和资源合计最多 2 MiB。`SKILL.md` 正文最多 32,768 个字符、500 行。较长的操作细节可以放在相对路径下的 Markdown 文件中，在正文里写明何时读取。

## 令牌与身份 {#tokens}

设置 `OLLUPI_GATEWAY_TOKEN` 和 `OLLUPI_OPERATOR_TOKEN` 后，启动日志列出地址和身份，不打印密钥。

一个连接的 token 是「密钥.身份」：点前面是密钥，点后面是库里已有的身份；密钥里不能有点。

- 网关 token：以普通用户身份连接。能用模型、会话、工作区，不能改所有身份共用的模型目录，也不能新建身份。
- 运营者 token：同时是运营者，可以改模型、新建和命名身份。只给完全信任的桌面端。

服务器第一次启动、库里还没有身份时，会初始化一个 `admin` 身份（显示名 Admin）。用运营者 token 连 `<operator-token>.admin` 就是管理员。注意管理员权限来自运营者 token，不是这个身份：同一个 `admin` 用普通 token 连，就只是普通用户。之后别的身份由运营者在桌面端的「设置 → 身份」里新建，id 是新的 uuid；token 只认库里已有的身份。

同一密钥可以搭配不同的已有身份。不要把共享密钥当成个人账号凭据发给互不信任的人。需要独立用户认证时在宿主接入自己的认证逻辑。

## 直接配置 TLS {#tls}

<span id="让桌面端连上"></span><span id="设备的工具"></span>

已有证书和私钥时，可以让网关直接终止 TLS。以下示例需要先配置执行环境和令牌。

```bash
ollupi serve --listen 0.0.0.0:7777 \
  --allow-host ollupi.example.com --allow-origin ollupi \
  --tls-cert /path/cert.pem --tls-key /path/key.pem
```

客户端使用 `wss://ollupi.example.com:7777`。其他接入方式见[局域网](/zh/operate/access)与 [Cloudflare Tunnel](/zh/operate/cloudflare-tunnel)。客户端填写步骤见 [Mac](/zh/app/connection#remote) 和 [iPhone](/zh/iphone/connect)。设备工具的声明、审批和结果回传见[浏览器工具](/zh/desktop/browser-tools)。

<span id="catalog"></span><span id="cloudflare-沙箱"></span><span id="模型"></span><span id="数据与限制"></span>

查找 `--home` 内的数据库、模型目录和附件，请看[部署配置与数据存储](/zh/operate/storage)。
