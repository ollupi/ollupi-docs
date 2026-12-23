# Deploy Ollupi in the cloud

To keep work running with your laptop closed, **both the server and the execution environment need to stay online**. Ollupi stores conversations and schedules tasks. The execution environment runs commands and works with your files. Mac and iPhone each connect directly to the server.

## Choose where to run Ollupi

| What you have | Where to start |
|---|---|
| A Linux cloud host or a NAS with Docker | [Run the gateway in Docker](/operate/docker) and connect an external execution environment. |
| An always-on Mac mini | [Run the gateway and runner on one Mac](/operate/server) and use project folders on that machine. |
| An existing server address and token | [Connect Mac and iPhone](/app/clients) directly to that server. |

For local use, [install the Mac app](/app/install). To decide where your files belong, compare [local and remote execution](/intro/overview).

## Connect both devices

1. Start the gateway and runner. In **Settings → Servers** on Mac, add the server and configure a model. Check that it can list the project files in your workspace.
2. Set up a `wss://` address your phone can reach. Your Mac’s loopback address and local SSH tunnel only work on that Mac.
3. In the [iOS app](/iphone/), use the same profile and workspace. Find the conversation from your Mac, ask a follow-up on your phone and check for the reply on Mac.

Closing your laptop can still interrupt a task that relies on files or the built-in browser on that laptop.

## Operate and scale

- Check service health, backups and recovery in [Operations](/integrate/operations).
- For a shared service, set [capacity limits](/integrate/capacity) before considering [multiple shards](/integrate/deploy).
- To use your own models or tools in an existing Go service, see [Embed the engine](/integrate/embed) under Architecture.
