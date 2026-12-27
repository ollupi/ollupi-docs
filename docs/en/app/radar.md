# Follow X with Radar

Radar reads your X home timeline and checks new posts against your focus. Each worthwhile post starts a research conversation in the best matching project. Open that project to read the findings or ask a follow-up question.

## Run a scan

1. Add at least one project and configure a model. Radar prefers a model named `qwen4` or `local/qwen4` and otherwise uses the first model listed. Check the connection at the top of the screen before scanning.
2. Open **Radar** from the sidebar. Describe what to look for, which project should handle it, and what to skip. For example, “Send reproducible local inference benchmarks to ollupi-model. Skip ads and reposts.”
3. Select **Save and scan**, or **Scan once** if your focus is already saved. Approve reads as needed and sign in to X in the built-in browser. If the scan stops at sign-in, start another scan after signing in.
4. You can leave the page and select **View current scan** in Radar to return while the scan runs. Radar only routes posts read during this scan to projects that are still available. If nothing matches, no project conversation starts.

Each research conversation includes the source link, an excerpt, photo links and the reason for the match. The project investigates under its own permissions and approval settings. A photo link alone does not mean the model inspected the image.

## Repeated posts and privacy

Desktop saves your focus separately for each server and profile. If you used a shared focus in an earlier version, enter it again for the profiles that need it. Radar keeps no separate post log. The scan and project conversations remain in normal conversation history and their contents go to the configured server and model. Radar remembers up to 1,000 recently reviewed post IDs in memory per connection. After reconnecting, it may review a post again. Sending the same post to the same project reuses the existing conversation without adding a duplicate task.

## If Radar cannot read posts

Keep Desktop online. Check that the built-in browser shows your signed-in X home timeline and that the model can call `browser_x_feed`. The scan can only use the timeline and photo tools in the browser. Radar samples loaded posts and cannot guarantee complete coverage. If sign-in, reading or selection fails, address the reported issue and scan again.
