# Execution traces

Inspect a turn’s items for tool arguments, approvals and results. Model responses retain usage and context. Since v0.35.49, state is stored in [four tables](/engine/persistence). A trace cannot replay every intermediate tool transition.

`prompt_calls` references system, message and tool data deduplicated per thread in `prompt_segments`. Protect both the database and exports. `turn_snapshots` records commits and clean state, excluding dirty file contents. Use `find_conversations` and `read_conversation_trace` to inspect tool failures in another conversation.

Device-tool waits are recorded as `clientAsked` entries and surface as `waitingOnClient`. Model text is the important exception to durability while it streams: both reasoning and answer fragments use the single `item/delta` notification, distinguished by its `type` and guarded by an `offset` measured in UTF-16 code units (matching JavaScript string indexing). The complete item is committed at the end; failed, interrupted or superseded partial text is not retained.

[Full guide in Chinese](/zh/engine/traces)
