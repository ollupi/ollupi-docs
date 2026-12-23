# What keeps running with the laptop closed?

Check every dependency. A reachable gateway can still be waiting for a file or a browser on a sleeping laptop.

| Dependency | Owner | Before closing the laptop |
|---|---|---|
| Conversations, approvals, memory and schedules | Ollupi server | The service must run independently of Desktop |
| Files, commands and Git checkouts | Workspace execution environment | Keep the runner and files online and verify recent changes |
| Browser login and built-in browser | Connected desktop client | Keep the Mac providing the browser online |
| Model requests | Configured model provider | Check reachability and credentials. Local use can still send file excerpts to the provider |

## Three outcomes for a weekly report

- **The files are committed to a remote repository.** Check that the always-on runner has the correct checkout and can see the latest commit.
- **The laptop has uncommitted edits.** The server’s checkout cannot see them. Transfer the relevant material to the target environment first.
- **The report needs a signed-in browser on the laptop.** The server can send a scheduled message but cannot operate that browser while it is offline.

For local work, [start on this Mac](/app/connection). For independent execution, [choose a provider](/operate/providers).
