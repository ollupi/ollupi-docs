# Approvals and permissions

Ollupi combines an approval policy with explicit permission rules. The most specific policy wins, while rules are layered from the deployment to the profile, workspace and conversation.

## Permission modes

Use the shield beside the composer to choose a mode. Your explicit ask and deny rules apply in every mode.

| Agent action | Read-only by default | Default | Full access |
|---|---|---|---|
| Read files and search | Run | Run | Run |
| Edit project files | Ask | Run | Run |
| Run an ordinary command | Ask | Start in the sandbox and ask for full access when needed | Start with full access where supported |
| Fetch a web page, click in the browser or call an external tool | Ask | Ask | Run |

For a trusted task such as a Git pull over SSH, **Full access** lets commands use the Mac runner account's credentials and network on the first attempt. This can also expose files outside the project to commands.

**Upgrade notice**　Starting with Desktop v0.8.132 and engine v0.35.59, **Just do it** and **Auto-approve** (`never`) settings now grant **Full access**. This applies to profiles, workspaces and conversations. Ordinary commands can use host files, credentials and the network immediately where supported. Choose **Default** at the relevant level to keep running commands in the sandbox first.

For remote connections, update the server as well. Interactive input still requires confinement. Verify subagents and resumed legacy investigations do not inherit unrestricted command execution by default.

Set the profile default under **Settings → Permissions**. Workspace settings layer rules over it; a repository workspace's rules cover its checkouts in every environment, while each environment scratch workspace has its own settings. A started conversation can set its own policy and rules from the composer. A running turn uses saved changes from its next batch of calls.

Open conversation rules from the shield menu. Check the conversation name above the mode. **Inherit** shows the inherited mode and its source. Expand **Conversation rules** and choose a category to edit one rule per line. Counts include only nonblank rules in this conversation. Clearing a category leaves higher-level rules in place.

Review **Allow with full access too** before choosing **Save permissions**. If you go offline, reconnect before saving.

## Redaction before model calls

New profiles start with redaction off. Existing profiles keep their saved setting. Open **Settings → Redaction** and check the profile and switch. Changes apply to all conversations for that profile from the next model call. While reconnecting or loading settings, wait for **On** or **Off** to appear.

With redaction on, Ollupi replaces detected phone numbers, ID and card numbers, email addresses and keys in text with placeholders. With it off, the model may receive those values in plain text. Tools can still receive original values and conversation history retains the original text. Use permission rules to restrict tool actions. See [how redaction works](/engine/redaction).

## The Sandbox boundary

Commands run through the selected environment's Sandbox provider. A repository conversation uses that environment's checkout; **Default workspace** uses its scratch workspace. Desktop's managed Mac Sandbox restricts writable roots, credential locations and protected configuration names. A remote or cloud provider may have different filesystem, network, terminal and escalation capabilities.

When a provider supports escalation, an agent may request full access with a reason. Full access lifts that provider's ordinary workspace boundary, but provider-level exclusions such as `deny_read` can still apply. It uses the environment supplied by the Sandbox host; it does not imply a login shell or automatically source `~/.zshrc`.

## Approval cards

An approval card freezes and shows the proposed command, file change or tool arguments. **Allow once** permits that call once, **Allow for this chat** permits the same operation for the conversation when offered, and **Not now** refuses it.

For a file change, check the filename in the title and the folder below it. Choose **Review changes** to see the full path and diff.

A full-access command has no temporary “for this task” decision. Its one-time action must be clicked—Enter never confirms full access. If Ollupi can suggest a safe matching rule, **Details** may also offer an “always, with full access” action and show exactly which rule will be saved.

Choose background alerts in [Settings → Notifications](/app/appearance#notifications). Even with notifications off, the sidebar and Dock badge still indicate conversations waiting for approval or an answer.

## Exception rules

In **Settings → Permissions**, check the profile name and ID. **Inherit** shows the default mode. Expand **Profile rules** to see the first rule and count of nonempty lines in each category. Open a category to edit its rules.

Choose **Save permissions** to apply changes to this profile only. If offline, wait for reconnection before saving. Workspaces and conversations can choose their own mode. Ask and deny rules still apply across layers.

| Rule set | Effect |
|---|---|
| Always allow | Run without asking |
| Allow with full access too | Run without asking even when full access is needed; also covers ordinary execution |
| Always ask me | Ask even if the policy or an allow rule would run it |
| Never allow | Refuse; takes precedence over every other rule |

Write one rule per line, such as `run_command(git:*)`. An MCP rule names the complete prefixed tool, such as `github__create_issue`; the server must currently be available for Ollupi to validate it. Commands too complex to match safely are refused under a deny-rule policy rather than guessed.

Website permission prompts for camera, microphone, location and similar device access are separate from agent approvals and are handled by the Desktop browser per site.
