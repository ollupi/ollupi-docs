<script setup>
import { tag, repo, ipa, simulator, checksums, source } from '../../.vitepress/theme/ios'
</script>

# 下载 Ollupi iOS App

在 **iOS 27 或更高版本**的 iPhone 上继续对话、查看进度、处理审批。准备一台 Mac 或 Windows 电脑和自己的 Apple 账户。免费账户签名有效期为 **7 天**。

先准备好手机能访问的服务器地址和用户令牌。如果 Mac 上用的是「这台 Mac」，先[选择部署方案](/zh/integrate/)。要[接着 Mac 上的对话](/zh/app/clients)，两端需要连接同一台服务器并使用同一身份。

<a class="ios-source" :href="ipa">下载未签名 IPA · {{ tag }}</a>
<a :href="checksums">SHA256SUMS</a> · [最新发布页](https://github.com/ollupi/ollupi-ios/releases/latest)

已安装？直接[填写服务器地址和令牌](/zh/iphone/connect)。

## 安装到自己的 iPhone {#选择安装方式}

1. 在电脑上下载上面的 **IPA** 和 **SHA256SUMS**，核对文件后保留 IPA 原文件。手机上直接点开 IPA 无法安装。
2. 从 [Sideloadly 官网](https://sideloadly.io/)下载对应系统的版本。这个第三方工具需要登录 Apple 账户。只想使用 Apple 工具时，可以[用 Xcode 编译安装](#xcode)。
3. 用数据线连接已解锁的 iPhone，按提示信任电脑。在 Sideloadly 中选中手机，拖入 IPA，输入自己的 Apple 账户，点 **Start** 并完成验证。
4. 如提示开发者未受信任，进入「设置 → 通用 → VPN 与设备管理」，只信任自己的开发者账户。在「设置 → 隐私与安全性 → 开发者模式」开启开发者模式，按提示重启并确认。
5. 打开 Ollupi，输入**服务器地址**和**用户令牌**。要接着 Mac 上的对话，两端需连接同一网关并使用同一身份。自己搭建可选[家庭局域网](/zh/operate/access)或 [Cloudflare Tunnel](/zh/operate/cloudflare-tunnel)。

::: details 怎样核对下载文件？
在下载目录运行对应命令，将结果与 SHA256SUMS 中同名文件的哈希逐位比对，忽略字母大小写。若目录里有多个版本，请将星号换成下载的版本号。结果不同请停止安装，重新下载。

- macOS Terminal — `shasum -a 256 Ollupi-iOS-*-unsigned.ipa`
- Windows PowerShell — `Get-FileHash .\Ollupi-iOS-*-unsigned.ipa -Algorithm SHA256`
:::

## 续签和升级

[免费签名](https://developer.apple.com/help/account/basics/about-your-developer-account/)到期后，App 会打不开。到期前重新签名安装即可。已经过期也可用同一 Apple 账户和相同的应用标识重新安装。升级时换用新版 IPA。先备份重要草稿，避免卸载导致本机数据丢失。

App 能打开但消息没有更新？查看[连接与缓存排查](/zh/iphone/offline)。

## 用 Xcode 编译安装 {#xcode}

在 Mac 上<a :href="source">下载同版本源码</a>并解压，或打开 <a :href="repo">GitHub 仓库</a>。用带 iOS 27 SDK 的 Xcode 打开 `Ollupi/Ollupi.xcodeproj`。选择 **Ollupi → Signing & Capabilities → Team**，选自己的团队。若应用标识被占用，改为自己的唯一标识。连接 iPhone，选为运行目标，按 **⌘R**。

::: details 只在 Mac 上试用
在搭载 Apple 芯片的 Mac 上启动 iOS 27 或更高版本的模拟器。<a :href="simulator">下载 arm64 模拟器 ZIP</a>，核对 SHA256SUMS 后解压，在包含 `Ollupi.app` 的目录中运行以下命令。该包仅适用于模拟器。

```sh
xcrun simctl install booted Ollupi.app
xcrun simctl launch booted ai.ollupi.ios
```
:::
