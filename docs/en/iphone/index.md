# Download Ollupi for iOS

Sign the app in Xcode on a Mac to install it on your iPhone. Already installed? [Connect your server](/iphone/connect).

<a class="ios-source" href="https://github.com/ollupi/ollupi-ios/archive/refs/tags/v1.0.12.zip">Download iOS source · v1.0.12</a> [View on GitHub](https://github.com/ollupi/ollupi-ios)

## Install on your iPhone {#choose-a-build}

You need an iPhone running iOS 27 or later and a Mac with Xcode and the iOS 27 SDK.

1. Unzip the source on your Mac. Open `Ollupi/Ollupi.xcodeproj` in Xcode.
2. Select the **Ollupi** target and choose your team under **Signing & Capabilities**.
3. Connect your iPhone and enable Developer Mode if prompted. Select the phone as the run destination and press **⌘R** to install and launch.

::: details Try the simulator build on a Mac
On an Apple silicon Mac, start an iOS 27 simulator in Xcode. [Download the arm64 simulator build](https://github.com/ollupi/ollupi-ios/releases/download/v1.0.12/Ollupi-iOS-1.0.12-arm64-simulator.zip), unzip it and run the following commands in the folder containing `Ollupi.app`. This build only runs in the simulator.

```sh
xcrun simctl install booted Ollupi.app
xcrun simctl launch booted ai.ollupi.ios
```
:::

## After launch

The server address and user token fields confirm the app launched. [Set up your connection](/iphone/connect). For your own server, choose [home network deployment](/operate/access) or [remote access with Cloudflare Tunnel](/operate/cloudflare-tunnel).
