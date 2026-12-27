# Embed the engine

Ollupi can be embedded as a Go library at `github.com/ollupi/ollupi`. Use `host.New` to configure model dialing, tools and sandbox providers. Model providers themselves are persisted in the deployment catalog and can be set through `App.SetCatalog`. The sample linked below uses `server.New` to assemble authentication and the gateway. Use `ollupi serve` for a standalone deployment.

This page is for backend engineers who want to embed the engine in their own service: a minimal host that runs, and the things to handle before going live. Layering and assembly are on [engine architecture](/engine/architecture); slot scheduling and how a turn runs are on [execution model](/engine/execution).

```sh
go get github.com/ollupi/ollupi@main
```

The command above uses the new module path on `main`. The `v0.35.57` tag still declares `github.com/0xfakeSpike/ollupi`. Use that path for both the dependency and imports if you pin that tag. With the new path, commit the resolved `go.mod` and `go.sum` to keep builds reproducible.

The engine uses SQLite's FTS5: build and test with `-tags sqlite_fts5` (or set `GOFLAGS=-tags=sqlite_fts5`). Without it, `store/sqlite/fts5.go` makes the build fail.

`Home` contains `data/store.sqlite`, the private `data/deployment.sqlite` configuration database and `attachments/`. The deployment database holds the model catalog; the standalone launcher also stores saved Cloudflare/Mac endpoints there. Runtime writes use one serialized writer and snapshot reads use four read-only connections. An embedded deployment must configure at least one `sandbox.Provider` and name its default provider; there is no built-in local sandbox.

Run the [Go quickstart](https://github.com/ollupi/ollupi/tree/main/examples/quickstart) for an end-to-end example. The [full host setup guide in Chinese](/zh/integrate/embed) also covers startup checks and deployment settings.
