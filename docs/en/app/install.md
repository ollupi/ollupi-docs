<script setup>
import MacDownload from '../../.vitepress/theme/MacDownload.vue'
</script>

# Install Ollupi on Mac

Requires an Apple silicon Mac running macOS 12 or later.

<MacDownload />

## Install and open

1. Open the downloaded DMG and drag **Ollupi** to **Applications**.
2. Open Ollupi from **Applications**. This build is not notarized by Apple. If macOS blocks it, verify the source before choosing **Open Anyway** under **System Settings → Privacy & Security**.
3. Select **Start on this Mac**. Ollupi starts the local services automatically. Already have a server? [Connect to it](/operate/server).

## Start a conversation

Open **Models → Add provider**, enter your provider’s API key, select a model and save. [See model settings](/app/models).

Open **New conversation** and describe what you need. To work with files on your Mac, choose **Add workspace → Local folder** and select your [working directory](/app/workspaces).

## Updates

Launch Ollupi from Applications and check **Settings → General**. When the sidebar offers a stable update, download it and restart to install. [All releases](https://github.com/0xfakeSpike/ollupi-desktop/releases) · [Data and backups](/app/config)
