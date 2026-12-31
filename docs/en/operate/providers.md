# Give the server access to project files

Ollupi stores conversations and schedules work, but command and file tools run
through a `sandbox.Provider`. A standalone `ollupi serve` process must find at
least one provider before it starts:

| Provider ID | Configuration source | Execution boundary |
| --- | --- | --- |
| `cloudflare` | Saved `cloudflare` row in `<home>/data/deployment.sqlite` | One remote sandbox per Ollupi environment |
| `mac` | Saved `mac` row, or an explicit Mac runner URL and token | Independent `ollupi-sandbox-macos` process |
| `linux` | Linux runner address and token for this process | One private directory for one profile and environment |

With a single provider the server selects it automatically. With several, set `--default-sandbox` to `cloudflare`, `mac` or `linux`. You can choose the host and runner separately. A Docker gateway on Linux can use a Mac runner.

Before saving a connection, check [deployment database permissions](/operate/storage#catalog). Linux runner connections last for the current process only.

## Cloudflare bridge

Standalone `ollupi serve` loads the bridge from the saved `cloudflare` row.
Save the URL, bearer token and optional base directory with Desktop's
**Settings → Environments → Sandbox service**, then place the resulting
`data/deployment.sqlite` in the server's Ollupi home with its private mode
preserved. The default sandbox root is `/workspace`; a saved `root_path` or
`--cloudflare-root` may select a directory below `/workspace`.

The standalone command does not read the obsolete `SANDBOX_API_URL` or
`SANDBOX_API_KEY` variables. An application that embeds Ollupi may still read
its own variables and construct `cloudflare.Provider` directly, as the [multi-process Go example](/integrate/shard-example) does.

The provider creates one bridge sandbox for each Ollupi environment and keeps
its ID in environment state. Restarting a shard reconnects to that ID; deleting
the environment deletes the bridge sandbox. The bridge is the command and file
isolation boundary.

## Independent Mac runner

Run `ollupi-sandbox-macos` on a non-root macOS service account. Its token must
be 64 lowercase hexadecimal characters (`openssl rand -hex 32`). A runner
outside the Ollupi host must serve HTTPS itself. Its certificate SAN must match
the endpoint hostname, and the Ollupi host or container must trust the issuing
CA. The engine accepts plain HTTP only for loopback and does not follow
redirects.

Configure the first start with:

```sh
OLLUPI_MAC_SANDBOX_URL=https://mac-mini.lan:59191
OLLUPI_MAC_SANDBOX_TOKEN=<64-lowercase-hex-characters>
OLLUPI_MAC_SANDBOX_MODE=workspace
```

`workspace` mode requires `"manageWorkspaces": true` in the runner's JSON and
supports per-profile environments, files, commands and GitHub checkouts. If
`OLLUPI_MAC_SANDBOX_MODE` is omitted, Ollupi registers the limited configured-
jobs driver instead.

An explicit URL is used for that start and, by default, saved as the `mac` row.
Later starts may omit all Mac variables and load the whole saved row. A token or
mode without a URL does not partially override saved settings. Set
`OLLUPI_MAC_SANDBOX_EPHEMERAL=1` only when the endpoint should not replace the
saved row; Desktop uses it for the loopback runner it owns.

## Linux workspace {#linux}

Use a build that includes the Linux provider. Run [ollupi-sandbox-linux](https://github.com/ollupi/ollupi-sandbox-linux) with its own private task directory, identity and resource limits. Start `ollupi-sandbox-linux -root /app -port 59192` with a random runner token. In the same network namespace, set separate `OLLUPI_GATEWAY_TOKEN` and `OLLUPI_OPERATOR_TOKEN` values before configuring the runner.

```bash
export OLLUPI_LINUX_SANDBOX_URL=http://127.0.0.1:59192
export OLLUPI_LINUX_SANDBOX_TOKEN="${OLLUPI_SANDBOX_TOKEN:?Set the runner token}"
export OLLUPI_LINUX_SANDBOX_USER=admin
ollupi serve --default-sandbox linux --home "$HOME/.ollupi-linux" --listen 127.0.0.1:7777
```

The connection lasts for this process. Remote endpoints require HTTPS. The runner binds to the first environment ID. Keep its directory private to that identity and environment. Files survive the conversation. This mode supports neither automatic cloning nor interactive terminals. Use strict mode. Reserve disposable Harbor containers for isolated evaluations.

## Start the gateway

For a runner and gateway on one Mac, [verify the runner and launch the server](/operate/server). For a Linux host or NAS, [mount the data volume in Docker](/operate/docker). After connecting, check that the workspace can list files.

If the Linux example already started the gateway, [verify the deployment](/integrate/#bring-the-service-online) without launching another instance.
