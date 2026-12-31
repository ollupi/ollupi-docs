# Deployment options and requirements {#deploy-ollupi-in-the-cloud}

Already have an address and a user token? Connect your [Mac](/app/connection#remote) or [iPhone](/iphone/connect). For work on one Mac, [install the desktop app](/app/) to start the local service.

<span id="what-keeps-running-with-the-laptop-closed"></span>

## What keeps running with the laptop closed? {#dependencies}

The gateway stores conversations and schedules work. The execution environment reads files and runs commands. Check each dependency before closing the laptop.

| Dependency | Owner | Before closing the laptop |
|---|---|---|
| Conversations, approvals, memory and schedules | Ollupi server | The service must run independently of Desktop |
| Files, commands and Git checkouts | Workspace execution environment | Keep the runner and files online and verify recent changes |
| Browser login and built-in browser | Connected desktop client | Keep the Mac providing the browser online |
| Model requests | Configured model provider | Check reachability and credentials. Local use can still send file excerpts to the provider |

### Three outcomes for a weekly report

- **The files are committed to a remote repository.** Check that the always-on runner has the correct checkout and can see the latest commit.
- **The laptop has uncommitted edits.** The server’s checkout cannot see them. Transfer the relevant material to the target environment first.
- **The report needs a signed-in browser on the laptop.** The server can send a scheduled message but cannot operate that browser while it is offline.

## 1. Choose an execution environment and a host {#choose-where-to-run-ollupi}

[Set up an execution provider](/operate/providers) based on where the project files live. Then pick one way to start the gateway.

| Gateway host | How to start |
|---|---|
| Linux cloud host or NAS with Docker | [Run the gateway in Docker](/operate/docker) and connect an external execution environment. |
| Always-on Mac | [Run the gateway and runner on the Mac](/operate/server) to use project folders on that machine. |
| Linux host with a dedicated runner | Follow [Linux workspaces](/operate/providers#linux) for one profile and environment with a private directory. |

Check that `/healthz` returns 200 on the host before connecting other devices. For startup flags, see [ollupi serve options](/operate/serve).

## 2. Choose how devices connect {#connect-at-home-and-away}

- **Only at home.** [Configure your LAN address and certificates](/operate/access). No public domain is required.
- **At home and away.** If you own a domain, [set up Cloudflare Tunnel](/operate/cloudflare-tunnel) for a single address in both places. You can skip the LAN certificate setup.

## 3. Verify a task end to end {#bring-the-service-online}

1. Connect to the server, start a conversation and send a message. A reply confirms that sign-in and model access work.
2. Open a project workspace and ask Ollupi to list a familiar directory. Check the filenames to confirm that the runner sees the latest files.
3. For handoff, [open the same conversation on iPhone](/app/clients) and compare the last message. A task that needs the laptop’s browser still requires that Mac to stay online.

## Maintenance

- **Moving hosts?** Check [configuration and storage](/operate/storage) before copying data.
- **Service issues?** [Identify the failing component](/integrate/operations) by symptom.
- **Upgrading?** [Back up and rehearse a restore](/operate/backup), including workspace directories.
- **Users waiting longer?** Check [limits and capacity](/integrate/capacity). Consider [sharding](/integrate/deploy) for distributing load or failover.
