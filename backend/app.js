const express = require('express');
const cors = require('cors');
const os = require('os');
const path = require('path');
const fs = require('fs');

const {
  PACKS_DIR,
  normalizePack,
  loadPackById,
  loadAllPacks,
  saveImportedPack,
} = require('./src/packLoader');
const {
  loadProgress,
  saveProgress,
  recordAnswer,
  updateQuestionMeta,
  bulkUpdateBucket,
  resetProgress,
} = require('./src/progressStore');
const {
  loadAllGuides,
  loadGuideById,
  saveGuide,
  getGuideProgress,
  updateGuideItemStatus,
} = require('./src/guideLoader');

const app = express();
const PORT = Number(process.env.PORT || 3001);
const CORTEXPREP_URL = (process.env.CORTEXPREP_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const CORTEXPREP_API_KEY = process.env.CORTEXPREP_API_KEY || '';

function cortexHeaders(extra = {}) {
  const headers = { ...extra };
  if (CORTEXPREP_API_KEY) headers['X-API-Key'] = CORTEXPREP_API_KEY;
  return headers;
}

app.use(cors());
app.use(express.json({ limit: '25mb' }));

function getLanIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

app.get('/api/health', (req, res) => {
  const ips = getLanIps();
  const frontendPort = process.env.FRONTEND_PORT || 5173;
  const distExists = fs.existsSync(path.join(__dirname, '..', 'frontend', 'dist', 'index.html'));
  res.json({
    ok: true,
    port: PORT,
    packsDir: PACKS_DIR,
    lanUrls: ips.map((ip) => `http://${ip}:${distExists ? PORT : frontendPort}`),
    devLanUrls: ips.map((ip) => `http://${ip}:${frontendPort}`),
  });
});

app.get('/api/decks', (req, res) => {
  const packs = loadAllPacks();
  const summaries = packs.map((pack) => {
    const progress = loadProgress(pack.meta.deckId);
    const counts = { total: pack.questions.length, A: 0, B: 0, C: 0, traps: 0, deathList: 0, attempted: 0 };
    for (const q of pack.questions) {
      const st = progress.questions[q.id];
      const bucket = st?.overrideBucket || q.defaultBucket || 'B';
      const isTrap = st?.overrideTrap !== null && st?.overrideTrap !== undefined ? st.overrideTrap : q.isTrap;
      counts[bucket] = (counts[bucket] || 0) + 1;
      if (isTrap) counts.traps += 1;
      if (st?.inDeathList) counts.deathList += 1;
      if (st?.attempts > 0) counts.attempted += 1;
    }
    return {
      meta: pack.meta,
      strategySummary: pack.strategy?.summary || '',
      clusterCount: pack.clusters.length,
      counts,
      updatedAt: progress.updatedAt,
    };
  });
  res.json({ decks: summaries });
});

app.post('/api/decks/preview', (req, res) => {
  try {
    const { raw, title } = req.body;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const pack = normalizePack(parsed, title || 'preview', title);
    res.json({
      ok: true,
      meta: pack.meta,
      totalQuestions: pack.questions.length,
      clusterCount: pack.clusters.length,
      hasStrategy: Boolean(pack.strategy?.eliminationRules?.length),
      samples: pack.questions.slice(0, 3),
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/decks/import', (req, res) => {
  try {
    const { raw, title } = req.body;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const pack = saveImportedPack(parsed, title);
    res.json({ ok: true, deckId: pack.meta.deckId, pack });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.get('/api/decks/:id', (req, res) => {
  const pack = loadPackById(req.params.id);
  if (!pack) return res.status(404).json({ error: 'Không tìm thấy bộ đề.' });
  const progress = loadProgress(pack.meta.deckId);
  res.json({ pack, progress });
});

app.post('/api/decks/:id/answer', (req, res) => {
  const pack = loadPackById(req.params.id);
  if (!pack) return res.status(404).json({ error: 'Không tìm thấy bộ đề.' });
  const progress = recordAnswer(pack.meta.deckId, req.body);
  res.json({ ok: true, progress });
});

app.patch('/api/decks/:id/question/:qid', (req, res) => {
  const pack = loadPackById(req.params.id);
  if (!pack) return res.status(404).json({ error: 'Không tìm thấy bộ đề.' });
  const progress = updateQuestionMeta(pack.meta.deckId, req.params.qid, req.body);
  res.json({ ok: true, progress });
});

app.post('/api/decks/:id/bulk-bucket', (req, res) => {
  const pack = loadPackById(req.params.id);
  if (!pack) return res.status(404).json({ error: 'Không tìm thấy bộ đề.' });
  const { qids, bucket } = req.body;
  if (!Array.isArray(qids) || !['A', 'B', 'C'].includes(bucket)) {
    return res.status(400).json({ error: 'Tham số qids hoặc bucket không hợp lệ.' });
  }
  const progress = bulkUpdateBucket(pack.meta.deckId, qids, bucket);
  res.json({ ok: true, progress });
});

app.patch('/api/decks/:id/progress', (req, res) => {
  const pack = loadPackById(req.params.id);
  if (!pack) return res.status(404).json({ error: 'Không tìm thấy bộ đề.' });
  const current = loadProgress(pack.meta.deckId);
  const { activeSession, starredCues, pacing, settings } = req.body;
  if (activeSession !== undefined) current.activeSession = activeSession;
  if (Array.isArray(starredCues)) current.starredCues = starredCues;
  if (pacing) current.pacing = { ...current.pacing, ...pacing };
  if (settings) current.settings = { ...current.settings, ...settings };
  const saved = saveProgress(pack.meta.deckId, current);
  res.json({ ok: true, progress: saved });
});

app.post('/api/decks/:id/reset', (req, res) => {
  const pack = loadPackById(req.params.id);
  if (!pack) return res.status(404).json({ error: 'Không tìm thấy bộ đề.' });
  const { level } = req.body;
  const progress = resetProgress(pack.meta.deckId, level || 'session');
  res.json({ ok: true, progress });
});

// ============================================================
// Subject Guides Library (Tài liệu môn học)
// ============================================================
app.get('/api/guides', (req, res) => {
  const guides = loadAllGuides();
  const summaries = guides.map((g) => {
    const progress = getGuideProgress(g.meta.guideId);
    let totalTopics = 0;
    let understood = 0;
    let deepDive = 0;
    let totalProblems = 0;
    let solvedProblems = 0;
    for (const br of g.branches) {
      for (const t of br.topics) {
        totalTopics += 1;
        if (progress[t.id] === 'understood') understood += 1;
        if (progress[t.id] === 'deep_dive') deepDive += 1;
      }
      for (const p of br.practiceProblems || []) {
        totalProblems += 1;
        if (progress[`prob:${p.id}`] === 'solved') solvedProblems += 1;
      }
    }
    return {
      meta: g.meta,
      branchCount: g.branches.length,
      counts: { totalTopics, understood, deepDive, totalProblems, solvedProblems },
    };
  });
  res.json({ guides: summaries });
});

app.get('/api/guides/:id', (req, res) => {
  const guide = loadGuideById(req.params.id);
  if (!guide) return res.status(404).json({ error: 'Không tìm thấy tài liệu.' });
  const progress = getGuideProgress(guide.meta.guideId);
  res.json({ guide, progress });
});

app.post('/api/guides/import', (req, res) => {
  try {
    const { raw } = req.body;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const guide = saveGuide(parsed);
    res.json({ ok: true, guideId: guide.meta.guideId, guide });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.patch('/api/guides/:id/progress', (req, res) => {
  const guide = loadGuideById(req.params.id);
  if (!guide) return res.status(404).json({ error: 'Không tìm thấy tài liệu.' });
  const { topicId, problemId, status, kind } = req.body;
  const itemKind = kind === 'problem' || problemId ? 'problem' : 'topic';
  const itemId = itemKind === 'problem' ? problemId || topicId : topicId;
  if (!itemId) return res.status(400).json({ error: 'Thiếu topicId hoặc problemId.' });
  try {
    const progress = updateGuideItemStatus(
      guide.meta.guideId,
      String(itemId),
      status || (itemKind === 'problem' ? 'todo' : 'unread'),
      itemKind
    );
    res.json({ ok: true, progress });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// ============================================================
// CortexPrep API (FastAPI) Proxy Routes
// ============================================================
app.get('/api/cortex/health', async (req, res) => {
  try {
    const r = await fetch(`${CORTEXPREP_URL}/api/v1/health/ready`, {
      headers: cortexHeaders(),
      signal: AbortSignal.timeout(3000),
    });
    const data = await r.json().catch(() => ({}));
    res.json({ online: r.ok, url: CORTEXPREP_URL, ...data });
  } catch (err) {
    res.json({ online: false, url: CORTEXPREP_URL, error: 'Chưa kết nối được CortexPrep API (cổng 8000).' });
  }
});

app.post('/api/cortex/ingest', async (req, res) => {
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const bodyBuffer = Buffer.concat(chunks);
    const r = await fetch(`${CORTEXPREP_URL}/api/v1/documents/ingest`, {
      method: 'POST',
      headers: cortexHeaders({ 'Content-Type': req.headers['content-type'] || '' }),
      body: bodyBuffer,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(r.status).json({ error: data?.error?.message || `HTTP ${r.status}`, details: data?.error });
    }
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: `Không gọi được CortexPrep API: ${err.message}` });
  }
});

app.get('/api/cortex/documents/:docId/assets/:assetName', async (req, res) => {
  try {
    const { docId, assetName } = req.params;
    const r = await fetch(
      `${CORTEXPREP_URL}/api/v1/documents/${encodeURIComponent(docId)}/assets/${encodeURIComponent(assetName)}`,
      { headers: cortexHeaders() }
    );
    if (!r.ok) return res.status(r.status).end();
    const ct = r.headers.get('content-type');
    if (ct) res.setHeader('Content-Type', ct);
    const buf = Buffer.from(await r.arrayBuffer());
    res.send(buf);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.get('/api/cortex/documents', async (req, res) => {
  try {
    const r = await fetch(`${CORTEXPREP_URL}/api/v1/documents`, {
      headers: cortexHeaders(),
    });
    const data = await r.json().catch(() => ([]));
    if (!r.ok) {
      return res.status(r.status).json({ error: data?.error?.message || `HTTP ${r.status}`, details: data?.error });
    }
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: `Không gọi được CortexPrep API: ${err.message}` });
  }
});

app.get('/api/cortex/documents/:docId/export-bundle', async (req, res) => {
  try {
    const { docId } = req.params;
    const r = await fetch(
      `${CORTEXPREP_URL}/api/v1/documents/${encodeURIComponent(docId)}/export-bundle`,
      { headers: cortexHeaders() }
    );
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(r.status).json({ error: data?.error?.message || `HTTP ${r.status}`, details: data?.error });
    }
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: `Không gọi được CortexPrep API: ${err.message}` });
  }
});

app.delete('/api/cortex/documents/:docId', async (req, res) => {
  try {
    const { docId } = req.params;
    const r = await fetch(
      `${CORTEXPREP_URL}/api/v1/documents/${encodeURIComponent(docId)}`,
      { method: 'DELETE', headers: cortexHeaders() }
    );
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(r.status).json({ error: data?.error?.message || `HTTP ${r.status}`, details: data?.error });
    }
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: `Không gọi được CortexPrep API: ${err.message}` });
  }
});

app.post('/api/cortex/jobs/summary', async (req, res) => {
  try {
    const r = await fetch(`${CORTEXPREP_URL}/api/v1/jobs/summary`, {
      method: 'POST',
      headers: cortexHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(req.body),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(r.status).json({ error: data?.error?.message || `HTTP ${r.status}`, details: data?.error });
    }
    res.status(r.status).json(data);
  } catch (err) {
    res.status(502).json({ error: `Không gọi được CortexPrep API: ${err.message}` });
  }
});

app.post('/api/cortex/jobs/cram-pack', async (req, res) => {
  try {
    const r = await fetch(`${CORTEXPREP_URL}/api/v1/jobs/cram-pack`, {
      method: 'POST',
      headers: cortexHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(req.body),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(r.status).json({ error: data?.error?.message || `HTTP ${r.status}`, details: data?.error });
    }
    res.status(r.status).json(data);
  } catch (err) {
    res.status(502).json({ error: `Không gọi được CortexPrep API: ${err.message}` });
  }
});

app.get('/api/cortex/jobs/:jobId', async (req, res) => {
  try {
    const r = await fetch(`${CORTEXPREP_URL}/api/v1/jobs/${encodeURIComponent(req.params.jobId)}`, {
      headers: cortexHeaders(),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(r.status).json({ error: data?.error?.message || `HTTP ${r.status}`, details: data?.error });
    }
    // Rewrite CortexPrep asset URLs to go through QuizMaker proxy when completed
    if (data.status === 'completed' && data.result && data.result.images && typeof data.result.images === 'object') {
      const rewritten = {};
      for (const [k, v] of Object.entries(data.result.images)) {
        rewritten[k] = typeof v === 'string' ? v.replace('/api/v1/documents/', '/api/cortex/documents/') : v;
      }
      data.result.images = rewritten;
    }
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: `Không gọi được CortexPrep API: ${err.message}` });
  }
});

app.post('/api/cortex/explain-wrong', async (req, res) => {
  try {
    const r = await fetch(`${CORTEXPREP_URL}/api/v1/remediation/explain-wrong`, {
      method: 'POST',
      headers: cortexHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(req.body),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(r.status).json({ error: data?.error?.message || `HTTP ${r.status}`, details: data?.error });
    }
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: `Không gọi được CortexPrep API: ${err.message}` });
  }
});

// Serve built frontend in production / single-port LAN mode
const distDir = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  const ips = getLanIps();
  console.log(`CramEngine Local Server running on http://localhost:${PORT}`);
  if (ips.length) {
    console.log(`LAN access: ${ips.map((ip) => `http://${ip}:${PORT}`).join(', ')}`);
  }
});
