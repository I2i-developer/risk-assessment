# Graph Report - ideas2invest-vercel-source  (2026-11-30)

## Corpus Check
- 25 files · ~11,964 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 172 nodes · 314 edges · 11 communities (10 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d95bf47f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- sheets-api.js
- model.js
- main.js
- package.json
- Ideas2Invest risk assessment
- vercel.json
- sheets.js
- build.mjs
- check-worker.mjs

## God Nodes (most connected - your core abstractions)
1. `handleSheetsApi()` - 11 edges
2. `icon()` - 10 edges
3. `result()` - 9 edges
4. `schemes()` - 9 edges
5. `BANDS` - 9 edges
6. `Ideas2Invest risk assessment` - 9 edges
7. `shell()` - 8 edges
8. `evaluate()` - 8 edges
9. `indiaDate()` - 8 edges
10. `createLocalSheetsMiddleware()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `createLocalSheetsMiddleware()` --indirect_call--> `req()`  [INFERRED]
  server/local-sheets.js → tests/sheets.test.js
- `createLocalSheetsMiddleware()` --indirect_call--> `request()`  [INFERRED]
  server/local-sheets.js → tests/vercel.test.js
- `fetch()` --calls--> `handleVercelSheets()`  [EXTRACTED]
  api/google-sheets/assessments.js → server/vercel-sheets.js
- `fetch()` --calls--> `handleVercelSheets()`  [EXTRACTED]
  api/google-sheets/status.js → server/vercel-sheets.js
- `configurePreviewServer()` --calls--> `createLocalSheetsMiddleware()`  [EXTRACTED]
  vite.config.js → server/local-sheets.js

## Import Cycles
- None detected.

## Communities (11 total, 1 thin omitted)

### Community 0 - "sheets-api.js"
Cohesion: 0.12
Nodes (22): fetch(), fetch(), createLocalSheetsMiddleware(), DESTINATION, encoder, handleSheetsApi(), invokeSheet(), isConfigured() (+14 more)

### Community 1 - "model.js"
Cohesion: 0.17
Nodes (21): config, headers, createWorkbook(), downloadAssessment(), downloadBlob(), recordAssessment(), answerText(), BANDS (+13 more)

### Community 2 - "main.js"
Cohesion: 0.19
Nodes (24): app, button(), catalogueTemplate, dateLabel(), details(), dialog(), esc(), gauge() (+16 more)

### Community 3 - "package.json"
Cohesion: 0.08
Nodes (24): esbuild, exceljs, lucide, dependencies, exceljs, lucide, devDependencies, esbuild (+16 more)

### Community 4 - "Ideas2Invest risk assessment"
Cohesion: 0.09
Nodes (20): Apply the date, email and hidden-ID update, Connect the risk profiler to Google Sheets, Expected headers, One-time owner setup, Server configuration, Verification limits, What gets saved, Deploy the risk profiler on Vercel (+12 more)

### Community 6 - "vercel.json"
Cohesion: 0.25
Nodes (7): maxDuration, buildCommand, framework, functions, api/google-sheets/*.js, outputDirectory, $schema

### Community 7 - "sheets.js"
Cohesion: 0.48
Nodes (6): checkSheetsConnection(), saveToSheet(), updateSheetsPanel(), getSheetsStatus(), readApiResponse(), saveAssessmentToSheet()

### Community 8 - "build.mjs"
Cohesion: 0.40
Nodes (3): assets, manifest, types

## Knowledge Gaps
- **57 isolated node(s):** `name`, `version`, `private`, `type`, `dev` (+52 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `indiaDate()` connect `sheets-api.js` to `model.js`, `main.js`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Why does `BANDS` connect `model.js` to `main.js`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _57 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `sheets-api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12299465240641712 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Should `Ideas2Invest risk assessment` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `flow.test.js` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._