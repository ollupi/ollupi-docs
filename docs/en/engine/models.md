# Models

`pkg/llm` brings OpenAI-compatible, Anthropic and Gemini APIs together behind one interface. The rest of the engine sees only `Chat` and `Limits`: send messages, receive deltas and a result. Provider-specific reasoning, cache and response details stay inside each client.

```go
type Client interface {
	Chat(ctx context.Context, req ChatRequest, onDelta func(Delta)) (ChatResponse, error)
	Limits(model string) (Limits, error)
}
```

The built-in clients use `Limits.Answer` to size a response. A positive `ChatRequest.OutputLimit` can lower that ceiling, including during recovery. OpenAI-compatible and Anthropic requests use `max_tokens` and Gemini uses `MaxOutputTokens`.

Models come from the deployment catalog stored in `data/deployment.sqlite`. Each `account.ModelProvider` declares an API, base URL, key and ordered `ProviderModel` entries; the selectable connection id is `<provider>/<model>`. A model entry carries concurrency, thinking, image support and context limits. `host.New` loads the catalog, dials one client per model and follows catalog changes from the store feed. An empty catalog is valid, but no new turn can start until a model is available.

In a regular conversation, [turn submission](https://github.com/ollupi/ollupi/blob/v0.35.57/app/turns.go) uses an explicit connection first, then the pending `NextConnection`, then the previous turn's connection. Without any of these, the engine uses an available `settings.model` or the first catalog model. An unavailable explicit or inherited connection fails submission. A change affects future turns. Queued turns retain their model. A workspace product can override connection selection.

The thread role takes precedence over the workspace product role, with `full-main-agent` as the fallback. The hub uses `hub-main-agent`. The input window does not choose the main role. `compact-main-agent` still works for existing records.

`settings.learnModel` independently selects the memory learning model. Without a valid choice the engine skips learning calls.

## Effective window {#limits}

[Catalog validation](https://github.com/ollupi/ollupi/blob/v0.35.57/account/models.go) accepts zero for `Context` and `Output`. An unspecified context starts at 128,000 tokens. Without service information, automatic output takes a quarter of the context with a minimum of one token and a maximum of 8,192.

The [OpenAI-compatible client](https://github.com/ollupi/ollupi/blob/v0.35.57/pkg/llm/discovery.go) can query the model list. Reported limits may reduce the context, input and output budgets. When the service reports an output cap or the client recognizes Splash, automatic output starts at a quarter of the context up to 32,768 tokens, subject to the effective window and service limits. For example, a context of 128,000 and a reported output cap of 16,384 give an automatic output limit of 16,384.

## Where requests wait

For scheduled turns, the conversation scheduler [reserves a connection permit](https://github.com/ollupi/ollupi/blob/v0.35.57/schedule/models.go) before calling `Chat`. The built-in client reuses the reservation. Direct calls without a matching reservation wait inside `Chat`. The default is four permits per built-in client. Clients sharing a `*llm.CallSlots` compete for the same permits. See [custom clients](/integrate/extend) and [queue metrics](/integrate/capacity).

Anthropic and Gemini share an HTTP client. The OpenAI-compatible client additionally handles error response bodies. All three apply a three-minute idle timeout to each HTTP attempt. A stream that keeps delivering data may last longer. Eligible SDK retries keep the same permit, up to eight retries after the initial attempt. [Errors](https://github.com/ollupi/ollupi/blob/v0.35.57/pkg/llm/connection.go) can include provider text flattened to one line and truncated after 300 characters, or a response excerpt. The original error goes to `slog`. Review both before sharing.

## Output recovery {#recovery}

An explicit output limit can trigger a new generation. The runner can continue text and remove overlap. It discards the entire interrupted batch of tool calls before execution. A normal `stop` without text or calls can also trigger recovery. Two consecutive empty answers without progress stop the attempt. A broken stream or a missing finish reason alone does not authorize continuation.

[Recovery](https://github.com/ollupi/ollupi/blob/v0.35.57/run/recovery.go) allows up to three consecutive recoveries and six in a turn. Their combined output budget is four times the single response limit. Missing usage consumes one full response allowance. After two reasoning-only cuts with no text to resume, one short attempt may use up to 4,096 tokens. The deadline, call limit and lack of progress can end recovery earlier.

Committed responses preserve the budget across restarts. New user input supersedes a pending fragment. Each recovery is a new generation with its own HTTP attempts.

[Full guide in Chinese](/zh/engine/models)

The full page covers:

- Why it is designed this way
- Three clients
- One call
- Deployment catalog and model selection
- Per-model clients and concurrency limits
- Retries
- Reasoning and signature replay
- Cache breakpoints
- Token counting
- Usage
- Per-model settings
- Attachments
- Limits and known issues


When the catalog output limit is zero the client resolves it automatically. Without provider limits, `Limits.WithDefaults()` uses a context of 128,000 if unspecified and an output budget of `max(1, min(8192, Context/4))` when output is unspecified. See [Connect a model](/app/models).
