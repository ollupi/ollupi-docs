# Renderer and state {#renderer}

The renderer is the React 19 interface, running in a sandbox. It mirrors the engine's state locally and draws the mirror. Server state comes from the gateway into per-domain Zustand stores; pure logic lives in `@ollupi/core`, and components only read stores.

## Screens and routing

The draft screen chooses a workspace and environment before it creates a conversation. A repository workspace remains selected when the environment changes: `useCheckoutRoot` resolves that repository's checkout in the chosen environment. With no project selected, the draft uses the environment's scratch workspace. Only a fixed-folder workspace is tied to one environment and is left when another is chosen. A created conversation keeps its environment.

## State and connections

The main process stores the sidebar index and loaded timelines in a dedicated SQLite database. The renderer restores the index before connecting. Opening a conversation reads local messages first and reconciles with the gateway. The server address and token determine the cache partition.

The renderer stores workspace and attachment media in IndexedDB with a 2 GiB disk budget and least-recently-used eviction. Desktop checks ETag or Last-Modified when available. Without a validator, it reuses same-size files for up to five minutes before downloading them on the next open. Refresh in the Files panel to fetch an updated copy sooner.

Panel UI state is owned by the conversation (or the draft), while workspace panels resolve their data by both `workspaceId` and `environmentId`. Repository checkouts in different environments therefore never share a file tree, Git state or terminal merely because they have the same workspace ID.

## Protocol types

The gateway contract defines notifications and requests. Domain stores apply updates and components subscribe to the slices they display. See [timeline and message rendering](/desktop/timeline) for streaming, pagination, approvals and scrolling.

## Search

Selecting a message result opens its conversation and loads earlier pages until the target item can receive focus.

## Capabilities

Opening the MCP or Tools tab fetches the tool catalog and MCP status. Restoring a conversation only loads its history and display metadata.

## Settings and usage

The renderer stores pending model choices by conversation or workspace draft. Changing workspaces clears the draft's approval override. The usage screen requests daily, workspace, provider and model totals for the same interval, from local midnight on the first date to midnight after the last date.

## Language and local storage

The [interface language](/app/appearance#language) is a device preference. Switching it changes the interface and keeps the original messages.

The renderer stores [scenery preferences](/app/appearance#scenery) locally in `domains/scenery.ts`. Drafts and conversations share the same `Backdrop`. Horizon draws illustrations in a Web Worker. Earth loads bundled images. With Default selected, the conversation skips the backdrop and retains the original message styling.

## Source locations

Look in `domains/conversation.ts` for message submission, `domains/attachments.ts` for the attachment cache and `domains/scenery.ts` for backdrop preferences. Shared timeline logic lives in `@ollupi/core`.
