# Choose where to work on Mac

Choose where to keep your conversations when you first open Ollupi. Use **Start on this Mac** for local files. If you have an address and user token, click **Choose a server**. You can switch later. Each server keeps its own history.

## Work locally

1. Select **Start on this Mac** and keep the Mac awake. Desktop starts the file runner and the Ollupi gateway for you.
2. A new local installation has no models. In **Models → Add provider**, [connect local Qwen4](/app/models#qwen4) or [add a cloud model](/app/models#cloud).
3. Choose **Add workspace → Local folder** to work on original files. Changes go straight into that folder. To discuss an attachment, simply start a conversation.

Closing the window lets tasks continue. **⌘Q** stops the local services. Before closing your laptop, check [which files and tools depend on it](/integrate/#dependencies).

## Connect to an existing server {#remote}

Running your own server and need an address? [Deploy Ollupi on your LAN](/operate/access) for home use, or [use your domain with Cloudflare Tunnel](/operate/cloudflare-tunnel) for access away from home.

Open **Choose a server** at launch or **Settings → Servers** later. Click **Add server**.

| Field | What to enter |
|---|---|
| Address | The server’s `wss://` address. Only a local server or SSH forward can use `ws://127.0.0.1:port` |
| Gateway token | The complete user token, including the profile suffix. A model API key cannot sign you in |
| Cloudflare Access | Supply the service token’s Client ID and Client Secret only if your administrator enabled Access |

Enter the address and gateway token first. Leave the name blank to use the host name. Expand **Cloudflare Access** only if the service requires it. With no server selected, choose **Save and connect**. Otherwise choose **Add server**, then **Switch** on the new row.

The selected server appears first. You can edit or switch servers while disconnected. A blank gateway token keeps the stored value. Check the destination before changing the address. Leave Client Secret blank to keep it with the same Client ID. Clearing Client ID and saving removes the Access credentials.

Check the name and address before removing a connection. Data on the server stays intact. Removing the app-managed connection also stops the local service.

Check the workspaces and models after connecting. Pick an existing model if available. A regular connection cannot manage the model catalog. If you run the server, see [LAN credentials](/operate/access#clients) or [remote credentials](/operate/cloudflare-tunnel#clients).

## Troubleshoot a connection {#troubleshoot}

If the first connection times out, check the host and port on screen. Wait for Ollupi to reconnect or select **Choose a server** and use the pencil beside the server to edit it.

| Message | Next step |
|---|---|
| Gateway token rejected (401) | Enter the full gateway token, including the dot and profile name. Leaving it blank keeps the old token. |
| Cloudflare Access denied the request (403) | Check the Client ID and Secret. Ask the administrator to allow the service token in the Access policy. |
| Gateway rejected the host (403) | Ask the administrator to set `originRequest.httpHostHeader` to `127.0.0.1` in the tunnel ingress rule. Then choose **Try again**. |

## Manage profiles {#profiles}

In **Settings → Profiles**, the current profile comes first. Use the ID below the name to distinguish profiles with matching names. The pencil changes the display name and leaves the ID intact.

Operators can choose **New profile → Create and switch**. Each profile has its own conversations, memory, to-dos and workspaces. To return to a profile, check its ID and choose **Switch**. Ollupi reconnects automatically. A fixed connection can only rename its own profile.

Only operators can delete another profile. Check the name and ID first. Deletion removes that profile’s conversations, memory and files. Removing a server connection preserves that data.

## Find work after switching servers

Switching reloads the window. Moving to a remote server stops the local services that Desktop manages. Save drafts and pending edits first.

- **Recover local history.** Switch back to this Mac. Connecting to another server leaves local conversations and files in place.
- **Continue a remote project.** Check the server, profile and workspace. Each environment can have different uncommitted changes.
- **Continue on your phone.** [Connect the iOS app to the same server and profile](/iphone/connect) using an address reachable from the phone.
