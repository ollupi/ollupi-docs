# How memory reaches the next answer

Check four things when a remembered fact is missing. Was learning enabled? Was the turn processed? Is the note visible here? Did this request include it?

## Settings and scope

Turning off `memory` disables learning and recall while preserving stored notes. With memory on and `learn` off, existing notes remain available. Learning also requires a usable catalog model in `learnModel`. Skipped work is not automatically replayed. The desktop **Profile** tab maps to the `global` scope. Extraction and review reserve it for durable personal facts and cross-workspace preferences stated by the user. The parser requires a direct user message in the current evidence for each global add, update or retirement proposed during extraction. The model judges whether the content describes the user and excludes quotes, one-off requests and project exceptions.

The separate `profile: true` flag reserves space for unconditional preferences supported by at least two distinct user messages. Conditional preferences and personal facts in Profile are retrieved by relevance.

Workspace notes cover project facts, decisions, procedures and local preferences. They follow a project across checkouts. Each environment has a distinct scratch scope.

## Evidence and review

`extract.Extractor` enqueues ended turns by profile, up to 256 at a time, including archived conversations. The cursor records enqueue progress. Jobs reference evidence and carry retry and slice progress. The extraction budget is the smaller of model input and 24,000 tokens and must reach 8,192. About two thirds are available for the first evidence slice.

A normal pass proposes notes from evidence, then reviews candidates against sources and related notes. An audit can go directly to review. Foreground model work takes priority. Busy interruptions retry after about two seconds without counting as failures. Changes and queue progress commit together.

## User edits

Manual edits are protected. The commit checks update times again. Forgetting clears text and retains sources to block recreation from the same evidence. Review sensitive details before moving a note to Profile.

## Recall

New user input and checkpoints trigger ranking against the latest request. Identical selections reuse the previous snapshot. Inspect `memoryContext` to see what the model received. Budget is 2% of input, bounded to 256–3,200 tokens. Profile preferences get at most 400 tokens and one fifth of that budget. A matching workspace topic shadows its global counterpart. Use `memory_search` for additional active notes.

## Retries

Poll [memory/status](https://github.com/ollupi/ollupi/blob/v0.35.49/gateway/protocol.go) for `pendingTurns` and `active`. Inspect `lastFailure`, `attempts` and `nextAttempt` for the earliest retry. Backoff doubles from one minute to one hour. The tenth failure increments `skipped` and sets `lastSkip`. Other ready jobs can proceed. See `memory/state.go`, `memory/recall.go`, `extract/extract.go` and `run/model.go`.


## Review existing notes

The `memory/review` gateway method requests a review. `memory/status` exposes `pendingReviews` and `reviewRetired`. Users can [restore and protect useful notes](/app/memory).

## Memory service and agent boundary

On new input or after compaction, the runner calls `memory.Recaller` with the user, workspace, query and token budget. It saves the returned text and references when they change. Prompt assembly uses the latest snapshot. The `memory_search` tool calls `memory.Searcher` on demand. Both paths are limited to the user's global notes and current workspace. Only app search can span the user's workspaces.

`memory/local` assembles the in-process service. The memory module owns index configuration, background maintenance, ranking and fallback. Changing retrieval implementations leaves the agent loop unchanged.

## Local vector retrieval

Configure a trusted local embedding service in `memory-embedding.json` in the engine home directory, then restart the engine. The background worker indexes active notes for identities with memory enabled. Editing, moving, retiring or forgetting a note invalidates its vector in the same transaction. Change the model identifier when switching weights. Only HTTP loopback IP endpoints are accepted. The service receives note and query text.

Automatic recall, `memory_search` and the memory results in app search combine lexical and cosine rankings with reciprocal rank fusion (RRF). Similarity alone cannot establish whether a note applies. If no endpoint is configured, the service is unavailable or the query embedding request exceeds 350 milliseconds, retrieval falls back to keywords.
