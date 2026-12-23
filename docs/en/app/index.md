---
title: Ollupi for Mac
description: Download Ollupi for macOS, connect a model, choose a workspace and manage conversations, schedules, permissions and local data.
image: /dusk.webp
---

<script setup>
import MacDownload from '../../.vitepress/theme/MacDownload.vue'
</script>

# Get started on Mac

For local work, you need an Apple silicon Mac running macOS 12 or later and a model provider. If you already have an Ollupi server, have its address and your user token ready.

<MacDownload />

## First launch

Open the DMG, drag Ollupi into Applications and launch it. If macOS blocks the app, see [installation and updates](/app/install).

- **Start on this Mac.** Ollupi starts its local services for you. [Connect local Qwen4](/app/models#qwen4) with no per-token fees or [use a cloud model](/app/models#cloud) with your API key.
- **Connect to server.** [Enter your server address and token](/app/connection#remote). Choose an existing model and workspace to continue a conversation from that server.

## Work with your files

To discuss a copy, drag an attachment into the [conversation](/app/sessions). To edit the originals, [add a folder or repository](/app/workspaces) in the sidebar and confirm the workspace and environment.

To review writes before they happen, choose the strict [approval policy](/app/permissions) and check existing exceptions. Inspect the actual diff in [Changes](/app/panels) after the action finishes.

## Follow up

- **Get a weekly update.** Set up a [scheduled message](/app/automation) in the original conversation. If the update is late, [check what is waiting](/app/troubleshooting).
- **Coordinate several projects.** Ask [Super Agent](/app/delegate) to assign the work, then check each project for results.
- **Continue on iPhone.** Check [which files and services stay available](/intro/overview), then [connect your phone to the same server](/iphone/connect).

[Keyboard shortcuts](/reference/features) · [Backups](/app/config) · [Report a Mac issue](https://github.com/ollupi/ollupi-desktop/issues)
