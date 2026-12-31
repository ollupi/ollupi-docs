<script setup>
import { withBase } from 'vitepress'
</script>

# Multi-process Go example

Run a router, two shards and one standby on a single machine. Check [shard topology and failover](/integrate/deploy) first to identify the shared catalog and shard data. The example token map is for local experiments only.

## Assemble the host

<a :href="withBase('/examples/shard-host.go')" download>Download shard-host.go</a> into a separate temporary subdirectory of the engine repository. Run the commands below from that directory. The `router` role proxies WebSockets, `callout` selects a shard for a load balancer and `shard` runs the engine while holding the lease.

<<< ../../public/examples/shard-host.go

## Start locally

Save <a :href="withBase('/examples/start-shards.sh')" download>start-shards.sh</a> next to the Go source. Review it and check that ports 8080, 9001, 9002 and 9011 are free. You need Go, a C compiler, curl, a model key and Cloudflare bridge credentials.

Set `OPENAI_API_KEY`, `SANDBOX_API_URL` and `SANDBOX_API_KEY` in the current shell, then run `sh start-shards.sh`. This example reads those variables itself. Standalone `ollupi serve` reads the bridge from the [deployment database](/operate/storage).

The script uses a fresh temporary directory and loopback listeners. It waits for the router and each shard to become healthy before starting the standby. This avoids concurrent SQLite initialization. The standby only listens after it acquires the lease.

<<< ../../public/examples/start-shards.sh

Connect to `ws://127.0.0.1:8080/` with `Authorization: Bearer tok-a` and follow the [gateway handshake](https://github.com/ollupi/ollupi/blob/v0.35.49/gateway/protocol.go). With a load balancer, configure the callout as its external processor. Route by `x-ollupi-shard` and send unmatched connections to the router.

## Verify failover

In another terminal, check for 200 from `http://127.0.0.1:9001/healthz`. Port 9011 should still be closed. Confirm the PID printed for port 9001 and send `SIGTERM` to that demo process. Wait for `/healthz` on 9011 to return 200. Reconnect and check the conversation. Press Ctrl+C in the script terminal to stop the demo. The printed temporary directory remains on disk and contains model credentials. Protect it accordingly.

| Component | Why it matters |
|---|---|
| `member.Run` around `Listen`, `h.Run` and `Serve` | A standby waits for the lease before accepting traffic. |
| `Admit: member.Admit` | A request for another shard receives 503 with `Retry-After` before it can create a duplicate user. |
| `AllowedHosts` | The forwarded host must match the shard address. Browser clients also need an allowed origin. |
| `Address` | The router must reach the address published with the lease. |
| Absolute paths | SQLite file URIs require absolute paths for the home and catalog. |
| Supervision | A lost lease cancels serving and exits with an error. A supervisor can restart the process as a standby. |

The holder and standby need access to the same shard data and bridge so they can recover the stored sandbox IDs.
