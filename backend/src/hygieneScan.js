const POSITIONAL_PATTERNS = [
  /tất cả.*(đúng|sai|phương án|đáp án|trên)/i,
  /cả\s+[a-d]\s*(,|và|&)\s*[a-d]/i,
  /cả\s+(hai|ba|2|3)\s*(phương án|đáp án|ý|câu)/i,
  /phương án\s+[a-d]\s*(,|và)\s*[a-d]/i,
  /đáp án\s+(trên|dưới)/i,
  /trừ đáp án này/i,
  /all of the above/i,
  /none of the above/i,
  /both\s+[a-d]\s+and\s+[a-d]/i,
];

function detectLockOptionOrder(options = []) {
  return options.some((opt) =>
    POSITIONAL_PATTERNS.some((re) => re.test(String(opt || '')))
  );
}

function normalizeStem(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/hãy chọn phương án đúng( nhất)?/g, '')
    .replace(/trong các phương án (dưới đây|sau)/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text) {
  return new Set(normalizeStem(text).split(' ').filter((w) => w.length > 1));
}

function jaccard(setA, setB) {
  if (!setA.size || !setB.size) return 0;
  let inter = 0;
  for (const w of setA) {
    if (setB.has(w)) inter++;
  }
  return inter / (setA.size + setB.size - inter);
}

function runHygieneScan(questions) {
  const tokens = questions.map((q) => tokenize(q.stem));
  const normStems = questions.map((q) => normalizeStem(q.stem));

  return questions.map((q, i) => {
    const lockOptionOrder =
      typeof q.lockOptionOrder === 'boolean'
        ? q.lockOptionOrder || detectLockOptionOrder(q.options)
        : detectLockOptionOrder(q.options);

    const siblings = new Set((q.siblingIds || []).map(String));
    for (let j = 0; j < questions.length; j++) {
      if (i === j) continue;
      if (normStems[i].length < 18 || normStems[j].length < 18) continue;
      const sim = jaccard(tokens[i], tokens[j]);
      if (sim >= 0.78) {
        siblings.add(String(questions[j].id));
      }
    }

    return {
      ...q,
      lockOptionOrder,
      siblingIds: Array.from(siblings),
    };
  });
}

module.exports = {
  detectLockOptionOrder,
  runHygieneScan,
};
