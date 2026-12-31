# ollupi serve options {#ollupi-serve-configuration}

`ollupi serve` runs a gateway and schedulers in one process. Configure at least one [execution provider](/operate/providers) before startup. Check `ollupi serve --help` for your release.

<span id="first-start"></span><span id="nas-docker"></span><span id="linux-workspace"></span>

For initial setup, see [an always-on Mac](/operate/server) or [Docker and NAS](/operate/docker). For a dedicated Linux runner, see [Linux workspaces](/operate/providers#linux).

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

The [bundled catalog](https://github.com/ollupi/ollupi/blob/main/internal/starters/README.md) seeds new profiles. Both main roles have 60 skills. General has 28 and Verify has 9 of those 28. Startup preserves existing profiles, role assignments and deleted skills. Embedded servers configure `Config.StarterSkills` separately.

Only `SKILL.md` must be UTF-8. Directories ignore hidden paths and symlinks. Keep resource paths relative and reserve `.digest` for the sandbox cache. Each skill can include 200 files and 2 MiB of content in total. The body is limited to 32,768 characters and 500 lines.

`skill/parse` accepts Base64 resources and returns fields suitable for `skill/set` plus skipped paths. Preserve paths, executable bits and either `text` or `data` for each resource. On development gateways exposing `shortDescription`, preserve it on replacement. In YAML the optional `short_description` and required `description` each allow 1,024 characters. Activation materializes files in the sandbox. It does not run scripts or provision external accounts.

## Tokens and profiles {#tokens}

Set `OLLUPI_GATEWAY_TOKEN` and `OLLUPI_OPERATOR_TOKEN`. Startup logs list the address and profiles without revealing the secrets.

A fresh deployment creates the `admin` profile. Connect using `<secret>.<profile>`. The secret cannot contain a dot. The operator secret grants permission to change the shared catalog and manage profiles. Using the gateway secret with the same profile gives ordinary user access. Either secret can be paired with other existing profiles. Use a host authentication implementation for mutually untrusted users.

## Direct TLS {#tls}

<span id="desktop-and-device-tools"></span>

With a certificate and private key, the gateway can terminate TLS directly. Configure the provider and tokens first.

```bash
ollupi serve --listen 0.0.0.0:7777 \
  --allow-host ollupi.example.com --allow-origin ollupi \
  --tls-cert /path/cert.pem --tls-key /path/key.pem
```

Clients use `wss://ollupi.example.com:7777`. For other setups, see [LAN access](/operate/access) and [Cloudflare Tunnel](/operate/cloudflare-tunnel). Follow the connection steps for [Mac](/app/connection#remote) or [iPhone](/iphone/connect). See [browser tools](/desktop/browser-tools) for device registration, approval and results.

<span id="catalog"></span>

See [configuration and storage](/operate/storage) for the databases, model catalog and attachments under `--home`.
