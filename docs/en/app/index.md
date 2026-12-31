---
title: Install and start Ollupi on Mac
description: Download Ollupi for macOS, connect a model, choose a workspace and manage conversations, schedules, permissions and local data.
image: /dusk.webp
---

<script setup>
import MacDownload from '../../.vitepress/theme/MacDownload.vue'
</script>

# Install and start Ollupi on Mac {#get-started-on-mac}

For local work, you need an Apple silicon Mac running macOS 12 or later and a model provider. If you already have an Ollupi server, have its address and your user token ready.

<MacDownload />

<span id="install-ollupi-on-mac"></span><span id="install-and-open"></span>

## Install and open {#install}

1. Open the downloaded DMG and drag **Ollupi** to **Applications**.
2. Open Ollupi from **Applications**. This build is not notarized by Apple. If macOS blocks it, verify the source before choosing **Open Anyway** under **System Settings → Privacy & Security**.
3. On the welcome screen, choose how you want to connect.

## First launch

- **Start on this Mac.** Ollupi starts its local services for you. [Connect local Qwen4](/app/models#qwen4) with no per-token fees or [use a cloud model](/app/models#cloud) with your API key.
- **Choose a server.** [Enter your server address and token](/app/connection#remote). Choose an existing model and workspace to continue a conversation from that server.

To revisit the welcome screen, choose **Preview** under **Settings → General → Welcome guide**. The preview won’t start a local service or switch servers. Press Esc to return to Settings.

## Try a conversation

Press **⌘N** to [start a conversation](/app/sessions). Send “Make a checklist from this note. Check the quote by Friday and contact the supplier on Monday.” After you get two items back, press **⌘K**, search for “quote” and reopen the conversation to ask a follow-up.

If you receive no reply, check your [server connection](/app/connection) and [available models](/app/models).

## Work with your files

To discuss a copy, drag an attachment into the [conversation](/app/sessions). To edit the originals, [add a folder or repository](/app/workspaces) in the sidebar and confirm the workspace and environment.

To review writes before they happen, choose the strict [approval policy](/app/permissions) and check existing exceptions. Inspect the actual diff in [Changes](/app/panels) after the action finishes.

## Follow up

- **Get a weekly update.** Set up a [scheduled message](/app/automation) in the original conversation. If the update is late, [check what is waiting](/app/troubleshooting).
- **Coordinate several projects.** Ask [Super Agent](/app/delegate) to assign the work, then check each project for results.
- **Continue on iPhone.** Check [which files and services stay available](/integrate/#dependencies), then [connect your phone to the same server](/iphone/connect).

[Keyboard shortcuts](/reference/features) · [Backups](/app/config) · [Report a Mac issue](https://github.com/ollupi/ollupi-desktop/issues)


## Updates {#updates}

Launch Ollupi from Applications. When the sidebar shows a new version, open **What’s new** and choose **Download update**. **Later** hides the sidebar prompt for that version. You can still update under **Settings → General**.

The progress bar shows the amount downloaded, total size and percentage. Once the update is ready, choose **Restart now** or let it install when you next quit Ollupi. Closing the window leaves the app running.

If Ollupi asks you to move the app, expand **Current location** to check the path. Quit Ollupi, move it to Applications and reopen it there. For other failures, expand **Error details**.

[All releases](https://github.com/ollupi/ollupi-desktop/releases) · [Data and backups](/app/config)
