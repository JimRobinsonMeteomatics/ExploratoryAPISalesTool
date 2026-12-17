# Agent runbook: deploy the ICP Weather Sandbox to HubSpot

For an agent with browser access to the Meteomatics HubSpot account (EU1). Follow in order. Do not skip the guardrails.

## Goal
Replace the module on the public page https://143149497.hs-sites-eu1.com/explore-the-meteomatics-api with the new build, without taking the page down and without risking the live version until it is verified.

## Guardrails
- **Do not publish, swap the module on the live page, overwrite, delete or unpublish anything without the user's explicit "go" in chat.** Steps 1 to 4 change nothing public. Stop and ask before step 5.
- **Never overwrite** `/meteomatics-icp-sandbox` (the live module). Upload the new one under a new name (`meteomatics-icp-sandbox-v2`).
- **Do not touch** `/JR Sandbox/meteomatics-icp-sandbox` (an older copy) or any marketplace module.
- **Do not unpublish or make the live page private.** Test on a clone (clones start as drafts).
- Do not paste or screenshot credentials. Report what you could not do instead of working around it.

## Inputs
- Repo: `JimRobinsonMeteomatics/ExploratoryAPISalesTool`, branch `claude/keen-allen-8hg18n` (PR #1). Latest commit at time of writing: `3b9557b`.
- Build the package: `git checkout claude/keen-allen-8hg18n && node scripts/validate.mjs && node scripts/pack.mjs`. Output: `dist/meteomatics-icp-sandbox.module.zip` (contains `meteomatics-icp-sandbox.module/` with `fields.json`, `meta.json`, `module.html`, `module.css`, `module.js`).
- Live form (the CTA target): `https://2d86ux.share-eu1.hsforms.com/2fN8-z7mbSYyBo7uM3uAQlg`.
- Scoring and routing spec: `HUBSPOT_SCORING.md` in the repo.

## Step 1: Upload the module as v2 (public page unaffected)
1. HubSpot, Content, Design Manager.
2. Create a folder `ICP Sandbox v2` (or use an existing scratch folder).
3. Upload the module so it lands as `meteomatics-icp-sandbox-v2.module`. If you upload the zip, the module extracts with the original name: rename the extracted module folder to `meteomatics-icp-sandbox-v2` **immediately**, and confirm in the file tree that `/meteomatics-icp-sandbox` (the live one) was not replaced (check its "last updated" time did not change).
4. Open the v2 module. Confirm it has these fields: `heading`, `subheading`, `default_icp`, `default_horizon`, `theme`, `eyebrow`, `header_cta_text`, `header_cta_url`, `cta_text`, `cta_url`, `show_dev_tab`, `show_ensemble_toggle`, `track_engagement`, `hubspot_event_name`, `score_warm`, `score_hot`, `seg_enterprise_at`, `seg_strategic_at`, `onepager_url`, `onepager_text`, `product_url`, `product_text`, `disclaimer`. There must be no `load_tailwind`.

## Step 2: Form properties and hidden fields (needed for scoring; does not touch the page)
Follow `HUBSPOT_SCORING.md` sections 2 and 3:
1. Create the 7 contact properties (`mm_engagement_score`, `mm_engagement_tier`, `mm_primary_vertical`, `mm_segment_hint`, `mm_region_hint`, `mm_ae_route`, `mm_signals`). Dropdown options must be exactly as listed there.
2. Add them as **hidden fields** to the form behind the CTA links. Do this as a new form version or a clone first if the form is used elsewhere; ask before editing a form that is live in other places.
3. Test the prefill: open the form URL with `?mm_engagement_score=123&mm_engagement_tier=hot&mm_primary_vertical=energy&mm_segment_hint=strategic&mm_region_hint=EMEA&mm_ae_route=Strategic+AE&mm_signals=lab,cta`, submit with a clearly fake test contact (for example `test+sandbox@example.com`), confirm all 7 properties filled on the contact record, then delete or mark that test contact as the user prefers.

## Step 3: Clone the live page (draft, not public)
1. Find the live page (Content, Website pages, search "explore-the-meteomatics-api"). Note its content ID.
2. Clone it. Name it `Explore the Meteomatics API (v2 test)`, set a clearly different slug (for example `explore-the-meteomatics-api-v2-test`). Confirm the clone is **Draft** and not published.
3. In the clone's editor, replace the existing sandbox module instance with the v2 module. Copy over the existing field values from the original instance first (heading, subheading, theme, CTA text and links), so the copy matches the live page. Keep the form link as above.
4. Leave `onepager_url` and `product_url` blank unless the user gives you the links.

## Step 4: Verify on the clone preview
Use the clone's Preview (desktop and a narrow mobile width). Check each, and record pass or fail:
- [ ] Page renders, no blank module, no console errors (open devtools).
- [ ] Industry cards: Energy, Government, Aviation, Insurance, Retail all switch the content.
- [ ] Charts draw (Chart.js loads from jsDelivr). If charts show a message instead, note the blocked host.
- [ ] Energy: verification table shows; Model Lab "Live forecast + ensemble" draws.
- [ ] Aviation: Trajectory Lab tab appears; "Approach ORD (real data)" shows the chart and the "Reality check" table. The tab is hidden for Energy and Insurance.
- [ ] "Scope your pilot" card: typing a number in a field updates the sentence below it.
- [ ] Value calculator still works.
- [ ] CTA click opens the form and the URL contains `mm_engagement_score`, `mm_engagement_tier`, `mm_primary_vertical`, `mm_ae_route`, `mm_segment_hint`, `mm_region_hint`, `mm_signals` (in the browser address bar, do not submit unless testing as in step 2). After clicking the CTA, the hidden fields should prefill on the form.
- [ ] Nothing on the page shows a score or tier to the visitor (search the page text for "engagement" and "score": the only "score" text should be the scorecards).
- [ ] Light and dark theme both readable.

Report the results table to the user. If anything fails, stop; do not proceed to step 5.

## Step 5: Go live (ONLY after the user says go)
Ask: "Step 4 passed. Swap the module on the live page and publish now?" Then:
1. Open the **live** page in the editor. Note its current revision (so you can restore it).
2. Replace the module instance with v2, copying field values as in step 3.
3. Preview, then Publish.
4. Open https://143149497.hs-sites-eu1.com/explore-the-meteomatics-api in a private window, hard refresh, repeat the key checks from step 4 (render, charts, CTA link params).
5. Leave the old module `/meteomatics-icp-sandbox` in place for rollback. Do not delete the clone until the user says so (unpublish the clone's test slug if it was ever published).

## Rollback
Page, Revision history, restore the revision noted in step 5.1. Or swap the old module back in the editor. The old module is untouched.

## After deploy (separate, ask first)
Build the routing workflow from `HUBSPOT_SCORING.md` section 5. It needs the regional AE names and the enterprise and strategic account lists from sales ops; do not guess them.

## Report back
- Module path and "last updated" of both the v1 and v2 modules.
- The clone's content ID and preview URL.
- The step 4 results table.
- Anything you could not do and why.
