const fs = require('fs');
const path = require('path');

const USERDATA_DIR = path.join(__dirname, '..', 'data', 'userdata');

function ensureUserdataDir() {
  fs.mkdirSync(USERDATA_DIR, { recursive: true });
}

function getProgressPath(deckId) {
  const safeId = String(deckId).replace(/[^a-zA-Z0-9_-]/g, '_');
  return path.join(USERDATA_DIR, `${safeId}.progress.json`);
}

function createEmptyProgress(deckId) {
  return {
    deckId,
    updatedAt: new Date().toISOString(),
    questions: {},
    starredCues: [],
    activeSession: null,
    pacing: {
      totalMinutes: 60,
      elapsedSeconds: 0,
    },
    settings: {
      autoAdvanceMs: 450,
      streakTarget: 2,
      showPaceBar: true,
      shuffleOptions: true,
    },
  };
}

function loadProgress(deckId) {
  ensureUserdataDir();
  const filePath = getProgressPath(deckId);
  if (!fs.existsSync(filePath)) {
    return createEmptyProgress(deckId);
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    return {
      ...createEmptyProgress(deckId),
      ...parsed,
      questions: parsed.questions || {},
      starredCues: Array.isArray(parsed.starredCues) ? parsed.starredCues : [],
    };
  } catch (err) {
    console.error(`Corrupted progress for ${deckId}, resetting safely:`, err.message);
    return createEmptyProgress(deckId);
  }
}

function saveProgress(deckId, progress) {
  ensureUserdataDir();
  const filePath = getProgressPath(deckId);
  const tmpPath = `${filePath}.${Date.now()}.tmp`;
  const payload = {
    ...progress,
    deckId,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
  return payload;
}

function getOrCreateQuestionState(progress, qid) {
  const key = String(qid);
  if (!progress.questions[key]) {
    progress.questions[key] = {
      overrideBucket: null,
      overrideTrap: null,
      isStarred: false,
      userNote: '',
      userMnemonic: '',
      editedQuestion: null,
      attempts: 0,
      wrongCount: 0,
      guessCount: 0,
      consecutiveCorrect: 0,
      inDeathList: false,
      lastAnsweredAt: null,
      lastResult: null,
    };
  }
  return progress.questions[key];
}

function recordAnswer(deckId, { qid, isCorrect, wasGuess = false, streakTarget = 2 }) {
  const progress = loadProgress(deckId);
  const st = getOrCreateQuestionState(progress, qid);

  st.attempts += 1;
  st.lastAnsweredAt = new Date().toISOString();

  if (!isCorrect) {
    st.wrongCount += 1;
    st.consecutiveCorrect = 0;
    st.inDeathList = true;
    st.lastResult = 'wrong';
  } else if (wasGuess) {
    st.guessCount += 1;
    st.consecutiveCorrect = 0;
    st.inDeathList = true;
    st.lastResult = 'guess';
  } else {
    st.consecutiveCorrect += 1;
    st.lastResult = 'correct';
    if (st.inDeathList && st.consecutiveCorrect >= streakTarget) {
      st.inDeathList = false;
    }
  }

  return saveProgress(deckId, progress);
}

function updateQuestionMeta(deckId, qid, patch) {
  const progress = loadProgress(deckId);
  const st = getOrCreateQuestionState(progress, qid);
  const allowed = [
    'overrideBucket',
    'overrideTrap',
    'isStarred',
    'userNote',
    'userMnemonic',
    'editedQuestion',
    'inDeathList',
  ];
  for (const k of allowed) {
    if (k in patch) {
      st[k] = patch[k];
    }
  }
  return saveProgress(deckId, progress);
}

function bulkUpdateBucket(deckId, qids, bucket) {
  const progress = loadProgress(deckId);
  for (const qid of qids) {
    const st = getOrCreateQuestionState(progress, qid);
    st.overrideBucket = bucket;
  }
  return saveProgress(deckId, progress);
}

function resetProgress(deckId, level = 'session') {
  const progress = loadProgress(deckId);
  if (level === 'session') {
    progress.activeSession = null;
    return saveProgress(deckId, progress);
  }
  if (level === 'history') {
    // Preserve overrideBucket, overrideTrap, isStarred, userNote, userMnemonic, editedQuestion, starredCues
    for (const qid of Object.keys(progress.questions)) {
      const st = progress.questions[qid];
      st.attempts = 0;
      st.wrongCount = 0;
      st.guessCount = 0;
      st.consecutiveCorrect = 0;
      st.inDeathList = false;
      st.lastAnsweredAt = null;
      st.lastResult = null;
    }
    progress.activeSession = null;
    progress.pacing = { totalMinutes: progress.pacing?.totalMinutes || 60, elapsedSeconds: 0 };
    return saveProgress(deckId, progress);
  }
  if (level === 'factory') {
    return saveProgress(deckId, createEmptyProgress(deckId));
  }
  return progress;
}

module.exports = {
  USERDATA_DIR,
  loadProgress,
  saveProgress,
  recordAnswer,
  updateQuestionMeta,
  bulkUpdateBucket,
  resetProgress,
};
