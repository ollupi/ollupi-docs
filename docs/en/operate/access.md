# Deploy Ollupi on your home network

Use Ollupi at home without a public domain. Connect the server, Mac and iPhone to the same home network. Caddy provides TLS for the gateway so both apps can use an address like `wss://192.168.1.20:8443`.

**Need access away from home?** Follow [Secure remote access with Cloudflare Tunnel](/operate/cloudflare-tunnel) instead. You can skip Caddy and the LAN certificate.

Already have an address from your administrator? [Enter your credentials](#clients). On iPhone, `127.0.0.1` points to the phone itself. Both apps accept plain `ws://` only on loopback. Even on the same Wi-Fi, `ws://192.168.1.20:7777` will fail.

## Check the gateway on the server

Desktop’s “Start on this Mac” runs locally by default. For other devices, run an independent gateway on an [always-on Mac](/operate/server) or a [Docker host or NAS](/operate/docker). Switching servers leaves your local conversations on the Mac.

Run `curl -i http://127.0.0.1:7777/healthz` on the server. Expect HTTP 200. If it fails, check the startup logs, port and [execution provider](/operate/providers).

Install Caddy on the gateway host. For Docker, run the proxy on the host and keep `--publish 127.0.0.1:7777:7777`. For `ollupi serve`, keep `--listen 127.0.0.1:7777 --allow-origin ollupi`. **Forward only the gateway. Keep the runner port and its secret private.** Leave router port forwarding off.

::: details Just testing from a Mac?
On the server Mac, enter `ws://127.0.0.1:7777`. From another Mac with SSH access, run `ssh -N -L 17777:127.0.0.1:7777 user@server` with your login and host. Keep that terminal open and enter `ws://127.0.0.1:17777`. Leave Access blank in either case.
:::

## Set up TLS with Caddy {#lan}

Find the server’s LAN IP in your router’s device list. Reserve it so it stays the same. Replace every occurrence of `192.168.1.20` below with that address. Keep `127.0.0.1` unchanged.

1. [Install Caddy](https://caddyserver.com/docs/install) on the server. On Mac, use `brew install caddy`. In a new folder, save the following as `Caddyfile`. Caddy accepts encrypted connections on the specified LAN address and forwards them to the local gateway.

   ```text
   {
       auto_https disable_redirects
       skip_install_trust
   }

   https://192.168.1.20:8443 {
       bind 192.168.1.20
       tls internal
       reverse_proxy 127.0.0.1:7777 {
           header_up Host 127.0.0.1
       }
   }
   ```

2. Run this command in that folder and keep it running. Allow TCP 8443 only from your home network in the firewall. If you switch to a background service, use the same account and [data directory](https://caddyserver.com/docs/conventions#data-directory).

   ```sh
   XDG_DATA_HOME="$HOME/.ollupi-lan" caddy run --config ./Caddyfile
   ```

3. Use a trusted channel such as AirDrop to transfer `~/.ollupi-lan/caddy/pki/authorities/local/root.crt` from the server to each client. **Trust only a root certificate you generated and verified.** It can issue certificates for other sites. Never transfer any `.key` files. Keep the certificate directory out of the runner’s reach.
   - **Mac**. Import the root into [Keychain Access](https://support.apple.com/guide/keychain-access/change-the-trust-settings-of-a-certificate-kyca11871/mac). Double-click it, expand Trust and set SSL to Always Trust.
   - **iPhone**. Open the certificate and install the downloaded profile in Settings. Enable full trust for that root in [Settings → General → About → Certificate Trust Settings](https://support.apple.com/en-us/102390).
4. Join your home network, enter `wss://192.168.1.20:8443`, leave Access blank and [enter the user token](#clients). Allow local network access if prompted on iPhone. This address normally stops working when you leave home.

## Enter the address and credentials {#clients}

Fill out [Desktop → Settings → Servers → Add server](/app/connection#remote) and the [iPhone sign-in form](/iphone/connect). This example uses the initial profile, `admin`.

| Field | What to enter |
|---|---|
| Address / Server address | `wss://192.168.1.20:8443` using your server’s LAN IP, with no `/healthz` or other path |
| Gateway token / User token | For everyday use, append `.admin` to the value of `OLLUPI_GATEWAY_TOKEN`. In `<gateway-secret>.admin`, replace the entire placeholder including the angle brackets |
| Cloudflare Access | Leave blank and keep the switch off on iPhone |

To add models or manage profiles, use the value of `OLLUPI_OPERATOR_TOKEN` plus `.admin` on a trusted Mac. Switch back to a regular token afterward. Choose the same existing profile and workspace on both devices to see the same conversations. Anyone with the shared secret can change the profile suffix, so share it only with people you trust.

## Verify the connection

Send a message on Mac. After a reply arrives, ask Ollupi to list only the filenames in the current workspace. Open the same conversation on iPhone, send a follow-up and check for the new reply on Mac.

| Symptom | First checks |
|---|---|
| LAN timeout or certificate error | Check the IP, certificate trust and port 8443. Avoid isolated guest Wi-Fi. Allow Ollupi in [Settings → Privacy & Security → Local Network](https://support.apple.com/en-us/102229) on iPhone |
| `403 host not allowed` | Set Caddy’s `header_up Host` to `127.0.0.1` |
| Health check passes but sign-in fails | Check the Ollupi profile suffix, `--allow-origin ollupi` and the Caddy proxy settings. `/healthz` does not check login credentials |
| Chat works but file listing fails | Check the [runner, mounts and permissions](/operate/providers) |
