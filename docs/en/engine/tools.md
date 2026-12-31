# Tools

Tools are the actions a model can call. The `tool` package is the runtime port: a `tool.Set` describes a set of tools for one user, supplies content for the permission decision, freezes what is to run, and runs it. `tool/kit` is how tools are written: providers list and run their own tools, and the registry combines them into a `tool.Set`. Built-in tools are in `tool/builtin/*`, and the tools of MCP servers in `tool/mcp`.

`host.New` creates the workspace provider from `host.Config.Commands` and registers the skills provider for every user. Use `host.Config.Tools` for custom providers.

The [default registry](https://github.com/ollupi/ollupi/blob/v0.35.57/host/builtins.go) includes `web_fetch` and, unless disabled, `web_search`. Enabling `Hub` adds eleven tools, including `list_models` and `set_conversation_model`. The schema also describes `find_conversations` and `read_conversation_trace`, but those require the host to register the separate `conversations` provider. See [execution traces](/engine/traces).

Each call has one durable item with approval, start and result details. After a restart the engine checks the item to determine where execution stopped. See [execution](/engine/execution) and [recovery](/engine/persistence).

Delegation requires access to `update_plan` and usable tools for the child role. Assign each delegated step a unique `id` and an `owner` of `general`, `explore` or `verify`. Pass the same ID as `step_id` to that role's launch tool. The plan and the launches can appear in order in one response. Keep the step pending until the main agent checks its report. See the [plan and dispatch example](/engine/delegation).

## Choosing the definitions for a request

New main threads use `full-main-agent`. Existing records with `compact-main-agent` use the same rules. The ordinary workspace core contains `run_command`, `read_file`, `write_file`, `edit_file`, `grep` and `glob`. Role, workspace, account, model and device capability checks come first.

- With a core set and a loader, the engine adds tools suggested by the request and recent results. A specific skill can make `activate_skill` available, followed by `read_skill_resource`. Long output, a background command or a search result can surface `read_tool_output`, `command_session` or `web_fetch` respectively.
- `load_tools` takes either `{"names":["web_fetch"]}` or `{"query":"search the web"}`. A query searches deferred tools by name, description, provider and aliases and returns up to four matches. It can find tools beyond the 64 names shown in the prompt. On development builds supporting mixed names, already visible names are accepted and deduplicated. An unknown or unauthorized name rejects the batch.
- Wait for the next request to carry the definitions. Authorization is rechecked at each step. Without a core or loader, the engine can supply all visible tools. `OLLUPI_TOOL_MODE=all` selects full disclosure for controlled [measurements](/benchmarks/agent-method#tools).

## Calls, batches and jobs

Eligible consecutive read-only foreground calls form a batch of up to eight. Serial calls, client tools and background tasks take separate paths. Each admitted foreground invocation gets a slot and its own `ToolStarted`. Results commit in model order once the batch finishes. See [scheduling](/engine/scheduling).

A background launch records `ToolStarted`, `TaskLaunched` and a receipt on the initiating item. Foreground calls and background tasks share tool slots. A final `TaskReported` clears pending fields and delivers the result to the original turn. See [event delivery](/engine/event-flow).

Start `run_command` with `background=true`. Pass the returned task ID to `command_session` in the same thread.

| Action | Behavior |
|---|---|
| `status` | Inspect process state, stdin availability and any exit code. |
| `read` | Read up to 16 KiB. Pass `next_offset` back as the byte `offset`. The latest 256 KiB are retained. Check `dropped` for gaps. |
| `cancel` | Request cancellation. Verify any external effects independently. |
| `write` | Send the exact input, including any required newline. |
| `eof` | Close stdin. |

Input requires `interactive=true` at launch and a streaming sandbox. Escalated calls, read-only roles and environments with a command denylist cannot open interactive input. Each control action goes through permission checks. A live handle is bound to its caller and execution context. It expires ten minutes after exit and does not survive restart. The final report persists.

## Files and search

- For editable files, `read_file` returns a version. Send it with inclusive, one-based line edits and supply any trailing newline in `new_text`. Reread on version mismatch. Use `grep` with `literal=true` for literal strings.
- Image-capable connections receive a static first-frame preview for JPEG, PNG, GIF and WebP. macOS cgo builds can render up to three PDF pages per call, defaulting to page one. Limits are 20 MiB input, 32 million pixels and a longest preview edge of 1,568 pixels. Originals remain unchanged.
- `web_search` requests five results by default and up to ten. The default uses Bing RSS. Set `OLLUPI_SEARCH_URL` to a public HTTPS SearXNG-compatible JSON endpoint or `off`. Search terms go to the provider. Keep secrets out of queries.
- `web_fetch` reads a known URL. A timeout can trigger one retry capped at eight seconds, subject to the parent deadline and cancellation. Treat snippets and fetched material as untrusted.

See the [Chinese reference](/zh/engine/tools) for provider interfaces and registration details.
