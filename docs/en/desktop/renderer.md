# Renderer

The renderer retains loaded timelines on disconnect and refreshes stale pages on reconnect. It transfers draft tabs to a fresh UUID before submitting the first message. On close or timeout, `submit` retries once against the same backend with a matching contract. See [Lost replies](/journal/submission). The attachment cache has a 64 MiB budget.

The renderer is the React 19 interface, running in a sandbox. It mirrors the engine's state locally and draws the mirror. Server state comes from the gateway into per-domain Zustand stores; pure logic lives in `@ollupi/core`, and components only read stores.

The draft screen chooses a workspace and environment before it creates a conversation. A repository workspace remains selected when the environment changes: `useCheckoutRoot` resolves that repository's checkout in the chosen environment. With no project selected, the draft uses the environment's scratch workspace. Only a fixed-folder workspace is tied to one environment and is left when another is chosen. A created conversation keeps its environment.

## Navigation and settings

After the first sync, `DesktopShell` mounts the sidebar and the active screen. Folding the sidebar keeps its list mounted. **Needs attention** filters `useThreads` for `waitingOnApproval` and `waitingOnUserInput`. A single pending conversation opens directly through `openThread`. For multiple conversations, a `Picker` shows the workspace and reason.

`ModelPicker` and `ApprovalPicker` open menus next to their composer controls. The model menu groups options by provider, offers filtering above eight models and links to model management. When leaving a conversation for a management screen, `go()` saves the screen and choices in `previous`. An explicit `returnToConversation()` restores them.

Models, Usage, Capabilities, Memory, Schedule and Settings are independent screens. `SettingsScreen` lists nine sections from `settingsTabs`. Focus retains the `dusk` identifier for saved preferences and the Dock icon. `domains/appearance.ts` applies the theme through `data-theme`.

`UsageScreen` runs four parallel `usage/query` requests over the same 7 or 30 local days, grouped by `day`, `workspace`, `provider` and `model`. Input already includes cache reads and writes. The daily breakdown shows up to seven days per page on a shared scale.

Opening the MCP or Tools tab fetches the tool catalog and MCP status. Restoring a conversation only loads its history and display metadata.

Panel UI state is owned by the conversation (or the draft), while workspace panels resolve their data by both `workspaceId` and `environmentId`. Repository checkouts in different environments therefore never share a file tree, Git state or terminal merely because they have the same workspace ID.

## Timeline and approvals

`TurnSection` places completed answers and resulting files before the collapsed process. Turns with a follow-up message retain their original order. `scheduledRuns` folds consecutive, identical scheduled turns for display only. It checks the instruction, model, complete read results and reply. Requests, errors, attachments or new artifacts break the group. A search hit can expand the original turn.

`ApprovalDiff` shows the frozen request’s `change.diff` with the first 12 lines visible initially. Opening the current file for context keeps that diff intact. `ApprovalCard` requires separate confirmation to allow a full-access command once or save a full-access rule. Disconnected clients cannot submit an approval decision.

Streaming text uses `item/delta` for an `agentMessage` or `reasoning` item. The UTF-16 `offset` lets `appendDelta` replay deltas without duplicating text. A later `item/changed` row replaces the provisional text with the stored item.

[Full guide in Chinese](/zh/desktop/renderer)
