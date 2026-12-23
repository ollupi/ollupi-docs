# 在 iPhone 上连接 Ollupi

iPhone 可以查看 Mac 上的对话、跟进多个项目、处理审批。任务由你连接的服务器执行。先确认手机能访问这台服务器，再安装应用。

## 选择安装方式

| 设备 | 准备什么 | 安装方式 |
|---|---|---|
| 自己的 iPhone | iOS 27 或更新、带 iOS 27 SDK 的 Xcode | 用自己的开发团队签名 |
| Apple 芯片 Mac 上的模拟器 | Xcode 和 iOS 27 模拟器 | [下载 arm64 模拟器构建](https://github.com/ollupi/ollupi-ios/releases/tag/v1.0.11) |

真机需要从源码安装。模拟器压缩包不能装到手机上。

1. [下载 v1.0.11 源码](https://github.com/ollupi/ollupi-ios/archive/refs/tags/v1.0.11.zip)，解压后打开 `Ollupi/Ollupi.xcodeproj`。
2. 选中 **Ollupi** 目标，在 **Signing & Capabilities** 中选自己的开发团队。
3. 连接 iPhone，开启开发者模式，选择这台手机作为运行目标，按 **⌘R**。

## 连接和 Mac 相同的服务器

1. 填写 **服务器地址** 和 **用户令牌**。要看到同一组对话，网关与身份都要和 Mac 一致。
2. 部署使用 Cloudflare Access 时，再填服务令牌的 **Client ID** 和 **Client Secret**。
3. 点 **连接服务器**。连接成功后，应用把凭据保存在设备钥匙串，输入框会清空。

::: tip Mac 能连，手机却连不上
手机上的 `localhost` 指手机自己。只监听 Mac 回环地址的服务无法供手机直接连接。请使用手机能到达的 `wss://` 网关。需要常开服务时，先看[独立部署](/zh/operate/server)。
:::

## 验证连接

在手机打开 **Super Agent**，看能否找到 Mac 上最近的一条消息。还没发过消息时，先在 Mac 上开始一条对话，再[用手机接着做](/zh/app/clients)。
