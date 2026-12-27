const fs = require('fs');
const path = require('path');

const GUIDES_DIR = path.join(__dirname, '..', 'data', 'guides');
const GUIDE_PROGRESS_PATH = path.join(__dirname, '..', 'data', 'userdata', 'guides.progress.json');

function ensureGuidesDir() {
  fs.mkdirSync(GUIDES_DIR, { recursive: true });
}

function slugify(str) {
  return (
    String(str || 'guide')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || `guide-${Date.now()}`
  );
}

function normalizeGuide(raw, fallbackId = 'subject-guide') {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.branches)) {
    throw new Error('File .guide.json không hợp lệ: thiếu mảng branches.');
  }

  const guideId = slugify(raw.meta?.guideId || fallbackId);
  const branches = raw.branches
    .filter((b) => b && typeof b === 'object' && String(b.title || '').trim())
    .map((b, bIdx) => {
      const branchId = slugify(b.id || `branch-${bIdx + 1}`);
      const importance = ['core', 'important', 'optional'].includes(b.importance) ? b.importance : 'important';
      const topics = (Array.isArray(b.topics) ? b.topics : [])
        .filter((t) => t && typeof t === 'object' && String(t.title || '').trim())
        .map((t, tIdx) => ({
          id: slugify(t.id || `${branchId}-topic-${tIdx + 1}`),
          title: String(t.title || '').trim(),
          summary: String(t.summary || '').trim(),
          keyPoints: Array.isArray(t.keyPoints) ? t.keyPoints.map((x) => String(x || '').trim()).filter(Boolean) : [],
          codeOrExample: String(t.codeOrExample || ''),
          commonMistakes: Array.isArray(t.commonMistakes)
            ? t.commonMistakes.map((x) => String(x || '').trim()).filter(Boolean)
            : [],
          deepDiveKeywords: Array.isArray(t.deepDiveKeywords)
            ? t.deepDiveKeywords.map((x) => String(x || '').trim()).filter(Boolean)
            : [],
        }));

      const practiceProblems = (Array.isArray(b.practiceProblems) ? b.practiceProblems : [])
        .filter((p) => p && typeof p === 'object' && String(p.title || '').trim() && String(p.url || '').trim())
        .map((p, pIdx) => {
          const platform = p.platform === 'codeforces' ? 'codeforces' : 'leetcode';
          const sg = p.stuckGuide && typeof p.stuckGuide === 'object' ? p.stuckGuide : null;
          return {
            id: slugify(p.id || `${branchId}-prob-${pIdx + 1}`),
            platform,
            code: String(p.code || '').trim(),
            title: String(p.title || '').trim(),
            url: String(p.url || '').trim(),
            difficulty: String(p.difficulty || '').trim(),
            focus: String(p.focus || '').trim(),
            relatedTopic: String(p.relatedTopic || '').trim(),
            stuckGuide: sg
              ? {
                  hint: String(sg.hint || '').trim(),
                  whyThisApproach: String(sg.whyThisApproach || '').trim(),
                  knowledgeApplied: String(sg.knowledgeApplied || '').trim(),
                  codeHint: String(sg.codeHint || ''),
                }
              : null,
          };
        });

      return {
        id: branchId,
        order: Number(b.order ?? bIdx + 1),
        title: String(b.title || '').trim(),
        importance,
        summary: String(b.summary || '').trim(),
        topics,
        practiceProblems,
      };
    })
    .sort((a, b) => a.order - b.order);

  return {
    schemaVersion: String(raw.schemaVersion || '1.0'),
    meta: {
      guideId,
      title: String(raw.meta?.title || guideId),
      subject: String(raw.meta?.subject || raw.meta?.title || 'Chung'),
      updatedAt: String(raw.meta?.updatedAt || new Date().toISOString().slice(0, 10)),
      linkedDeckId: raw.meta?.linkedDeckId ? String(raw.meta.linkedDeckId) : null,
      overview: String(raw.meta?.overview || ''),
      prerequisites: Array.isArray(raw.meta?.prerequisites)
        ? raw.meta.prerequisites.map((x) => String(x || '').trim()).filter(Boolean)
        : [],
    },
    branches,
  };
}

function listGuideFiles() {
  ensureGuidesDir();
  return fs
    .readdirSync(GUIDES_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();
}

function loadAllGuides() {
  const files = listGuideFiles();
  const guides = [];
  for (const file of files) {
    const fullPath = path.join(GUIDES_DIR, file);
    try {
      const raw = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
      const baseId = file.replace(/\.guide\.json$/i, '').replace(/\.json$/i, '');
      guides.push(normalizeGuide(raw, baseId));
    } catch (err) {
      console.error(`Failed to parse guide ${file}:`, err.message);
    }
  }
  return guides;
}

function loadGuideById(guideId) {
  const all = loadAllGuides();
  return all.find((g) => g.meta.guideId === guideId) || null;
}

function saveGuide(raw) {
  ensureGuidesDir();
  const guide = normalizeGuide(raw, raw?.meta?.guideId || raw?.meta?.title || 'subject-guide');
  const filePath = path.join(GUIDES_DIR, `${guide.meta.guideId}.guide.json`);
  const tmpPath = `${filePath}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(guide, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
  return guide;
}

function loadAllGuideProgress() {
  fs.mkdirSync(path.dirname(GUIDE_PROGRESS_PATH), { recursive: true });
  if (!fs.existsSync(GUIDE_PROGRESS_PATH)) return {};
  try {
    const parsed = JSON.parse(fs.readFileSync(GUIDE_PROGRESS_PATH, 'utf-8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function getGuideProgress(guideId) {
  const all = loadAllGuideProgress();
  return all[guideId] && typeof all[guideId] === 'object' ? all[guideId] : {};
}

function updateGuideItemStatus(guideId, itemId, status, kind = 'topic') {
  const all = loadAllGuideProgress();
  if (!all[guideId] || typeof all[guideId] !== 'object') all[guideId] = {};

  if (kind === 'problem') {
    const allowed = ['todo', 'solved', 'stuck'];
    if (!allowed.includes(status)) {
      throw new Error('Trạng thái bài tập không hợp lệ (chỉ nhận todo | solved | stuck).');
    }
    const key = `prob:${itemId}`;
    if (status === 'todo') {
      delete all[guideId][key];
    } else {
      all[guideId][key] = status;
    }
  } else {
    const allowed = ['unread', 'understood', 'deep_dive'];
    if (!allowed.includes(status)) {
      throw new Error('Trạng thái không hợp lệ (chỉ nhận unread | understood | deep_dive).');
    }
    if (status === 'unread') {
      delete all[guideId][itemId];
    } else {
      all[guideId][itemId] = status;
    }
  }

  const tmpPath = `${GUIDE_PROGRESS_PATH}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(all, null, 2), 'utf-8');
  fs.renameSync(tmpPath, GUIDE_PROGRESS_PATH);
  return all[guideId];
}

function updateGuideTopicStatus(guideId, topicId, status) {
  return updateGuideItemStatus(guideId, topicId, status, 'topic');
}

module.exports = {
  GUIDES_DIR,
  normalizeGuide,
  loadAllGuides,
  loadGuideById,
  saveGuide,
  getGuideProgress,
  updateGuideTopicStatus,
  updateGuideItemStatus,
};
