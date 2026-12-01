import { readFile, writeFile } from 'node:fs/promises';
import { HEADERS, QUESTIONS, BANDS } from '../src/model.js';
import { DESTINATION } from '../server/sheets-api.js';
const headers = [
  'S. No.',
  'FULL NAME',
  'Age as on Onboarding',
  'On Boarding Date',
  'Risk Profiling Date',
  'EMAIL ID',
  ...HEADERS.slice(4),
  'Last risk profiling date',
  'Status',
];
const config = {
  ...DESTINATION,
  headers,
  onboardingColumn: 4,
  riskDateColumn: 5,
  emailColumn: 6,
  staffColumns: [3, 4, 15, 16],
  ageGroupSheetLabels: ['Below 30 Years', '30 - 45 Years', '45 - 60 Years', 'Above 60'],
  questions: QUESTIONS.map(q => q.options),
  bands: BANDS.map(({ name, min, max }) => ({ name, min, max })),
};
const template = await readFile(new URL('../integrations/google-sheets/Code.template.gs', import.meta.url), 'utf8');
await writeFile(new URL('../integrations/google-sheets/Code.gs', import.meta.url), '// Generated from the profiler scoring guide. Contains no secret.\nvar I2I_CONFIG = ' + JSON.stringify(config, null, 2) + ';\n\n' + template);
console.log(`Prepared Google Apps Script for ${DESTINATION.sheetName}.`);
