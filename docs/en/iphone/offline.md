# Offline reading and sign-out

Each connection has a separate local cache on iPhone. You can read cached messages and resume drafts offline. Open older conversations while connected to fetch missing history.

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
| Disconnect, then **忘记此服务器** (Forget this server) | Removes this connection and all its local conversation caches and drafts |

Save important drafts before clearing the cache. The server manages its own conversations and attachments. See [Data and backups](/operate/backup).
