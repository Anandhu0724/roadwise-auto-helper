<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Architecture
- The product is the Expo app in `expo/`; the web app is only its backend, because the owner asked for an iPhone and Android app.
- Maps run bundled Leaflet (`expo/lib/leaflet-source.ts`) in a web view on OpenStreetMap, so no key is needed and no code is fetched at runtime.
- Vehicles are built in plain three.js (`expo/lib/vehicle-model.ts`), shared by `Scene3D` on phones and WebGL in the browser, so no model files are needed.
- A drive is measured on the phone (`expo/lib/drive.ts`) and only its totals are saved; a database trigger adds the distance to the odometer, so the two can never disagree.
- Store screenshots use the sample-data mode in `expo/lib/sample-data.ts` (`?lovable-sample-data=1`), so they never show a real driver's records.
