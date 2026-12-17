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

**Baseline.** The zip you supplied was older than the page live at `/explore-the-meteomatics-api`. v2 is built from the zip's clean source with the live-only features ported in (ROI calculator, "Verified against observations" panel, header/footer CTAs with form links, Andalusia / Po Valley / Paris locations and their snapshots), so deploying it does not regress the live page. The custom lat/lon box that the live page had already removed stays removed.

| Area | Change |
|---|---|
| Performance | Removed the Tailwind CDN runtime (nothing used it; it injected ~300 KB of JS into the host page). Chart.js loads only when the module nears the viewport; Prism only when a code panel is opened. |
| Flow | UI and data render **immediately** instead of waiting for every CDN script. If the CDN is blocked the module still works and shows a clear chart-unavailable message. |
| UI | Meteomatics palette (navy `#003652`, lime `#D0F083`, teal `#1D9A7E`, sky `#57A2BE`, coral `#FF6C55`), a real dark theme (the old "dark" option was identical to light), guided steps, text-safe contrast, inline SVG icons instead of emoji, restyled verification and ROI sections. |
| Accessibility | Arrow-key navigation on tab lists, tabpanel roles, no duplicate element IDs when several instances share a page, reduced-motion support. |
| Tracking | `track_engagement` was a field with no code behind it. It now emits a `mm:track` DOM event and pushes `mm_*` events to `window.dataLayer`; optionally also a HubSpot custom behavioral event. |
| Fields | Removed `load_tailwind`; added `eyebrow`, `header_cta_text`, `header_cta_url`, `hubspot_event_name`. Field defaults now equal the live page's text and form links. Default theme is `light`. |

**Known gaps / next steps (by business priority: Energy → US Government → Aviation → Insurance & Ag)**

- Energy is first and is the default; it has the verification study, ROI calculator and the most locations.
- **Government & Public Safety is scaffolded** (second tab, three US presets: Houston, Tampa Bay, Denver Front Range; its own learn copy, alert, scorecard and ROI calculator). It reuses the insurance data engine with public-safety framing and has **no stored real-data snapshot**, so it is badged "Illustrative data". To make it real, add `SNAPSHOT.government.<houston|tampa|denver>` runs (same shape as `SNAPSHOT.insurance`) and confirm the preset profiles and ROI wording with the team; see the `TODO(government)` note in `module.js`.
- There is no Agriculture vertical yet.
- `data/snapshot.json` contains stored runs for `northsea` and `desolar` (Energy) that no preset uses. `pjm` and `germany` have no stored run and show "Illustrative data".

## Engagement tracking

Events: `icp_selected`, `location_selected`, `custom_location`, `tab_viewed`, `lab_mode`, `snippet_viewed`, `challenge_toggle`, `challenge_guess`, `window_changed`, `ensemble_toggle`, `copy`, `cta_click`. Each carries `icp`, `location`, `tab`, `hours`.

```js
document.addEventListener('mm:track', e => console.log(e.detail.event, e.detail.props));
```

To send them to HubSpot, create a **custom behavioral event** (Enterprise) and put its internal name (e.g. `pe12345678_icp_sandbox`) in the module's *HubSpot custom behavioral event name* field. The interaction name is sent as the `action` property.

## Refreshing the data snapshot

The real-data snapshot lives between `/*SNAPSHOT_START*/ … /*SNAPSHOT_END*/` in `module.js` (reference copy in `data/snapshot.json`). To refresh it, replace the JSON between those markers and run `npm run validate`. Captures date from 2026-10-05 and 2026-10-08.

## Trajectory Lab (aviation and transportation)

The **Trajectory Lab** tab compares 1 km and 10 km hazard along a moving vehicle's track: two flights (ATL to ORD, ZRH to LHR) and two ground routes (Dallas to Oklahoma City freight, Houston to San Antonio evacuation). A departure-shift slider shows how exposure changes with timing, and the panel suggests the best departure. The payload shown is a real `get_weather_for_trajectory` request (4D with `altitude` for flights, 3D for ground).

Known gap: the hazard values come from a deterministic illustrative engine (`trajRun` in `module.js`), not a stored API response. To make it real, pull `get_weather_for_trajectory` for each route and replace the engine output. Routes live in the `TRAJ` array; add scenarios there. Verified against the API: `wind_speed_FL350:kn`, `t_FL350:C` and `icing_potential_FL350:idx` work on trajectories. `turbulence_cat_*` does not exist in `mm-us1k`, and `wind_shear_FL300_FL390:ms` is rejected because it spans two heights. A real ATL to ORD pull is saved in `data/trajectory_atl_ord.json`.

The **Approach ORD (real data)** scenario is a stored `get_weather_for_trajectory` response (`data/trajectory_ord_approach.json`, embedded as `ORD_APP`): a 40 km, 3-degree final approach on 17 Dec 2026, 15:20Z. The 1 km model keeps the cloud base at 160 to 1,150 ft the whole way and breaks out about 6 km from the threshold; IFS puts it near 3,600 ft and breaks out about 20 km out. The other three scenarios are still illustrative.

## Engagement score and AE routing (internal)

The goal of the page is a closed contract, so every visit is scored. **The visitor never sees the score.**

| Signal | Points | Cap |
|---|---|---|
| Industry or location chosen | 1 each | 3 / 4 |
| Model Lab opened / live forecast + ensemble | 3 / 2 | once |
| Trajectory Lab opened / scenarios tried | 4 / 3 each | once / 3 |
| Developer tab opened | 5 | once |
| Snippet viewed, challenge guess | 3 each | once per kind |
| Verification table switched | 4 | 2 |
| Payload copied | 6 | 2 |
| Value calculator used | 10 | once |
| Active time (per 30 s) | 1 | 10 |
| CTA clicked | 20 | once |

Tiers: **cold** below 15, **warm** 15 to 39, **hot** 40 and up (module fields `score_warm`, `score_hot`). The vertical with the most points is the visitor's primary vertical, mapped to an AE route: Energy to `route_energy`, Government and Aviation to `route_gov_aviation`, Insurance and Retail to `route_cross`. A hot Energy visitor is flagged `priority`.

How it reaches HubSpot:

1. Create hidden form fields (contact properties) named `mm_engagement_score`, `mm_engagement_tier`, `mm_primary_vertical`, `mm_ae_route` and `mm_signals` on the form behind the CTA links. The CTA URLs carry those exact query parameters, refreshed at click time, so HubSpot prefills them.
2. Build a workflow on the form submission: hot tier, then assign the owner by `mm_ae_route` and notify them with `mm_signals` as context.
3. Optional: set the behavioural event name field, and each scored action also fires a HubSpot custom behavioural event with the score. Every action also lands in `window.dataLayer` (`mm_*`) and as `mm:engagement` DOM events.

Caveat: the weights and thresholds are a starting heuristic, not a fitted model. Once there are closed-won and closed-lost deals with these fields, check which signals separate them and retune. Visitors who read but never click the CTA are only visible through the behavioural event or `dataLayer`, not the form.
