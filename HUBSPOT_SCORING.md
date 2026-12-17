# HubSpot setup: engagement score and AE routing

Self-contained spec for whoever builds this inside HubSpot (a person, or Claude/Muse driving a HubSpot tab). The ICP Weather Sandbox module computes the score in the browser and passes it to HubSpot on the CTA link. Nothing here is visible to the visitor.

**Goal:** a closed contract. The score says how interested a visitor is and who should own them.

## 1. How the score works (computed by the module)

`points = base × multiplier`.

| Multiplier | Applies to | Examples (base × mult = points) |
|---|---|---|
| 1x | Browsing and time | Industry chosen 2×1, location 2×1, snippet viewed 3×1, challenge started 2×1, 30 s of active time 1×1 (max 15) |
| 2x | Deliberate exploration, resources | Model Lab / Trajectory Lab / Developer tab opened 4×2, live forecast 3×2, ensemble 3×2, trajectory scenario 3×2 (max 3), verification table 3×2 (max 2), payload copied 4×2 (max 2), **one-pager clicked 10×2**, **product page clicked 10×2** (max 2 each) |
| 3x | Typing in their own numbers | Each distinct field they fill (solar farms, wind farms, grid ops centres, power-line km, flights per day, stores, calculator inputs…) 5×3 = 15, up to 8 fields |
| 5x | Asking for a call | Any CTA click 10×5 = 50 (once) |

Tiers (module fields, tunable): **warm ≥ 25, hot ≥ 60**.

**Primary vertical:** the industry that earned the most points: `energy`, `government`, `aviation`, `insurance`, `retail`. Energy is the org priority, then US Government, Aviation, then cross-industry.

**Size read** (`mm_segment_hint`): asset counts they typed × weights, summed. `commercial` below 50, `enterprise` from 50, `strategic` from 250 (module fields). It is a hint from self-reported numbers only.

**Region hint** (`mm_region_hint`): `Americas`, `EMEA`, `APAC` or `Unknown`, from the browser time zone. A fallback only.

**Route** (`mm_ae_route`): `Commercial AE · <region>` for commercial accounts (AEs are regional), `Enterprise AE` or `Strategic AE` otherwise (owned beyond region).

## 2. Create the contact properties (Settings, Properties, Contact, group "Weather sandbox")

| Label | Internal name | Type |
|---|---|---|
| Sandbox engagement score | `mm_engagement_score` | Number |
| Sandbox engagement tier | `mm_engagement_tier` | Dropdown: cold, warm, hot |
| Sandbox primary vertical | `mm_primary_vertical` | Dropdown: energy, government, aviation, insurance, retail |
| Sandbox segment hint | `mm_segment_hint` | Dropdown: commercial, enterprise, strategic |
| Sandbox region hint | `mm_region_hint` | Dropdown: Americas, EMEA, APAC, Unknown |
| Sandbox AE route | `mm_ae_route` | Single-line text |
| Sandbox signals | `mm_signals` | Single-line text |

## 3. Add hidden fields to the form behind the CTAs

Form: the one at `https://2d86ux.share-eu1.hsforms.com/2fN8-z7mbSYyBo7uM3uAQlg`. Add the seven properties above as **hidden fields**. The module appends these exact query parameters to every CTA link, refreshed at click time, so HubSpot prefills the hidden fields:

`mm_engagement_score`, `mm_engagement_tier`, `mm_primary_vertical`, `mm_ae_route`, `mm_segment_hint`, `mm_region_hint`, `mm_signals` (plus `utm_source=icp-sandbox`, `utm_campaign=<industry>`).

**Test:** open the form URL with `?mm_engagement_score=123&mm_engagement_tier=hot&mm_primary_vertical=energy&mm_segment_hint=strategic&mm_region_hint=EMEA&mm_ae_route=Strategic+AE&mm_signals=lab,cta`, submit a test contact, confirm all seven properties are filled on the contact record.

## 4. Product-page views (the other 2x)

The module only sees clicks on its own one-pager and product links. Visits to Meteomatics product pages elsewhere on the site are only visible to HubSpot. Add them as a HubSpot score rule so they count too:

1. Create a score property (Settings, Properties, Contact, "HubSpot score" type) named `Sandbox site score`.
2. Positive rule: *Page view, URL contains* the product path(s) (for example `/products`), **+20 per page, max 40** (same as 10×2).
3. Optional: also +20 for a one-pager download from the website itself.

Use `mm_engagement_score` + `Sandbox site score` for the combined view (a calculated property or a workflow copy). The tiers in section 1 apply to the combined number.

## 5. Routing workflow (Automation, Workflows, contact-based, trigger: form submission)

1. **Re-check segment from HubSpot data first.** If the associated company is flagged strategic or enterprise (company property or named-account list), use that; otherwise fall back to `mm_segment_hint`. Company data beats the module's hint.
2. **Branch on segment**
   - Strategic: assign the strategic account owner (named account) and notify them.
   - Enterprise: assign the enterprise AE owner (round-robin or named list) and notify them.
   - Commercial: branch on **region**. Use the contact's IP country or company country first, `mm_region_hint` only if both are empty. Assign the regional commercial AE for that region.
3. **Priority:** if `mm_engagement_tier` = hot and `mm_primary_vertical` = energy, create a high-priority task due same day. Government and Aviation next, then cross-industry.
4. **Notification body:** include `mm_engagement_score`, `mm_primary_vertical`, `mm_signals` and the page the form was submitted from, so the AE can open with what the visitor actually explored (their footprint, the calculator, the trajectory they tried).
5. Cold or warm submissions with no CTA are not routed to AEs; nurture them.

Regional AE names, enterprise list and strategic list are not defined in this repo. Whoever builds the workflow needs them from sales ops.

## 6. Calibrate

The weights and thresholds are a starting heuristic, not a fitted model. After a quarter, compare `mm_engagement_score`, `mm_signals` and tier between closed-won and closed-lost, then retune the thresholds (module fields) and the bases (`engRule` in `module.js`).

Known limit: visitors who read but never submit the form are only visible through the optional HubSpot behavioural event (module field "HubSpot custom behavioral event name") or `dataLayer`, not through the form fields.
