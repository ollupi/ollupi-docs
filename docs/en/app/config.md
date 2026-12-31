# Updates, backups and migration {#back-up-ollupi-or-move-to-a-new-mac}

For a routine update, see [download and restart](/app/#updates). Before moving to another Mac or rolling back, check which data you need to keep.

## Before switching Macs

1. Check **Settings → Servers**. For a remote connection, confirm [server backups](/operate/backup) with the operator. Reconnect on the new Mac to read the same conversations.
2. For local use, quit with **⌘Q** before copying the databases, attachments and project files. Closing the window leaves the service running.
3. With Ollupi closed on the new Mac, restore the files to the corresponding directories. Keep the original backup. Reopen Ollupi and check a recent message, an attachment and an uncommitted file.
4. Check the next scheduled send. Avoid running both copies of the same schedule at once.

## Local service data {#local-and-device-data}

The local service defaults to `~/.ollupi`. Set `OLLUPI_HOME` before launch to change it.

| Location | Contents |
|---|---|
| `data/store.sqlite` | Profiles, conversations, memory, tasks, skills, MCP and settings |
| `data/deployment.sqlite` | Shared models, API keys and sandbox endpoints |
| `attachments/` | Message attachments |
| `users/` | Managed environments and repository checkouts |

Stop the service before copying `data/` and `attachments/` together. A live SQLite database can have pending writes in the WAL. Back up managed checkouts and local folders separately, especially uncommitted changes. Keep the data directory private and outside workspaces. Model keys and sandbox tokens are plaintext in `deployment.sqlite`, which requires mode `0600`.

## Check the connection and local data

Open **Settings → General**. Check update progress under the version and the server name beside **Connection**. While Ollupi is reconnecting, wait for it to finish or choose **Reconnect**.

**Local cache** counts [offline copies](/app/sessions) for the current profile and server. **Browser history** is shared by all profiles on this Mac. Clearing history removes visited pages from address suggestions and keeps [bookmarks](/app/browser).

## Desktop device data

Electron device data is separate under `~/Library/Application Support/Ollupi`, including `settings.sqlite` for the server list and credentials, browser permissions/history/bookmarks, the persistent browser partition, and update staging. These files do not move when `OLLUPI_HOME` changes.

Theme, language, notifications, panel widths and some drafts also stay in local renderer storage. The remote gateway token and Access secret in `settings.sqlite` are private to the Mac. The remote provider keys and sandbox tokens remain on the server.

## Before upgrading

Desktop v0.8.134 includes Ollupi v0.35.60. Stop the service and make a full backup before upgrading. The local service upgrades storage to schema 49 on first launch to support optional skill summaries. Older engines cannot open this database. Restore a pre-upgrade backup to roll back.

If the app stays on the connection screen, check the last startup in `~/Library/Logs/Ollupi/local-server.log`. If the database is at version 49 and the program supports only 48, quit Ollupi, install Desktop v0.8.134 or later and reopen it. Keep the existing data directory and server settings.


## Start over locally

Quit Desktop, rename the local home directory (normally `~/.ollupi`) to keep a backup, then reopen Ollupi and select **Start on this Mac**. The new local deployment has no previous conversations or models. The saved server list and browser sessions remain in the separate device directory. Quit the app before restoring the original folder.
