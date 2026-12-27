# Deploy Ollupi in the cloud

To keep work running with your laptop closed, **both the server and the execution environment need to stay online**. Ollupi stores conversations and schedules tasks. The execution environment runs commands and works with your files. Mac and iPhone each connect directly to the server.

## Choose where to run Ollupi

| What you have | Where to start |
|---|---|
| A Linux cloud host or a NAS with Docker | [Run the gateway in Docker](/operate/docker) and connect an external execution environment. |
| An always-on Mac mini | [Run the gateway and runner on one Mac](/operate/server) and use project folders on that machine. |
| An existing server address and token | [Connect Mac and iPhone](/iphone/connect) directly to that server. |

For local use, [install the Mac app](/app/install). To decide where your files belong, compare [local and remote execution](/intro/overview).

## Connect at home and away

You can keep the server at home. For home use, [deploy Ollupi on your LAN](/operate/access) without a public domain. To use your own domain away from home, [set up Cloudflare Tunnel](/operate/cloudflare-tunnel). Both devices can use one address without a public IP at home.

## Bring the service online

1. [Choose an execution provider](/operate/providers) based on where the files live. Set up a Mac runner or a Cloudflare sandbox. The gateway image alone cannot run file operations.
2. Start the gateway using your chosen guide. Check local health before setting up addresses and tokens in your chosen guide.
3. Verify model replies, file access and handoff to iPhone separately. Check [which dependencies need the laptop](/intro/overview) before closing it.

## Maintenance

- **Upgrading?** [Back up and rehearse a restore](/operate/backup), including workspace directories.
- **Service issues?** [Identify the failing component](/integrate/operations) by symptom.
- **Users waiting longer?** Check [limits and capacity](/integrate/capacity). Consider [sharding](/integrate/deploy) for distributing load or failover.
