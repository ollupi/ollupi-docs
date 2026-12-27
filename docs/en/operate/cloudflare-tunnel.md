# Secure remote access to Ollupi with Cloudflare Tunnel

Keep Ollupi running at home and use one address on Mac and iPhone wherever you are, such as `wss://ollupi.example.com`. You need a domain active on Cloudflare. You can leave inbound router ports closed, even without a public IP at home. For home use only, see [Deploy Ollupi on your home network](/operate/access).

**Publish only the gateway.** Cloudflare Access checks the device’s service token first. Ollupi then checks the user token and profile. The tunnel carries traffic and both authentication checks are still necessary. TLS from the client terminates at Cloudflare, which handles the traffic.

```text
Desktop / iPhone  →  wss://ollupi.example.com
                  →  Cloudflare Access
                  →  Cloudflare Tunnel
                  →  cloudflared on the server
                  →  http://127.0.0.1:7777
```

## 1. Keep the gateway on loopback {#gateway}

Start an independent Ollupi server on an [always-on Mac](/operate/server) or [Docker host or NAS](/operate/docker). Use different random secrets for `OLLUPI_GATEWAY_TOKEN` and `OLLUPI_OPERATOR_TOKEN`. Pick an unused subdomain and replace every occurrence of `ollupi.example.com` below.

- For `ollupi serve`, keep `--listen 127.0.0.1:7777 --allow-origin ollupi`. The origin setting allows Desktop to open a WebSocket.
- For Docker, keep `--publish 127.0.0.1:7777:7777` and install `cloudflared` on the host. In a separate container, `127.0.0.1` points to that container.
- Keep runners, model endpoints and admin panels off this route. Check for other proxies or port forwards that could give direct access to the gateway without passing through Access.

Run this on the server and expect HTTP 200. If it fails, check the gateway logs, port and [execution provider](/operate/providers).

```sh
curl -i http://127.0.0.1:7777/healthz
```

## 2. Restrict access before publishing {#access}

Set up Access first so the hostname is protected as soon as the route goes live.

1. In the Cloudflare dashboard, go to **Zero Trust → Access controls → Service credentials → Service Tokens**. [Create a service token](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/) for each device, such as `ollupi-mac` and `ollupi-iphone`. Set an expiry and save each Client ID and Client Secret. The secret appears only once. Separate tokens let you revoke one device at a time.
2. Under **Access controls → Applications**, create a [self-hosted application](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/). Select **Self-hosted and private** and add `ollupi.example.com` as a public hostname. Leave the path blank to protect the entire hostname, including `/healthz` and attachments.
3. Assign a policy with **Service Auth** as the action. Under Include, select **Service Token** and choose only the device tokens you created. Save and confirm the policy is attached to the application. Leave out Bypass rules. The apps use service tokens without a browser sign-in.

## 3. Create a tunnel and publish the gateway {#tunnel}

Under **Networking → Tunnels**, [create a tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/) named, for example, `ollupi-home`. Select the server OS and run the generated installation command on the gateway host. It contains a **tunnel token**. Keep it on the server and out of client settings and shared logs.

Wait for the tunnel to connect. Open **Routes → Add route → Published application**, enter these settings and save.

| Setting | Value |
|---|---|
| Hostname | `ollupi.example.com`, exactly matching the Access application |
| Path | Leave empty to forward WebSocket connections at the root and attachments on other paths |
| Service URL | `http://127.0.0.1:7777`, the local gateway address used by `cloudflared` |
| Additional application settings → HTTP → [HTTP Host Header](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/origin-parameters/) | `127.0.0.1` so the gateway accepts requests with its default Host restrictions |

## 4. Verify both authentication checks {#verify}

Run this from an external network. **Without credentials, expect an Access denial or a login redirect.** If you get 200, disable the public route immediately. Check the hostname, paths and policy in Access before trying again.

```sh
curl -q -i https://ollupi.example.com/healthz
```

Next, use Terminal on a Mac. Set `host` to your own hostname, then enter one device’s Access credentials when prompted. The Client Secret stays hidden as you type. This check needs no Ollupi secret.

```bash
bash <<'BASH'
set -eu
host=ollupi.example.com
read -r -p 'Access Client ID: ' id </dev/tty
read -rs -p 'Access Client Secret: ' secret </dev/tty
printf '\n'
for path in /healthz /; do
  printf 'CF-Access-Client-Id: %s\nCF-Access-Client-Secret: %s\n' "$id" "$secret" |
    curl -q -sS -H @- -w 'HTTP %{http_code}\n' "https://$host$path"
done
BASH
```

| Request | Expected result | What it proves |
|---|---|---|
| Access credentials on `/healthz` | HTTP 200 | Access allowed the request and the tunnel reached the gateway |
| Access credentials alone on `/` | HTTP 401 with `invalid or missing gateway token` | Ollupi still rejects requests without its user token |

## 5. Connect Desktop and iPhone {#clients}

Fill out [Desktop → Settings → Servers → Add server](/app/connection#remote) and the [iPhone sign-in form](/iphone/connect).

| Field | What to enter |
|---|---|
| Address / Server address | `wss://ollupi.example.com` without `:7777` or `/healthz` |
| Gateway token / User token | The value of `OLLUPI_GATEWAY_TOKEN`, a dot and an existing profile. On a new server, use `<gateway-secret>.admin` and replace the entire placeholder including the angle brackets |
| Cloudflare Access | Each device’s own Client ID and Client Secret. Enable the switch on iPhone first |

To set up models, use the value of `OLLUPI_OPERATOR_TOKEN` plus `.admin` on a trusted Mac, then switch back to a regular token. Anyone with the same gateway secret can change the profile suffix. Share it only with people you trust.

Send a message from Mac. **Turn off Wi-Fi on iPhone**, open the same workspace and conversation over cellular, then send a follow-up. Confirm the reply appears on Mac. Transfer an attachment to check the other paths too.

## Troubleshoot and revoke access {#revoke}

| Symptom | What to check |
|---|---|
| Access denies a request with credentials | Check that the ID and secret belong together, the token is current and the Service Auth policy applies to the hostname |
| `403 host not allowed` | Set the route’s HTTP Host Header to `127.0.0.1` |
| Gateway unreachable remotely | Check that the server is awake and `cloudflared` is online. Repeat step 1 on the host |
| Health check passes but sign-in fails | Check the user token, profile suffix, `--allow-origin ollupi` and [WebSocket settings](https://developers.cloudflare.com/network/websockets/) |

- **Lost device**. Immediately [disable or delete its Access service token](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/). If Ollupi secrets may have leaked, replace the affected secrets and restart the gateway to disconnect existing sessions. Update other clients that used those secrets.
- **Exposed installation command**. [Rotate the tunnel token and disconnect all existing replicas](https://developers.cloudflare.com/tunnel/reference/tunnel-tokens/), then reinstall the connector with the new token.
- **Retiring remote access**. Remove the public route first. Confirm the hostname can no longer reach the gateway before removing the dedicated Access application and tokens.
