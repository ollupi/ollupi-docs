# One machine, five users, sixteen slots

Change one variable. Each user has an independent model quota. Limit how many slots one user can occupy and measure when the other four users reach the model.

## Prepare

On macOS or Linux, install Git, a Go toolchain compatible with [go.mod](https://github.com/ollupi/ollupi/blob/v0.35.57/go.mod), CGO and a C compiler. If you already have this version, enter the checkout. The first build may download dependencies.

```sh
git clone --branch v0.35.57 --depth 1 https://github.com/ollupi/ollupi.git
cd ollupi
go test -tags sqlite_fts5 ./bench -run '^TestParked$' -count=1 -v
```

A passing `TestParked` exercised the scheduler and SQLite with 200 parked sessions alongside eight turns of work. The driver uses temporary directories, a simulated model and local tools. No API key, external sandbox or desktop application is required.

## Compare two caps

Run this in the same shell. One user maintains 64 sessions and four others maintain two each. Each key allows two in-flight requests. The pool has 16 slots. A zero cap inherits the pool limit. A cap of four limits each user to four slots. The second of three pairs reverses the order.

```sh
go build -tags sqlite_fts5 -o runner ./bench
for cap in 0 4 4 0 0 4; do
  ./runner users -users 4 -c 2 -heavy 64 \
    -slots 16 -user-slots "$cap" -calls 2 -heavy-calls 2 \
    -latency 80ms -jitter 0s -tool 10ms -d 4s
done
```

`-d 4s` controls submission time. The driver then drains outstanding work. Find `class=others` and `class=heavy` in each run. `wait_p50_ms` measures median time from submission to the first request reaching the simulated provider. `took_p50_s` includes later calls and tools.

## Interpret the output

These [six runs](/examples/v0.35.57/users-5.txt) used Ollupi v0.35.57 on an Apple M6 (32 GiB), macOS 27.2.1 and Go 1.27.5 arm64 on December 28, 2026. The table shows the other four users in run order, with three runs per setting.

| Pair | Per-user cap | First request P50 | Turns completed |
| --- | ---: | ---: | ---: |
| 1 | 16 | 9 ms | 104 |
| 1 | 4 | 9 ms | 112 |
| 2 | 4 | 11 ms | 104 |
| 2 | 16 | 10 ms | 104 |
| 3 | 16 | 10 ms | 104 |
| 3 | 4 | 11 ms | 108 |

**Lowering the cap did not reduce the other users’ median wait in these runs.** The heavy user completed 64 turns in every run with median waits of 1,515–1,631 ms. Each session submits again only after its previous turn ends, so the number of completed turns depends on waiting time.

In [one v0.35.39 pair](/examples/users-v0.35.39.txt), the other users’ median wait dropped from 5,694 to 9 ms. [Six v0.35.41 pairs](https://github.com/ollupi/ollupi/blob/v0.35.57/bench/results/v0.35.41/fairness/README.md) also showed a drop. The current build releases execution slots while waiting for a model, and 72 sessions fall well below the ownership limit. See the [nine-user experiment](/runtime#limits) for what happens as that limit fills.

For a missing `fts5` module, check the build tag and that `go env CGO_ENABLED` prints `1`. A loopback error may indicate that the environment blocks local HTTP test servers.

[Original 33-user experiment](/journal/fairness) · [Capacity planning](/integrate/capacity)
