# Deploy the risk profiler on Vercel

The frontend builds into `dist/client/index.html`. A deployment serving `dist` instead will not find the homepage. `vercel.json` selects the correct folder and a Vercel-specific build. Google Sheets uses the two Node functions in `api/google-sheets/`; the Cloudflare Worker build is used by the existing Sites publication.

## Project settings

Deploy the source folder that contains `package.json`, `vercel.json`, `index.html`, `api/`, `src/` and `server/` together.

| Setting | Value |
| --- | --- |
| Root Directory | `risk-profile-app` if the repository contains that folder; `.` if package.json is at the repository root |
| Framework Preset | Vite |
| Build Command | `npm run build:vercel` |
| Output Directory | `dist/client` |
| Install Command | `npm ci` |
| Node.js Version | 22.x |

The checked-in `vercel.json` supplies the framework, build command and output directory. A static `dist` upload alone cannot deploy the API functions. Include the source files in your repository/import.

## Google Sheets environment variables

In Vercel's Project Settings > Environment Variables, add these server-only values to the intended deployment environment, then redeploy:

| Name | Value |
| --- | --- |
| `SHEETS_WEB_APP_URL` | Your existing Google Apps Script web app URL ending `/exec` |
| `SHEETS_SIGNING_SECRET` | The same value as the Apps Script `RISK_PROFILER_SECRET` property, available locally after `=` in `.local/google-sheets.env` |
| `SITE_ORIGIN` | The exact HTTPS origin of your Vercel website, e.g. `https://your-project.vercel.app` |

Use the Vercel site's origin for this deployment. Do not copy the existing chatgpt.site origin. Avoid paths or a trailing slash. If using a custom domain, enter that domain's origin. An explicitly configured production origin rejects saves from another preview domain; use the appropriate Preview environment value when testing there.

Mark the signing secret as sensitive in Vercel. Never use a `VITE_` prefix, commit the local secret file, paste its value into chat, or put it in `vercel.json`. `.vercelignore` excludes local settings, graph data, generated builds and Sites metadata from uploads.

The standalone Vercel client form accepts public submissions; Google requests are signed only by the server. Request origin, assessment size, score, acknowledgement and destination checks still apply. The existing private Sites publication continues to require Sites sign-in.

## Verify the new deployment

1. Visit `/` and check the questionnaire opens.
2. Visit `/api/google-sheets/status` on the same domain. A working connection returns `status: ready` and `sheetName: Risk Profiling as on onboarding`.
3. Complete an assessment and look for the Saved confirmation and its row in the Google tab. Do not treat successful deployment or a ready probe as proof of a completed append.

The onboarding tab change also requires publishing the matching Apps Script version. Follow [the sheet setup guide](google-sheets/SETUP.md#switch-the-existing-deployment-to-the-onboarding-tab).

The older message “The Google connection secret needs to be checked” also appears when the app and Apps Script request different tabs. Publish the current source to Vercel and a new version of the existing Apps Script deployment. Check that `SHEETS_WEB_APP_URL` uses that deployment's `/exec` URL. If both versions are current and Google still rejects a signed request, compare Vercel's `SHEETS_SIGNING_SECRET` with the Apps Script property `RISK_PROFILER_SECRET` privately.

References: [Vercel build configuration](https://vercel.com/docs/project-configuration/vercel-json#outputdirectory), [Node.js functions](https://vercel.com/docs/functions/runtimes/node-js).
