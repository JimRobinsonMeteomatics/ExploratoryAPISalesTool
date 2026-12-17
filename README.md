# Meteomatics ICP Weather Sandbox (HubSpot module)

An interactive sandbox that lets a prospect pick an industry (Energy, Aviation, Insurance, Retail), choose a location and compare a 10 km global model against Meteomatics 1 km downscaled data. It is a single, self-contained HubSpot CMS **custom module**: no build step, no page-level dependencies.

```
meteomatics-icp-sandbox.module/   ← the deployable module (this folder is what HubSpot receives)
  meta.json  fields.json  module.html  module.css  module.js
data/snapshot.json                ← reference copy of the real-data snapshot embedded in module.js
scripts/                          ← validate · preview · pack · deploy
```

## Deploy

**Option A: HubSpot CLI (recommended, repeatable)**

```bash
npm install -g @hubspot/cli     # once
hs auth                         # once; creates hubspot.config.yml (git-ignored)
npm run deploy                  # validates, then `hs upload`s to meteomatics/meteomatics-icp-sandbox.module
```

Override the destination with `HS_DEST=my/folder npm run deploy`, or pass `--account=<name>` for a specific portal.

**Option B: Design Manager upload (no tooling)**

```bash
npm run pack                    # → dist/meteomatics-icp-sandbox.module.zip
```

Design Manager → **File → Upload files** → pick the zip (or upload the `.module` folder contents), then add the module to a page via the module picker ("Meteomatics ICP Weather Sandbox").

After the first upload, edit the module instance on the page: heading, default industry, theme, CTA link, tracking, etc. are all fields. Publish the page and hard-refresh.

## Local development

```bash
npm run validate        # syntax, fields ↔ template, CSS scoping, snapshot integrity
npm run preview         # renders dist/preview.html (add `-- --theme=dark --icp=aviation --width=700`)
```

`preview` renders the module's HubL subset on a bare page with an intentionally hostile host stylesheet, so you can check CSS isolation. Charts load from jsDelivr, so you need internet access in the browser.

## What changed in v2

| Area | Change |
|---|---|
| Performance | Removed the Tailwind CDN runtime (nothing used it; it injected ~300 KB of JS into the host page). Chart.js now loads only when the module nears the viewport; Prism only when a code panel is opened. |
| Flow | The UI and data render **immediately** instead of waiting for every CDN script. If the CDN is blocked the module still works and shows a clear chart-unavailable message (and retries on the next load). |
| UI | Brand palette (navy `#003652`, lime `#D0F083`, teal `#1D9A7E`, sky `#57A2BE`, coral `#FF6C55`), a real dark theme (the old "dark" option was identical to light), guided steps, cleaner cards, text-safe contrast, inline SVG icons instead of emoji. |
| Accessibility | Arrow-key navigation on tab lists, tabpanel roles, no duplicate element IDs when several instances share a page, reduced-motion support. |
| Tracking | `track_engagement` was a field with no code behind it. It now emits a `mm:track` DOM event and pushes `mm_*` events to `window.dataLayer`; optionally also a HubSpot custom behavioral event (see below). |
| Data | The Energy presets now match the stored snapshots (North Sea / Storm Amy and Germany solar), so they show real data. Presets with no stored run say "Illustrative data" instead of "custom location". |
| Fields | Removed `load_tailwind`; added `eyebrow` and `hubspot_event_name`; default theme is now `light`. Existing page instances keep working: unknown/removed fields are ignored by HubSpot. |

## Engagement tracking

Events: `icp_selected`, `location_selected`, `custom_location`, `tab_viewed`, `lab_mode`, `snippet_viewed`, `challenge_toggle`, `challenge_guess`, `window_changed`, `ensemble_toggle`, `copy`, `cta_click`. Each carries `icp`, `location`, `tab`, `hours`.

```js
document.addEventListener('mm:track', e => console.log(e.detail.event, e.detail.props));
```

To send them to HubSpot, create a **custom behavioral event** (Enterprise) and put its internal name (e.g. `pe12345678_icp_sandbox`) in the module's *HubSpot custom behavioral event name* field. The interaction name is sent as the `action` property.

## Refreshing the data snapshot

The real-data snapshot lives between `/*SNAPSHOT_START*/ … /*SNAPSHOT_END*/` in `module.js` (reference copy in `data/snapshot.json`). To refresh it, replace the JSON between those markers and run `npm run validate`. The current snapshot was captured 2026-10-05.
