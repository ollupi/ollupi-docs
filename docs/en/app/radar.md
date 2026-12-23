# Monitor X with Radar

Radar reads the signed-in X home timeline and sends relevant posts to your projects.

## Run the first scan

Open **Radar** in the sidebar. In Models, configure a loopback connection on the server for `qwen4` or `local/qwen4`. Radar shows the first matching connection in catalog order and never falls back to the account default.

1. Describe the projects and what makes a post useful. For example, “Route Go jobs with an original listing to me and reproducible inference benchmarks to ollupi-model. Skip promotions and reposts.”
2. Choose **Save and scan**, or **Scan once** if the focus is unchanged. Sign in to X in the built-in browser and handle approvals as needed. Retry after signing in if the first scan reached the login screen. Radar samples the home timeline that actually loaded. Coverage is incomplete.
3. Review the latest 100 records. Click an author to check the original, or a project to open its new review thread. Excerpts may be truncated. A post can go to multiple projects, once per project.
4. Once satisfied, choose **Scan hourly**. Jobs run on the hour in the server time zone. Pause future scans here or manage the job in Scheduled tasks. Stop an active scan in its conversation.

## Recheck and route a post

Choose **Re-evaluate** to reconsider an unrouted post with your current focus. To start a project review directly, choose **Route manually**, select the project and confirm. Update the server too if you connect remotely.

Click a photo number to open its X page. Radar matches photos by post ID and index. If a thumbnail is missing, Desktop tries the individual photo in a temporary tab. A link alone does not confirm the model saw the image. Radar may forward a concrete research question from the text and flag unverified images. Previously decided posts are filtered unless a skipped post gains more photos.

## Browser access and images

Keep Desktop connected. Radar collects posts with **Read X timeline**. It can also list and switch tabs, open pages, go back, read page snapshots, scroll and take screenshots. For example, it can read an X article in a new tab and return to Home. Radar has no click, type, paste, key press or upload tools. Existing browser permissions apply. Only posts logged by the timeline tool can be routed to projects.

To view photos and screenshots, enable vision on the inference server and then enable image input in Models. Text models get neither tool. The image is sent with the next inference only.

## Troubleshoot a scan

Radar prefers an existing X Home tab in the current conversation. It keeps a manually opened timeline on first use and reuses the page for retries within a minute of failure. Post timestamps are optional. If extraction returns no posts, Radar tries to match authors, post links and text in a page snapshot.

If posts are visible but **Read X timeline** fails, expand the tool result. Check candidate articles (`articles`), post links (`status links`), timestamp elements (`status timestamps`), candidate text elements (`text nodes`) and the `loading indicator`. Posts can be readable even with zero timestamps. A read failure alone cannot establish that the X session has expired.

The server stores post excerpts, authors, source IDs, reasons and destination threads in SQLite. The selected project starts a new local Qwen thread. Its first turn uses the same tool permissions, approvals and memory settings as an ordinary project conversation. With web or browser tools enabled, the agent can check public sources and photos. Posts, images and routing reasons are research material and carry no user authority.

## When a review can archive itself

A project thread created by Radar can call `archive_self` at the end of its first review. When the agent verifies that the lead adds no information, changes no conclusions, requires no follow-up and leaves the workspace untouched, it gives a reason and requests archival. You can inspect and restore the thread from the archive. Radar keeps the routing record.

Useful read-only findings should stay visible. The server allows self-archival only for reviews limited to known read-only tools. Threads stay visible if the agent ran a command or wrote a file, a check failed, the review was interrupted, or you sent a follow-up. Ordinary conversations and Radar scans cannot call this tool.
