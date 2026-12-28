# Engine architecture

The Ollupi engine is a Go library at `github.com/ollupi/ollupi`. A host opens the user-runtime database (`data/store.sqlite`) together with the deployment catalog (`data/deployment.sqlite`), assembles app, run, schedulers, usage, memory extraction, tools and an optional gateway, and supplies one or more sandbox providers. A serialized writer keeps conversation writes ordered, while a four-connection read-only pool serves snapshots. Store events are delivered in commit order by a dedicated feed dispatcher.

![Single-shard architecture. The gateway submits commands through app. The feed wakes the agent and tool schedulers. Model and tool results return to SQLite.](/images/message-path.svg)

[View components and feed subscribers](/images/architecture.svg) · [Explore the runtime experiments](/runtime)

The deployment catalog is the source of model providers and limits. User settings choose the default conversation model and optional learning model. Workspaces identify projects; a GitHub project is checked out under the environment selected for each thread, so the same workspace can run in more than one environment. The engine has no built-in local sandbox: environments are opened through configured `sandbox.Provider` implementations.

## Where work waits

SQLite preserves queued turns and pending background tasks. Per-connection inboxes and outboxes, the feed and foreground tool submissions live in memory. Each [scheduler](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/schedule/schedule.go) accepts 1,024 events and coalesces wake-ups in a single-entry channel. Foreground batches have a separate 1,024-entry inbox. A worker can wait for channel space. A feed callback must flag overflow and return so other subscribers can proceed.

See [event delivery](/engine/event-flow) for the snapshot boundary and reconnect rules, and [scheduling](/engine/scheduling) for separate thread, model and tool queues.

The host can serve a whole shard. Threads waiting for a model or foreground tool still count toward ownership after releasing their agent step slots. The default is 32 concurrent steps and 100 tool calls. See [scheduling](/engine/scheduling) and [model selection](/engine/models).

## Execution views and product boundaries

`WorkingView` reads open turns and the preceding completed turn's header. Model and tool calls that need history read `PromptView` using the [compression boundary](/engine/context). The host injects `products.Profile`. Hub behavior, thread selection and first-message retries live in `products/hub`. A directly constructed runner accepts the policy through `run.Deployment.Profile`. The [boundary test](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/products/boundary_test.go) protects the generic runtime against reverse imports.

[Full guide in Chinese](/zh/engine/architecture)
