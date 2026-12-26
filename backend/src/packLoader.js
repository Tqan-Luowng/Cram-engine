const fs = require('fs');
const path = require('path');
const { runHygieneScan } = require('./hygieneScan');

const PACKS_DIR = path.join(__dirname, '..', 'data', 'packs');

function ensurePacksDir() {
  fs.mkdirSync(PACKS_DIR, { recursive: true });
}

function slugify(str) {
  return String(str || 'deck')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || `deck-${Date.now()}`;
}

function extractQuestionArray(raw) {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'object') return [];
  for (const key of ['questions', 'items', 'data', 'quiz', 'list']) {
    if (Array.isArray(raw[key])) return raw[key];
    if (raw[key] && typeof raw[key] === 'object' && Array.isArray(raw[key].questions)) {
      return raw[key].questions;
    }
  }
  return [];
}

function extractOptions(item) {
  const rawOpts = item.options || item.opts || item.choices || item.answers;
  if (Array.isArray(rawOpts)) {
    return rawOpts.map((o) => {
      if (typeof o === 'string') return o;
      if (o && typeof o === 'object') return String(o.text ?? o.label ?? o.content ?? o.value ?? '');
      return String(o ?? '');
    });
  }
  // Fallback separate keys: a, b, c, d or A, B, C, D or optA..optD
  const letterSets = [
    ['a', 'b', 'c', 'd', 'e'],
    ['A', 'B', 'C', 'D', 'E'],
    ['optA', 'optB', 'optC', 'optD'],
    ['optionA', 'optionB', 'optionC', 'optionD'],
  ];
  for (const keys of letterSets) {
    const found = keys.map((k) => item[k]).filter((v) => v !== undefined && v !== null && String(v).trim() !== '');
    if (found.length >= 2) return found.map(String);
  }
  return [];
}

function resolveCorrectIndex(item, options, isOneBasedHint) {
  // Check object array with isCorrect
  const rawOpts = item.options || item.opts || item.choices;
  if (Array.isArray(rawOpts)) {
    const idx = rawOpts.findIndex((o) => o && typeof o === 'object' && (o.isCorrect || o.correct));
    if (idx >= 0) return idx;
  }

  const rawAns = item.correctIndex ?? item.ans ?? item.answer ?? item.correct ?? item.correctAnswer ?? item.key;
  if (typeof rawAns === 'number' && Number.isFinite(rawAns)) {
    const idx = isOneBasedHint ? rawAns - 1 : rawAns;
    if (idx >= 0 && idx < options.length) return idx;
    if (rawAns >= 0 && rawAns < options.length) return rawAns;
  }
  if (typeof rawAns === 'string') {
    const trimmed = rawAns.trim();
    if (/^[A-Ea-e]$/.test(trimmed)) {
      const idx = trimmed.toUpperCase().charCodeAt(0) - 65;
      if (idx >= 0 && idx < options.length) return idx;
    }
    if (/^\d+$/.test(trimmed)) {
      const num = parseInt(trimmed, 10);
      const idx = isOneBasedHint ? num - 1 : num;
      if (idx >= 0 && idx < options.length) return idx;
    }
    const exactIdx = options.findIndex((o) => o.trim().toLowerCase() === trimmed.toLowerCase());
    if (exactIdx >= 0) return exactIdx;
  }
  return 0;
}

function normalizePack(raw, fallbackId = 'custom-deck', customTitle) {
  // If already a CramEngine Strategy Pack (schemaVersion 1.0)
  if (raw && typeof raw === 'object' && raw.schemaVersion && Array.isArray(raw.questions)) {
    const deckId = slugify(raw.meta?.deckId || fallbackId);
    const questions = runHygieneScan(
      raw.questions.map((q, idx) => ({
        id: String(q.id ?? q.num ?? idx + 1),
        num: Number(q.num ?? idx + 1),
        category: String(q.category || q.cat || 'Chung'),
        kind: q.kind === 'exercise' ? 'exercise' : 'theory',
        defaultBucket: ['A', 'B', 'C'].includes(q.defaultBucket) ? q.defaultBucket : 'B',
        isTrap: Boolean(q.isTrap ?? q.trap),
        clusterId: q.clusterId || null,
        stem: String(q.stem || q.q || ''),
        options: Array.isArray(q.options) ? q.options.map(String) : extractOptions(q),
        correctIndex: Number(q.correctIndex ?? q.ans ?? 0),
        lockOptionOrder: q.lockOptionOrder,
        siblingIds: Array.isArray(q.siblingIds) ? q.siblingIds.map(String) : [],
        img: q.img || null,
        keyCue: String(q.keyCue || ''),
        shortExplain: String(q.shortExplain || q.note || ''),
        defaultMnemonic: String(q.defaultMnemonic || ''),
      }))
    );

    return {
      schemaVersion: String(raw.schemaVersion),
      meta: {
        deckId,
        title: customTitle || raw.meta?.title || deckId,
        createdAt: raw.meta?.createdAt || new Date().toISOString().slice(0, 10),
        learnerProfile: raw.meta?.learnerProfile || '',
        recommendedMinutes: Number(raw.meta?.recommendedMinutes || 60),
        sourceDocId: raw.meta?.sourceDocId || null,
      },
      strategy: {
        summary: raw.strategy?.summary || 'Lộ trình 60 phút: Rà nhanh nhóm A → Đọc cụm nén B/C/TRAP → Làm đề mù → Xử tử câu sai → Chốt hạ.',
        timeAllocation: Array.isArray(raw.strategy?.timeAllocation) && raw.strategy.timeAllocation.length
          ? raw.strategy.timeAllocation
          : [
              { phase: 'triage', label: 'Rà nhanh nhóm A', minutes: 5 },
              { phase: 'compress', label: 'Đọc Cụm nén & Bẫy', minutes: 15 },
              { phase: 'drill', label: 'Làm đề mù B + C + TRAP', minutes: 25 },
              { phase: 'deathlist', label: 'Xử tử câu sai', minutes: 10 },
              { phase: 'lastlook', label: 'Chốt hạ 5 phút cuối', minutes: 5 },
            ],
        eliminationRules: Array.isArray(raw.strategy?.eliminationRules) ? raw.strategy.eliminationRules : [],
      },
      clusters: Array.isArray(raw.clusters) ? raw.clusters : [],
      images: raw.images && typeof raw.images === 'object' ? raw.images : {},
      questions,
    };
  }

  // Fallback Auto-Mapper for arbitrary raw JSON
  const arr = extractQuestionArray(raw);
  const numericAns = arr
    .map((x) => x.correctIndex ?? x.ans ?? x.answer ?? x.correct)
    .filter((v) => typeof v === 'number' || (typeof v === 'string' && /^\d+$/.test(v.trim())))
    .map(Number);
  const isOneBasedHint = numericAns.length > 0 && !numericAns.includes(0) && Math.max(...numericAns) >= 4;

  const questions = runHygieneScan(
    arr
      .map((item, idx) => {
        const options = extractOptions(item);
        const stem = String(item.stem || item.q || item.question || item.prompt || item.title || item.text || '').trim();
        if (!stem || options.length < 2) return null;
        return {
          id: String(item.id ?? item.num ?? idx + 1),
          num: Number(item.num ?? idx + 1),
          category: String(item.category || item.cat || item.topic || item.chapter || 'Chung'),
          kind: item.kind === 'exercise' ? 'exercise' : 'theory',
          defaultBucket: ['A', 'B', 'C'].includes(item.defaultBucket || item.bucket) ? (item.defaultBucket || item.bucket) : 'B',
          isTrap: Boolean(item.isTrap ?? item.trap),
          clusterId: item.clusterId || null,
          stem,
          options,
          correctIndex: resolveCorrectIndex(item, options, isOneBasedHint),
          siblingIds: [],
          keyCue: '',
          shortExplain: String(item.shortExplain || item.note || item.explanation || ''),
          defaultMnemonic: String(item.defaultMnemonic || item.mnemonic || ''),
        };
      })
      .filter(Boolean)
  );

  // Convert optional concept_cards array into a default cluster
  const clusters = [];
  const rawCards = raw && typeof raw === 'object' && (raw.concept_cards || raw.conceptCards || raw.cards);
  if (Array.isArray(rawCards) && rawCards.length) {
    const byCat = {};
    for (const c of rawCards) {
      const cat = String(c.cat || c.category || 'Kiến thức cốt lõi');
      if (!byCat[cat]) byCat[cat] = [];
      byCat[cat].push({ cue: String(c.front || c.q || ''), target: String(c.back || c.a || '') });
    }
    Object.entries(byCat).forEach(([cat, rows], i) => {
      clusters.push({
        id: `auto_cl_${i + 1}`,
        category: cat,
        priority: 'medium',
        title: `Kiến thức cốt lõi: ${cat}`,
        mentalModel: 'Tự động nhập từ thẻ kiến thức đi kèm trong file JSON.',
        keywordMap: rows,
        confusablePairs: [],
        questionIds: questions.filter((q) => q.category === cat).map((q) => q.id),
      });
    });
  }

  const deckId = slugify(customTitle || fallbackId);
  return {
    schemaVersion: '1.0',
    meta: {
      deckId,
      title: customTitle || fallbackId,
      createdAt: new Date().toISOString().slice(0, 10),
      learnerProfile: 'Bộ đề nạp tự động từ JSON thô (chưa qua bước phân tích chiến lược).',
      recommendedMinutes: 60,
    },
    strategy: {
      summary: 'Bộ đề được nhập trực tiếp qua Auto-Mapper. Bạn có thể tự phân loại A/B/C ở Pha 1 hoặc gửi đề cho Agent để biên soạn gói chiến lược đầy đủ.',
      timeAllocation: [
        { phase: 'triage', label: 'Phân loại nhanh A/B/C', minutes: 5 },
        { phase: 'compress', label: 'Đọc thẻ kiến thức', minutes: 15 },
        { phase: 'drill', label: 'Làm đề mù', minutes: 25 },
        { phase: 'deathlist', label: 'Xử tử câu sai', minutes: 10 },
        { phase: 'lastlook', label: 'Chốt hạ 5 phút cuối', minutes: 5 },
      ],
      eliminationRules: [],
    },
    clusters,
    questions,
  };
}

function listPackFiles() {
  ensurePacksDir();
  return fs
    .readdirSync(PACKS_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();
}

function loadPackById(deckId) {
  ensurePacksDir();
  const files = listPackFiles();
  for (const file of files) {
    const fullPath = path.join(PACKS_DIR, file);
    try {
      const raw = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
      const baseId = file.replace(/\.cram\.json$/i, '').replace(/\.json$/i, '');
      const pack = normalizePack(raw, baseId);
      if (pack.meta.deckId === deckId || baseId === deckId) {
        return pack;
      }
    } catch (err) {
      console.error(`Failed to parse pack ${file}:`, err.message);
    }
  }
  return null;
}

function loadAllPacks() {
  ensurePacksDir();
  const packs = [];
  for (const file of listPackFiles()) {
    const fullPath = path.join(PACKS_DIR, file);
    try {
      const raw = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
      const baseId = file.replace(/\.cram\.json$/i, '').replace(/\.json$/i, '');
      packs.push(normalizePack(raw, baseId));
    } catch (err) {
      console.error(`Failed to parse pack ${file}:`, err.message);
    }
  }
  return packs;
}

function saveImportedPack(raw, customTitle) {
  ensurePacksDir();
  const pack = normalizePack(raw, customTitle || `deck-${Date.now()}`, customTitle);
  if (!pack.questions.length) {
    throw new Error('Không tìm thấy câu hỏi hợp lệ trong file JSON.');
  }
  const filePath = path.join(PACKS_DIR, `${pack.meta.deckId}.cram.json`);
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(pack, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
  return pack;
}

module.exports = {
  PACKS_DIR,
  normalizePack,
  loadPackById,
  loadAllPacks,
  saveImportedPack,
};
