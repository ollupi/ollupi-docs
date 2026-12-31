# Skills and built-in tools

As an administrator, open **Settings → Capabilities** to teach Ollupi a workflow or inspect the tools it can use. To add external services, see [Connect MCP tools](/app/mcp).

**All agents** lists each shared skill or server once. Pick an agent to see its skills, MCP servers and built-in tools. The filter stays in place across tabs. Editing or removing a shared item affects every agent that uses it.

## Skills

A skill is a name, a description that tells an agent when to use it, instructions and optional supporting files. Skills belong to a profile rather than a workspace. An agent initially sees the descriptions and opens a skill's full package only when it needs it.

The skill directory displays the optional **Short description** when present and falls back to the full description. Imported folders can specify `short_description` in the front matter of `SKILL.md`.

A skill can be assigned to the main agent, Super Agent, general subagent, explore subagent and verify subagent. Assigning it to the main agent covers both the full and compact main-agent roles, so changing models does not drop it.

Create a skill in the editor or import a folder whose `SKILL.md` is accompanied by scripts or references. Ollupi validates the whole package before replacing anything.

On engines with binary resource support, imported skills can include images, fonts, Office templates and other regular files. Scripts can use the original bytes in the skill directory after activation. Folder imports ignore hidden paths and symbolic links. Each skill allows up to 200 files and 2 MiB of instructions and resources combined. Reimport the original folder to recover files skipped by older engines.

Desktop's managed local server does not inject a built-in illustration skill; a standalone deployment only seeds new profiles when its operator starts `ollupi serve` with `--starter-skills`.

## Built-in tools

Built-in tools are grouped by provider, including workspace files and commands, web fetch, the Desktop browser device, plans, questions, subagents, memory, skills and scheduled tasks. Select a group to see tool names and the agents that can use each tool. Badges show whether the tool is read-only, potentially destructive or reaches outside the workspace. The displayed tool name is the name used in permission rules.

<span id="subagent-roles"></span>

See [subagent roles and cross-project delegation](/app/delegate#subagents).
