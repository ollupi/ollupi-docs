# Multi-user deployment

For a single always-on machine, see [deployment options](/integrate/). This page covers custom routing, placement and failover.

How to deploy the engine as a service of several processes and several shards: how many shard processes, routing layers and catalogs to run, how users are placed on shards, and how a standby process takes over when a process dies. The details of the mechanism (leases, epoch fencing, the placement algorithm) are on [shards and leases](/engine/sharding).

<span id="cloudflare-bridge"></span><span id="independent-mac-runner"></span><span id="linux-container-image"></span>Use the same [execution providers](/operate/providers) on each holder and standby. Verify their access to the [Cloudflare bridge](/operate/providers#cloudflare-bridge) or [Mac runner](/operate/providers#independent-mac-runner) before testing failover. For Linux hosts, see [Docker setup](/operate/docker).

## Shards and provider configuration

[Runnable multi-process example in Chinese](/zh/integrate/deploy#最小的多进程部署)

The three deployment roles are:

- shard processes, with one lease holder per shard and optional standbys;
- a stateless routing layer (`router.Router` or `router/extproc` behind a load
  balancer);
- one shared `catalog.Catalog` implementation for placement and leases.

A standby must open the same shard data as its holder, and every router and
shard process must share the same catalog. Provider configuration must also be
equivalent for holder and standby. For Cloudflare, restored environment state
contains the remote sandbox IDs. For a Mac runner, both processes must resolve
the same endpoint and trust the same certificate.

The current repository provides the shard, router, catalog and provider
components, plus a runnable single-machine example on the Chinese page. It does
not provide a turnkey multi-host orchestrator or a published multi-shard
Compose/Kubernetes topology. Capacity and takeover behavior therefore still
need validation in the topology you deploy.
