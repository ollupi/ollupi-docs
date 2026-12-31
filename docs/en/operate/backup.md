# Back up, upgrade and restore a server

Identify the active home first. The Docker example uses `/var/lib/ollupi` and the Mac server example uses `~/.ollupi-server`. For Desktop-managed data, use [Mac backups](/app/config).

## Take a consistent backup

1. Record the version, startup flags and service account. Stop accepting requests, shut down the gateway and runtime, and prevent automatic restarts during the copy.
2. Copy `data/` and `attachments/` together. Preserve permissions. Copying only an active SQLite main file can miss pending writes. Keep `deployment.sqlite` private at mode `0600` because it contains plaintext credentials.
3. Save project directories, uncommitted changes, launch configuration and credentials separately. Workspace files belong to the runner.

## Verify a restore

Restore to a separate directory. Avoid running the same schedules on both copies. Check profiles, recent conversations, attachments and a project path before reviewing the next scheduled sends. If history loads but files are missing, check runner connectivity and mounts.

## Upgrade or roll back

Keep a full pre-upgrade copy. [Database migrations](/engine/persistence#migration) move forward. Restoring an older binary also requires restoring its matching data. Upgrade a shard’s standby and holder together to avoid letting an old binary open newer data.

## Custom hosts and shard shutdown

Follow the [embedded host](/integrate/embed) or [multi-process example](/integrate/shard-example).

1. Cancel the context shared by `h.Run` and `h.Gateway.Serve`. The gateway closes existing connections with code 1001. Schedulers cancel active work and wait for it to stop.
2. Wait for both calls to return. Canceled turns stay in the database so the scheduler can resume them.
3. For a shard, let `member.Run` release the lease before returning. A standby can acquire it on its next poll. Exiting early can delay takeover until expiry.
4. Call `h.Close()` to close MCP servers, environment boxes and the store. The host closes resources owned by custom tool providers. Closing storage before workers stop can lose their final writes.
