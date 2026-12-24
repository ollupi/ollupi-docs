# Tools

Tools are the actions a model can call. The `tool` package is the runtime port: a `tool.Set` describes a set of tools for one user, supplies content for the permission decision, freezes what is to run, and runs it. `tool/kit` is how tools are written: providers list and run their own tools, and the registry combines them into a `tool.Set`. Built-in tools are in `tool/builtin/*`, and the tools of MCP servers in `tool/mcp`.

When definitions exceed 10% of input, roles with a core set and `load_tools` send those first. Other built-in and MCP tools may be deferred. See [context management](/engine/context).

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
