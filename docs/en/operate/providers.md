# Give the server access to project files

Ollupi stores conversations and schedules work, but command and file tools run
through a `sandbox.Provider`. A standalone `ollupi serve` process must find at
least one provider before it starts:

| Provider ID | Configuration source | Execution boundary |
| --- | --- | --- |
| `cloudflare` | Saved `cloudflare` row in `<home>/data/deployment.sqlite` | One remote sandbox per Ollupi environment |
| `mac` | Saved `mac` row, or an explicit Mac runner URL and token | Independent `ollupi-sandbox-macos` process |

With one provider, `ollupi serve` selects it automatically. With both, pass
`--default-sandbox cloudflare` or `--default-sandbox mac`; otherwise startup
fails rather than silently assigning new profiles to the wrong service.

The `sandbox_endpoints` table stores each driver, URL, token and optional root
path. Tokens are plaintext. The data directory must remain private (`0700`)
and `deployment.sqlite` must remain a regular file with mode `0600`. The same
database also stores the deployment-wide model catalog and API keys, so it is
part of the deployment backup, not a public config file.

## Cloudflare bridge

Standalone `ollupi serve` loads the bridge from the saved `cloudflare` row.
Save the URL, bearer token and optional base directory with Desktop's
**Settings → Environments → Sandbox service**, then place the resulting
`data/deployment.sqlite` in the server's Ollupi home with its private mode
preserved. The default sandbox root is `/workspace`; a saved `root_path` or
`--cloudflare-root` may select a directory below `/workspace`.

The standalone command does not read the obsolete `SANDBOX_API_URL` or
`SANDBOX_API_KEY` variables. An application that embeds Ollupi may still read
its own variables and construct `cloudflare.Provider` directly, as the shard
example on the Chinese page does.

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


## Start the gateway

For a runner and gateway on one Mac, [verify the runner and launch the server](/operate/server). For a Linux host or NAS, [mount the data volume in Docker](/operate/docker). After connecting, check that the workspace can list files.
