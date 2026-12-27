# Tools

Tools are the actions a model can call. The `tool` package is the runtime port: a `tool.Set` describes a set of tools for one user, supplies content for the permission decision, freezes what is to run, and runs it. `tool/kit` is how tools are written: providers list and run their own tools, and the registry combines them into a `tool.Set`. Built-in tools are in `tool/builtin/*`, and the tools of MCP servers in `tool/mcp`.

`host.New` creates the workspace provider from `host.Config.Commands` and registers the skills provider for every user. Use `host.Config.Tools` for custom providers.

Roles with a core set and `load_tools` receive the core tools plus definitions needed by the conversation. The prompt lists up to 64 deferred names. Use either `names` or an English or Chinese `query` to load deferred tools, including tools omitted from the list. Wait for their definitions before calling them. See [context management](/engine/context).

Start `run_command` with `background=true`. Pass its task ID as `task` to `command_session` in the same conversation. Use `status`, `read` or `cancel`, passing `next_offset` back as the byte `offset` for subsequent reads. Start with `interactive=true` to enable `write` and `eof`. Live handles expire ten minutes after exit. The final report persists.

Each call has one durable item with approval, start and result details. After a restart the engine checks this item to determine where execution stopped. See [Execution model](/engine/execution) and [Persistence and recovery](/engine/persistence).

Delegation requires access to `update_plan` and usable tools for the child role. Assign each delegated step a unique `id` and an `owner` of `general`, `explore` or `verify`. Pass the same ID as `step_id` to that role's launch tool. The plan and the launches can appear in order in one response. Keep the step pending until the main agent checks its report.

[Full guide in Chinese](/zh/engine/tools)

The full page covers:

- Why it is designed this way
- The tool interface
- Background calls
- The registry
- The life of one call
- Built-in tools
- Handing output to the model
- Deferred loading
- Limits and known issues
