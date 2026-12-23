# Side panels

`PanelButtons` presents Files for a workspace and Todos for Super Agent. Other available panels and exports are in **More conversation tools**. Conversation permissions open from the approval policy menu in the composer. One panel is visible at a time.

## Ownership and checkout identity

`navigation.panels` stores the open panel and file per conversation ID; the draft uses `DRAFT_BROWSER`. A file selection includes `workspaceId`, relative `path` and optional `environmentId`. This UI state is in memory, while widths are stored locally per panel.

Workspace resources are not keyed by `workspaceId` alone. `WorkspacePanel` constructs a React key from both workspace and environment, and every Files, Git and Terminal request carries the selected `environmentId`. The same repository in two environments therefore has separate checkouts, Git state and terminals. A draft with no project uses the chosen environment's scratch workspace, so its workspace panels are still available.

Browser tabs follow the conversation but belong to the Desktop device rather than the Sandbox. The draft's panel and browser tabs are handed to the new conversation after its first message. Archiving or deleting a conversation forgets its panel and browser tabs.

## Files

`panelsOnEntry` closes Files, Environment and Terminal when returning to a conversation. The selected file stays in memory. A directory tree opens on the right. Only a selected file matching both workspace and environment enables `review` in `FilesPanel`. That puts the preview on the left and the same conversation on the right. The `data-file-review` attribute folds the sidebar temporarily. The user can reopen it during review.

Most panels reserve 520 px for the conversation and overlay it when the screen container is narrower than 768 px. File previews reserve 320 px for the conversation. The divider moves to the right edge of the preview. `ollupi.panelWidths` stores `review` and `files` widths separately. Double-clicking resets a width, and arrow keys adjust it in 24 px steps.

`domains/files.ts` calls `workspace/listFiles` and `workspace/readFile` with both the workspace and environment. The engine canonicalizes each relative path in that Sandbox and rejects paths that leave the checkout, including symlinks.

Folders are listed lazily with `.git` and `.DS_Store` hidden. Text previews contain at most 256 KiB. Images and PDFs up to 50 MiB are identified by RPC, then read in full through the authenticated HTTP `workspaceFile` route with the environment query. Markdown images use the same route; CSV and TSV files can render as tables. A file link opens this panel and never assumes that a remote file has a local default application.

## Environment

The Environment panel stays on the right when inspecting a Git diff. It identifies the environment provider, resolved checkout and branch or detached commit. The gateway reads actual changes in that checkout and handles diff, stage, unstage, discard and commit.

Ollupi runs Git through the selected Sandbox provider, not in the Electron main process. It requests full access when that provider supports escalation so the environment host's Git identity, signing setup and hooks apply. Paths must remain relative to the workspace and are passed as literal pathspecs. Diffs are capped at 512 KiB. Discarding a new file uses the environment provider's Trash capability.

## Terminal

The terminal is owned by the Ollupi deployment. `terminal/open` identifies a workspace and environment; the server reuses one shell per `(user, workspace, environment)` or asks that environment's `Box.Terminal` to start a login shell in the resolved checkout or scratch root.

The renderer attaches through the authenticated `/terminals/{terminal}` WebSocket. Ollupi sends up to 256 KiB of retained output first, then streams output, input and resize events. Closing a panel or Desktop window only detaches; reconnecting replays server scrollback. The shell ends when it exits, the workspace is archived, the environment is deleted, or the deployment stops. The terminal is the person's and does not use agent approval rules.

## Other panels

Tasks derives the latest completed `update_plan` call from the timeline. Context summarizes recorded model-call and compaction statistics. Todos is available in the Super Agent hub. Conversation Permissions edits the most specific policy and rule layer; reporting-subagent conversations remain read-only and do not have this panel.

The Browser implementation is documented separately in [Built-in browser](/desktop/browser).
