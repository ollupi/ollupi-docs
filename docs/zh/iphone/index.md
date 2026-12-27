# 下载 Ollupi iOS App

真机需要在 Mac 上用 Xcode 签名安装。已装好 App？直接[连接你的服务器](/zh/iphone/connect)。

<a class="ios-source" href="https://github.com/ollupi/ollupi-ios/archive/refs/tags/v1.0.12.zip">下载 iOS 源码 · v1.0.12</a> [查看 GitHub 仓库](https://github.com/ollupi/ollupi-ios)

## 安装到自己的 iPhone {#选择安装方式}

准备一部运行 iOS 27 或更新版本的 iPhone，以及一台装有 Xcode 和 iOS 27 SDK 的 Mac。

1. 在 Mac 上解压源码，用 Xcode 打开 `Ollupi/Ollupi.xcodeproj`。
2. 选中 **Ollupi** 目标，在 **Signing & Capabilities** 中选择自己的开发团队。
3. 连接 iPhone，按提示开启开发者模式。选中这部手机作为运行目标，按 **⌘R** 安装并启动。

::: details 只想在 Mac 上试用？下载模拟器版本
在搭载 Apple 芯片的 Mac 上启动 Xcode 的 iOS 27 模拟器。[下载 arm64 模拟器包](https://github.com/ollupi/ollupi-ios/releases/download/v1.0.12/Ollupi-iOS-1.0.12-arm64-simulator.zip)，解压后在包含 `Ollupi.app` 的目录运行以下命令。这个包不能装到 iPhone 真机上。

```sh
xcrun simctl install booted Ollupi.app
xcrun simctl launch booted ai.ollupi.ios
```
:::

## 打开 App 之后

看到服务器地址和用户令牌输入框，就已安装成功。接下来[填写连接信息](/zh/iphone/connect)。自己搭建服务时，可选择[家庭局域网部署](/zh/operate/access)或[Cloudflare Tunnel 公网访问](/zh/operate/cloudflare-tunnel)。
