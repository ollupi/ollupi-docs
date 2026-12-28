# Connect a model and check the setup

Ollupi uses the model service you choose. On remote servers, an operator manages the catalog. Regular connections can select an existing model.

## Connect local Qwen4 {#qwen4}

Run Qwen4 on your own hardware **without paying per token**. Ollupi tracks usage while your device runs inference. Install the model separately or connect an existing local service that supports OpenAI Chat Completions.

### If Qwen4 is already running

1. Choose “Start on this Mac”. Open **Models → Add provider → Other…**. Name the provider `local` and select **OpenAI compatible**.
2. Enter the service’s **Base URL**, including `/v1`. The Splash example below uses `http://127.0.0.1:8000/v1`. Leave the API key blank if the service requires no authentication.
3. Select the model listed by your server, such as `qwen4` in the example. If discovery fails, enter the actual model ID manually. Check the context window and save.
4. Start a conversation, choose `local/qwen4` and send “Reply with OK”. Star the model to make it the default for new conversations. Choose the [memory learning model](/app/memory) separately.

On a remote Ollupi server, `127.0.0.1` points to that server. If the model runs on your Mac, the simplest setup is to run Ollupi on the same Mac.

### Start a local service

For this [Splash example](https://github.com/incoai/splash#quick-start), check your chip, macOS version and [available storage](https://github.com/incoai/splash/blob/main/docs/server.md#model-storage) first. On a compatible Mac with Homebrew installed, open Terminal and run the following commands.

```sh
brew install incoai/tap/splash
splash serve --model unsloth/Qwen4-35B-A3B-GGUF:UD-Q4_K_M \
  --served-model-name qwen4 --host 127.0.0.1 --port 8000
```

The first run downloads the model. When you see `Ready`, leave Terminal open and follow the connection steps above. To restart later, repeat only the full `splash serve` command.

## Connect a cloud model {#cloud}

1. Open **Models → Add provider**. Choose the service that issued your API key and enter it there.
2. Select a model. If discovery fails, enter the provider’s model ID manually.
3. Check the context window. Enter its actual size if the provider does not report it. Leave the output limit blank for automatic budgeting. Existing positive limits still apply.
4. Save and star a default model for new conversations in this profile. Choose the [memory learning model](/app/memory) separately.

Administrators can open **Settings → Models** to review the catalog. When there are more than five models, filter by provider or model name. Select a provider name to expand or collapse its list. Providers with more than five models start collapsed, with the profile’s default and memory learning models still visible. Filtering expands matching lists.

Each row shows the configured input limit, or the context window when there is no separate input limit. A blank output limit means automatic budgeting. Use the pencil next to a model or provider to check exact values or the service address.

## Send a test message

Start a conversation and check the model near the composer. Send “Reply with OK without calling tools.” A reply confirms the connection. You can start chatting right away. To work with your own files, [add a local folder](/app/workspaces).

The connected server stores the key and shares the model catalog across profiles. Cloud calls may incur charges. Keep keys out of chat.

If a model is missing, check the server and profile, then [troubleshoot](/app/troubleshooting).

## Check usage

Each turn shows token usage with cached tokens reported separately. Administrators can open **Settings → Usage** and choose a date range to see total tokens and calls. Input already includes cached tokens and tokens written to cache.

The daily chart initially selects the day with the highest reported usage. Hover to preview a day. Click a bar or use **←** and **→** while the chart has focus to inspect that day’s input, output and calls.

The breakdown covers the entire selected period. Group it by workspace, model or API. Each percentage is the row’s share of reported tokens in that grouping. Rows with calls but no reported token count show **not reported** and no percentage.
