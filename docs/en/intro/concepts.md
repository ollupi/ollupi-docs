# Core concepts

A conversation uses one workspace and one execution environment. Each turn contains items such as messages, tool calls and results.

```mermaid
flowchart LR
  U["User"] --> E["Environment"]
  U --> W["Workspace"]
  W --> T["Session"]
  E --> T
  T --> L["State"]
  L -- "worked out" --> R["Turn"]
  L -- "worked out" --> I["Item"]
  T -- "subagent" --> C["Child session"]
```

## Workspace

A workspace groups sessions, instructions, permissions, memories and scheduled tasks. A repository workspace is identified by a GitHub repository; the first session that uses it in an environment resolves a managed checkout in that environment, so the same logical project may have different checkouts in different environments. Desktop can also bind a project directly to a local folder on its managed Mac server. A session without a selected project uses its environment's scratch workspace. A project workspace can be archived but not deleted; once archived, no new session starts in it and its sessions take no new messages.

The three workspace kinds are project, scratch and hub. Every environment owns one scratch workspace; the optional hub brings together all of the user's projects, as described [below](#hub). A workspace can carry instructions of its own (the project's rules, what to avoid) and tool switches; the instructions go to the model along with each session's instructions.

## Environment

Where a session's command and file tools run. A deployment advertises sandbox providers, such as a Mac runner or Cloudflare; each environment is one sandbox created by one provider and has its own scratch workspace. Every new user gets a non-deletable first environment and may add more. A session keeps the environment selected when it starts: a GitHub project resolves its checkout there, a session without a project uses that environment's scratch workspace, a local folder project uses its original environment, and subagents follow their parent. See [sandbox providers](/engine/sandbox) and the [environment protocol](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/gateway/protocol.go).

## Session (thread)

One continuous conversation. Subagents and scheduled tasks use ordinary sessions too; the engine has no special way of running them.

A session's status:

| State | Meaning |
|---|---|
| Idle | No turn that has not ended |
| Active | A turn has not ended and is not waiting on an approval, answer or device tool |
| Waiting on approval | The current turn has a call waiting for the user to approve it |
| Waiting on an answer | The current turn has a question waiting for the user's answer |
| Waiting on a device | The current turn has a durable client/device-tool call waiting for `describe` or `result` |

When a subagent waits for the user's approval or answer, its parent session shows as waiting too, approval first when there are both, so the session list shows every place that waits on the user. A child session's device wait does not roll up to its parent.

## Conversation state

SQLite updates threads, turns, items and model responses in a transaction. The engine validates transitions and notifies clients and schedulers after commit. A tool start is persisted before execution so recovery can distinguish pending from interrupted work. See [Persistence and recovery](/engine/persistence).

## Turn

One thing handed to the agent is one turn. It comes from one of three places: the user sending a message, a scheduled task falling due, or a parent session launching a subagent. A turn may call the model and tools many times.

A session runs one turn at a time. While it is busy, each new message becomes a turn of its own queued behind, up to 20; to say something to the turn that is running, the user steers, and the message joins the current turn, where the agent reads it at its next step.

| State | Meaning | Holds a slot |
|---|---|---|
| Queued | Behind a turn of the same session that has not ended | No |
| In progress | The session's current turn | Only while it actually runs; given up while waiting on an approval, an answer, a device tool, subagents or background reports |
| Completed / failed / interrupted | Ended | No |

What an in-progress turn is doing is read from its items: a call waiting for approval or an answer means it waits on the user; a `clientAsked` item waits durably for a connected device; an answer given while launched subagents or background calls have not all reported waits for their reports. Otherwise it can run and waits for a free slot. A turn whose run fails or passes its time limit (four hours by default) ends as failed.

How turns move between states, and what moves them, is in the [execution model](/engine/execution).

## Item

An item is one step in the timeline. A tool request, its approval, start and result update the same item.

| Type | Content |
|---|---|
| User message | The message that opened a turn, a steer, or the task handed to a subagent |
| Answer | The model's reply to the user |
| Reasoning | The model's reasoning |
| Tool call | One tool call, with its arguments, approval, question and result in this one item |
| Subagent report | A subagent's report, handed back to the turn that launched it |
| Context compaction | The summary a compaction leaves |
| Memory | The memories loaded for this turn |
| Notice | Something the runtime tells the model, such as why tool use stopped |
| Error | A failed model call |

Items have their own states: pending, in progress, completed, failed, declined. The difference between pending and in progress decides what a restart does to a tool: a call not yet started runs as usual; a call started without a result may already have taken effect, so after a restart it is marked as cut off and the agent is told to check before deciding whether to retry. It is never run twice on its own.

The client contract uses the same item shape for persisted timeline state and the same delta notification for both kinds of streamed text. `item/changed` carries the complete item row; `item/delta` carries an item ID, text kind (`agentMessage` or `reasoning`), text fragment and UTF-16-code-unit offset until the complete item arrives. Clients therefore do not need separate streaming models for answers and reasoning.

## Slot

The unit of concurrency in the session pool. To run its current turn, a session first takes a slot; there are 32 in all by default, and the host can cap how many one user holds at once. Waiting turns give up their slots, so the slot count limits turns running at once, not the number of sessions. When slots run short, users' own sessions go before subagents, and sessions of the same kind go in the order they became able to run.

Model calls have a second limit, per model connection: 4 per connection by default. Tool execution does not count against it.

## Shard

One database is one shard. A shard holds many users, who share its tables with their data isolated by user. Only one process holds a shard's lease at a time, and a standby takes over when that process dies. The number of shards sets the capacity. Desktop's managed local deployment uses one shard and may contain multiple profiles. See [shards and users](/engine/sharding).

## Approvals and questions

A tool call may need the user's approval, and the agent can ask the user structured questions. In both cases the turn gives up its slot and can run again once the user approves, declines or answers. A question can be skipped, and the agent goes on without the answer. See [permissions and approvals](/engine/permissions).

## Subagents

A subtask launched by a tool call in the parent session. A subagent is an ordinary session whose turns queue with all the others, at a lower priority than users' own sessions; the user can also send it messages directly, and it cannot launch subagents of its own.

The engine has three subagent roles:

- **general** acts on a task and may create or modify files; it has the deep limit of 400 model calls and 1,200 tool calls;
- **explore** gathers facts and cites sources but cannot modify files; and
- **verify** checks completed work with builds, tests and observed behavior but fixes nothing.

Explore and verify use the standard limits of 200 model calls and 400 tool calls. No subagent may launch another subagent; every role ends after 10 failures in a row. The main agent still has full and compact roles, and the hub has its own role. Roles change instructions, tools and limits, not the scheduling model.

The launch returns at once and the subagent runs beside its parent. When it ends, its report is written as an item into the turn that launched it; once the parent turn has answered, it waits for every subagent it launched to report before answering again. While it waits it holds no slot; if the user steers meanwhile, it replies first and then goes back to waiting.

## Todos

The user's own list. It belongs to no session and stays when sessions close. A todo has a title, notes, a status and a one-line result; the status is open, handed to a session, done or dropped. A title holds at most 200 characters, notes 2000 and a result 500. A todo can be linked to a session, and once linked its status becomes handed to a session. Todos are kept by the hub's agent; see [hub](#hub) and [todos](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/gateway/protocol.go).

## Hub

Super Agent runs in the hub workspace. A profile has at most one hub, in its first environment. It can read current project READMEs, delegate to project conversations, track todos and inspect traces. The hub cannot directly use the browser or launch subagents. See [delegation](/app/delegate) and [hub internals](/engine/hub).

## Memory and skills

Memory is long-term information distilled in the background from finished turns, in four kinds: preferences, decisions, procedures and facts. Each user has two switches: with memory off, sessions neither load nor search memories; with learning off, the memories kept are used as before, but nothing new is learned from turns. See [memory](/engine/memory).

A skill is a per-user package containing `SKILL.md` instructions and optional text resources. One record declares which current agent roles may activate it. See [skills and MCP](/engine/skills-mcp).

## See also

More terms are in the [glossary](/reference/glossary).
