<script setup>
import RequestFlow from '../../.vitepress/theme/RequestFlow.vue'
</script>

# Ollupi architecture

A Mac requests a file change. An iPhone approves it later. The clients can disconnect at different times because **the server stores the conversation and the pending action**. This example uses an independent server and runner. Select a stage to see which device needs to be online.

Follow a turn through [scheduler queues](/engine/scheduling), [event delivery](/engine/event-flow) and [subagent dispatch](/engine/delegation).

<RequestFlow />

## Follow a message through the system

1. **The gateway identifies the profile.** Mac and iPhone open separate WebSocket connections. The profile determines which conversations they can read. Desktop can advertise device tools such as its built-in browser. [Engine layers](/engine/architecture) · [Desktop processes](/desktop/architecture)
2. **Storage commits the message.** After SQLite commits, the event feed wakes the scheduler. A long-lived conversation uses an execution slot only when it can advance. [Persistence and recovery](/engine/persistence) · [Why pool execution](/intro/why)
3. **The model proposes an action.** The engine assembles context and calls the model. For a file write, the permission policy allows the call, asks for approval or rejects it. [Context](/engine/context) · [Tool lifecycle](/engine/tools) · [Permission checks](/engine/permissions)
4. **The execution environment reports the result.** The approved tool runs in the conversation’s selected environment. Both devices see the result. The file stays in that environment. See [workspaces](/engine/workspace) and [sandbox boundaries](/engine/sandbox).

## How 10,000 conversations share one server {#concurrency}

**LLM and tool calls run asynchronously.** While one chat waits for a tool to read a file, another can send a model request. The step that needs the file waits for its contents. Other conversations can keep moving.

Ollupi stores conversation history and pending work in the database and applies three separate concurrency limits.

- **Conversations.** The scheduler takes ready work as slots open. A conversation releases its slot while waiting for a model or foreground tool and resumes when the result arrives.
- **Model calls.** Requests share a limit per model connection. With a limit of 32, the next request waits until one of the 32 in flight returns.
- **Tools.** Foreground tools and background tasks share a separate pool so long commands can run without occupying conversation slots.

If arrivals keep outpacing completions, queues and wait times still grow. [Plan capacity](/integrate/capacity) around provider quotas, storage and hardware. Separate tests cover [10,000 conversations queuing for a model](/benchmarks/#burst-10k) and [how long new chats wait while slow tools run](/benchmarks/history#stress-cases).

## When does the Mac need to stay online?

| Conversation state | Missing input | How work resumes |
|---|---|---|
| `waitingOnApproval` | A decision on a specific call | Review it on a device using the same profile |
| `waitingOnUserInput` | Information from the user | Answer in the original conversation |
| `waitingOnClient` | A device capability description or result | Check the client providing the [browser or other device tool](/desktop/browser) |

One project can have several execution environments. Start with [threads, turns and items](/intro/concepts), then inspect [execution state](/engine/execution) and [traces](/engine/traces). A crash between writing a file and recording the result can leave the outcome unknown. Check the file before trying again.

## Explore an engineering question

| Question | Reading path |
|---|---|
| How does a new message affect the next answer? | Check [what enters the context](/engine/context), then compare what [memory retrieval](/engine/memory) and [search](/engine/search) can find. |
| Who can approve a tool call? | Start with [security boundaries](/engine/security), follow the [permission check](/engine/permissions) and see what the [sandbox](/engine/sandbox) allows. |
| How does work move between conversations? | See the [hub](/engine/hub) for cross-project work and [delegation](/engine/delegation) within one workspace. |
| Who resumes work after a crash? | Check [what survived the crash](/engine/persistence), then see how [shards and leases](/engine/sharding) govern failover. |

## Build and test

- The [developer guide](/develop/) covers [embedding the engine in Go](/integrate/embed) and [changing the Mac app](/desktop/architecture).
- The [benchmark overview](/eval/) separates [task completion](/benchmarks/terminal-bench) from [runtime performance](/benchmarks/). To investigate delays between users, [run the local queueing experiment](/app/experiment).
- The [engineering journal](/journal/) covers disconnects, failover and slow tools. Use the [glossary](/reference/glossary) to look up terms.
- [User isolation](/engine/isolation) covers data access. [Scheduling quotas](/engine/scheduling#user-limits) govern resource use. [Execution traces](/engine/traces) show what reached the model.
