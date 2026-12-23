# Choose where to work on Mac

Choose where to keep your conversations when you first open Ollupi. Use **Start on this Mac** for local files. Choose **Connect to server** if you have an address and user token. You can switch later. Each server keeps its own history.

## Work locally

1. Select **Start on this Mac** and keep the Mac awake. Desktop starts the file runner and the Ollupi gateway for you.
2. A new local installation has no models. In **Models → Add provider**, [connect local Qwen4](/app/models#qwen4) or [add a cloud model](/app/models#cloud).
3. Choose **Add workspace → Local folder** to work on original files. Changes go straight into that folder. To discuss an attachment, simply start a conversation.

Closing the window lets tasks continue. **⌘Q** stops the local services. Before closing your laptop, check [which files and tools depend on it](/intro/overview).

## Connect to an existing server {#remote}

Choose **Connect to server** at launch or add a connection in **Settings → Servers**.

| Field | What to enter |
|---|---|
| Server address | The supplied `wss://` address. A local SSH forward can also use its own `ws://127.0.0.1:port` |
| User token | The complete token from your administrator, including the profile suffix. A model API key cannot sign you in |
| Cloudflare Access | Supply the service token’s Client ID and Client Secret only if your administrator enabled Access |

Check the workspaces and models after connecting. Pick an existing model if available. A regular connection cannot manage the model catalog. If you run the server, see [tokens and profiles](/operate/access).

## Find work after switching servers

Switching reloads the window. Moving to a remote server stops the local services that Desktop manages. Save drafts and pending edits first.

- **Recover local history.** Switch back to this Mac. Connecting to another server leaves local conversations and files in place.
- **Continue a remote project.** Check the server, profile and workspace. Each environment can have different uncommitted changes.
- **Continue on your phone.** [Connect the iOS app to the same server and profile](/iphone/connect) using an address reachable from the phone.
