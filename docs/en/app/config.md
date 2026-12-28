# Back up Ollupi or move to a new Mac

## Before switching Macs

1. Check **Settings → Servers**. For a remote connection, confirm [server backups](/operate/backup) with the operator. Reconnect on the new Mac to read the same conversations.
2. For local use, quit with **⌘Q** before copying the databases, attachments and project files. Closing the window leaves the service running.
3. With Ollupi closed on the new Mac, restore the files to the corresponding directories. Keep the original backup. Reopen Ollupi and check a recent message, an attachment and an uncommitted file.
4. Check the next scheduled send. Avoid running both copies of the same schedule at once.

## Check the connection and local data

Open **Settings → General**. Check update progress under the version and the server name beside **Connection**. While Ollupi is reconnecting, wait for it to finish or choose **Reconnect**.

**Local cache** counts [offline copies](/app/sessions) for the current profile and server. **Browser history** is shared by all profiles on this Mac. Clearing history removes visited pages from address suggestions and keeps [bookmarks](/app/browser).

## Local and device data

Local runtime data defaults to `~/.ollupi` (`OLLUPI_HOME` changes it):

- `data/store.sqlite`: identities and user/runtime data;
- `data/deployment.sqlite`: shared models, API keys and Sandbox endpoints;
- `attachments/`: message attachments;
- `users/`: managed environment directories and repository checkouts.

Electron device data is separate under `~/Library/Application Support/Ollupi`, including `settings.sqlite` for the server list and credentials, browser permissions/history/bookmarks, the persistent browser partition, and update staging. These files do not move when `OLLUPI_HOME` changes.

Model API keys and Sandbox tokens are plaintext in the private deployment database. Desktop's managed runner denies reads of the Ollupi `data` directory, but filesystem permissions and trusted operator access remain part of the security boundary. Back up both SQLite databases and attachments with Ollupi stopped. Save managed checkouts and local folders separately.

When connected to a remote Ollupi, its databases and Sandbox providers are authoritative. Desktop still keeps only its connection credentials and local browser/device state.

## Before upgrading

Desktop v0.8.134 includes Ollupi v0.35.60. Stop the service and make a full backup before upgrading. The local service upgrades storage to schema 49 on first launch to support optional skill summaries. Older engines cannot open this database. Restore a pre-upgrade backup to roll back.

If the app stays on the connection screen, check the last startup in `~/Library/Logs/Ollupi/local-server.log`. If the database is at version 49 and the program supports only 48, quit Ollupi, install Desktop v0.8.134 or later and reopen it. Keep the existing data directory and server settings.


## Start over locally

Quit Desktop, rename the local home directory (normally `~/.ollupi`) to keep a backup, then reopen Ollupi and select **Start on this Mac**. The new local deployment has no previous conversations or models. The saved server list and browser sessions remain in the separate device directory. Quit the app before restoring the original folder.
