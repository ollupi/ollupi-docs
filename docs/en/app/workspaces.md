# Choose a workspace and environment

Pick **Local folder** to work with files on this Mac, **GitHub repository** for separate checkouts on different machines, or **Default workspace** for a quick experiment.

The sidebar and archived workspace list show the repository owner’s GitHub handle, such as `@my-org`, beside the project name. A folder shows **Local** until you link it to a GitHub repository.

## Repository workspaces

Choose **Add workspace** and enter a GitHub SSH or HTTPS URL.

- One repository is one logical workspace, shared by its conversations and settings.
- A new conversation can use any available environment. Ollupi prepares a separate checkout of that repository in each environment when it is first needed.
- Files, Git changes and the terminal refer to the checkout in the conversation's selected environment. Uncommitted changes in two environments are independent.
- Workspace settings hold its name, instructions and permissions. An unlinked folder project shows its original folder and a **Link GitHub repository** action.
- Archiving hides a project and its conversations until it is restored.

## Local folders

With the Desktop-managed local server running, choose **Add workspace → Local folder** and select an existing directory. The session uses that folder in place on this Mac. No GitHub repository is required.

## Scratch workspaces

**Default workspace** in the new-conversation picker means “no project selected,” not “no filesystem.” Every environment has a built-in scratch workspace with its own folder, conversations, memories and scheduled tasks. Its Files and Terminal panels work like those of a project. Choosing another environment chooses another scratch workspace.

## Environments

An environment is an execution location supplied by an Ollupi Sandbox provider. It may be on this Mac, another Mac, or a cloud Sandbox; it is not necessarily a local Desktop folder.

- Choose the environment before sending the first message. If none is selected, Ollupi uses the profile's first available environment.
- A repository workspace resolves its checkout in that environment.
- A conversation keeps the environment in which it started, and its subagents use the same workspace and environment.
- Manage environments under **Settings → Environments**. Provider configuration controls whether terminals and full-access commands are available.
- A folder project stays in its original environment until linked to a repository.

[Start a conversation](/app/sessions) · [Inspect files and changes](/app/panels)

## Change local execution settings

In **Settings → Environments → Add environment → Sandbox service configuration**, change the port, token or base directory. Local changes take effect the next time you start the local service. Saving Cloudflare settings restarts the Desktop-managed service.

The managed Mac runner uses `~/.ollupi/users` for checkouts and denies access to `~/.ollupi/data`. A new base directory only affects future environments and checkouts. Configure private repository credentials for the account running the runner.

A remote server’s operator manages its [execution environments](/operate/providers).
