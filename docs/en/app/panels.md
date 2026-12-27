# Review files and changes

In a project conversation, choose **More** (…) → **Files** in the upper right to inspect the result alongside the instructions. Check the [workspace and environment](/app/workspaces) first. Each checkout can have different edits.

## Choose a panel

| Goal | Panel |
|---|---|
| Read a report, table or code | More → Files |
| Review a Git diff or run commands | More → Terminal, if available in this environment |
| Check progress | Expand the steps in the conversation to see the plan |
| Check the token budget | More → Context |
| Take over a web page | [Browser](/app/browser) |
| Follow up across projects | [Super Agent’s to-dos](/app/delegate) |

Drag the panel edge to resize it. Double-click to reset.

Open **Browser** directly from the header. In Super Agent, **Todos** is beside it. In a new project conversation, **More** includes Files and Terminal even before you send the first message. Once a conversation starts, the menu also includes **Context**, **Export as Markdown** and **Export all as JSON**.

## Files

The Files panel is read-only and reads the selected environment's checkout through Ollupi.

- Folders expand in a tree and files open in place.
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

One terminal is shared by a workspace and environment. It keeps running on the server when the panel or window closes, and reattaching replays its output. Restart ends that shell and starts a new one. Archiving the workspace, removing its environment, or stopping the server that owns it ends it.

## Tasks, context and todos

**Tasks** shows this turn's plan, completed steps and update time. The plan identifies who owns each step before work is assigned. Once a subagent starts, select its step to open its conversation. **Reported** means the result arrived. **Accepted** means the main agent marked the step complete after review. When the turn ends, its record stays visible until the next turn starts.

**Context** shows current prompt usage and compaction history. **Todos** belongs to the hub and tracks work assigned to project conversations.

Open **Usage** in the sidebar to see tokens by day, workspace, API and model. Choose today, the last 7 or 30 days, this month, or a custom range including both dates.
