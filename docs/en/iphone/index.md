<script setup>
import { tag, repo, ipa, simulator, checksums, source } from '../../.vitepress/theme/ios'
</script>

# Download Ollupi for iOS

Continue conversations, check progress and review approvals on **iOS 27 or later**. You need a Mac or Windows PC and your own Apple Account. Free signing lasts **seven days**.

Have a server address your phone can reach and a user token ready. If the Mac app uses **This Mac**, [choose a deployment](/integrate/) first. To [continue a Mac conversation](/app/clients), use the same server and identity on both devices.

<a class="ios-source" :href="ipa">Download unsigned IPA · {{ tag }}</a>
<a :href="checksums">SHA256SUMS</a> · [Latest release](https://github.com/ollupi/ollupi-ios/releases/latest)

Already installed? [Connect to your server](/iphone/connect).

## Install on your iPhone {#choose-a-build}

1. Download the **IPA** and **SHA256SUMS** above on your computer. Verify the download and leave the IPA intact. Opening an unsigned IPA on the phone alone cannot install it.
2. Get [Sideloadly](https://sideloadly.io/) for Mac or Windows. This third-party tool requires Apple sign-in. To use only Apple tools, [build with Xcode](#xcode).
3. Connect your unlocked iPhone over USB and trust the computer when prompted. Select the phone in Sideloadly, drag in the IPA, enter your Apple Account, click **Start** and complete verification.
4. If iOS reports an untrusted developer, open **Settings → General → VPN & Device Management** and trust only your own developer account. Enable **Settings → Privacy & Security → Developer Mode**, restart and confirm when prompted.
5. Open Ollupi and enter your **server address** and **user token**. Use the same gateway and profile as your Mac to continue a conversation. To host your own gateway, choose [home network deployment](/operate/access) or [Cloudflare Tunnel](/operate/cloudflare-tunnel).

::: details Verify your download
In your downloads folder, run the command for your computer. If you have several versions, replace the asterisk with the version number. Compare the hash with the line for the same filename in SHA256SUMS, ignoring letter case. If they differ, stop and download the file again.

- macOS Terminal — `shasum -a 256 Ollupi-iOS-*-unsigned.ipa`
- Windows PowerShell — `Get-FileHash .\Ollupi-iOS-*-unsigned.ipa -Algorithm SHA256`
:::

## Renew or update

The app stops opening when a [free profile](https://developer.apple.com/help/account/basics/about-your-developer-account/) expires. Sign again before expiry or reinstall afterward using the same account and bundle ID. To update, repeat with the new IPA. Save important drafts before removing an app, as uninstalling can erase local data.

If Ollupi opens but messages stop updating, [check the connection and cache](/iphone/offline).

## Build with Xcode {#xcode}

On your Mac, <a :href="source">download and unzip the matching source</a> or clone the <a :href="repo">GitHub repository</a>. Open `Ollupi/Ollupi.xcodeproj` in Xcode with the iOS 27 SDK. Choose your team under **Ollupi → Signing & Capabilities → Team**. If the bundle ID is unavailable, choose a unique one. Connect your iPhone, select it as the destination and press **⌘R**.

::: details Try the simulator on a Mac
Start an iOS 27 or later simulator on an Apple silicon Mac. <a :href="simulator">Download the arm64 simulator ZIP</a>, check its hash against SHA256SUMS and unzip it. Run these commands in the folder containing `Ollupi.app`. This build runs only in the simulator.

```sh
xcrun simctl install booted Ollupi.app
xcrun simctl launch booted ai.ollupi.ios
```
:::
