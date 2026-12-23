# Schedule a follow-up

A schedule sends a message to an existing conversation. Try it once before setting it to repeat so you can check the files and permissions.

## Get a weekly project summary

Open the project conversation and check that Ollupi can access the relevant files. In **Schedule**, click **New task**, select that workspace and conversation and set this message to run every Friday at 4 pm.

> Summarize this week’s project notes. Group the report into completed work, follow-ups and decisions I need to make. Cite your sources and reply only in this conversation.

Check the next send time after saving. The report appears in the original conversation. If only your scheduled message appears, check for a queue or pending approval.

Use [memory](/app/memory) for preferences like date formatting. Put filenames, recipients and restrictions in the scheduled message so each run receives them.

## Scheduled tasks

Open **Schedule** in the sidebar. Use the workspace menu above the list to filter tasks.

Click **New task** at the top right. Enter the name and message, choose the workspace and conversation, then set a schedule and optional run limit. The picker supports once, hourly, daily, weekdays, weekly and monthly schedules. The target conversation keeps its history, model, environment and permissions; if it is busy, the scheduled message queues behind the active turn.

Cron expressions are interpreted in the local time zone of the `ollupi serve` process. For a remote deployment, keep the server and Desktop display time zones aligned if you expect a selected wall-clock time to match on both machines.

A task does not run while it is paused, or while its target conversation or workspace is archived. Reporting-subagent conversations cannot be task targets. On resume, a paused task calculates its next future time. When a server restarts or an archived target is restored with an overdue task, Ollupi sends at most one occurrence and advances directly to the next future time; it does not replay every missed interval.

The scheduler runs in Ollupi:

- Closing the macOS window leaves Desktop and its managed local Ollupi running, so tasks continue.
- ⌘Q stops the local Ollupi managed by Desktop; tasks cannot run until it starts again.
- A separately operated remote `ollupi serve` continues after Desktop exits. A task that needs the Desktop browser device still cannot complete that browser action while the device is disconnected.
