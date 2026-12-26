export function mergeQuestion(q, progress) {
  const st = progress?.questions?.[q.id] || {};
  const edited = st.editedQuestion || {};
  return {
    ...q,
    stem: edited.stem ?? q.stem,
    options: edited.options ?? q.options,
    correctIndex: edited.correctIndex ?? q.correctIndex,
    shortExplain: edited.shortExplain ?? q.shortExplain,
    bucket: st.overrideBucket || q.defaultBucket || 'B',
    isTrap: st.overrideTrap !== null && st.overrideTrap !== undefined ? st.overrideTrap : Boolean(q.isTrap),
    isStarred: Boolean(st.isStarred),
    userNote: st.userNote || '',
    userMnemonic: st.userMnemonic || '',
    mnemonic: st.userMnemonic || q.defaultMnemonic || '',
    attempts: st.attempts || 0,
    wrongCount: st.wrongCount || 0,
    guessCount: st.guessCount || 0,
    consecutiveCorrect: st.consecutiveCorrect || 0,
    inDeathList: Boolean(st.inDeathList),
    lastResult: st.lastResult || null,
    isEdited: Boolean(st.editedQuestion),
  };
}

export function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildOptionOrder(q, shuffleEnabled) {
  const indices = q.options.map((_, i) => i);
  if (!shuffleEnabled || q.lockOptionOrder) return indices;
  return shuffleArray(indices);
}

// Tokenize into words, operators, punctuation, and whitespace for diff highlighting
const TOKEN_RE = /(\s+|[^\s\p{L}\p{N}_$]+|[\p{L}\p{N}_$]+)/gu;

export function tokenizeOption(text) {
  return String(text || '').match(TOKEN_RE) || [];
}

/**
 * Given an array of option strings, returns for each option an array of
 * { text, isDiff } segments where isDiff=true marks tokens not universally
 * shared across all compared options.
 */
export function computeOptionDiffs(optionStrings) {
  if (!optionStrings || optionStrings.length < 2) {
    return (optionStrings || []).map((s) => [{ text: s, isDiff: false }]);
  }
  const tokenized = optionStrings.map((s) => tokenizeOption(s));
  // Count in how many options each non-whitespace token appears
  const tokenDocFreq = new Map();
  tokenized.forEach((tokens) => {
    const unique = new Set(tokens.filter((t) => t.trim() !== '').map((t) => t.toLowerCase()));
    unique.forEach((tok) => {
      tokenDocFreq.set(tok, (tokenDocFreq.get(tok) || 0) + 1);
    });
  });

  const n = optionStrings.length;
  // Also check if options share enough common structure (>30% shared tokens)
  const totalUnique = tokenDocFreq.size;
  let sharedCount = 0;
  tokenDocFreq.forEach((freq) => {
    if (freq === n) sharedCount++;
  });
  const hasSharedSkeleton = totalUnique > 0 && sharedCount / totalUnique >= 0.15;

  return tokenized.map((tokens) =>
    tokens.map((tok) => {
      if (tok.trim() === '') return { text: tok, isDiff: false };
      const freq = tokenDocFreq.get(tok.toLowerCase()) || 0;
      return {
        text: tok,
        isDiff: hasSharedSkeleton ? freq < n : freq === 1,
      };
    })
  );
}

export function looksLikeCode(str) {
  const s = String(str || '');
  return /\b(SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|GROUP BY|ORDER BY|JOIN|TRIGGER|PROCEDURE|FUNCTION|DECLARE|GRANT|db\.|mongosh|\$group|\$set|\$inc|\$match|\$or|\$gte|\$lte)\b/i.test(s) ||
    /\{\s*["'$a-zA-Z0-9_]+\s*:/.test(s);
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const LETTERS = ['A', 'B', 'C', 'D', 'E'];
