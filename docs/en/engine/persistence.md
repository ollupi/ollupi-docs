# Persistence and recovery

A tool starts writing to an external system and the process exits before receiving a reply. Ollupi can establish that the call started. The operator still needs to check whether the external write succeeded before retrying.

## Four tables hold conversation state

Starting with v0.35.49, execution reads open turns and the previous turn header. History pages load items and fetch response details by turn.

| Table | Durable data | Write point |
|---|---|---|
| `threads` | Ownership, head sequence, waiting state and runnable time | Thread change or sequence advance |
| `turns` | Turn order, model, outcome and cumulative usage | Queue, usage change or completion |
| `items` | Messages, tools, approvals, results and pending background work | Item creation or update |
| `responses` | Model response, turn, sequence, timestamp, usage and context | Every committed response, including compaction and usage-only responses |

## Commit before acting

Inside `store.Update`, `Tx.Append` assigns sequence numbers. `conversation.Check` validates each transition and `View.Apply` computes the next state. Failed transactions roll back the entire batch. Entries also drive notifications. The database retains current item state and response history. It cannot replay every intermediate tool event.

The serialized writer and four read connections use SQLite snapshots. The user store lives in `data/store.sqlite`. An attached `data/deployment.sqlite` holds shared provider settings and credentials. Catalog revisions keep reads coherent across the two WAL databases.

## What survives a restart?

- Committed messages return to the [scheduler](/engine/execution). Waiting approvals, questions and device responses stay pending.
- A tool with no start record can proceed under its committed permissions. A started local tool without a result reports interruption. Check external effects before retrying.
- Unfinished background work lives on its launching item. `TaskLaunched` queues it and `TaskReported` returns its result to the originating turn. The same interruption rule applies.
- Feed notifications and uncommitted streaming fragments are transient. Reconnect by reading committed state.

## Upgrade to schema 49 {#migration}

Stop the service and [back up its data](/operate/backup) first. Migration 0047 checks old responses against events by thread and sequence and preserves timestamps and usage keys. Missing records cause rollback. Upgraded databases keep old events in `legacy_entries` until thread deletion. New databases omit that table. Migration 0048 moves the active hub thread selection to `workspace_thread_selection`.

Ollupi v0.35.60 applies migration 0049 to add the `short_description` column to `skills`. Existing skills start with an empty short description. Older versions cannot open the upgraded store. Restore your pre-upgrade backup to roll back. See the [migrations](https://github.com/ollupi/ollupi/tree/v0.35.60/store/sqlite/migrations) and [recovery experiment](/journal/recovery).
