# Ideas2Invest risk assessment

HTML, Tailwind CSS 4 and vanilla JavaScript. Uses Plus Jakarta Sans throughout and the Ideas2Invest brand colours: navy `#003366` and green `#28A745`.

## Run

Requires Node.js 20.19+ or 22.12+.

```powershell
npm install
npm run dev
```

Open the URL printed by Vite. `npm run build` produces frontend assets in `dist/client` and a Worker at `dist/server/index.js` that serves those assets and the Google Sheets API. Do not open the source HTML as a local file. `npm run preview` previews only the frontend; hosted saving is checked separately.

```powershell
npm test
npm run build
npm run preview
```

## Client flow

1. Enter full name and email and give processing consent.
2. Answer the six questions from the reference workbook's Scoring guide.
3. The sixth answer leads directly to the score and risk profile. Review responses and acknowledge the assessment.
4. Confirm the assessment to view indicative categories, save to the connected Google Sheet, and download a genuine `.xlsx` copy. Google saving remains unavailable until the owner completes the one-time setup.

The extra context/suitability form has been removed at the owner's request. The client experience collects exactly six scored answers. It does not collect goals, reserves, affordability or separate capacity-for-loss answers, and does not invent these values in the report. Individual scheme suitability requires a separate distributor review. Named schemes are not selected for these six-question records.

## Scoring

| Profile | Score |
| --- | --- |
| Conservative | 6-8 |
| Moderate | 9-12 |
| Moderate - Aggressive | 13-17 |
| Aggressive | 18-24 |

All four bands were confirmed by the distributor on 7 November 2026. This resolves the reference workbook's date-converted cells B38/B39. The confirmed guide is authoritative over inconsistent historical sample results.

Each of the six questions contributes 1-4 points without weighting. The age ranges overlap at 45 in the reference; the interface directs age-45 clients to 45-60. Short horizons and conflicting loss/return responses can flag a distributor discussion. Methodology version `I2I-2026.11-v3` records the six-question-only flow; the confirmed score bands are unchanged.

The four-band client indicator is distinct from an official scheme Riskometer. There is no claimed regulatory conversion between them.

## Data and Excel

The current assessment stays in tab memory. After client consent and acknowledgement, a connected server relays the result to Ideas2Invest's Google Sheet. Reloading or closing the tab clears local memory but does not delete saved Google Sheet rows or downloaded files. No automatic email or analytics are sent. Google Fonts receives ordinary font requests. Keep downloaded files secure.

`Sheet1` retains the original 12 columns: SNO, FULL NAME, DATE, EMAIL ID, Q1-Q6, SCORE and Profile. Dates use the assessment completion day in `Asia/Kolkata`. The detail sheet records answers and points, methodology, consent/acknowledgement timestamps, review flags and the scope of information actually collected.

The supplied workbook's existing client records are not included in the project or deployment.

## Responsive interface

The main screens use concise headings, larger supporting text, 16px inputs, and larger action/answer text. Phones use a compact horizontal progress tracker and full-width actions. Tablets use a full-width assessment. Desktop screens use a sidebar and assessment panel. Styling is in `src/brand-ui.css`.

Keyboard focus, reduced motion, forced colours, print layouts and viewport-sized dialogs are supported. Browser visual verification remains unavailable because the browser-access host is not connected in this environment.

## Verification

Tests cover all 4,096 answer combinations, score boundaries, invalid/incomplete answers, India date boundaries, catalogue validation/filtering for previously reviewed records, Excel serialization/reopen, six-question exports without fabricated supplemental answers, and the event-driven six-question-to-result-to-download flow using a lightweight document test harness. This harness does not verify browser rendering.

## Regulatory and operational scope

This implementation is not certification of compliance with all SEBI/AMFI rules. The scoring method is internal, not a prescribed regulatory scoring model. Before client rollout, review the questionnaire and business process with the firm's compliance professional. Final scheme suitability, current AMC disclosures, commission/conflict disclosures and any identity, KYC or guardian requirements need their appropriate operational workflows.

If centrally retaining records, add authenticated staff access, server validation, secure storage, defined retention and a tamper-evident record history. A checkbox timestamp is not a verified electronic signature. SIF products need a separate eligibility and suitability process.

References checked 7 November 2026:

- [AMFI Code of Conduct for Mutual Fund Distributors, April 2022](https://www.amfiindia.com/Themes/Theme1/downloads/RevisedCodeofConductforMutualFundDistributors-April2022.pdf)
- [SEBI Master Circular for Mutual Funds, 20 March 2026](https://www.sebi.gov.in/legal/master-circulars/mar-2026/master-circular-for-mutual-funds_100491.html)
- [SEBI Product Labelling: Risk-o-meter, 5 October 2020](https://www.sebi.gov.in/legal/circulars/oct-2020/circular-on-product-labeling-in-mutual-fund-schemes-risk-o-meter_47796.html)
- [Ideas2Invest branding](https://www.ideas2invest.com/)

## Google Sheets connection

For Vercel hosting, use [the Vercel deployment guide](integrations/VERCEL.md). `vercel.json` serves `dist/client` and `api/google-sheets/` supplies the saving endpoints. Runtime environment values must be configured separately in Vercel.

New assessments go to the **Risk Profiling as on onboarding** tab in the supplied spreadsheet. The client displays connection/saving/error/saved status, and the server recalculates scores and signs Google requests. Saving starts only from the acknowledgement/continue action, never during page rendering or a read request. The Apps Script checks headers and serializes appends using a lock. Assessment ID is written with the result to prevent duplicate rows.

For the onboarding tab, [run setup and deploy the generated Apps Script](integrations/google-sheets/SETUP.md#switch-the-existing-deployment-to-the-onboarding-tab) to validate its 16 headers. The app confirms an append by showing **Saved** after Google Sheets acknowledges the row.

Connection secrets are server-only and excluded from source. The local ignored `.local/google-sheets.env` is for the owner to copy the signing secret into Script properties; do not upload it or paste its contents in chat.

`npm run dev` and `npm run preview` include the local Sheets server. Put `SHEETS_WEB_APP_URL` in ignored `.env.local`; the server reads the signing secret from `.local/google-sheets.env` or server-only `SHEETS_SIGNING_SECRET`. Restart Vite after changing these settings. Both previews bind to loopback, and the local relay rejects remote peers/hosts and foreign-origin writes. The published Worker retains Sites authentication and hosted settings. A plain static file server cannot save assessments.
