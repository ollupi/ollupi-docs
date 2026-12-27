# Renderer

The renderer retains loaded timelines on disconnect and refreshes stale pages on reconnect. It transfers draft tabs to a fresh UUID before submitting the first message. On close or timeout, `submit` retries once against the same backend with a matching contract. See [Lost replies](/journal/submission). The in-memory attachment cache has a 64 MiB budget.

The main process stores the sidebar index and loaded timelines in a dedicated SQLite database. The renderer restores the index before connecting. Opening a conversation reads local messages first and reconciles with the gateway. The server address and token determine the cache partition.

The renderer stores workspace and attachment media in IndexedDB with a 2 GiB disk budget and least-recently-used eviction. Desktop checks ETag or Last-Modified when available. Without a validator, it reuses same-size files for up to five minutes before downloading them on the next open. Refresh in the Files panel to fetch an updated copy sooner.

The renderer is the React 19 interface, running in a sandbox. It mirrors the engine's state locally and draws the mirror. Server state comes from the gateway into per-domain Zustand stores; pure logic lives in `@ollupi/core`, and components only read stores.

The draft screen chooses a workspace and environment before it creates a conversation. A repository workspace remains selected when the environment changes: `useCheckoutRoot` resolves that repository's checkout in the chosen environment. With no project selected, the draft uses the environment's scratch workspace. Only a fixed-folder workspace is tied to one environment and is left when another is chosen. A created conversation keeps its environment.

The renderer stores pending model choices by conversation or workspace draft. Changing workspaces clears the draft's approval override. The usage screen requests daily, workspace, provider and model totals for the same interval, from local midnight on the first date to midnight after the last date.

Opening the MCP or Tools tab fetches the tool catalog and MCP status. Restoring a conversation only loads its history and display metadata.

Panel UI state is owned by the conversation (or the draft), while workspace panels resolve their data by both `workspaceId` and `environmentId`. Repository checkouts in different environments therefore never share a file tree, Git state or terminal merely because they have the same workspace ID.

Streaming text uses one notification, `item/delta`. Its payload includes `type` (`agentMessage` or `reasoning`), an `offset` measured in UTF-16 code units, and `delta`. `appendDelta` inserts at the declared offset, so a replayed delta is idempotent; a later `item/changed` row replaces the provisional text with the stored full item. The former message- and reasoning-specific delta methods are no longer part of the current contract.

[Full guide in Chinese](/zh/desktop/renderer)

The renderer stores [scenery preferences](/app/appearance#scenery) locally in `domains/scenery.ts`. Drafts and conversations share the same `Backdrop`. Horizon draws illustrations in a Web Worker. Earth loads bundled images. With Default selected, the conversation skips the backdrop and retains the original message styling.
