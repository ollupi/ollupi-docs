# Security overview

A web page, file or tool result can contain instructions that steer the model toward an unwanted action. Follow a proposed call from the permission decision through execution and the next model request.

## Design

Authorization, execution boundaries and data disclosure address separate risks. A permitted call can still encounter a sandbox restriction, and its result can contain sensitive values.

## Trust boundaries

The host supplies authentication, providers and deployment policy. The user sets rules and makes approval decisions. Treat model output and content read from tools as untrusted. Installed skills and MCP servers run with the capabilities made available to them. Other users may share a process while owning separate data.

## Three layers

- [Permissions](/engine/permissions) decide whether a proposed call may run, needs approval or is rejected.
- [Sandbox policy](/engine/sandbox) limits the files, commands and network resources a permitted action can reach.
- [Redaction](/engine/redaction) is off by default for new profiles. When enabled, it replaces recognized sensitive values before a model request.

## Approval and execution

Inspect the prepared command or file change. Approval applies to the prepared action. Review the actual arguments and scope before making a rule permanent. Check pending requests separately when changing policy.

## User isolation

[Ownership checks](/engine/isolation#ownership) scope reads and writes and filter events by user. The environment’s Box controls execution. The deployment shares its [model catalog and default clients](/engine/isolation#resources). A host can supply `ClientFor` for per-user routing. [Scheduling limits](/engine/scheduling#user-limits) constrain resource contention.

## Known gaps

Workspace membership alone does not define every readable path. Check runner restrictions and the transport used by each tool. Domain controls on commands and the public-address checks on web fetch cover different routes. Redaction recognizes configured text patterns and cannot guarantee coverage of names, passwords or images.

## Source locations

See `policy/` for authorization, `pkg/sandbox/` for execution contracts, `pkg/redact/` for text matching, and `app/` and `gateway/` for user-scoped actions and events.
