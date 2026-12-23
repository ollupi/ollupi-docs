# Connect Ollupi on iPhone

Read conversations from your Mac, follow up across projects and approve actions. Your server runs the tasks. Check that your phone can reach it before installing the app.

## Choose a build

| Device | Requirements | Installation |
|---|---|---|
| Physical iPhone | iOS 27 or later and Xcode with the iOS 27 SDK | Sign a build with your team |
| Simulator on an Apple silicon Mac | Xcode and an iOS 27 simulator | [Download the arm64 simulator build](https://github.com/ollupi/ollupi-ios/releases/tag/v1.0.11) |

For a physical device, build from source. The simulator ZIP only runs in the simulator.

1. [Download v1.0.11](https://github.com/ollupi/ollupi-ios/archive/refs/tags/v1.0.11.zip), unzip it and open `Ollupi/Ollupi.xcodeproj`.
2. Select the **Ollupi** target and your team under **Signing & Capabilities**.
3. Connect the phone, enable Developer Mode, select it as the run destination and press **⌘R**.

## Connect to the same server as your Mac

1. Enter the server address and user token. Use the same gateway and profile as Desktop to see the same conversations.
2. If the deployment uses Cloudflare Access, enter the service token’s **Client ID** and **Client Secret**.
3. Tap **连接服务器** to connect. The app saves credentials in Keychain and clears the fields.

::: tip Works on Mac but not on iPhone?
On your phone, `localhost` means the phone itself. A server bound only to the Mac’s loopback address is unreachable from iPhone. Use a reachable `wss://` gateway. For an always-on setup, see [Run a server](/operate/server).
:::

## Check the connection

Open **Super Agent** and find the last message from your Mac. If you have no messages yet, start a conversation on Mac and [continue on iPhone](/app/clients).
