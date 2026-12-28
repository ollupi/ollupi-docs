# Choose a workspace and environment

Pick **Local folder** to work with files on this Mac, **GitHub repository** for separate checkouts on different machines, or **Default workspace** for a quick experiment.

The sidebar and archived workspace list show the repository owner’s GitHub handle, such as `@my-org`, beside the project name. A folder shows **Local** until you link it to a GitHub repository.

## Repository workspaces

Choose **Add workspace** and enter a GitHub SSH or HTTPS URL.

- One repository is one logical workspace, shared by its conversations and settings.
- A new conversation can use any available environment. Ollupi prepares a separate checkout of that repository in each environment when it is first needed.
- Files, Git changes and the terminal refer to the checkout in the conversation's selected environment. Uncommitted changes in two environments are independent.
- Archiving hides a project and its conversations until it is restored.

## Local folders

With the Desktop-managed local server running, choose **Add workspace → Local folder** and select an existing directory. Check the environment and full path before adding the folder. Use **Change folder** to pick another directory. Edits go directly into the original folder on this Mac.

## Scratch workspaces

**Default workspace** in the new-conversation picker means “no project selected,” not “no filesystem.” Every environment has a built-in scratch workspace with its own folder, conversations, memories and scheduled tasks. Its Files and Terminal panels work like those of a project. Choosing another environment chooses another scratch workspace.

## Change workspace settings

Choose **… → Workspace settings** next to a workspace in the sidebar.

- **General** shows the project name and source. To link a local folder, expand **Link repository** below the original path, enter a GitHub HTTPS or SSH URL and choose **Link repository**. Every conversation reads the workspace instructions when it starts. Names and instructions save when you leave the field.
- **Permissions** shows the workspace policy and additional rules. Switching tabs keeps pending edits. Choose **Save permissions** to apply them to this workspace, including its checkouts in other environments.

Scratch workspaces and Super Agent support instructions and permissions only.

## Environments

An environment is an execution location supplied by an Ollupi Sandbox provider. It may be on this Mac, another Mac, or a cloud Sandbox; it is not necessarily a local Desktop folder.

- Choose the environment before sending the first message. If none is selected, Ollupi uses the profile's first available environment.
- A repository workspace resolves its checkout in that environment.
- A conversation keeps the environment in which it started, and its subagents use the same workspace and environment.
- Manage environments under **Settings → Environments**. Provider configuration controls whether terminals and full-access commands are available.
- A folder project stays in its original environment until linked to a repository.

[Start a conversation](/app/sessions) · [Inspect files and changes](/app/panels)

### Add, rename or delete an environment

In **Settings → Environments**, choose **Add environment**, select the service type, enter a name and choose **Add**. An existing service can be used without entering its URL or token again.

Expand an environment to see its service URL, token status and base directory when available. Edit the name and press Enter to save or Esc to undo the edit.

The default environment and environments with known conversations or workspaces explain why you cannot remove them. Other environments require confirmation before deletion. The server checks for usage, including history that has not loaded yet. Deletion also removes the scratch workspace and sandbox.

## Change local execution settings

In **Settings → Environments → Add environment**, select the service type and expand **Sandbox service configuration** to change the port, token or base directory. Changes affect every environment using that service. Local changes take effect the next time you start the local service. Saving Cloudflare settings restarts the Desktop-managed service.

The managed Mac runner uses `~/.ollupi/users` for checkouts and denies access to `~/.ollupi/data`. A new base directory only affects future environments and checkouts. Configure private repository credentials for the account running the runner.

A remote server’s operator manages its [execution environments](/operate/providers).
