# Start, continue and organize conversations

Press **⌘K** to find a previous conversation by title or message. For a separate goal, press **⌘N** and check the [workspace and environment](/app/workspaces) below the composer.

**Start from a suggestion.** Below the message box, choose **Extract key points and next steps** to attach a file, or **Review recent file changes** in a project workspace. Review the draft before sending it. Suggestions disappear when you type or attach a file.

**Offline reading**. Desktop saves the conversation list and loaded messages locally. After restarting with the same server and profile, open a cached conversation from the sidebar. Messages refresh on reconnect. Search and history you have yet to load require a connection.

Desktop caches workspace images when displayed and downloads videos in replies when you press play. The media cache holds up to 2 GiB and clears the least recently used files first. The browser handles external links. Save a separate copy of files you need to keep.

Search for “cache” in Settings. Under **General → Local cache**, choose **Manage** to compare the space used by **Messages** and **Media**. Choose **Clear** beside one category or **Clear all caches**. Confirm to remove the selected offline copies for this profile and server on this Mac. If the sizes could not be read, choose **Try again**. Drafts, sign-in details and server records stay intact. Opening conversations again can rebuild the cache.

## Attach a copy or open a folder

| Goal | Action |
|---|---|
| Discuss a screenshot or text | Paste, drag or choose a file. Each message accepts up to ten images or UTF-8 text files. Images require a compatible model |
| Edit the original and work on it again | Select its workspace. Follow a file link in a reply to open the [Files panel](/app/panels) |
| Coordinate several projects | Delegate with [Super Agent](/app/delegate) |

Check the name, extension and size above your message before sending. Hover to see the full filename. The × removes just that attachment. With three or more files, the paperclip shows the total count.

Attachments upload to the connected Ollupi server and stay with the conversation. Uploading a copy does not grant access to the enclosing folder. Workspace files live in the selected environment, which may be remote.

Desktop keeps separate drafts for each server, profile and workspace. Switching servers or profiles clears the search box. The selected workspace controls approvals and existing drafts retain their model. Reattach files after reloading the window.

## After sending

- **Inspect a tool call.** Expand the process and select a call. Standard error and standard output appear separately. Copy each stream, the working directory or the command independently. External tools show the result or error first. Expand **Arguments** to check the input.
- **Check the current step.** When you send a message, Ollupi jumps from the composer into the conversation to play with a ball. The icon on the ball shows what’s happening. A terminal symbol indicates a command. Running Python directly brings up a blue and yellow icon. The current step appears beside Ollupi. Hover or press Tab to read the full description. Click or press Enter to see the plan, reasoning and tool calls. Approvals and questions appear automatically. With Reduce Motion on, the wolf and ball stay still and the icon keeps updating.
- **Review files.** The list below the reply shows files written during the turn. Select a row with an arrow to open the file. If there are more than three files, expand the list to see the rest.
- **Correct a request.** Press Enter to steer the current turn. Press ⌥Enter to queue a message for the next turn.
- **Approval or Question.** Click the reminder above the composer to review an action or answer a question. A collapsed workspace shows the total waiting.
- **Pulsing dot.** Work continues. Reduce Motion replaces the pulse with a ring. A small solid dot marks an unread reply.
- **Red exclamation mark.** Open the conversation to see why it failed. Clicking the square stop button leaves completed changes in place without a failure badge.
- **Continue task.** If the latest turn failed, stopped or reached its model or tool call limit, select **Continue task**. This starts a new turn in the same conversation and asks Ollupi to check progress before continuing. To resend the original messages and attachments after a failure, select **Try again**.

## Find, archive or delete a conversation

Press **⌘K** to search conversation titles, messages, scheduled tasks and memories. Separate words with spaces. Every word must match. Choose a workspace at the top right and select a result type. Counts show the results returned, up to 20 per type.

Press **↓** in the search field to reach the first result. Use **↑** and **↓** to move and **Enter** to open the selection. Messages open at the matching passage. Tasks and memories open at their list entries. Press **Esc** in the search field to clear it. Search resumes automatically after a reconnect.

Double-click a sidebar conversation or click the title in the header to rename it.

Archiving prevents new messages and skips scheduled sends until you restore the conversation. Deleting removes attachments, child conversations and schedules while keeping project files.

[All shortcuts](/reference/features) · [Approval settings](/app/permissions)
