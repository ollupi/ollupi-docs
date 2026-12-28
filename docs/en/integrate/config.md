# Config reference

Use [`host.Config`](https://github.com/ollupi/ollupi/blob/v0.35.57/host/host.go) to assemble a host. Supply a home directory, a deployment name, a map of execution providers in `Sandboxes` and a default provider ID in `Sandbox`. Pass `Gateway` to enable the gateway.

## Execution and timeouts

| Field | Default | Scope |
|---|---|---|
| `Slots` | 32 | Agent steps executing at once. A successful model or foreground tool handoff releases the step slot |
| `UserSlots` | `Slots` | Steps per user, including child conversations and scheduled work |
| `RunLimit` | 4 hours | From admission through model and foreground tool waits. Readmission after approval starts a new clock |
| `TaskSlots` | 100 | Concurrent foreground and background tool calls combined |
| `UserTaskSlots` | 100 | Concurrent tool calls per user |
| `TaskLimit` | 1 hour | Execution time for a background task |

Zero selects the default for each of these fields. Reject negative values in deployment configuration. The [conversation scheduler](/engine/execution) also manages the model queue and its connection permits.

## Model and tool configuration

- The deployment catalog stores models and credentials. `Dial` constructs clients and `ClientFor` can override them per user. `ProviderModel.Calls` defaults to four permits when zero. Negative values fail validation. `Limits.WithDefaults().Check()` accepts automatic context and output settings. See [effective limits](/engine/models#limits).
- `Tools` adds providers. `OptIn` lists providers disabled by default. A non-nil `Allowlist` restricts tools, so an empty slice exposes none.
- `AllTools` defaults to false. Setting it to true or setting `OLLUPI_TOOL_MODE=all` sends all tool definitions visible to the role. Permission checks still apply. See [tool discovery](/engine/tools).
- `Commands` defaults to a 30-second timeout. The default maximum is the greater of 600 seconds and the configured command timeout.

## Gateway options

[`gateway.Options`](https://github.com/ollupi/ollupi/blob/v0.35.57/gateway/serve.go) requires `Authenticate`, which returns `auth.Identity{User, Operator}` and an error. `Welcome` initializes a newly created user and `Admit` can check shard ownership. `AllowedHosts` and `AllowedOrigins` extend the loopback defaults.

A zero `Connections` struct selects `gateway.DefaultConnections`. The defaults allow four connections per key, 200 admissions per second with a burst of 400, and a five-second retry window. The gateway pings every 30 seconds and waits up to 15 seconds for a pong. Connections expire at a randomized age between 15 and 20 hours. Supplying a partial struct skips the default replacement, so start with `gateway.DefaultConnections` and change individual fields.

## Deployment

For the standalone `ollupi serve` launcher, `data/deployment.sqlite` also contains saved Cloudflare/Mac entries in `sandbox_endpoints`; the launcher reads them at startup to build the provider map. That table is launcher deployment configuration, not a replacement for `host.Config.Sandboxes` in an embedded host.

[Field reference in Chinese](/zh/integrate/config) · [Capacity planning](/integrate/capacity) · [Shards and leases](/integrate/deploy)
