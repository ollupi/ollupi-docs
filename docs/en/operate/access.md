# Connect Mac and iPhone to the gateway

Both clients sign into the same gateway and profile. The runner has its own endpoint and credential for file operations. Keep those on the server.

## Check the server locally

For the setup in these guides, run `curl -i http://127.0.0.1:7777/healthz` on the server and expect HTTP 200. If it fails, check the port, startup logs and [execution provider](/operate/providers).

## Choose a reachable address

| Client | Address |
|---|---|
| Desktop on the server Mac | `ws://127.0.0.1:7777` |
| Another Mac over SSH | Run `ssh -N -L 7777:127.0.0.1:7777 user@server` on the client with your login and host. Keep the tunnel open and use the same loopback URL |
| Mac and iPhone | Use a WebSocket-capable HTTPS reverse proxy or tunnel with a dedicated hostname, such as `wss://ws.example.com`, forwarded to the gateway |

The phone cannot use the Mac’s local port. With a separate hostname, keep the gateway on loopback, allow WebSocket upgrades and check the allowed Host, Origin and TLS settings. [Gateway options](https://github.com/0xfakeSpike/ollupi/blob/main/docs/serve.md)

## Choose the token

A fresh deployment starts with the profile `admin`. Join a secret, a dot and an existing profile name. Replace each placeholder, including the angle brackets.

| Purpose | Format |
|---|---|
| Manage models or profiles | `<operator-secret>.admin` with `OLLUPI_OPERATOR_TOKEN` |
| Daily conversations and approvals | `<gateway-secret>.admin` with `OLLUPI_GATEWAY_TOKEN` |

Anyone with the same secret can change the profile suffix. Limit sharing to trusted people. Different suffixes cannot isolate mutually untrusted users. If Cloudflare Access protects the gateway, configure the Access service token’s Client ID and Client Secret on each client too.

## Verify three independent capabilities

1. [Connect on Mac](/app/connection#remote). Add a model with an operator token if required, then use a regular connection. Confirm a text reply arrives.
2. Ask for a read-only file listing in the target workspace. If text works but file access fails, check the runner, mounts and permissions.
3. [Sign in on iPhone](/iphone/connect). Find the same workspace and last message. Send a follow-up and check for the result on Mac.
