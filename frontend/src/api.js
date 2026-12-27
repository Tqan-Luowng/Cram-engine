const BASE = '/api';

async function req(url, options = {}) {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export const api = {
  health: () => req('/health'),
  listDecks: () => req('/decks'),
  getDeck: (id) => req(`/decks/${encodeURIComponent(id)}`),
  previewImport: (raw, title) => req('/decks/preview', { method: 'POST', body: JSON.stringify({ raw, title }) }),
  importDeck: (raw, title) => req('/decks/import', { method: 'POST', body: JSON.stringify({ raw, title }) }),
  recordAnswer: (deckId, payload) => req(`/decks/${encodeURIComponent(deckId)}/answer`, { method: 'POST', body: JSON.stringify(payload) }),
  patchQuestion: (deckId, qid, patch) => req(`/decks/${encodeURIComponent(deckId)}/question/${encodeURIComponent(qid)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  bulkBucket: (deckId, qids, bucket) => req(`/decks/${encodeURIComponent(deckId)}/bulk-bucket`, { method: 'POST', body: JSON.stringify({ qids, bucket }) }),
  patchProgress: (deckId, patch) => req(`/decks/${encodeURIComponent(deckId)}/progress`, { method: 'PATCH', body: JSON.stringify(patch) }),
  resetDeck: (deckId, level) => req(`/decks/${encodeURIComponent(deckId)}/reset`, { method: 'POST', body: JSON.stringify({ level }) }),
  // Subject Guides Library (Tài liệu)
  listGuides: () => req('/guides'),
  getGuide: (id) => req(`/guides/${encodeURIComponent(id)}`),
  importGuide: (raw) => req('/guides/import', { method: 'POST', body: JSON.stringify({ raw }) }),
  patchGuideProgress: (guideId, topicId, status, kind = 'topic') =>
    req(`/guides/${encodeURIComponent(guideId)}/progress`, {
      method: 'PATCH',
      body: JSON.stringify(kind === 'problem' ? { problemId: topicId, status, kind: 'problem' } : { topicId, status, kind: 'topic' }),
    }),
  // CortexPrep API integration
  cortexHealth: () => req('/cortex/health'),
  cortexListDocuments: () => req('/cortex/documents'),
  cortexExportBundle: (docId) => req(`/cortex/documents/${encodeURIComponent(docId)}/export-bundle`),
  cortexDeleteDocument: (docId) => req(`/cortex/documents/${encodeURIComponent(docId)}`, { method: 'DELETE' }),
  cortexIngestFile: async (file) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${BASE}/cortex/ingest`, { method: 'POST', body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  },
  cortexCreateSummaryJob: (payload) => req('/cortex/jobs/summary', { method: 'POST', body: JSON.stringify(payload) }),
  cortexCreatePackJob: (payload) => req('/cortex/jobs/cram-pack', { method: 'POST', body: JSON.stringify(payload) }),
  cortexGetJob: (jobId) => req(`/cortex/jobs/${encodeURIComponent(jobId)}`),
  cortexExplainWrong: (payload) => req('/cortex/explain-wrong', { method: 'POST', body: JSON.stringify(payload) }),
};
