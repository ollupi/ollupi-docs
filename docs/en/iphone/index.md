# Download Ollupi for iOS

Continue conversations from Mac, check progress and approve actions on iPhone. Install on a physical device by signing the app with Xcode on a Mac. Your Ollupi server runs the tasks.

<a class="ios-source" href="https://github.com/ollupi/ollupi-ios/archive/refs/tags/v1.0.11.zip">Download iOS source · v1.0.11</a> [View on GitHub](https://github.com/ollupi/ollupi-ios)

## Install on your iPhone {#choose-a-build}

You need an iPhone running iOS 27 or later and a Mac with Xcode and the iOS 27 SDK.

1. Unzip the source on your Mac. Open `Ollupi/Ollupi.xcodeproj` in Xcode.
2. Select the **Ollupi** target and choose your team under **Signing & Capabilities**.
3. Connect your iPhone and enable Developer Mode if prompted. Select the phone as the run destination and press **⌘R** to install and launch.

::: details Try the simulator build on a Mac
On an Apple silicon Mac, start an iOS 27 simulator in Xcode. [Download the arm64 simulator build](https://github.com/ollupi/ollupi-ios/releases/download/v1.0.11/Ollupi-iOS-1.0.11-arm64-simulator.zip), unzip it and run the following commands in the folder containing `Ollupi.app`. This build only runs in the simulator.

```sh
xcrun simctl install booted Ollupi.app
xcrun simctl launch booted ai.ollupi.ios
```
:::

## Connect to the same server as your Mac

1. Enter the server address and user token. Use the same gateway and profile as Desktop to see the same conversations.
2. If the deployment uses Cloudflare Access, enter the service token’s **Client ID** and **Client Secret**.
3. Tap **连接服务器** to connect. The app saves credentials in Keychain and clears the fields.

::: tip Works on Mac but not on iPhone?
On your phone, `localhost` means the phone itself. A server bound only to the Mac’s loopback address is unreachable from iPhone. Use a reachable `wss://` gateway. For an always-on setup, see [Run a server](/operate/server).
:::

## Check the connection

Open **Super Agent** and find the last message from your Mac. If you have no messages yet, start a conversation on Mac and [continue on iPhone](/app/clients).
