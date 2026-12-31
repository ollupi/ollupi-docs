# Agent evaluation methods

When comparing builds on [terminal tasks](/benchmarks/terminal-bench) or [local offline tasks](/benchmarks/offline), keep the model, task set, verifier, attempt budget, sandbox and cache conditions fixed. Check grading coverage before comparing pass rates and individual regressions. Report first attempts separately from targeted reruns.

## Review archived results

Run these commands from the [engine repository](https://github.com/ollupi/ollupi). They read existing records without calling a model.

```sh
python3 eval/efficiency.py eval/results/offline-qwen4/offline.json
python3 eval/efficiency.py eval/results/terminal-bench-2.0/baseline/progress.json
```

For a new job, export `python3 eval/report.py --job JOB_NAME --export metrics.json` and run `python3 eval/efficiency.py metrics.json`. Confirm task sets and attempt counts before comparing files.

## Cost per pass {#cost}

Divide the input and output tokens of **all verified attempts**, including failures, by the number of passes. Input includes cache hits. Report uncached input and output separately. Missing cost, mixed scopes or zero passes yield `n/a`. Keep unverified attempts separate. Response counts exclude network retries that produced no recorded response. Summed agent seconds cannot establish concurrent throughput.

New exports can include `cost.tree` for the root and its descendants, including compression. Open children, failed reads and missing input usage make the tree incomplete. Legacy `cost` covers the root only. In the [December 13 snapshot](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/eval/results/terminal-bench-2.0/baseline/progress.json), 27 of 68 verified attempts passed. Failures accounted for 19,249,432 of 26,879,876 recorded root tokens. Eleven attempts lacked verification. Inspect traces before treating failure costs as avoidable.

## Tool disclosure and caching {#tools}

Hold the model, window and tasks fixed. Compare [on-demand tools](/engine/tools) against `OLLUPI_TOOL_MODE=all`. Count initial schema and directory tokens, extra loading calls, prefix changes, provider cache hits, total usage and pass rate. The skill directory budget is the larger of 256 tokens and 4% of available input. A stable prefix permits reuse but only the provider can report a hit.


For changes that also affect scheduling or storage, report throughput and latency separately using [runtime measurements](/benchmarks/method).
