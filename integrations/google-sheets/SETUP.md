# Connect the risk profiler to Google Sheets

Destination: the supplied spreadsheet, tab **Latest Risk Profiling**.

The owner completed authorization and deployment. A signed read-only probe confirmed the destination and all 13 headers. An actual client append still needs its Saved confirmation. The steps below document setup for future maintenance.

## One-time owner setup

1. Open your [Google Sheet](https://docs.google.com/spreadsheets/d/1QeDRr1ZvtopKCCvuMf1oeJ33KWEAU3g0ByRYgdNifQ8) and choose **Extensions > Apps Script**.
2. Paste the contents of `Code.gs` from this folder into the script editor, replacing only the default starter code. If the project already contains your own scripts, add this in a new script file and resolve any existing `doGet`/`doPost` functions before deploying.
3. Open **Project Settings > Script properties** and add `RISK_PROFILER_SECRET`. Its value is the text after `=` in the local, ignored file `.local/google-sheets.env` in the profiler project. Do not paste this secret into chat, put it in the website's JavaScript, or include it in the source repository.
4. Select and run **setupRiskProfiler** once. Complete Google's authorization as the spreadsheet owner.
5. The setup checks the first 13 headers. It adds one **Assessment ID** column after the existing columns if absent (normally column N) and hides it to keep it out of the visible sheet. The ID still prevents duplicate rows after retries. Setup also formats the two date columns as **DD/MM/YY** and replaces existing email values with the masked form, e.g. `ja*****@gmail.com`. Other existing fields are retained. Email formulas cause setup to stop before masking, so they can be reviewed. If header validation fails, provide that message for mapping rather than renaming or deleting columns.
6. Choose **Deploy > New deployment > Web app**. Set **Execute as: Me** and **Who has access: Anyone**. The web endpoint validates a signed request before accessing the sheet; the spreadsheet itself should remain private. If your Workspace organization disallows this deployment mode, stop and tell us so an approved alternative can be used.
7. Copy the **Web app URL** ending in `/exec` and send that URL in chat. Do not send the signing secret. The URL will be configured as a server-side setting and the connection checked before reporting it as live.

Google may present its own authorization or app-review screens; the owner must complete those themselves. Do not proceed through security warnings you do not understand.

## Expected headers

Columns A-M match the Google Sheet headers supplied by the owner, in order:

1. SNO
2. FULL NAME
3. On Boarding Date
4. Risk Profiling Date
5. EMAIL ID
6. Q1. Age Group
7. Q2.What best describes your income levels?
8. Q3.Investment Horizon
9. Q4.Reaction to 20% Portfolio Fall
10. Q5.Your investment knowledge is best described as
11. Q6. If you receive a lump sum amount of money. How would you invest it?
12. SCORE
13. Profile

The script ignores case, spaces and punctuation when comparing these headers. Different names or order require an explicit mapping update after inspection. This mapping uses the owner's pasted headers; direct inspection of the live sheet is still pending.

## What gets saved

After six answers, the client reviews the result, acknowledges it, and clicks **View suggested categories**. That click initiates saving. The 13 fields are appended as one row along with a hidden Assessment ID. **Risk Profiling Date (D)** uses the completion day in Asia/Kolkata and displays as **DD/MM/YY**, e.g. `30/11/26`. **On Boarding Date (C)** is left blank because the profiler does not collect it, but also uses that date format when a date is entered. **EMAIL ID (E)** stores at most the first two characters, five asterisks and the full domain. It does not store the complete email in this tab. A retry with the same ID returns the existing row; different answers under that ID are rejected. Hiding an ID is a display preference; editors can unhide it.

## Apply the date, email and hidden-ID update

1. Replace the profiler code in Apps Script with the latest generated `Code.gs`, then save. Keep the existing Script properties.
2. Run `setupRiskProfiler`. This masks existing email entries, formats dates and hides the ID column. The masked email cells no longer retain the original complete email values.
3. Choose **Deploy > Manage deployments**, select the current web app, click **Edit** (pencil), choose **New version**, and click **Deploy**. This retains the same `/exec` URL, so no connection setting needs changing.
4. New completed assessments will use the new output. A connection probe alone does not apply the migration or verify formatting.

The page shows **Saved** only after the Google endpoint acknowledges the matching ID and row. A failed, timed-out or unavailable connection leaves Excel download available and does not pretend the data was saved.

The Excel export retains the original template's 12 columns and its detailed report includes consent/acknowledgement timestamps and methodology. The Google tab uses the owner's 13-column layout plus the technical Assessment ID; it does not create a separately certified compliance record.

## Server configuration

For the local Vite preview, the ignored `.env.local` contains `SHEETS_WEB_APP_URL`. The server reads the secret from ignored `.local/google-sheets.env`. Run `npm run dev` or `npm run preview` and keep the address on `127.0.0.1`/localhost; a plain static server has no saving API. Restart Vite after changing settings. The local server validates loopback access and same-origin writes. Neither local configuration file is uploaded or included in the browser bundle.

- `SHEETS_WEB_APP_URL`: the owner-deployed `/exec` URL, kept server-side.
- `SHEETS_SIGNING_SECRET`: a secret shared with Apps Script's `RISK_PROFILER_SECRET` property.
- `SITE_ORIGIN`: the profiler's published origin, used to check write requests.

The server secret has been prepared for this integration. No Google account token, password, or client assessment is embedded in the frontend. The server fixes the destination spreadsheet/tab and recalculates the score. It accepts writes from signed-in Site visitors with same-origin JSON requests and acknowledged assessments. The Site remains private under its existing access policy.

## Verification limits

Automated tests exercise authentication, origin validation, score integrity, signatures, destination restrictions, response handling, duplicate prevention, formula-like text, and the six-question/Excel flow. These tests use fixtures and do not prove live Google authorization, actual headers or hosted append success. Those checks remain pending the owner's deployment and connection URL.

Reference: [Google Apps Script web apps](https://developers.google.com/apps-script/guides/web).
