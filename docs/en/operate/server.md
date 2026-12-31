# Run a gateway on an always-on Mac

Use this setup to keep tasks running after Desktop exits. For local use, [Desktop bundles both services](/app/#install). First verify a single Mac, then add remote access or supervision.

See [ollupi serve options](/operate/serve#options) for flags, profile tokens and deployment storage.

## 1. Check the execution environment

Start an independent runner using the [Mac runner configuration](https://github.com/ollupi/ollupi-desktop/blob/main/docs/remote-mac-mini.md). Enable `manageWorkspaces`, listen on loopback port 59191 and deny reads of this example’s `~/.ollupi-server/data`. Keep workspaces outside the data directory. Stop any Desktop-managed runner using the same port.

Set `OLLUPI_SANDBOX_TOKEN` in the engine shell to the runner’s secret. Expect HTTP 200 below. Resolve runner errors before continuing. For Cloudflare see [provider configuration](/operate/providers).

```bash
curl -i -H "Authorization: Bearer $OLLUPI_SANDBOX_TOKEN" http://127.0.0.1:59191/health
```

## 2. Start the gateway

Install Go, a C compiler and OpenSSL. Put the Go binary install directory on PATH. The following uses a dedicated home and two random secrets. **Before running the last line**, save both secrets in a private credential manager. Reuse them on restart. Regenerating them invalidates saved connections.

```bash
go install -tags sqlite_fts5 github.com/ollupi/ollupi/cmd/ollupi@main
export OLLUPI_MAC_SANDBOX_URL=http://127.0.0.1:59191
export OLLUPI_MAC_SANDBOX_MODE=workspace
export OLLUPI_MAC_SANDBOX_TOKEN="${OLLUPI_SANDBOX_TOKEN:?Set the runner token}"
export OLLUPI_GATEWAY_TOKEN="$(openssl rand -hex 32)"
export OLLUPI_OPERATOR_TOKEN="$(openssl rand -hex 32)"
ollupi serve --home "$HOME/.ollupi-server" --listen 127.0.0.1:7777 --allow-origin ollupi
```

Look for the address and profile list. Leave the process running. In another terminal run `curl -i http://127.0.0.1:7777/healthz`. HTTP 200 checks only the gateway. With multiple providers, add `--default-sandbox mac`.

## 3. Verify the service and keep it running

Verify [LAN access](/operate/access) or [remote access through Cloudflare Tunnel](/operate/cloudflare-tunnel). Check that a model replies, the runner lists workspace files and the conversation survives reconnection before enabling supervision.

Stop the manual processes first. Use [launchd](https://github.com/ollupi/ollupi/tree/main/examples/launchd) to supervise the runner and gateway independently. Keep the host awake. Use the same account, home directory, keys and ports as the manual run. After restarting, check `/healthz` and workspace access again.

Browser operations still require the corresponding desktop client online. See [Backups and upgrades](/operate/backup) and [Monitoring](/integrate/operations).
