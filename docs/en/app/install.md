<script setup>
import MacDownload from '../../.vitepress/theme/MacDownload.vue'
</script>

# Install Ollupi on Mac

Requires an Apple silicon Mac running macOS 12 or later.

<MacDownload />

## Install and open

1. Open the downloaded DMG and drag **Ollupi** to **Applications**.
2. Open Ollupi from **Applications**. This build is not notarized by Apple. If macOS blocks it, verify the source before choosing **Open Anyway** under **System Settings → Privacy & Security**.
3. On the welcome screen, choose how you want to connect.

## First launch

- **No server yet?** Select “Start on this Mac” and [connect a model](/app/models).
- **Already have an address and token?** Select “Choose a server” and [sign in](/app/connection#remote) to use the models already configured there.

Once you see the conversation list, you can start chatting. To work in a particular folder, [choose a workspace](/app/workspaces) first.

To revisit the welcome screen, choose **Preview** under **Settings → General → Welcome guide**. The preview won’t start a local service or switch servers. Press Esc to return to Settings.

## Updates {#updates}

Launch Ollupi from Applications. When the sidebar shows a new version, open **What’s new** and choose **Download update**. **Later** hides the sidebar prompt for that version. You can still update under **Settings → General**.

The progress bar shows the amount downloaded, total size and percentage. Once the update is ready, choose **Restart now** or let it install when you next quit Ollupi. Closing the window leaves the app running.

If Ollupi asks you to move the app, expand **Current location** to check the path. Quit Ollupi, move it to Applications and reopen it there. For other failures, expand **Error details**.

[All releases](https://github.com/ollupi/ollupi-desktop/releases) · [Data and backups](/app/config)
