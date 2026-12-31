# Deploy Ollupi with Docker on Linux or a NAS

Use a Linux amd64 or arm64 host with Docker. The container runs the gateway and engine. The volume holds conversations, configuration and attachments. Commands and project files need a separate execution environment.

## Prepare the execution environment

Create an `ollupi.env` file readable and writable only by you. Set `OLLUPI_GATEWAY_TOKEN` and `OLLUPI_OPERATOR_TOKEN` to different random secrets and reuse them across restarts. Choose one execution environment.

- **Independent Mac runner**. Add the [runner URL, token and mode](/operate/providers#independent-mac-runner) to the file. Use an HTTPS endpoint reachable from the container and add any private CA to its trust store. Use a separate always-on Mac if you plan to close your laptop.
- **Cloudflare sandbox**. Follow the [Cloudflare bridge setup](/operate/providers#cloudflare-bridge). Before starting, make sure the container can read the saved connection at `/var/lib/ollupi/data/deployment.sqlite`. You can mount a prepared data directory instead of the named volume below.
- **Dedicated Linux runner.** Set the process variables from [Linux workspaces](/operate/providers#linux). Loopback in a container refers to the container itself. For a remote runner use an HTTPS endpoint reachable from the container.

## Start the container

Run these commands from the folder containing `ollupi.env`. Set `OLLUPI_IMAGE` to the full image name and tag listed in the [release notes](https://github.com/ollupi/ollupi/releases). For an offline archive, use the image name and tag printed by `docker load -i` and skip the first command.

```sh
docker pull "$OLLUPI_IMAGE"
docker volume create ollupi-data
docker run -d --name ollupi --restart unless-stopped \
  --publish 127.0.0.1:7777:7777 \
  --volume ollupi-data:/var/lib/ollupi \
  --env-file ./ollupi.env \
  --pull never "$OLLUPI_IMAGE"
```

For a bind mount, grant read/write access to UID/GID `10001:10001`. The deployment database contains credentials. Keep the directory at `0700` and the database at `0600`.

## Verify the deployment

1. Run `curl -i http://127.0.0.1:7777/healthz` on the host and expect HTTP 200. If startup fails, check the provider and volume permissions with `docker logs ollupi`.
2. Keep the published port on loopback. On the Docker host, set up [home LAN access](/operate/access) or [Cloudflare Tunnel for access away from home](/operate/cloudflare-tunnel).
3. Configure the address and tokens in your chosen guide and check that the workspace can list files. The health check only tests the gateway. Listing files also tests the execution environment.
