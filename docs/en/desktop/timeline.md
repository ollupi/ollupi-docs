# Timeline and message rendering

Follow a gateway notification from the [renderer](/desktop/renderer) through event merging, pagination and display.

## Timeline

`Timeline` holds the thread, turns, items and `hasMore`. Updates preserve references to unchanged objects so components can reuse their previous renders.

The renderer retains loaded timelines on disconnect and refreshes stale pages on reconnect. It transfers draft tabs to a fresh UUID before submitting the first message. On close or timeout, `submit` retries once against the same backend with a matching contract. See [Lost replies](/journal/submission). The in-memory attachment cache has a 64 MiB budget.

### Event merging

`applyEvent` accepts changes with a newer sequence. A full `item/changed` row replaces its predecessor by ID, subject to its update time. Items are ordered by sequence. A thread change with no row removes the deleted thread.

Streaming text uses one notification, `item/delta`. Its payload includes `type` (`agentMessage` or `reasoning`), an `offset` measured in UTF-16 code units, and `delta`. `appendDelta` inserts at the declared offset, so a replayed delta is idempotent; a later `item/changed` row replaces the provisional text with the stored full item. The former message- and reasoning-specific delta methods are no longer part of the current contract.

### Pagination

`thread/resume` returns up to 100 items per page with a gateway response limit around 4 MB. Check `hasMore`. Use `thread/read` with `beforeSeq` and deduplicate earlier pages in `prependPage`. On reconnect, `refreshFromPage` replaces the active tail and keeps older loaded rows. `openThreadAt` reads back to a target item.

### From timeline to screen

`groupByTurn` assigns items to turns. `groupReads` combines adjacent file reads, globs and searches, keeping calls that need approval separate. `ItemView` selects a view by type. Commands and edits display the frozen `preparedExecution`. `TurnOutcome` shows failure, interruption or the completed model, duration and usage.

`turnStatus` reads the active turn. The wolf jumps to the process row, where the ball icon and the adjacent step description change as tools run. The process stays collapsed until opened. Approvals and questions appear outside the collapsed steps. The wolf returns to the composer when the turn ends or needs an approval or answer. When tools run in parallel, the most recent call still running determines the icon. Commands use the basename of `preparedExecution.program`. The ball shares the wolf’s projection and contour renderer. Its icon stays upright as the surface rotates.

### Approvals and questions

The requests store indexes pending responses by item ID. A changed item clears the request when it stops waiting. Child requests appear under the parent call. Full access requires explicit confirmation. Enter cannot approve it and temporary conversation approval is unavailable. Suggested permanent rules apply to the escalation layer.

### Sending

During a turn, Enter sends `turn/steer` and Option+Enter queues `turn/start`. A race with turn completion falls back to starting a turn. During IME composition Enter does not send. Shift+Enter inserts a newline. A draft transfers tabs before `thread/start` sends the first message and approval policy.

## Scrolling

The timeline uses pagination and memoized rows. Within 80 pixels of the bottom, `useStickToBottom` follows streamed text and late image loads. Scrolling up reveals the return-to-latest control.

## Markdown

Streamdown handles incomplete blocks while output streams. Shiki uses the JavaScript engine and both color themes. Footnote navigation stays within the message.

### Mermaid

Supported diagrams render with `beautiful-mermaid`. Other diagrams use Mermaid in strict mode. Incomplete diagrams show their source. Zoom ranges from 50% to 400% with pointer-relative scrolling and a reset to natural size.

### Workspace links

`workspacePath` resolves relative paths and absolute paths under the checkout, stripping line numbers. History rendering does not fetch files. Clicking a link asks the file panel to load the file in its environment.
