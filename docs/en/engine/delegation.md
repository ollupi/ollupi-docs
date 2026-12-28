# Plans and subagent dispatch

The parent agent owns the plan, integrates the work and checks the result. The [runtime](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/run/plan.go) validates dispatches and plan changes within a workspace. See [Hub](/engine/hub) for work in other projects.

## When to write a plan

A straightforward draft with all the necessary material can go straight to the user. A complex solo task can use only `step` and `status`. To delegate, first submit `update_plan` with a stable `id` and `owner` for each delegated step. Saving the plan creates no child thread.

Suppose the user also needs a job application checked against an employer's original posting. The parent can select experience from the résumé while an explorer looks for the source. These calls can appear in the same response, in this order.

`update_plan`

```json
{
  "plan": [
    {"step":"Select relevant experience","status":"in_progress"},
    {"id":"jd","owner":"explore","step":"Find the original job listing and its URL","status":"pending"},
    {"step":"Check the requirements and draft the email","status":"pending"}
  ]
}
```

`explore-sub-agent`

```json
{
  "step_id":"jd",
  "description":"Original job listing and URL",
  "prompt":"Check the employer's website and careers page for the agent developer role. Return the exact requirements and URL. If neither page has it, report the gap and stop. The parent handles matching and drafting."
}
```

## Validation and status

- Each [plan](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/tool/builtin/plan/plan.go) replaces the previous one and contains 1–12 steps. Owners are `main` by default, or `general`, `explore` and `verify`. IDs must be unique. Only one parent step may be `in_progress`. Delegated steps remain `pending` until accepted. Children can make local plans but cannot delegate further.
- Dispatch requires the plan tool and an available child role. Calls can be prepared in parallel. Results commit in model order. An unknown step ID, mismatched role, duplicate launch or failed prerequisite plan prevents the corresponding launch.
- While a report is pending, preserve the ID, owner, task and status. Reordering is fine. After user steering, update the plan before a new dispatch. IDs can be reused across turns.
- Each launch creates one child thread. The launch call ID ties the report to that attempt. Retry a failed attempt explicitly. Give a new investigation after success its own step.
- The parent sees its own current step and up to four outstanding assignments in context. Treat titles as data. The runtime detects duplicate IDs but cannot determine whether differently named assignments duplicate work.

## After a report

`ChildReported` can carry a failure. Even a successful lookup may return a careers homepage without the job requirements. Record that gap and decide whether another search is worthwhile. Once the parent verifies the listing, it can mark `jd` complete. Desktop derives dispatch and report status from records and counts explicit completion toward progress.

A parent that has already answered releases ownership while waiting for outstanding reports. See [event delivery](/engine/event-flow) and [the execution model](/engine/execution).
