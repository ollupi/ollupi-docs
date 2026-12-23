# Connect your iPhone to Ollupi

Have the **server address** and **user token** from your operator ready. If Desktop shows “This Mac,” the service is local by default. Set up a [gateway your phone can reach](/operate/access) first. You can use the server’s models directly.

## Sign in

1. Enter the server address and user token. Use the same gateway and profile as Desktop to see the same conversations.
2. If the deployment uses Cloudflare Access, enter the service token’s **Client ID** and **Client Secret**.
3. Tap **连接服务器** to connect. The app saves credentials in Keychain and clears the fields.

Changing a saved address clears the credential fields. Keep the credentials available before changing it.

## Check your connection

Open **对话** (Conversations), tap the title and select the workspace used on Mac. Check the last message in a recent conversation. With a new account, you can start one on the phone.

| Symptom | Next check |
|---|---|
| Only the Mac connects | On iPhone, `localhost` and `127.0.0.1` refer to the phone itself. Use a reachable server address |
| Connection refused | Check the entire user token and profile suffix. If Access is enabled, confirm both service credentials |
| Signed in but missing history | [Compare the server, profile and workspace](/app/clients) before clearing any local cache |

If messages previously arrived but stopped updating, see [network diagnostics](/iphone/offline).
