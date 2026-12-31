# Configuration and storage

Check the effective `--home` first. Two gateways on one machine can use different directories. For container mounts see [Docker setup](/operate/docker).

## Deployment database {#catalog}

Both the Desktop-managed service and standalone Ollupi use `data/deployment.sqlite`. It holds the shared model catalog (`providers` and `provider_models`) and saved sandbox connections (`sandbox_endpoints`).

| Record | Driver | Purpose |
|---|---|---|
| `cloudflare` | `cloudflare` | Saved bridge address, token and optional root |
| `mac` | `mac-workspace` or `mac-jobs` | Saved Mac runner connection |

Credentials are stored in plaintext. Keep the data directory private (`0700`) and the database at `0600`. Stop the service before copying it. Avoid overwriting an existing catalog. Linux runner connections and temporary Mac overrides are process-local. Check [execution providers](/operate/providers) after moving hosts.

An upgrade may import the model catalog from `store.sqlite` and endpoints from `sandbox-settings.sqlite` or `data/cloudflare-sandbox.json`. The old sandbox database remains on disk. Restore a pre-upgrade backup for rollback.

## Models

A fresh catalog contains no models. An operator can add a provider and key in Desktop under Models. Changes take effect immediately. New conversations need an available model to send their first message.

## Data and limits

- `data/store.sqlite` stores user and runtime state. `attachments/` stores attachments. Project files live with the execution provider.
- Each environment creates or reuses a managed checkout at `repositories/<owner>/<repository>` under its root. Importing an existing checkout copies it and leaves the original in place. Conversations retain their selected environment.
- The Mac runner restricts commands through Seatbelt. Workspace mode supports managed checkouts, commands and files. Jobs mode provides configured jobs and file reads.
- Run without root privileges and keep the data directory outside workspaces. On macOS supervise the service with launchd. `SIGTERM` lets it flush state before exit.

[Back up the databases, attachments and project files and verify recovery](/operate/backup).

## Cloudflare sandbox

Each environment keeps a sandbox ID across server restarts. Deleting the environment deletes the sandbox. Its disk is temporary. Keep important work elsewhere.

The bridge streams commands over `/exec`, transfers files with `/file/{path}` under `/workspace` and uses `/pty` for terminal sessions. File utilities need coreutils and findutils. A custom subdirectory is created on first open. The container provides the isolation boundary. A PTY cannot supply the raw streams required by an MCP server. Use `/running` for health, `/session` for working directory and environment scope, and `/persist` and `/hydrate` for workspace archives.
