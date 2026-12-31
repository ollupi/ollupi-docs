# Shard routing and leases {#shards-and-leases}

One SQLite database is one shard. The users on a shard share its tables, isolated by user. The engine itself knows nothing of shards: the `shard` package runs a process as one shard, holding that shard's lease in the deployment's catalog, so only one process runs a shard at a time; when the holder exits, a standby process waiting on the lease takes over and continues where it stopped. The number of shards sets the capacity. Clients connect to one address and never learn which shard they are on: a load balancer's callout or the router looks the user up in the catalog and sends the connection to the user's shard.

## Design

Keep user placement stable across holder changes. The catalog records placement and the current serving address. Authentication, ownership checks and per-user resources are covered in [user isolation](/engine/isolation#resources).

## Shards

`catalog.OpenSQL` maintains a separate SQLite catalog. The `shards` table tracks serving addresses, leases, availability for placement and load. The `placements` table maps each user to one shard. For new users, compare two accepting candidates by reported load and then user count. Existing users keep their placement when a shard stops accepting new users.

## Leases

A lease contains an owner, epoch and expiry time. `Member.Run` attempts acquisition every third of the lease duration while waiting. After acquisition it fences writes using the new epoch and starts serving. A holder renews every third of the duration and stops serving on loss of its local safety window. The storage fence rejects stale writes even if a paused process wakes later. A graceful shutdown releases the lease. See the [takeover experiment](/journal/takeover).

## Router

A proxy looks up the current holder at connection time. An external processor can instead set `x-ollupi-shard` for a load balancer. A gateway uses `member.Admit` to reject a misplaced user before creating state. Only a holder should listen and answer health checks. Read [token authentication](/engine/isolation#authentication) and [per-user quotas](/engine/scheduling#user-limits) for the other checks.

## Limits

A standby must have access to the original shard data and its execution providers. Placement does not migrate existing users. A shared SQLite catalog also depends on clock agreement across hosts. See [configuration and failover](/integrate/deploy).

## Source locations

Trace placement in `catalog`, lease ownership in `shard.Member` and admission in `router` and `gateway`. The [multi-process example](/integrate/shard-example) connects these components.
