# Scheduled tasks

A scheduled task (scheduled job; a cron job in the code) is a message sent to a session (thread) on a cron schedule. When it is due, it takes the same path as a message from the user: it queues a turn in the session, which waits for a slot in order alongside the user's turns. Tasks are stored in the `cron_jobs` table; the `cron` package's `Run` checks them once a minute, and the host runs it in `Host.Run` alongside the scheduler.

The API checks conversation ownership and can target a root or child thread. The main and hub roles allow the `cron` provider. The three subagent roles exclude it, so a child cannot schedule jobs through model tools.

[Full guide in Chinese](/zh/engine/cron)

The full page covers:

- Why it is designed this way
- Data model
- Schedule expressions
- The trigger path
- After a turn
- Protocol and interface
- Limits and known issues
