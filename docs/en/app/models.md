# Connect a model and check the setup

Ollupi uses the model service you choose. On remote servers, an operator manages the catalog. Regular connections can select an existing model.

## Add a provider

1. Open **Models → Add provider**. Choose the service that issued your API key and enter it there.
2. Select a model. If discovery fails, enter the provider’s model ID manually.
3. Check the context window. Enter its actual size if the provider does not report it. Leave the output limit blank for automatic budgeting. Existing positive limits still apply.
4. Save and star a default model for new conversations in this profile. Choose the [memory learning model](/app/memory) separately.

## Send a test message

Start a conversation and check the model near the composer. Send “Reply with OK without calling tools.” A reply confirms the connection. You can start chatting right away. To work with your own files, [add a local folder](/app/workspaces).

The connected server stores the key and shares the model catalog across profiles. Calls may incur charges. Keep keys out of chat.

If a model is missing, check the server and profile, then [troubleshoot](/app/troubleshooting).

## Check usage

Each turn shows token usage with cached tokens reported separately. Open **Usage**, choose a date range and group requests by workspace, model or API. Press Esc to return to the conversation.
