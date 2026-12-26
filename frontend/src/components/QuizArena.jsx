import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  SkipForward,
  Sparkles,
  AlertTriangle,
  Star,
  Copy,
  Check,
  Pencil,
  GitCompare,
  Grid,
  HelpCircle,
  X,
  Shuffle,
  Flame,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Loader2,
} from 'lucide-react';
import { api } from '../api';
import {
  LETTERS,
  buildOptionOrder,
  computeOptionDiffs,
  looksLikeCode,
  shuffleArray,
} from '../utils/helpers';
import ImageThumb from './ImageThumb';

export default function QuizArena({
  mode = 'drill',
  questions,
  allQuestionsMap,
  imageBank = {},
  sourceDocId = null,
  initialCustomIds = null,
  onClearCustomIds,
  settings = {},
  onUpdateSettings,
  onRecordAnswer,
  onUpdateQuestion,
  onGoToPhase,
}) {
  const isDeathMode = mode === 'deathlist';

  const [buckets, setBuckets] = useState({ A: false, B: true, C: true, TRAP: true });
  const [catFilter, setCatFilter] = useState('ALL');
  const [kindFilter, setKindFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [batchSize, setBatchSize] = useState('ALL');
  const [examSimMode, setExamSimMode] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(settings.shuffleOptions ?? true);
  const [autoAdvanceMs, setAutoAdvanceMs] = useState(settings.autoAdvanceMs ?? 450);
  const [streakTarget, setStreakTarget] = useState(settings.streakTarget ?? 2);
  const [showPaceBar, setShowPaceBar] = useState(settings.showPaceBar ?? true);

  const [queue, setQueue] = useState([]);
  const [idx, setIdx] = useState(0);
  const [optionOrders, setOptionOrders] = useState({});
  const [answered, setAnswered] = useState({});
  const [eliminated, setEliminated] = useState({});
  const [diffOn, setDiffOn] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [examSubmitted, setExamSubmitted] = useState(false);

  const [qSeconds, setQSeconds] = useState(0);
  const [copied, setCopied] = useState(false);
  const [editModal, setEditModal] = useState(null);
  const [siblingModal, setSiblingModal] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [mnemonicDraft, setMnemonicDraft] = useState('');
  const [deepExplainMap, setDeepExplainMap] = useState({});
  const [deepExplainLoading, setDeepExplainLoading] = useState(false);
  const [deepExplainError, setDeepExplainError] = useState('');
  const [batchDiagnosis, setBatchDiagnosis] = useState(null);
  const [batchDiagLoading, setBatchDiagLoading] = useState(false);
  const [batchDiagError, setBatchDiagError] = useState('');
  const noteRef = useRef(null);
  const autoAdvTimer = useRef(null);

  const categories = useMemo(
    () => Array.from(new Set(questions.map((q) => q.category))),
    [questions]
  );

  const buildQueue = useCallback(
    (customIds = null) => {
      if (autoAdvTimer.current) clearTimeout(autoAdvTimer.current);
      let pool = [];
      if (customIds && customIds.length) {
        const idSet = new Set(customIds.map(String));
        pool = questions.filter((q) => idSet.has(q.id));
      } else if (isDeathMode) {
        pool = questions
          .filter((q) => q.inDeathList || (q.isTrap && q.consecutiveCorrect === 0 && q.attempts === 0))
          .sort((a, b) => b.wrongCount - a.wrongCount);
        const strictDeath = questions.filter((q) => q.inDeathList).sort((a, b) => b.wrongCount - a.wrongCount);
        if (strictDeath.length > 0) pool = strictDeath;
      } else {
        pool = questions.filter((q) => {
          const matchBucket = buckets[q.bucket] || (buckets.TRAP && q.isTrap);
          if (!matchBucket) return false;
          if (catFilter !== 'ALL' && q.category !== catFilter) return false;
          if (kindFilter !== 'ALL' && q.kind !== kindFilter) return false;
          if (statusFilter === 'UNSEEN' && q.attempts > 0) return false;
          if (statusFilter === 'WRONG' && !q.inDeathList && q.wrongCount === 0) return false;
          if (statusFilter === 'STARRED' && !q.isStarred) return false;
          return true;
        });
        pool = shuffleArray(pool);
        if (batchSize !== 'ALL') pool = pool.slice(0, Number(batchSize));
      }

      const orders = {};
      pool.forEach((q) => {
        orders[q.id] = buildOptionOrder(q, shuffleOptions);
      });
      setQueue(pool.map((q) => q.id));
      setOptionOrders(orders);
      setAnswered({});
      setEliminated({});
      setIdx(0);
      setExamSubmitted(false);
      setQSeconds(0);
    },
    [questions, isDeathMode, buckets, catFilter, kindFilter, statusFilter, batchSize, shuffleOptions]
  );

  useEffect(() => {
    buildQueue(initialCustomIds && initialCustomIds.length ? initialCustomIds : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, initialCustomIds]);

  const currentQid = queue[idx];
  const currentQ = currentQid ? allQuestionsMap[currentQid] : null;
  const currentAns = currentQ ? answered[currentQ.id] : null;
  const currentOrder = currentQ
    ? optionOrders[currentQ.id] || currentQ.options.map((_, i) => i)
    : [];

  useEffect(() => {
    setQSeconds(0);
    setDeepExplainError('');
    if (currentQ) {
      setNoteDraft(currentQ.userNote || '');
      setMnemonicDraft(currentQ.userMnemonic || '');
    }
  }, [currentQ?.id]);

  const handleRequestDeepExplain = async () => {
    if (!currentQ || deepExplainLoading) return;
    setDeepExplainError('');
    setDeepExplainLoading(true);
    try {
      const selectedIdx = currentAns && currentOrder[currentAns.pickPos] !== undefined
        ? currentOrder[currentAns.pickPos]
        : null;
      const res = await api.cortexExplainWrong({
        ...(sourceDocId ? { doc_id: sourceDocId } : {}),
        wrong_items: [
          {
            question_id: String(currentQ.id),
            stem: currentQ.stem,
            options: currentQ.options,
            correct_index: currentQ.correctIndex,
            user_selected_index: selectedIdx,
            category: currentQ.category || 'Chung',
            was_guess: Boolean(currentAns?.wasGuess),
            short_explain: currentQ.shortExplain || '',
          },
        ],
      });
      const exp = res.explanations?.[0];
      if (exp) {
        setDeepExplainMap((prev) => ({ ...prev, [currentQ.id]: exp }));
      }
    } catch (err) {
      setDeepExplainError(err.message || 'Không gọi được CortexPrep API.');
    } finally {
      setDeepExplainLoading(false);
    }
  };

  const handleDiagnoseDeathList = async () => {
    if (batchDiagLoading || !queue.length) return;
    setBatchDiagError('');
    setBatchDiagLoading(true);
    try {
      const slice = queue.slice(0, 20).map((qid) => allQuestionsMap[qid]).filter(Boolean);
      const res = await api.cortexExplainWrong({
        ...(sourceDocId ? { doc_id: sourceDocId } : {}),
        wrong_items: slice.map((q) => ({
          question_id: String(q.id),
          stem: q.stem,
          options: q.options,
          correct_index: q.correctIndex,
          user_selected_index: null,
          category: q.category || 'Chung',
          was_guess: (q.guessCount || 0) > 0 && (q.wrongCount || 0) === 0,
          short_explain: q.shortExplain || '',
        })),
      });
      setBatchDiagnosis(res);
    } catch (err) {
      setBatchDiagError(err.message || 'Không gọi được CortexPrep API.');
    } finally {
      setBatchDiagLoading(false);
    }
  };

  useEffect(() => {
    if (!currentQ || (currentAns && !examSimMode)) return;
    const t = setInterval(() => setQSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [currentQ?.id, currentAns, examSimMode]);

  useEffect(() => {
    if (!queue.length) return;
    setOptionOrders((prev) => {
      const next = { ...prev };
      queue.forEach((qid) => {
        const q = allQuestionsMap[qid];
        if (q && !answered[qid]) next[qid] = buildOptionOrder(q, shuffleOptions);
      });
      return next;
    });
  }, [shuffleOptions]);

  const goNext = useCallback(() => {
    if (autoAdvTimer.current) clearTimeout(autoAdvTimer.current);
    setIdx((i) => Math.min(queue.length, i + 1));
  }, [queue.length]);

  const goPrev = useCallback(() => {
    if (autoAdvTimer.current) clearTimeout(autoAdvTimer.current);
    setIdx((i) => Math.max(0, i - 1));
  }, []);

  const skipToEnd = useCallback(() => {
    if (!currentQ || currentAns) return;
    if (autoAdvTimer.current) clearTimeout(autoAdvTimer.current);
    setQueue((prev) => {
      if (prev.length <= 1) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.push(moved);
      return copy;
    });
    setQSeconds(0);
  }, [currentQ, currentAns, idx]);

  const toggleEliminate = useCallback((qid, origIdx) => {
    setEliminated((prev) => {
      const set = new Set(prev[qid] || []);
      if (set.has(origIdx)) set.delete(origIdx);
      else set.add(origIdx);
      return { ...prev, [qid]: set };
    });
  }, []);

  const handlePick = useCallback(
    (origIdx, wasGuess = false) => {
      if (!currentQ) return;
      if (currentAns && !examSimMode) return;

      const isCorrect = origIdx === currentQ.correctIndex;
      setAnswered((prev) => ({
        ...prev,
        [currentQ.id]: { pickedOrigIdx: origIdx, isCorrect, wasGuess },
      }));

      if (!examSimMode) {
        onRecordAnswer({ qid: currentQ.id, isCorrect, wasGuess, streakTarget });

        if (isDeathMode && (!isCorrect || wasGuess)) {
          setQueue((prev) => {
            const insertAt = Math.min(prev.length, idx + 4);
            const copy = [...prev];
            copy.splice(insertAt, 0, currentQ.id);
            return copy;
          });
        }

        if (isCorrect && !wasGuess && autoAdvanceMs > 0) {
          if (autoAdvTimer.current) clearTimeout(autoAdvTimer.current);
          autoAdvTimer.current = setTimeout(() => {
            setIdx((i) => Math.min(queue.length, i + 1));
          }, autoAdvanceMs);
        }
      }
    },
    [currentQ, currentAns, examSimMode, onRecordAnswer, streakTarget, isDeathMode, idx, autoAdvanceMs, queue.length]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (editModal || siblingModal) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        if (e.key === 'Escape') document.activeElement.blur();
        return;
      }
      if (!currentQ) return;

      if (e.altKey && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        const pos = Number(e.key) - 1;
        if (currentOrder[pos] !== undefined) toggleEliminate(currentQ.id, currentOrder[pos]);
        return;
      }

      const keyUpper = e.key.toUpperCase();
      let pickPos = -1;
      if (['1', '2', '3', '4'].includes(e.key)) pickPos = Number(e.key) - 1;
      else if (['A', 'B', 'C', 'D'].includes(keyUpper) && !e.ctrlKey && !e.metaKey) pickPos = keyUpper.charCodeAt(0) - 65;

      if (pickPos >= 0 && currentOrder[pickPos] !== undefined) {
        e.preventDefault();
        handlePick(currentOrder[pickPos], e.shiftKey);
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        if (currentAns || examSimMode) {
          e.preventDefault();
          goNext();
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'Backspace') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (keyUpper === 'D') {
        e.preventDefault();
        setDiffOn((v) => !v);
      } else if (keyUpper === 'S') {
        e.preventDefault();
        skipToEnd();
      } else if (keyUpper === 'T') {
        e.preventDefault();
        onUpdateQuestion(currentQ.id, { overrideTrap: !currentQ.isTrap });
      } else if (keyUpper === 'F') {
        e.preventDefault();
        onUpdateQuestion(currentQ.id, { isStarred: !currentQ.isStarred });
      } else if (keyUpper === 'N') {
        e.preventDefault();
        noteRef.current?.focus();
      } else if (keyUpper === 'E') {
        e.preventDefault();
        setEditModal({
          id: currentQ.id,
          stem: currentQ.stem,
          options: [...currentQ.options],
          correctIndex: currentQ.correctIndex,
          shortExplain: currentQ.shortExplain || '',
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentQ, currentOrder, currentAns, examSimMode, editModal, siblingModal, handlePick, toggleEliminate, goNext, goPrev, skipToEnd, onUpdateQuestion]);

  const showDiffNow = diffOn || (currentAns && !currentAns.isCorrect && !examSimMode);
  const diffSegmentsByDisplayPos = useMemo(() => {
    if (!currentQ || !showDiffNow) return null;
    const orderedStrings = currentOrder.map((origIdx) => currentQ.options[origIdx]);
    return computeOptionDiffs(orderedStrings);
  }, [currentQ, currentOrder, showDiffNow]);

  const copyQuestion = () => {
    if (!currentQ) return;
    const text = [
      `Câu #${currentQ.num}: ${currentQ.stem}`,
      ...currentQ.options.map((o, i) => `${LETTERS[i]}. ${o}`),
      `Đáp án đề: ${LETTERS[currentQ.correctIndex]}. ${currentQ.options[currentQ.correctIndex]}`,
    ].join('\n');
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const saveEdit = () => {
    if (!editModal) return;
    onUpdateQuestion(editModal.id, {
      editedQuestion: {
        stem: editModal.stem,
        options: editModal.options,
        correctIndex: Number(editModal.correctIndex),
        shortExplain: editModal.shortExplain,
      },
    });
    setEditModal(null);
  };

  const submitExamSim = () => {
    setExamSubmitted(true);
    Object.entries(answered).forEach(([qid, res]) => {
      onRecordAnswer({ qid, isCorrect: res.isCorrect, wasGuess: res.wasGuess, streakTarget });
    });
  };

  const answeredCount = Object.keys(answered).length;
  const correctCount = Object.values(answered).filter((a) => a.isCorrect && !a.wasGuess).length;
  const wrongCount = Object.values(answered).filter((a) => !a.isCorrect).length;
  const guessCount = Object.values(answered).filter((a) => a.isCorrect && a.wasGuess).length;
  const deathTotal = questions.filter((q) => q.inDeathList).length;

  return (
    <div className="space-y-5">
      {/* Compact Scope & Telemetry Bar */}
      <div className="surface-card p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {isDeathMode ? (
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="inline-flex items-center gap-1.5 font-extrabold text-sm">
                  <Flame className="w-4 h-4 text-rose-500" />
                  Danh sách tử thần
                </span>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 tabular-nums">
                  Còn {deathTotal} câu
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  <span>Thoát sau:</span>
                  <select
                    value={streakTarget}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setStreakTarget(val);
                      onUpdateSettings({ streakTarget: val });
                    }}
                    className="rounded-lg border px-2 py-1 text-xs font-semibold"
                    style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                  >
                    <option value={2}>2 lần đúng liên tiếp</option>
                    <option value={1}>1 lần đúng (gấp)</option>
                  </select>
                </label>
                {queue.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDiagnoseDeathList}
                    disabled={batchDiagLoading}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 disabled:opacity-50 cursor-pointer"
                  >
                    {batchDiagLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    {batchDiagLoading ? 'Đang chẩn đoán...' : `Chẩn đoán lỗ hổng (${Math.min(20, queue.length)} câu)`}
                  </button>
                )}
              </div>
            ) : (
              <>
                {initialCustomIds && (
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    Lọc cụm ({initialCustomIds.length} câu)
                    <button onClick={() => { onClearCustomIds?.(); buildQueue(null); }} className="hover:text-rose-500 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}
                {['A', 'B', 'C', 'TRAP'].map((b) => (
                  <button
                    key={b}
                    onClick={() => setBuckets((prev) => ({ ...prev, [b]: !prev[b] }))}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer"
                    style={
                      buckets[b]
                        ? { backgroundColor: 'var(--accent)', color: '#ffffff', borderColor: 'var(--accent)' }
                        : { borderColor: 'var(--border-hairline)', color: 'var(--ink-muted)' }
                    }
                  >
                    {b === 'TRAP' ? 'TRAP' : `Nhóm ${b}`}
                  </button>
                ))}
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="text-xs font-medium rounded-lg border px-2 py-1"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                >
                  <option value="ALL">Mọi chủ đề</option>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select
                  value={kindFilter}
                  onChange={(e) => setKindFilter(e.target.value)}
                  className="text-xs font-medium rounded-lg border px-2 py-1"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                >
                  <option value="ALL">Lý thuyết + Bài tập</option>
                  <option value="theory">Chỉ Lý thuyết</option>
                  <option value="exercise">Chỉ Bài tập</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="text-xs font-medium rounded-lg border px-2 py-1"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                >
                  <option value="ALL">Mọi trạng thái</option>
                  <option value="UNSEEN">Chưa làm</option>
                  <option value="WRONG">Đã từng sai</option>
                  <option value="STARRED">Đã gắn sao</option>
                </select>
                <select
                  value={batchSize}
                  onChange={(e) => setBatchSize(e.target.value)}
                  className="text-xs font-medium rounded-lg border px-2 py-1"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                >
                  <option value="ALL">Tất cả</option>
                  <option value="20">20 câu</option>
                  <option value="50">50 câu</option>
                </select>
                <button
                  onClick={() => { onClearCustomIds?.(); buildQueue(null); }}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold border transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  Tạo vòng mới
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <button
              onClick={() => {
                const next = !shuffleOptions;
                setShuffleOptions(next);
                onUpdateSettings({ shuffleOptions: next });
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-medium cursor-pointer"
              style={
                shuffleOptions
                  ? { backgroundColor: 'var(--accent-soft)', borderColor: 'transparent', color: 'var(--accent)' }
                  : { borderColor: 'var(--border-hairline)', color: 'var(--ink-muted)' }
              }
            >
              <Shuffle className="w-3.5 h-3.5" />
              {shuffleOptions ? 'Trộn đáp án' : 'Thứ tự gốc'}
            </button>

            <select
              value={autoAdvanceMs}
              onChange={(e) => {
                const v = Number(e.target.value);
                setAutoAdvanceMs(v);
                onUpdateSettings({ autoAdvanceMs: v });
              }}
              className="rounded-lg border px-2 py-1 text-xs"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              <option value={450}>Qua câu: 0.45s</option>
              <option value={1000}>Qua câu: 1s</option>
              <option value={0}>Chờ Space</option>
            </select>

            {!isDeathMode && (
              <button
                onClick={() => setExamSimMode((v) => !v)}
                className={`px-2 py-1 rounded-lg border font-medium cursor-pointer ${
                  examSimMode ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300' : ''
                }`}
                style={examSimMode ? undefined : { borderColor: 'var(--border-hairline)', color: 'var(--ink-muted)' }}
              >
                {examSimMode ? 'Thi thử' : 'Chấm ngay'}
              </button>
            )}

            <button
              onClick={() => setShowGrid((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-medium cursor-pointer"
              style={
                showGrid
                  ? { backgroundColor: 'var(--accent-soft)', borderColor: 'transparent', color: 'var(--accent)' }
                  : { borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }
              }
            >
              <Grid className="w-3.5 h-3.5" />
              Lưới câu
            </button>
          </div>
        </div>

        {/* Live Telemetry Row */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2.5 border-t tabular-nums"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex items-center gap-4 font-medium">
            <span>
              Câu <strong className="font-mono">{Math.min(idx + 1, queue.length)}</strong> / {queue.length}
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Đúng: {correctCount}</span>
            <span className="text-rose-600 dark:text-rose-400 font-semibold">Sai: {wrongCount}</span>
            {guessCount > 0 && <span className="text-amber-600 dark:text-amber-400 font-semibold">Đoán mò: {guessCount}</span>}
            <span style={{ color: 'var(--ink-muted)' }}>
              Tử thần: <strong className="text-rose-600 dark:text-rose-400">{deathTotal}</strong>
            </span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer" style={{ color: 'var(--ink-muted)' }}>
            <input
              type="checkbox"
              checked={showPaceBar}
              onChange={(e) => {
                setShowPaceBar(e.target.checked);
                onUpdateSettings({ showPaceBar: e.target.checked });
              }}
            />
            Nhắc nhịp 30s
          </label>
        </div>
      </div>

      {/* Death List Batch Diagnosis Panel */}
      {isDeathMode && (batchDiagError || batchDiagnosis) && (
        <div className="surface-card p-4 space-y-3 border border-indigo-200 dark:border-indigo-800 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="font-bold text-sm text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              Chẩn đoán lỗ hổng gốc từ CortexPrep
            </div>
            <button
              type="button"
              onClick={() => { setBatchDiagnosis(null); setBatchDiagError(''); }}
              className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {batchDiagError && (
            <div className="text-rose-600 dark:text-rose-400">{batchDiagError}</div>
          )}
          {batchDiagnosis?.weakness_patterns?.length > 0 && (
            <div className="space-y-2">
              <div className="font-bold">Nhóm lỗ hổng cần vá:</div>
              {batchDiagnosis.weakness_patterns.map((wp, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/70 space-y-1 leading-relaxed">
                  <div className="font-bold">{wp.topic} <span className="font-normal opacity-75">(câu: {wp.question_ids?.join(', ')})</span></div>
                  <div><strong>Nguyên nhân gốc:</strong> {wp.root_cause}</div>
                  <div className="text-emerald-700 dark:text-emerald-300"><strong>Cách hiểu đúng:</strong> {wp.conceptual_fix}</div>
                </div>
              ))}
            </div>
          )}
          {batchDiagnosis?.explanations?.length > 0 && (
            <div className="space-y-2">
              <div className="font-bold">Giải thích chi tiết ({batchDiagnosis.explanations.length} câu):</div>
              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {batchDiagnosis.explanations.map((exp, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg border space-y-1 leading-relaxed" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}>
                    <div className="font-bold">Câu ID #{exp.question_id}</div>
                    <div><strong>Vì sao đúng:</strong> {exp.why_correct}</div>
                    {exp.common_trap && <div><strong>Bẫy hay gặp:</strong> {exp.common_trap}</div>}
                    {exp.mental_model_tip && <div className="text-indigo-700 dark:text-indigo-300 font-semibold">Mẹo bản chất: {exp.mental_model_tip}</div>}
                    {exp.source_headings?.length > 0 && (
                      <div className="text-[11px] opacity-75">Nguồn: {exp.source_headings.join(' · ')}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Arena + Collapsible Question Grid */}
      <div className="flex gap-4 items-start">
        <div className="flex-1 min-w-0">
          {queue.length === 0 ? (
            <div className="surface-card p-10 text-center space-y-3">
              <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
              <div className="font-bold text-base">
                {isDeathMode
                  ? 'Danh sách tử thần đang trống — bạn đã xử gọn toàn bộ câu sai'
                  : 'Không có câu nào khớp bộ lọc hiện tại'}
              </div>
              <div className="flex justify-center gap-2 pt-1">
                {isDeathMode ? (
                  <button
                    onClick={() => onGoToPhase('lastlook')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Sang Tờ Chốt Hạ 5 phút cuối
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setBuckets({ A: false, B: true, C: true, TRAP: true });
                      setCatFilter('ALL');
                      setKindFilter('ALL');
                      setStatusFilter('ALL');
                    }}
                    className="px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    Khôi phục bộ lọc B + C + TRAP
                  </button>
                )}
              </div>
            </div>
          ) : idx >= queue.length ? (
            <div className="surface-card p-8 text-center space-y-4">
              <div className="text-xl font-extrabold tracking-tight tabular-nums">
                Hoàn thành vòng ({answeredCount}/{queue.length} câu)
              </div>
              <div className="flex justify-center gap-5 text-sm font-bold tabular-nums">
                <span className="text-emerald-600 dark:text-emerald-400">Đúng chắc: {correctCount}</span>
                <span className="text-amber-600 dark:text-amber-400">Đoán mò: {guessCount}</span>
                <span className="text-rose-600 dark:text-rose-400">Sai: {wrongCount}</span>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {examSimMode && !examSubmitted && (
                  <button onClick={submitExamSim} className="px-4 py-2.5 rounded-xl bg-amber-600 text-white text-sm font-bold cursor-pointer">
                    Nộp bài & Chấm điểm
                  </button>
                )}
                {deathTotal > 0 && (
                  <button onClick={() => onGoToPhase('deathlist')} className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-bold cursor-pointer">
                    Xử tử {deathTotal} câu Tử thần
                  </button>
                )}
                <button
                  onClick={() => buildQueue(null)}
                  className="px-4 py-2.5 rounded-xl text-white text-sm font-bold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  Luyện vòng mới
                </button>
                <button
                  onClick={() => onGoToPhase('lastlook')}
                  className="px-4 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  Xem Tờ Chốt Hạ
                </button>
              </div>
            </div>
          ) : currentQ ? (
            <div className="surface-card overflow-hidden">
              {/* Top Question Meta Strip */}
              <div
                className="px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-extrabold text-sm tabular-nums" style={{ color: 'var(--accent)' }}>
                    #{currentQ.num}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-md text-[11px] font-bold border"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                  >
                    Nhóm {currentQ.bucket}
                  </span>
                  <span className="text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                    {currentQ.category}
                  </span>
                  {currentQ.isTrap && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300">
                      <AlertTriangle className="w-3 h-3" /> TRAP
                    </span>
                  )}
                  {currentQ.wrongCount >= 2 && (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-600 text-white tabular-nums">
                      BOSS · Sai {currentQ.wrongCount}
                    </span>
                  )}
                  {currentQ.inDeathList && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300">
                      Chuỗi: {'●'.repeat(Math.min(currentQ.consecutiveCorrect, streakTarget))}
                      {'○'.repeat(Math.max(0, streakTarget - currentQ.consecutiveCorrect))}
                    </span>
                  )}
                </div>

                {/* Utility Micro-Actions */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setDiffOn((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      showDiffNow ? 'bg-amber-600 text-white border-amber-600' : 'hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                    style={showDiffNow ? undefined : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }}
                    title="Soi điểm khác biệt giữa 4 phương án (D)"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Soi Diff
                    <span className="kbd ml-0.5">D</span>
                  </button>
                  <button
                    onClick={() => onUpdateQuestion(currentQ.id, { overrideTrap: !currentQ.isTrap })}
                    className={`p-1.5 rounded-lg transition cursor-pointer ${
                      currentQ.isTrap ? 'text-rose-600 bg-rose-500/15' : 'opacity-50 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                    title="Gắn / Bỏ cờ TRAP (T)"
                  >
                    <AlertTriangle className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onUpdateQuestion(currentQ.id, { isStarred: !currentQ.isStarred })}
                    className={`p-1.5 rounded-lg transition cursor-pointer ${
                      currentQ.isStarred ? 'text-amber-500 bg-amber-500/15' : 'opacity-50 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                    title="Gắn sao ghim lên Tờ Chốt Hạ (F)"
                  >
                    <Star className="w-4 h-4" fill={currentQ.isStarred ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    onClick={copyQuestion}
                    className="p-1.5 rounded-lg opacity-50 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    title="Copy câu hỏi + đáp án"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() =>
                      setEditModal({
                        id: currentQ.id,
                        stem: currentQ.stem,
                        options: [...currentQ.options],
                        correctIndex: currentQ.correctIndex,
                        shortExplain: currentQ.shortExplain || '',
                      })
                    }
                    className="p-1.5 rounded-lg opacity-50 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    title="Sửa câu hỏi / Đáp án trực tiếp (E)"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 30-second subtle pace bar */}
              {showPaceBar && !currentAns && (
                <div className="h-[3px] overflow-hidden" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                  <div
                    style={{
                      width: `${Math.min(100, (qSeconds / 30) * 100)}%`,
                      backgroundColor: qSeconds >= 30 ? '#dc2626' : qSeconds >= 22 ? '#d97706' : 'var(--accent)',
                    }}
                    className="h-full transition-all duration-1000"
                  />
                </div>
              )}

              {/* Focus Body */}
              <div className="p-6 sm:p-7 space-y-6">
                <div
                  className={`font-semibold leading-relaxed whitespace-pre-wrap max-w-[70ch] ${
                    looksLikeCode(currentQ.stem) ? 'text-[15px] sm:text-base' : 'text-base sm:text-[18px]'
                  }`}
                >
                  {currentQ.stem}
                </div>

                {currentQ.img && (
                  <div>
                    <ImageThumb imgKey={currentQ.img} imageBank={imageBank} />
                  </div>
                )}

                {/* Sibling Variant Alert */}
                {currentQ.siblingIds?.length > 0 && currentAns && !examSimMode && (
                  <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Có {currentQ.siblingIds.length} câu biến thể gần giống trong đề ({currentQ.siblingIds.map((id) => `#${id}`).join(', ')})
                    </span>
                    <button
                      onClick={() => setSiblingModal([currentQ.id, ...currentQ.siblingIds])}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-600 text-white font-bold cursor-pointer shrink-0"
                    >
                      <GitCompare className="w-3.5 h-3.5" />
                      So sánh song song
                    </button>
                  </div>
                )}

                {/* Options */}
                <div className="space-y-2.5">
                  {currentOrder.map((origIdx, displayPos) => {
                    const optText = currentQ.options[origIdx];
                    const isElim = eliminated[currentQ.id]?.has(origIdx);
                    const isPicked = currentAns?.pickedOrigIdx === origIdx;
                    const isCorrectOpt = origIdx === currentQ.correctIndex;
                    const reveal = Boolean(currentAns && (!examSimMode || examSubmitted));

                    let stateStyle = {
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                    };
                    let ringCls = 'hover:border-blue-500/70';

                    if (reveal) {
                      ringCls = '';
                      if (isCorrectOpt) {
                        stateStyle = { backgroundColor: 'rgba(16, 185, 129, 0.1)', borderColor: '#10b981' };
                      } else if (isPicked && !isCorrectOpt) {
                        stateStyle = { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: '#ef4444' };
                      } else {
                        ringCls = 'opacity-50';
                      }
                    } else if (isPicked && examSimMode) {
                      stateStyle = { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)' };
                    }

                    const diffSegs = diffSegmentsByDisplayPos?.[displayPos];
                    const codeStyled = looksLikeCode(optText);

                    return (
                      <div
                        key={origIdx}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          if (!reveal) toggleEliminate(currentQ.id, origIdx);
                        }}
                        className={`group relative flex items-stretch rounded-xl border transition ${ringCls} ${
                          isElim && !reveal ? 'opacity-35' : ''
                        }`}
                        style={stateStyle}
                      >
                        <button
                          onClick={() => handlePick(origIdx, false)}
                          disabled={reveal}
                          className="flex-1 text-left px-4 py-3.5 flex items-start gap-3.5 cursor-pointer disabled:cursor-default"
                        >
                          <span
                            className={`mt-0.5 w-6 h-6 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                              reveal && isCorrectOpt
                                ? 'bg-emerald-600 text-white'
                                : reveal && isPicked && !isCorrectOpt
                                ? 'bg-rose-600 text-white'
                                : ''
                            }`}
                            style={
                              reveal && (isCorrectOpt || isPicked)
                                ? undefined
                                : { backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)' }
                            }
                          >
                            {displayPos + 1}
                          </span>
                          <span
                            className={`flex-1 leading-relaxed break-words ${
                              codeStyled ? 'font-mono text-xs sm:text-[13.5px]' : 'text-sm sm:text-[15px]'
                            } ${isElim && !reveal ? 'line-through' : ''}`}
                          >
                            {diffSegs
                              ? diffSegs.map((seg, si) => (
                                  <span
                                    key={si}
                                    className={
                                      seg.isDiff
                                        ? 'bg-amber-300/80 dark:bg-amber-500/35 text-slate-950 dark:text-amber-100 font-bold rounded px-0.5'
                                        : 'opacity-50'
                                    }
                                  >
                                    {seg.text}
                                  </span>
                                ))
                              : optText}
                          </span>
                        </button>

                        {!reveal && (
                          <div className="flex items-center gap-1 pr-2.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
                            <button
                              onClick={() => handlePick(origIdx, true)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                              title={`Chọn nhưng đánh dấu Đoán mò (Shift + ${displayPos + 1})`}
                            >
                              <HelpCircle className="w-3 h-3" />
                              Đoán
                            </button>
                            <button
                              onClick={() => toggleEliminate(currentQ.id, origIdx)}
                              className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                              title={`Gạch loại trừ (Chuột phải hoặc Alt + ${displayPos + 1})`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Post-Answer Feedback */}
                {currentAns && (!examSimMode || examSubmitted) && (
                  <div
                    className={`p-4 rounded-xl border space-y-3 ${
                      currentAns.isCorrect && !currentAns.wasGuess
                        ? 'bg-emerald-500/[0.07] border-emerald-500/30'
                        : currentAns.wasGuess
                        ? 'bg-amber-500/[0.07] border-amber-500/30'
                        : 'bg-rose-500/[0.07] border-rose-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        {currentAns.isCorrect && !currentAns.wasGuess ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span className="text-emerald-800 dark:text-emerald-300">Chính xác</span>
                          </>
                        ) : currentAns.wasGuess ? (
                          <>
                            <HelpCircle className="w-4 h-4 text-amber-600" />
                            <span className="text-amber-800 dark:text-amber-300">
                              Đúng nhưng là Đoán mò — đã đẩy vào Danh sách tử thần
                            </span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 text-rose-600" />
                            <span className="text-rose-800 dark:text-rose-300">
                              Chưa chính xác — đã đưa vào Tử thần & bật Soi Diff
                            </span>
                          </>
                        )}
                      </div>
                      <button
                        onClick={goNext}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-xs font-bold cursor-pointer"
                        style={{ backgroundColor: 'var(--accent)' }}
                      >
                        Câu tiếp <span className="kbd ml-0.5">Space</span>
                      </button>
                    </div>

                    {currentQ.shortExplain && (
                      <div className="text-xs sm:text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                        <strong style={{ color: 'var(--ink-primary)' }}>Giải thích: </strong>
                        {currentQ.shortExplain}
                      </div>
                    )}

                    {currentQ.defaultMnemonic && !currentQ.userMnemonic && (
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                        <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                        <span>Mẹo nhớ gợi ý: {currentQ.defaultMnemonic}</span>
                      </div>
                    )}

                    {/* CortexPrep Deep Explanation for wrong or guessed questions */}
                    {(!currentAns.isCorrect || currentAns.wasGuess) && (
                      <div className="pt-1 space-y-2">
                        {!deepExplainMap[currentQ.id] ? (
                          <button
                            onClick={handleRequestDeepExplain}
                            disabled={deepExplainLoading}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 disabled:opacity-50 cursor-pointer"
                          >
                            {deepExplainLoading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                            {deepExplainLoading ? 'Đang phân tích sâu...' : 'Giải thích sâu (CortexPrep AI)'}
                          </button>
                        ) : (
                          <div className="p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-1.5 text-xs leading-relaxed">
                            <div className="font-bold text-indigo-800 dark:text-indigo-300 inline-flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5" />
                              Giải thích sâu từ CortexPrep
                            </div>
                            <div><strong>Vì sao đúng:</strong> {deepExplainMap[currentQ.id].why_correct}</div>
                            {deepExplainMap[currentQ.id].why_user_choice_wrong && (
                              <div><strong>Vì sao bạn chọn sai:</strong> {deepExplainMap[currentQ.id].why_user_choice_wrong}</div>
                            )}
                            {deepExplainMap[currentQ.id].common_trap && (
                              <div><strong>Bẫy hay gặp:</strong> {deepExplainMap[currentQ.id].common_trap}</div>
                            )}
                            {deepExplainMap[currentQ.id].mental_model_tip && (
                              <div className="text-indigo-700 dark:text-indigo-300 font-semibold">
                                Cách nhớ bản chất: {deepExplainMap[currentQ.id].mental_model_tip}
                              </div>
                            )}
                            {deepExplainMap[currentQ.id].source_headings?.length > 0 && (
                              <div className="text-[11px] opacity-75">
                                Nguồn tài liệu: {deepExplainMap[currentQ.id].source_headings.join(' · ')}
                              </div>
                            )}
                          </div>
                        )}
                        {deepExplainError && (
                          <div className="text-[11px] text-rose-600 dark:text-rose-400">{deepExplainError}</div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <input
                        ref={noteRef}
                        type="text"
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        onBlur={() => onUpdateQuestion(currentQ.id, { userNote: noteDraft })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onUpdateQuestion(currentQ.id, { userNote: noteDraft });
                            e.currentTarget.blur();
                          }
                        }}
                        placeholder="Ghi 1 dòng lý do sai (bấm N để gõ nhanh)..."
                        className="px-3 py-2 text-xs rounded-lg border focus:outline-none"
                        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                      />
                      <input
                        type="text"
                        value={mnemonicDraft}
                        onChange={(e) => setMnemonicDraft(e.target.value)}
                        onBlur={() => onUpdateQuestion(currentQ.id, { userMnemonic: mnemonicDraft })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onUpdateQuestion(currentQ.id, { userMnemonic: mnemonicDraft });
                            e.currentTarget.blur();
                          }
                        }}
                        placeholder="Mẹo nhớ riêng (ghim thẳng lên Tờ Chốt Hạ)..."
                        className="px-3 py-2 text-xs rounded-lg border focus:outline-none"
                        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                      />
                    </div>
                  </div>
                )}

                {/* Bottom Action & Shortcut Strip */}
                <div
                  className="pt-4 border-t flex flex-wrap items-center justify-between gap-2"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center gap-2">
                    <button
                      onClick={goPrev}
                      disabled={idx === 0}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30 cursor-pointer"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Câu trước <span className="kbd ml-0.5">←</span>
                    </button>
                    {!currentAns && (
                      <button
                        onClick={skipToEnd}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                        style={{ borderColor: 'var(--border-hairline)' }}
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                        Bỏ qua <span className="kbd ml-0.5">S</span>
                      </button>
                    )}
                  </div>

                  <div className="hidden md:flex items-center gap-2.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    <span><span className="kbd">1-4</span> Chọn</span>
                    <span><span className="kbd">Shift+1-4</span> Đoán mò</span>
                    <span><span className="kbd">Alt+1-4</span> Loại trừ</span>
                    <span><span className="kbd">N</span> Ghi chú</span>
                    <span><span className="kbd">E</span> Sửa đề</span>
                  </div>

                  <button
                    onClick={goNext}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-white text-xs font-bold cursor-pointer"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    {idx + 1 >= queue.length ? 'Tổng kết vòng' : 'Câu tiếp'}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Collapsible Question Grid Sidebar */}
        {showGrid && queue.length > 0 && (
          <aside className="hidden lg:block w-56 shrink-0 surface-card p-3.5 sticky top-6 max-h-[82vh] overflow-y-auto">
            <div className="text-xs font-bold mb-2.5 flex items-center justify-between">
              <span className="tabular-nums">Bản đồ ({queue.length} câu)</span>
              <button onClick={() => setShowGrid(false)} className="opacity-50 hover:opacity-100 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {queue.map((qid, i) => {
                const a = answered[qid];
                let cls = '';
                if (a) {
                  if (!examSimMode || examSubmitted) {
                    cls = a.isCorrect && !a.wasGuess
                      ? 'bg-emerald-600 text-white'
                      : a.wasGuess
                      ? 'bg-amber-500 text-white'
                      : 'bg-rose-600 text-white';
                  } else {
                    cls = 'bg-blue-600 text-white';
                  }
                }
                return (
                  <button
                    key={`${qid}-${i}`}
                    onClick={() => setIdx(i)}
                    className={`h-7 rounded-md font-mono text-[11px] font-bold tabular-nums cursor-pointer transition ${cls} ${
                      i === idx ? 'ring-2 ring-blue-600 ring-offset-1' : ''
                    }`}
                    style={a ? undefined : { backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-muted)' }}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </aside>
        )}
      </div>

      {/* Inline Quick-Edit Modal */}
      {editModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="rounded-2xl border max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm inline-flex items-center gap-2">
                <Pencil className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                Sửa nhanh câu #{editModal.id}
              </h3>
              <button onClick={() => setEditModal(null)} className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Câu hỏi</label>
              <textarea
                rows={3}
                value={editModal.stem}
                onChange={(e) => setEditModal({ ...editModal, stem: e.target.value })}
                className="w-full p-2.5 text-xs rounded-lg border"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold">Các phương án (chọn đáp án đúng)</label>
              {editModal.options.map((opt, oi) => (
                <div key={oi} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctIdx"
                    checked={editModal.correctIndex === oi}
                    onChange={() => setEditModal({ ...editModal, correctIndex: oi })}
                  />
                  <span className="font-mono text-xs font-bold w-4">{LETTERS[oi]}</span>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const opts = [...editModal.options];
                      opts[oi] = e.target.value;
                      setEditModal({ ...editModal, options: opts });
                    }}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border"
                    style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                  />
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Giải thích 1 dòng</label>
              <input
                type="text"
                value={editModal.shortExplain}
                onChange={(e) => setEditModal({ ...editModal, shortExplain: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setEditModal(null)}
                className="px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                Hủy
              </button>
              <button
                onClick={saveEdit}
                className="px-4 py-2 rounded-lg text-white text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sibling Variant Comparison Modal */}
      {siblingModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setSiblingModal(null)}>
          <div
            className="rounded-2xl border max-w-4xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl space-y-4"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm text-amber-700 dark:text-amber-300">
                <GitCompare className="w-4 h-4" />
                So sánh song song các câu Biến thể
              </div>
              <button onClick={() => setSiblingModal(null)} className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {siblingModal.map((id) => {
                const sq = allQuestionsMap[id];
                if (!sq) return null;
                return (
                  <div
                    key={id}
                    className="p-4 rounded-xl border space-y-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                  >
                    <div className="font-mono font-extrabold" style={{ color: 'var(--accent)' }}>Câu #{sq.num}</div>
                    <div className="font-semibold text-sm leading-snug">{sq.stem}</div>
                    <div className="space-y-1 pt-1">
                      {sq.options.map((o, oi) => (
                        <div
                          key={oi}
                          className={`px-2.5 py-1.5 rounded-lg ${
                            oi === sq.correctIndex ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-bold' : ''
                          }`}
                          style={oi === sq.correctIndex ? undefined : { color: 'var(--ink-secondary)' }}
                        >
                          {LETTERS[oi]}. {o}
                        </div>
                      ))}
                    </div>
                    {sq.shortExplain && <div className="pt-1" style={{ color: 'var(--ink-secondary)' }}>{sq.shortExplain}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
