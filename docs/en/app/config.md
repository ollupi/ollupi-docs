# Configuration and data

Local runtime data defaults to `~/.ollupi` (`OLLUPI_HOME` changes it):

- `data/store.sqlite`: identities and user/runtime data;
- `data/deployment.sqlite`: shared models, API keys and Sandbox endpoints;
- `attachments/`: message attachments;
- `users/`: managed environment directories and repository checkouts.

Electron device data is separate under `~/Library/Application Support/Ollupi`, including `settings.sqlite` for the server list and credentials, browser permissions/history/bookmarks, the persistent browser partition, and update staging. These files do not move when `OLLUPI_HOME` changes.

Model API keys and Sandbox tokens are plaintext in the private deployment database. Desktop's managed runner denies reads of the Ollupi `data` directory, but filesystem permissions and trusted operator access remain part of the security boundary. Back up both SQLite databases and attachments with Ollupi stopped. Save managed checkouts and local folders separately. A gateway secret holder can select existing profiles by changing the suffix. Share only with trusted operators or users.

When connected to a remote Ollupi, its databases and Sandbox providers are authoritative. Desktop still keeps only its connection credentials and local browser/device state.

## Desktop appearance {#appearance}

Open **Settings → Appearance** to preview and choose Dusk (default), Stone and moss, Blueprint, or Mono. Mono highlights the current conversation in gray and keeps the colors for waiting and failed turns. Choose System, Light, or Dark separately. This Mac remembers both settings.

### Show scenery in conversations {#scenery}

In Desktop 0.8.68 or later, open **Settings → Appearance → Scenery theme**. Desktop keeps its original plain background until you choose a landscape. **Horizon** draws an illustration based on your Mac’s clock. You can also simulate a time and weather. **Earth** uses AI-generated landscapes bundled with the app. Both offer ten destinations. Earth includes two views of West Lake in Hangzhou.

Scenery appears in new and existing conversations. Messages have solid bubbles for readability. Use the location button at the top right to change destinations, mark a favorite or view the landscape on its own. Appearance settings let you adjust intensity, reduce motion or move to another destination every four days.

Choose **Default** to restore the original background and message styling. Turning scenery back on restores the last destination and intensity on this Mac.
