# Offline reading and sign-out

Each connection has a separate local cache on iPhone. You can read cached messages and resume drafts offline. Open older conversations while connected to fetch missing history.

**Images and videos**. iPhone caches images as they appear. When you tap play, playback usually starts after the download finishes. You can reopen cached files offline. The media cache holds up to 500 MiB and removes the least recently used files first. Larger videos can stream online. iOS may also reclaim storage when space runs low.

Under **设置 → 本机缓存** (Settings → Local cache), check storage for the current account. Select **消息缓存** (messages), **图片和视频** (images and videos) or **全部缓存** (both), then confirm. Drafts, sign-in details and server records stay intact. Later syncs may download messages again.

## Messages stopped updating

1. Bring the app to the foreground. Open **对话**, tap the title to confirm the workspace and pull down to refresh.
2. Open **设置 → 网络诊断** to check connection, request and send acknowledgment times. Shared diagnostics omit message text and credentials.
3. If you still cannot connect, [review the setup](/iphone/connect) and check gateway reachability, the user token and Access settings.

## Disconnected just after sending

Keep the draft and check the end of the original conversation after reconnecting. If your message is there, wait for its reply. Verify file writes or external actions before retrying. Refresh an approval already handled on another device.

## Disconnect or clear data?

| Choice | Effect on iPhone |
|---|---|
| **断开连接** (Disconnect) | Stops automatic sign-in and keeps the saved connection, cache and drafts |
| Disconnect, then **忘记此服务器** (Forget this server) | Starting in 1.0.25, removes this connection’s credentials, cached conversations, media and drafts. Other connections keep their data. |

Save important drafts before clearing the cache. The server manages its own conversations and attachments. See [Data and backups](/operate/backup).
