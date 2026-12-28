# Connect MCP tools

As an administrator, open **Settings → Capabilities → MCP**. Check who runs the server, what it can access and where the first environment for this profile runs.

## MCP servers

Add either:

- a stdio command, arguments and explicit `KEY=value` environment variables; or
- a Streamable HTTP URL and request headers.

Tools are named `<server>__<tool>`. A server name may contain letters, numbers, `-` and `_`, but not `__`, and `browser` is reserved for Desktop's device provider. Renaming a server changes every tool name and any permission rule that names it.

Configured environment variables and headers are stored as written in the Ollupi store; they are not placed in Desktop's system keychain. A stdio server is not started through a login shell and is not guaranteed to source `~/.zshrc`, so configure required secrets explicitly or inject them through the environment provider.

MCP servers are profile-wide and run through that profile's **first environment**:

- A stdio server is resolved and started by the first environment provider with its root as the working directory. It uses full access when that provider supports escalation; otherwise the provider's limits remain.
- Streamable HTTP requests use the first environment's network transport and the configured headers.

This may be a remote machine rather than the Mac running Desktop. If the first environment is unavailable, the MCP servers are unavailable too. Each server appears once. A server that starts when needed may have no connection yet. Errors and skipped tools appear directly in the list. Expand **Connection and tools** to see the endpoint or launch command, header or environment variable names and the tool names for the selected agent. The connected count comes from the server.

MCP tools follow the same approval engine as built-ins. Ollupi does not trust an MCP server's self-declared read-only or closed-world hints, so every MCP tool is treated as mutating and external for policy purposes: it asks under **Read-only by default** and **Default**. **Full access** or a matching allow rule can run the tool automatically. Explicit ask and deny rules still apply.
