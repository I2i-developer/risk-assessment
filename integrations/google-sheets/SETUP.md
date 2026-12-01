# Connect the risk profiler to Google Sheets

New assessments go to the **Risk Profiling as on onboarding** tab in the supplied spreadsheet. For an existing web app, follow the [test and update steps](#test-and-update-the-existing-deployment).

## One-time owner setup

1. Open your [Google Sheet](https://docs.google.com/spreadsheets/d/1QeDRr1ZvtopKCCvuMf1oeJ33KWEAU3g0ByRYgdNifQ8) and choose **Extensions > Apps Script**.
2. Paste the contents of `Code.gs` from this folder into the script editor, replacing only the default starter code. If the project already contains your own scripts, add this in a new script file and resolve any existing `doGet`/`doPost` functions before deploying.
3. Open **Project Settings > Script properties** and add `RISK_PROFILER_SECRET`. Its value is the text after `=` in the local, ignored file `.local/google-sheets.env` in the profiler project. Do not paste this secret into chat, put it in the website's JavaScript, or include it in the source repository.
4. Select and run **setupRiskProfiler** once. Complete Google's authorization as the spreadsheet owner.
5. Setup checks the 16 headers in A–P and adds a hidden **Assessment ID** column after the last used column if needed (normally Q). The ID prevents duplicate rows after retries. If header validation fails, the error identifies the column that needs mapping.
6. Choose **Deploy > New deployment > Web app**. Set **Execute as: Me** and **Who has access: Anyone**. The web endpoint validates a signed request before accessing the sheet; the spreadsheet itself should remain private. If your Workspace organization disallows this deployment mode, stop and tell us so an approved alternative can be used.
7. Copy the **Web app URL** ending in `/exec` and send that URL in chat. Do not send the signing secret. The URL will be configured as a server-side setting and the connection checked before reporting it as live.

Google may present its own authorization or app-review screens; the owner must complete those themselves. Do not proceed through security warnings you do not understand.

## Expected headers

| Column | Header |
| --- | --- |
| A | S. No. |
| B | FULL NAME |
| C | Age as on Onboarding |
| D | On Boarding Date |
| E | Risk Profiling Date |
| F | EMAIL ID |
| G | Q1. Age Group |
| H | Q2.What best describes your income levels? |
| I | Q3.Investment Horizon |
| J | Q4.Reaction to 20% Portfolio Fall |
| K | Q5.Your investment knowledge is best described as |
| L | Q6. If you receive a lump sum amount of money. How would you invest it? |
| M | SCORE |
| N | Profile |
| O | Last risk profiling date |
| P | Status |

The script ignores case, spaces and punctuation when comparing these headers. Different names or order require an explicit mapping update after inspection. This mapping uses the owner's pasted headers; direct inspection of the live sheet is still pending.

## What gets saved

After six answers, the client reviews the result, acknowledges it, and clicks **View suggested categories**. That click appends one row with a hidden Assessment ID. **Risk Profiling Date (E)** uses the completion day in Asia/Kolkata. Both date columns D and E display as **DD/MM/YY**. The profiler writes a masked **EMAIL ID (F)** containing at most the first two characters, five asterisks and the full domain.

The profiler leaves **Age as on Onboarding (C)**, **On Boarding Date (D)**, **Last risk profiling date (O)** and **Status (P)** blank for staff. The selected age group goes in G using the sheet's dropdown values `Below 30 Years`, `30 - 45 Years`, `45 - 60 Years`, or `Above 60`. A retry with the same ID returns the existing row even after staff fill those four fields. The script rejects a retry with different assessment answers.

## Test and update the existing deployment

1. Open **Extensions > Apps Script**, replace the profiler's `Code.gs` with the latest generated `Code.gs`, and save. Use the existing `RISK_PROFILER_SECRET` script property.
2. In the function dropdown, select `setupRiskProfiler` and click **Run**. In the execution log, confirm `status: ready`, the onboarding tab name, and the Assessment ID column.
3. Select `testRiskProfilerSave` and click **Run** once. A successful run appends a row named **TEST ONLY - Ideas2Invest Sheets verification** with a dummy email. Confirm the row in the onboarding tab. If it fails, copy the exact error from **Execution log** before publishing. This test runs the saved editor code using the account that runs it. The final website test checks the deployed web app's execution account.
4. After the editor test succeeds, choose **Deploy > Manage deployments**. Select the active web app, click **Edit** (pencil), choose **New version**, and click **Deploy**. Verify that the `/exec` URL matches the one Vercel already uses.
5. Check that `/api/google-sheets/status` returns `ready` for **Risk Profiling as on onboarding**. Submit a test assessment through the live website, wait for **Saved**, and verify the reported row in the tab.

The page shows **Saved** only after the Google endpoint acknowledges the matching ID and row. A failed, timed-out or unavailable connection leaves Excel download available and does not pretend the data was saved.

The Excel export uses the original template's 12 columns. Its detailed report includes consent and acknowledgement timestamps and the methodology version.

## Server configuration

For the local Vite preview, the ignored `.env.local` contains `SHEETS_WEB_APP_URL`. The server reads the secret from ignored `.local/google-sheets.env`. Run `npm run dev` or `npm run preview` and keep the address on `127.0.0.1`/localhost; a plain static server has no saving API. Restart Vite after changing settings. The local server validates loopback access and same-origin writes. Neither local configuration file is uploaded or included in the browser bundle.

- `SHEETS_WEB_APP_URL`: the owner-deployed `/exec` URL, kept server-side.
- `SHEETS_SIGNING_SECRET`: a secret shared with Apps Script's `RISK_PROFILER_SECRET` property.
- `SITE_ORIGIN`: the profiler's published origin, used to check write requests.

The server secret has been prepared for this integration. No Google account token, password, or client assessment is embedded in the frontend. The server fixes the destination spreadsheet/tab and recalculates the score. It accepts writes from signed-in Site visitors with same-origin JSON requests and acknowledged assessments. The Site remains private under its existing access policy.

## Verification limits

Automated tests use fixtures to verify the save path, column mapping, and duplicate prevention. Use the editor test and the live website submission to verify the Google deployment.

Reference: [Google Apps Script web apps](https://developers.google.com/apps-script/guides/web).
