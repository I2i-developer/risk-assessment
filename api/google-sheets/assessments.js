import { handleVercelSheets } from '../../server/vercel-sheets.js';

export default {
  fetch(request) { return handleVercelSheets(request, process.env); },
};
