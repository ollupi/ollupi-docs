# Read the project before routing work

December 13, 2026 · Super Agent and workspaces

“Update the installation instructions.” Even Ollupi’s three repositories make this ambiguous. Desktop ships the package, the engine defines startup options and this site hosts the first-run instructions. A perfectly accurate change can land where readers never see it.

## Let a project describe its role

On December 4, Desktop began [opening new tasks in Super Agent](https://github.com/ollupi/ollupi-desktop/commit/f49b441bd5a3d2acc1dcbc7fc506ca20083c77e8). Saving a choice for the user gave the system responsibility for making it well.

Periodic summaries of every repository would need invalidation and could miss a fresh local edit. Instead, Super Agent lists workspaces and can [read the root README of a candidate on demand](https://github.com/ollupi/ollupi/commit/e9ecbfdaeb82ca22d6b5b62ee57dd741e80c50fb). The next read sees edits immediately. Desktop [shows that read](https://github.com/ollupi/ollupi-desktop/commit/cc41ae854c2a5fb282ef13057ff73b2371d7bf7d) so the user can inspect the selection process.

A missing file returns empty content. Names, directories and conversations offer other clues. The cost is another read and sometimes a clarification. README text supplies context and cannot grant permissions.

## What counts as a handoff?

Imagine creating a target conversation but rejecting the first message. Marking a to-do as handed off would leave someone waiting for work that can never start.

Creating the conversation, linking the to-do and submitting the message therefore succeed or fail together. Delivery alone does not establish completion. Approvals happen in the receiving conversation. [Try a handoff](/app/delegate)

## Verify the boundary

The [hub tests](https://github.com/ollupi/ollupi/blob/v0.35.39/tool/builtin/hub/hub_test.go) read a missing file, create lowercase `readme.md` and change it. Expect empty content, `first`, then `updated`. A blank handoff leaves zero target conversations and an open to-do. A valid submission produces exactly one linked conversation. These checks exercise delivery mechanics. Routing accuracy still needs evaluation on real tasks.

Run in the engine checkout at `v0.35.39`.

```sh
go test -tags sqlite_fts5 ./tool/builtin/hub -count=1 -run '^(TestWorkspaceReadme|TestAHandOffStartsLinksAndSendsTogetherOrNotAtAll|TestTheHubHandsOutWorkAndFollowsIt)$' -v
```

[Back to the timeline](/journal/)
