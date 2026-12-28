# ollupi serve configuration

`ollupi serve` starts a gateway and schedulers in one process. Commands and files go to an [external execution provider](/operate/providers). Desktop can connect to the gateway and supply device tools. For platform walkthroughs, see [always-on Mac](/operate/server) or [Linux and Docker](/operate/docker).

These examples target the engine's `main` branch. Check `ollupi serve --help` for your release.

## First start

Use a regular account. Keep the engine data directory outside the runner's reach. Start a Mac runner with `manageWorkspaces` enabled and set `OLLUPI_SANDBOX_TOKEN` to its secret in the current shell. Install Go, a C compiler and OpenSSL. Put the Go binary directory on PATH. Generate gateway and operator secrets once. Store them privately and reuse them on subsequent starts.

```bash
go install -tags sqlite_fts5 github.com/ollupi/ollupi/cmd/ollupi@main
export OLLUPI_MAC_SANDBOX_TOKEN="${OLLUPI_SANDBOX_TOKEN:?Set the runner token}"
export OLLUPI_MAC_SANDBOX_URL=http://127.0.0.1:59191
export OLLUPI_MAC_SANDBOX_MODE=workspace
curl -i -H "Authorization: Bearer $OLLUPI_MAC_SANDBOX_TOKEN" "$OLLUPI_MAC_SANDBOX_URL/health"
export OLLUPI_GATEWAY_TOKEN="$(openssl rand -hex 32)"
export OLLUPI_OPERATOR_TOKEN="$(openssl rand -hex 32)"
ollupi serve --home "$HOME/.ollupi-server" --listen 127.0.0.1:7777 --allow-origin ollupi
```

Expect HTTP 200 from the runner before starting the gateway. Check `curl -i http://127.0.0.1:7777/healthz` in another terminal. Connect Desktop, add a provider and a model, then request a read-only directory listing. This checks the model and runner as well as gateway health.

A fresh deployment creates the `admin` profile. Connect using `<secret>.<profile>`. The secret cannot contain a dot. The operator secret grants permission to change the shared catalog and manage profiles. Using the gateway secret with the same profile gives ordinary user access. Either secret can be paired with other existing profiles. Use a host authentication implementation for mutually untrusted users.

## Linux workspace

Use a build that includes the Linux provider. Run [ollupi-sandbox-linux](https://github.com/ollupi/ollupi-sandbox-linux) with its own private task directory, identity and resource limits. Start `ollupi-sandbox-linux -root /app -port 59192` with a random runner token. In the same network namespace, keeping both gateway secrets configured, run the following.

```bash
export OLLUPI_LINUX_SANDBOX_URL=http://127.0.0.1:59192
export OLLUPI_LINUX_SANDBOX_TOKEN="${OLLUPI_SANDBOX_TOKEN:?Set the runner token}"
export OLLUPI_LINUX_SANDBOX_USER=admin
ollupi serve --default-sandbox linux --home "$HOME/.ollupi-linux" --listen 127.0.0.1:7777
```

The connection lasts for this process. Remote endpoints require HTTPS. The runner binds to the first environment ID. Keep its directory private to that identity and environment. Files survive the conversation. This mode supports neither automatic cloning nor interactive terminals. Use strict mode. Reserve disposable Harbor containers for isolated evaluations.

## NAS Docker {#nas-docker}

[Releases](https://github.com/ollupi/ollupi/releases) provide Linux images for amd64 and arm64. Pull the matching tag or use `docker load -i` with the matching archive. Follow the [Docker instructions](/operate/docker) for the private environment file, provider, port and persistent volume. Allow UID/GID `10001:10001` to access the mounted home. Keep the loopback binding behind a WebSocket-capable HTTPS proxy or SSH tunnel.

## Options {#options}

| Flag | Default | Scope |
|---|---|---|
| `--home` | `$OLLUPI_HOME` or `~/.ollupi` | Runtime data, deployment configuration and attachments. The runner stores workspace files. |
| `--listen` | `127.0.0.1:7777` | Gateway address. Review host and origin checks before exposing another interface. |
| `--allow-host` | Empty | Additional comma-separated hostnames without ports. Loopback names are already accepted. |
| `--allow-origin` | Empty | Additional origin hosts. Use `ollupi` for the Desktop origin `app://ollupi`. |
| `--tls-cert`, `--tls-key` | Empty | Supply both PEM paths for `wss://`. |
| `--gateway-token`, `--operator-token` | Environment | Flags override environment variables and may be visible in process listings. |
| `--starter-skills` | Bundled catalog | Override with one folder per skill. New profiles receive custom skills for the main agent. |
| `--no-starter-skills` | Off | Start with no skills. Mutually exclusive with `--starter-skills`. |
| `--cloudflare-root` | Saved setting or `/workspace` | Override the Cloudflare root for this run. |
| `--default-sandbox` | Only configured provider | Choose `mac`, `linux` or `cloudflare` when several exist. |

### Skill provisioning

The [bundled catalog](https://github.com/ollupi/ollupi/blob/main/internal/starters/README.md) seeds new profiles. Startup preserves existing profiles, role assignments and deleted skills. Embedded servers configure `Config.StarterSkills` separately.

Only `SKILL.md` must be UTF-8. Directories ignore hidden paths and symlinks. Keep resource paths relative and reserve `.digest` for the sandbox cache. Each skill can include 200 files and 2 MiB of content in total. The body is limited to 32,768 characters and 500 lines.

`skill/parse` accepts Base64 resources and returns fields suitable for `skill/set` plus skipped paths. Preserve paths, executable bits and either `text` or `data` for each resource. On development gateways exposing `shortDescription`, preserve it on replacement. In YAML the optional `short_description` and required `description` each allow 1,024 characters. Activation materializes files in the sandbox. It does not run scripts or provision external accounts.

## Desktop and device tools

For login startup on macOS, see the [launchd example](https://github.com/ollupi/ollupi/tree/main/examples/launchd). Protect the plist with mode `0600` and supervise the runner separately. A direct TLS listener needs the certificate, key and permitted host and origin. For a tunnel see [remote access](/operate/cloudflare-tunnel).

At `initialize` a client can register its device and tools. A pending `clientAsked` item releases the thread while waiting. The selected device learns about requests from notifications or `clientTool/list` and submits `clientTool/result`. Tools with a description phase describe effects before approval.

## Deployment database {#catalog}

`data/deployment.sqlite` holds the shared provider and model tables and `sandbox_endpoints`. The database contains plaintext credentials. Stop the service before moving the database, preserve `0600` and do not overwrite an existing catalog. Older installations may import settings from the runtime database, `sandbox-settings.sqlite` or `data/cloudflare-sandbox.json`. Restore a pre-upgrade backup for rollback.

- Save the Cloudflare bridge URL, token and root in Desktop. The standalone server loads the `cloudflare` record at startup. A container's temporary disk can disappear with its sandbox. Persist important files separately.
- Mac endpoints use `mac-workspace` or `mac-jobs`. Once saved, the connection can be reused without environment overrides. Set `OLLUPI_MAC_SANDBOX_EPHEMERAL=1` for a temporary override. Terminals depend on the runner's `allowTerminal` setting.
- A new catalog is empty. An operator can add a provider and key in Desktop. Catalog updates take effect without a restart.

Back up `data/store.sqlite`, `data/deployment.sqlite` and `attachments/`. A managed GitHub checkout belongs to the environment selected for the thread. Back up workspace files with that provider. See [backup and recovery](/operate/backup).
