# Start or continue a conversation

Press **⌘N** to start a conversation or **⌘K** to find an earlier message. Check the [workspace and environment](/app/workspaces) before sending so Ollupi works on the right files.

## Reading conversation status

The sidebar and Super Agent’s todo panel use the same indicators. Open a conversation marked **Waiting** to approve an action or answer a question. A pulsing dot means work is in progress. With Reduce Motion on, a ring around the dot replaces the pulse. A small solid dot marks an unread reply.

Answer or approve directly in the open conversation. If you scroll past a question, click the reminder above the message box to return to it. Other conversations show **Waiting** in the sidebar. Collapsing a workspace shows the total waiting there.

A red exclamation mark means the latest turn failed. Open the conversation to see why. Stopping a turn yourself leaves no error marker. When none of these indicators apply, the sidebar shows the last update time.

## Conversations

The sidebar groups conversations by repository workspace or environment scratch workspace.

- Click **New conversation** (⌘N) and describe what you need. Or click **Choose a file** to attach a file and get an editable draft. Review it before sending.
- To work in a particular folder, click + beside its workspace or use **Default workspace** below the message box to select or add a workspace. If you have multiple environments, you can choose one. For work across workspaces, open [Super Agent](/app/delegate).
- Look for the GitHub owner or **Local** beside the workspace name. Click a suggestion on the empty page to fill the message box. You can edit the text before sending it.
- Each workspace keeps its own draft and attachments. Switching workspaces restores the destination's approval policy. A fresh draft keeps your current model selection. An existing draft keeps its own choice. Reattach files after a window reload.
- Operators can choose **Add provider** at the top right of **Models** or click **Add model** beside a provider. After checking usage or settings, click the back arrow or press Esc to return to the conversation with your pending model choice.
- Open **Usage** and choose a date range to see the token total, its composition and daily usage. Switch between **By workspace**, **By model** and **By API** below for call counts and token usage.
- In **Settings**, choose a category on the left or use the menu at the top in a narrow window.
- Rename it from the sidebar or title bar.
- An archived conversation accepts no new messages and its scheduled tasks are skipped until it is restored.
- Deleting it also deletes its attachments, reporting-subagent conversations and scheduled tasks, but not files in its checkout.
- A started conversation can be exported as Markdown or full JSON.

While the agent is working, Enter interrupts it with the new message, ⌥Enter queues a message for the next turn, and the square button stops the current turn.

## Attachments and workspace files

You can paste, drop or select images and UTF-8 text files, up to ten per message. Desktop first sends each file to the active Ollupi server through the authenticated HTTP `POST /uploads` endpoint, then sends the one-use upload ID in the message. This works when Desktop and Ollupi are on different machines; a message with images is rejected if the selected model cannot accept them.

Sent attachments are read back through the authenticated attachment route. Workspace files remain in the selected environment: directory and text metadata use gateway RPC, while complete images, PDFs and Markdown images use the authenticated `workspaceFile` HTTP route with both the workspace and environment. A file link in an agent reply opens the **Files** panel; a remote workspace file is not assumed to have a local default application.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| ⌘N | Start a conversation |
| ⌘K | Search conversations, memories and schedules |
| Shift+Enter | Insert a new line |
| Enter | Send a message or steer the current turn |
| ⌥Enter | Queue a message for the next turn |
| ⌘Q | Quit Desktop and stop its managed local services |

[Where work runs](/intro/overview) · [Approvals](/app/permissions)
