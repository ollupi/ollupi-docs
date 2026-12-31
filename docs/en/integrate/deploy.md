# Shard topology and failover {#multi-user-deployment}

For a single always-on machine, see [deployment options](/integrate/). This page covers custom routing, placement and failover.

For lease mechanics, writer fencing and placement, see [shard routing and leases](/engine/sharding).

## Three roles

| Role | Instances | Responsibility |
|---|---|---|
| Shard process | One holder per shard plus optional standbys | Run the host and gateway while holding the lease. |
| Routing layer | Any number of stateless routers | Proxy connections or select a backend with an external processor. |
| Catalog | One shared implementation | Record placement, leases, load and serving addresses. |

Only the holder listens. The router and each gateway must agree on the identity of a connection. A router can proxy to the holder, or a load balancer can route using the `x-ollupi-shard` header from a callout.

## Shards and provider configuration

<span id="cloudflare-bridge"></span><span id="independent-mac-runner"></span><span id="linux-container-image"></span>Use the same [execution providers](/operate/providers) on each holder and standby. Verify their access to the [Cloudflare bridge](/operate/providers#cloudflare-bridge) or [Mac runner](/operate/providers#independent-mac-runner) before testing failover. For Linux hosts, see [Docker setup](/operate/docker).

A standby must open the same shard data as its holder, and every router and
shard process must share the same catalog. Provider configuration must also be
equivalent for holder and standby. For Cloudflare, restored environment state
contains the remote sandbox IDs. For a Mac runner, both processes must resolve
the same endpoint and trust the same certificate.

[Run the multi-process Go example](/integrate/shard-example) on a single machine to test routing and takeover.

## Shared catalog

`catalog.OpenSQL` uses a single SQLite file. Use a shared implementation of `catalog.Catalog` when independent hosts need a coordinated clock and lease store. New users go to the less loaded of two sampled accepting shards, with user count as a tiebreaker. Disabling placement leaves existing users in place. See [capacity planning](/integrate/capacity).

## Lease duration

Set a positive `shard.Member.TTL`. Standbys attempt acquisition every third of a lease. The holder renews at the same interval and treats 90% of the lease as its local safety window. A longer lease tolerates temporary catalog outages but delays takeover after a crash. Clock skew can change the observed delay. The store fences out old writers.

In a single idle v0.17.1 test with a 15-second lease, takeover took about ten seconds after a forced kill and four seconds after graceful termination. See the [separate recovery measurements](/benchmarks/history) for the limits of this comparison.

## Client behavior during takeover

After a disconnect, back off and reconnect. The router may return 503 while an address is unreachable or the shard is unowned. A shard rejecting admission can include `Retry-After`. After `initialize` the gateway resends pending approvals and questions. Reload conversations to see changes missed during the outage. Check the result of interrupted tools before trying them again. See [persistence and recovery](/engine/persistence).

## Deployment limits

The current repository provides the shard, router, catalog and provider
components, plus a runnable single-machine example in the developer guide. It does
not provide a turnkey multi-host orchestrator or a published multi-shard
Compose/Kubernetes topology. Capacity and takeover behavior therefore still
need validation in the topology you deploy.

## Source locations

- `shard/shard.go` and `store/sqlite/sqlite.go` handle lease ownership, admission and write fencing.
- `catalog/catalog.go` and `catalog/sql.go` define placement and the SQLite catalog.
- `router/router.go` and `router/extproc/extproc.go` select and forward connections.
- `gateway/server.go` and `gateway/serve.go` handle admission, health checks and shutdown.
- `cmd/ollupi/sandboxes.go` selects execution providers. The Dockerfile and release workflow package the gateway.
- `bench/crash.go` and `bench/conns.go` exercise takeover and routed connections.
