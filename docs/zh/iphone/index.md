# 下载 Ollupi iOS App

在 iPhone 上继续 Mac 的对话、查看进度和处理审批。真机需要在 Mac 上用 Xcode 签名安装，任务由你连接的 Ollupi 服务器执行。

<a class="ios-source" href="https://github.com/ollupi/ollupi-ios/archive/refs/tags/v1.0.11.zip">下载 iOS 源码 · v1.0.11</a> [查看 GitHub 仓库](https://github.com/ollupi/ollupi-ios)

## 安装到自己的 iPhone {#选择安装方式}

准备一部运行 iOS 27 或更新版本的 iPhone，以及一台装有 Xcode 和 iOS 27 SDK 的 Mac。

1. 在 Mac 上解压源码，用 Xcode 打开 `Ollupi/Ollupi.xcodeproj`。
2. 选中 **Ollupi** 目标，在 **Signing & Capabilities** 中选择自己的开发团队。
3. 连接 iPhone，按提示开启开发者模式。选中这部手机作为运行目标，按 **⌘R** 安装并启动。

::: details 只想在 Mac 上试用？下载模拟器版本
在搭载 Apple 芯片的 Mac 上启动 Xcode 的 iOS 27 模拟器。[下载 arm64 模拟器包](https://github.com/ollupi/ollupi-ios/releases/download/v1.0.11/Ollupi-iOS-1.0.11-arm64-simulator.zip)，解压后在包含 `Ollupi.app` 的目录运行以下命令。这个包不能装到 iPhone 真机上。

```sh
xcrun simctl install booted Ollupi.app
xcrun simctl launch booted ai.ollupi.ios
```
:::

## 连接和 Mac 相同的服务器

1. 填写 **服务器地址** 和 **用户令牌**。要看到同一组对话，网关与身份都要和 Mac 一致。
2. 部署使用 Cloudflare Access 时，再填服务令牌的 **Client ID** 和 **Client Secret**。
3. 点 **连接服务器**。连接成功后，应用把凭据保存在设备钥匙串，输入框会清空。

::: tip Mac 能连，手机却连不上
手机上的 `localhost` 指手机自己。只监听 Mac 回环地址的服务无法供手机直接连接。请使用手机能到达的 `wss://` 网关。需要常开服务时，先看[独立部署](/zh/operate/server)。
:::

## 验证连接

在手机打开 **Super Agent**，看能否找到 Mac 上最近的一条消息。还没发过消息时，先在 Mac 上开始一条对话，再[用手机接着做](/zh/app/clients)。
