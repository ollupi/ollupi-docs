# Schedule a follow-up

A schedule sends a message to an existing conversation. Try it once before setting it to repeat so you can check the files and permissions.

## Choose the destination

For a recurring project review, open the target conversation and check its files, permissions and model. For work that spans projects, schedule a message to [Super Agent](/app/delegate).

## Create a task

Open **Schedule** in the sidebar. Use the workspace menu above the list to filter tasks.

Click **New task** at the top right. Enter the name and message, choose the workspace and conversation, then set a schedule and optional run limit. The picker supports once, hourly, daily, weekdays, weekly and monthly schedules. The target conversation keeps its history, model, environment and permissions; if it is busy, the scheduled message queues behind the active turn.

Cron expressions are interpreted in the local time zone of the `ollupi serve` process. For a remote deployment, keep the server and Desktop display time zones aligned if you expect a selected wall-clock time to match on both machines.

## Check, pause or delete

The left column shows the next send time and date. Paused tasks show **Paused**. An archived workspace or conversation puts the task **On hold**, with the reason under the name. Expand long messages to read them in full. Below the message, open the destination conversation or check the last delivery and progress toward any run limit. Use the switch to pause or resume a task. The trash button asks for confirmation before deletion.

## If a result is missing

If the scheduled message appears in the conversation, look for queued work or a [pending approval](/app/permissions). If the message itself is absent, check the target and the service.

A task does not run while it is paused, or while its target conversation or workspace is archived. Reporting-subagent conversations cannot be task targets. On resume, a paused task calculates its next future time. When a server restarts or an archived target is restored with an overdue task, Ollupi sends at most one occurrence and advances directly to the next future time; it does not replay every missed interval.

The scheduler runs in Ollupi:

- Closing the macOS window leaves Desktop and its managed local Ollupi running, so tasks continue.
- ⌘Q stops the local Ollupi managed by Desktop; tasks cannot run until it starts again.
- A separately operated remote `ollupi serve` continues after Desktop exits. A task that needs the Desktop browser device still cannot complete that browser action while the device is disconnected.
