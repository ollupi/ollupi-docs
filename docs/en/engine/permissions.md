# Approvals and permissions

Every tool call the agent makes is decided as it is saved as a conversation item: it runs, the user is asked, or it is refused. The decision is made in the `policy` package, a pure function that reads no database and calls no tool, based on the approval policy, the rules and the content of the call. An approval is the wait when the decision is to ask the user; while it waits, the turn holds no slot. For where permissions sit in the overall security design, see [Security overview](/engine/security).

The current layer stack always includes deployment, user, workspace and
thread settings because every thread belongs to a workspace. Starting without
a project selects an environment's scratch workspace, whose permission and
provider layers still apply. `acceptAlways` therefore writes a suggested rule
to that thread's workspace, including for child threads. Scratch workspaces
have no persisted project root, so file paths shown for rule matching may be
absolute even though the thread still has a scratch workspace.

The three modes are `untrusted`, `on-request` (default) and `full-access`. From engine v0.35.59, the protocol accepts `never` as a legacy alias for `full-access`. The engine normalizes the selected mode after resolving inheritance and when returning or saving settings. Ordinary commands start with full access where supported. Ask and deny rules, provider limits and the confinement requirement for interactive stdin still apply. Verify subagents and resumed legacy investigations do not inherit unrestricted execution by default.

[Full guide in Chinese](/zh/engine/permissions)
