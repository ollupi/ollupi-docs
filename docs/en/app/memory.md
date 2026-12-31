# Manage memory and review saved notes

- **Profile** holds lasting preferences and personal facts you share about yourself, such as “I prefer the conclusion first.” Conversations across workspaces under the same identity can use these notes when relevant. Notes previously saved under **All conversations** remain here.
- **Workspace** memories cover project decisions, facts, procedures and local preferences, such as “Write release notes in English for this repository.”

The learning model treats “Use English this time” as a temporary request and is instructed to avoid inferring personal details from pasted material.

A conversation shown as **Default workspace** uses the selected environment's scratch-memory scope; there is no single cross-environment “general” scope. Repository memories are shared across that project's environment checkouts.

Open **Memory** and select a scope. Search applies within that scope. Clear the search to see the full list again. The first count covers this scope or your search results. The next count covers all active memories across scopes. Profile entries show their original workspace below the text. Choose **Move to Profile** to make a workspace note available across workspaces. You can move it back later. Manual edits and forgotten entries are protected from being silently recreated by later extraction.

Open **Memory settings** at the top right of any scope to control memory, learning and the extraction model for this profile. With no extraction model selected, existing memories can still be used but new ones are not learned. The status view shows active memories, pending turns, failures and the next retry.

## Clean up duplicate or outdated notes

Choose **Memory → Review all memories**. The learning model checks each scope separately. If the review stalls, check the learning model and the failure details.

If the review retired a useful note, open its original scope, expand the retired memories and choose **Restore and protect**. Manually forgotten notes follow a separate path.

Put dates, recipients and restrictions directly in your message or [scheduled task](/app/automation).
