import { readFile, writeFile } from 'node:fs/promises';
import { HEADERS, QUESTIONS, BANDS } from '../src/model.js';
import { DESTINATION } from '../server/sheets-api.js';
// Google Sheets has an additional onboarding date; keep the original Excel schema.
const headers = [...HEADERS.slice(0, 2), 'On Boarding Date', 'Risk Profiling Date', ...HEADERS.slice(3)];
const config = { ...DESTINATION, headers, onboardingColumn: 3, riskDateColumn: 4, emailColumn: 5, questions: QUESTIONS.map(q => q.options), bands: BANDS.map(({name,min,max})=>({name,min,max})) };
const template = await readFile(new URL('../integrations/google-sheets/Code.template.gs', import.meta.url), 'utf8');
await writeFile(new URL('../integrations/google-sheets/Code.gs', import.meta.url), '// Generated from the profiler scoring guide. Contains no secret.\nvar I2I_CONFIG = ' + JSON.stringify(config, null, 2) + ';\n\n' + template);
console.log('Prepared Google Apps Script for Latest Risk Profiling.');
