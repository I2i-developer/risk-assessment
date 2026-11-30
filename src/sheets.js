async function readApiResponse(response) {
  if (!response.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    throw new Error('The Google Sheets server is unavailable. If using the local preview, restart npm run dev and retry.');
  }
  return response.json();
}
export async function getSheetsStatus(fetcher = fetch) {
  try {
    const response = await fetcher('/api/google-sheets/status', { cache: 'no-store', credentials: 'same-origin' });
    const data = await readApiResponse(response);
    if (response.ok && ['ready', 'not_configured'].includes(data.status)) return data;
    return { status: 'unavailable', message: data.message || 'The Google Sheets connection could not be checked.' };
  } catch (error) { return { status: 'unavailable', message: error.message || 'The Google Sheets connection could not be checked.' }; }
}
export async function saveAssessmentToSheet(record, fetcher = fetch) {
  const response = await fetcher('/api/google-sheets/assessments', {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record),
    signal: AbortSignal.timeout(30000),
  });
  let data;
  try { data = await readApiResponse(response); } catch (error) { throw new Error(error.message || 'The save could not be confirmed. Please retry the same assessment.'); }
  if (!response.ok || data.status !== 'saved' || data.assessmentId !== record.id) throw new Error(data.message || 'Google Sheets did not confirm the save.');
  return data;
}
