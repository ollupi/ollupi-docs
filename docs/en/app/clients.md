# Continue a Mac task on iPhone

Connect both devices to the same Ollupi server with the same profile. The server holds the conversation and pending requests. Installing Desktop alone does not share the local service or files with your phone.

## Choose where work runs

Already have a server your phone can reach? Connect both devices to it. To keep working with the laptop closed, [deploy Ollupi and its execution environment](/operate/server) on another always-on machine with access to the project files.

In local mode keep the Mac awake and Ollupi running. Tasks that use the built-in browser still need the corresponding Desktop client online.

## Connect both devices

1. **On Mac**, open **Settings → Servers** and add the address and user token. Switch to that server, pick a workspace and start a conversation. Existing local conversations do not automatically migrate.
2. **On iPhone**, [install the app and connect](/iphone/). A physical device currently requires signing with Xcode. Use a reachable `wss://` gateway and the same profile as on Mac.
3. **Check the connection.** In Conversations on your phone, select the same workspace and pull to refresh. Look for the latest message from your Mac.

## Approve a file change from iPhone

On Mac, choose [Always ask first](/app/permissions) in the project conversation and check any existing exceptions. When a request arrives, open Conversations on your phone. Pending requests appear first. Open the approval, check the operation and destination file, then allow or decline it.

<div class="phone-examples">

![Super Agent suggestions](../../.vitepress/theme/product/home-light.jpg)
![Pending approval at the top of the inbox](../../.vitepress/theme/product/iphone.jpg)
![A follow-up in a weekly review](../../.vitepress/theme/product/chat-light.jpg)

</div>

*Sample conversations in the Chinese iPhone interface.*

After approving, wait for the server to report the result. Return to the same conversation on Mac for the reply and tool details.

## When the devices disagree

| Symptom | What to check |
|---|---|
| Only Mac connects | On iPhone, `localhost` points to the phone. An SSH tunnel on Mac only serves that Mac. Check that the phone can reach the gateway. |
| A conversation is missing | Check the server, profile and workspace. Was the conversation started on the local Mac service? |
| Old messages appear without updates | Check the connection. Some history remains available offline. See [connection diagnostics](/iphone/offline). |
| Work stops when the lid closes | Check whether the server, files, execution environment or browser still depend on the laptop. See [local and remote work](/intro/overview). |
