# Files, terminal and task panels {#review-files-and-changes}

In a project conversation, choose **More** (…) → **Files** in the upper right to inspect the result alongside the instructions. Check the [workspace and environment](/app/workspaces) first. Each checkout can have different edits.

## Choose a panel

| Goal | Panel |
|---|---|
| Read a report, table or code | More → Files |
| Review a Git diff or run commands | More → Terminal, if available in this environment |
| Check progress | More → Tasks, or select View tasks on the latest plan in the conversation |
| Check the token budget | More → Context |
| Take over a web page | [Browser](/app/browser) |
| Follow up across projects | [Super Agent’s to-dos](/app/delegate) |

Drag the panel edge to resize it. Double-click to reset.

Open **Browser** directly from the header. In Super Agent, **Todos** is beside it. In a new project conversation, **More** includes Files and Terminal even before you send the first message. Once a conversation starts, the menu also includes **Tasks** and **Context**.

## Files

The Files panel is read-only and reads the selected environment's checkout through Ollupi.

- Click a folder to expand or collapse it. With the tree focused, use ↑ and ↓ to move, → to expand or enter a folder, and ← to collapse or move to its parent. **Collapse all folders** closes every branch.
- The preview shows the filename and size. Use the back arrow to focus that file in the list. Click a folder in the path to pick another file or double-click to return to the folder.
- Empty folders and files have distinct messages. If a read fails, choose **Reload**. Files refresh automatically on reconnect.
- Text is syntax-highlighted. Markdown renders by default and can show source; relative file links and images stay in the same checkout.
- CSV and TSV files can render as a table. Images are previewed and PDFs use the built-in viewer. Other binaries show their type and size, and large text previews are truncated.
- Complete images, PDFs and Markdown images are fetched through the authenticated HTTP `workspaceFile` route with the workspace and environment.
- Paths can be copied. A remote workspace is not assumed to exist in Finder on the Desktop Mac.

## Check edits

Refresh the Files panel to reread the current contents. In a Git repository, use these read-only commands in **Terminal**.

```sh
git status --short
git diff
git diff --cached
```

The first command lists changes. The next two show unstaged and staged differences. Inspect untracked files in **Files**. For a folder without Git history, compare against a copy you kept before the edit.

## Terminal

The terminal is your shell in the current checkout or scratch folder. Ollupi starts it through that environment's Sandbox provider and streams it to Desktop, so it may be running on another machine. It is not an agent tool and does not use the agent approval policy.

One terminal is shared by a workspace and environment. It keeps running on the server when the panel or window closes, and reattaching replays its output. Check the workspace and environment above the output before entering commands. The status at the bottom shows when Desktop is reconnecting. Choose **Reconnect** if the connection fails or **New shell** after a normal exit.

**Restart shell** asks for confirmation because ending the shared shell can interrupt commands started from other conversations. Archiving the workspace, removing its environment, or stopping the server that owns it ends it.

## Tasks and context {#tasks-context-and-todos}

**Tasks** shows this turn's plan, completed steps and update time. The plan identifies who owns each step before work is assigned. Once a subagent starts, select its step to open its conversation. **Reported** means the result arrived. **Accepted** means the main agent marked the step complete after review. When the turn ends, its record stays visible until the next turn starts.

If you sent additional instructions after the plan was last updated, the panel marks it **Plan before your latest message**. Delegated work without a matching step appears separately. Scroll up in the conversation to load earlier records when the history is partial.

**Context** shows the last conversation prompt’s share of the input budget and the tokens used, available and remaining. The mark on the bar shows the automatic compaction threshold. For example, at 82% of a 128k window with an 80% threshold, about 23k tokens remain. Ollupi summarizes earlier messages automatically when possible. **Window full** appears only at or above the window limit.

Expand **Prompt and call details** to see what went into the prompt, cache usage for the latest call and the call history. Select **Memory** to inspect the memories included in that request by scope.

To change this thread’s policy, see [approval settings](/app/permissions).

## Todos

**Todos** belongs to Super Agent. Select **Needs you** to filter for todos whose conversations are waiting for approval or an answer. The count is by todo. Use the arrow to open the conversation or **Show all** to return to the list.

Select the circle to mark a todo done. Hover or focus a row with Tab to drop or reassign it. Find a conversation by project or select **No conversation**. Changes are disabled while offline and the list refreshes on reconnect. In **Archive**, select a month to see completed and dropped items and their results. Select the circle to put an item back.

Open **Usage** in the sidebar to see tokens by day, workspace, API and model. Choose today, the last 7 or 30 days, this month, or a custom range including both dates.
