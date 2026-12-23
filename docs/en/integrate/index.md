# Choose an integration

Run Ollupi on an always-on machine to keep tasks going while your Mac is off. If you already run a Go service, you can embed the engine in that process and manage users, tools and execution environments in your host.

## Connect a Mac and iPhone to one server

1. Follow the [standalone deployment guide](/operate/server) to prepare the workspace, set up execution and start the gateway.
2. Connect Desktop, add a model and ask it to list files without changing them. Reconnect and check that the conversation is still there.
3. Configure an address your phone can reach and [connect your iPhone](/iphone/). Use the same profile and check for the same message on both devices.

## Embed the engine in Go

Start with the [minimal host](/integrate/embed). Submit a message, wait for the turn to finish on the event feed and read back the result. The repository’s Go quickstart uses a Cloudflare sandbox and requires credentials.

Review [extension points](/integrate/extend) to add a model, tool or execution environment, then set limits in the [host configuration](/integrate/config). For mutually untrusted users the host must handle authentication, execution isolation and resource limits.

## Test before launch

| Question | What to try |
|---|---|
| Can one user slow down the others? | The [local scheduling lab](/app/experiment) uses simulated models and temporary workspaces to compare how long five users wait for their first model request. |
| What could run twice after a restart? | Use the [recovery tests](/journal/takeover) to check open turns, calls already in progress and stale writes. |
| Where should I set concurrency limits? | Start with [capacity planning](/integrate/capacity) and compare your workload with the [benchmarks](/benchmarks/). |
| How do I scale across machines? | [Test backup and recovery](/integrate/operations) before [deploying shards](/integrate/deploy). |

Follow a request through the system in the [runtime overview](/runtime) and [Desktop architecture](/desktop/architecture).
