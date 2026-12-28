# Approvals and permissions

Every tool call the agent makes is decided as it is saved as a conversation item: it runs, the user is asked, or it is refused. The decision is made in the `policy` package, a pure function that reads no database and calls no tool, based on the approval policy, the rules and the content of the call. An approval is the wait when the decision is to ask the user; while it waits, the turn holds no slot. For where permissions sit in the overall security design, see [Security overview](/engine/security).

The current layer stack always includes deployment, user, workspace and
thread settings because every thread belongs to a workspace. Starting without
a project selects an environment's scratch workspace, whose permission and
provider layers still apply. `acceptAlways` therefore writes a suggested rule
to that thread's workspace, including for child threads. Scratch workspaces
have no persisted project root, so file paths shown for rule matching may be
absolute even though the thread still has a scratch workspace.

The `approvalPolicy` field accepts `untrusted`, `on-request` (default), `never` and `full-access`. The last two share automatic approval behavior, including checks for explicit ask and deny rules. Only `full-access` selects unrestricted ordinary commands on the first attempt when the provider supports it. The runtime uses this decision for the model's environment instructions, command schema and frozen execution plan. Interactive stdin still requires confinement. Exploration and verification roles do not inherit unrestricted execution by default.

[Full guide in Chinese](/zh/engine/permissions)
