# Skills and MCP

Skills and MCP bring user-owned capabilities into the model. Skills are validated packages stored per user in SQLite, not directories configured on `host.Config`. A package contains instructions, optional resource files and one or more of the current roles (`full-main-agent`, `compact-main-agent`, `hub-main-agent`, `general-sub-agent`, `explore-sub-agent` and `verify-sub-agent`). Clients manage them with `skill/parse`, `skill/list`, `skill/read`, `skill/set` and `skill/delete`.

`ollupi serve` installs 60 bundled skills for new profiles. Use `--no-starter-skills` to skip them or `--starter-skills <directory>` to supply your own main-agent skills. These options are mutually exclusive and leave existing profiles unchanged.

Engines with binary resource support accept regular files of any format, including extensionless files. Instructions and up to 200 files share a 2 MiB budget. Folder imports skip hidden paths and symbolic links. The entry point `SKILL.md` must be UTF-8. Each file in the results of `skill/parse` and `skill/read` and the parameters of `skill/set` carries exactly one of `text` (UTF-8) or `data` (Base64). Keep these fields intact when editing a skill. The store and sandbox preserve the original bytes.

The built-in `skills` provider is always registered. It exposes `list_skills`, `activate_skill` and `read_skill_resource` for the caller's role. Activation persists the instructions as a conversation artifact and materializes supporting files under `.ollupi/skills/<name>` in the thread's sandbox environment. `list_skills` pages through names and descriptions. `read_skill_resource` pages through text files of active skills. Scripts can open binary files directly in the sandbox.

MCP servers remain per-user tool services stored in SQLite and run through the user's environment.

[Full guide in Chinese](/zh/engine/skills-mcp)

The full page covers:

- Why it is designed this way
- What a skill is
- Per-user storage and gateway management
- Role assignment and activation
- How a skill enters the context
- Configuring MCP servers
- The MCP client
- Failure, status and cleanup
- Permissions and the sandbox
- The workspace layer
- Limits and known issues
