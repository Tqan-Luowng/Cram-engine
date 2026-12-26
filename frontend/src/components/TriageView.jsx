import React, { useState, useEffect, useMemo } from 'react';
import { AlertTriangle, CheckCircle2, ArrowRight, FlaskConical, X } from 'lucide-react';
import { LETTERS, shuffleArray } from '../utils/helpers';
import ImageThumb from './ImageThumb';

export default function TriageView({ questions, imageBank = {}, onUpdateQuestion, onBulkBucket, onNextPhase }) {
  const [filterBucket, setFilterBucket] = useState('A');
  const [filterCat, setFilterCat] = useState('ALL');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [sanityQuiz, setSanityQuiz] = useState(null);

  const categories = useMemo(
    () => Array.from(new Set(questions.map((q) => q.category))),
    [questions]
  );

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      if (filterCat !== 'ALL' && q.category !== filterCat) return false;
      if (filterBucket === 'ALL') return true;
      if (filterBucket === 'TRAP') return q.isTrap;
      return q.bucket === filterBucket;
    });
  }, [questions, filterBucket, filterCat]);

  useEffect(() => {
    setSelectedIdx((i) => Math.min(i, Math.max(0, filtered.length - 1)));
  }, [filtered.length]);

  useEffect(() => {
    const onKey = (e) => {
      if (sanityQuiz) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const cur = filtered[selectedIdx];
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(0, i - 1));
      } else if (cur && e.key === '1') {
        onUpdateQuestion(cur.id, { overrideBucket: 'A' });
      } else if (cur && e.key === '2') {
        onUpdateQuestion(cur.id, { overrideBucket: 'B' });
      } else if (cur && e.key === '3') {
        onUpdateQuestion(cur.id, { overrideBucket: 'C' });
      } else if (cur && (e.key === 't' || e.key === 'T')) {
        onUpdateQuestion(cur.id, { overrideTrap: !cur.isTrap });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filtered, selectedIdx, sanityQuiz, onUpdateQuestion]);

  const startSanityCheck = () => {
    const groupA = questions.filter((q) => q.bucket === 'A');
    const sample = shuffleArray(groupA).slice(0, 5);
    if (!sample.length) return;
    setSanityQuiz({ items: sample, idx: 0, results: [] });
  };

  const countBy = (b) =>
    b === 'ALL'
      ? questions.length
      : b === 'TRAP'
      ? questions.filter((q) => q.isTrap).length
      : questions.filter((q) => q.bucket === b).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 max-w-[65ch]">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-[-0.02em]">
            Phân loại tốc độ A / B / C
          </h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--ink-secondary)' }}>
            Lướt nhanh danh sách Nhóm A. Dùng <span className="kbd">↑</span> <span className="kbd">↓</span> di chuyển dòng, bấm <span className="kbd">1</span> <span className="kbd">2</span> <span className="kbd">3</span> để đổi nhóm hoặc <span className="kbd">T</span> để gắn cờ bẫy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={startSanityCheck}
            disabled={countBy('A') === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
          >
            <FlaskConical className="w-3.5 h-3.5 text-amber-500" />
            Test mù 5 câu Nhóm A
          </button>
          <button
            onClick={onNextPhase}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white transition hover:opacity-95 cursor-pointer"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Sang Cụm khái niệm
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="surface-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'A', label: 'Nhóm A' },
            { id: 'B', label: 'Nhóm B' },
            { id: 'C', label: 'Nhóm C' },
            { id: 'TRAP', label: 'TRAP' },
            { id: 'ALL', label: 'Tất cả' },
          ].map((tab) => {
            const active = filterBucket === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => { setFilterBucket(tab.id); setSelectedIdx(0); }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition cursor-pointer"
                style={
                  active
                    ? { backgroundColor: 'var(--accent)', color: '#ffffff' }
                    : { color: 'var(--ink-secondary)' }
                }
              >
                {tab.label} ({countBy(tab.id)})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterCat}
            onChange={(e) => { setFilterCat(e.target.value); setSelectedIdx(0); }}
            className="text-xs font-medium rounded-lg border px-2.5 py-1.5"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            <option value="ALL">Mọi chủ đề</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {filterCat !== 'ALL' && filtered.length > 0 && (
            <div className="flex items-center gap-1 text-xs">
              <span style={{ color: 'var(--ink-muted)' }}>Gán cả mục:</span>
              {['A', 'B', 'C'].map((b) => (
                <button
                  key={b}
                  onClick={() => onBulkBucket(filtered.map((q) => q.id), b)}
                  className="px-2 py-1 rounded-md border font-mono text-xs font-bold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  {b}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Speed-Scan List */}
      <div className="surface-card overflow-hidden divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="text-sm font-semibold">Không có câu nào trong bộ lọc này</div>
            <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              Chọn nhóm B, C hoặc Tất cả ở thanh phía trên để xem câu hỏi.
            </p>
          </div>
        ) : (
          filtered.map((q, idx) => {
            const isSel = idx === selectedIdx;
            return (
              <div
                key={q.id}
                onClick={() => setSelectedIdx(idx)}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: isSel ? 'var(--accent-soft)' : undefined,
                }}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                      #{q.num}
                    </span>
                    <span className="text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                      {q.category}
                    </span>
                    {q.isTrap && (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300">
                        <AlertTriangle className="w-3 h-3" /> TRAP
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-medium leading-snug max-w-[75ch]">{q.stem}</div>
                  {q.img && (
                    <div className="py-1">
                      <ImageThumb imgKey={q.img} imageBank={imageBank} compact />
                    </div>
                  )}
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  {['A', 'B', 'C'].map((b) => {
                    const active = q.bucket === b;
                    const activeCls =
                      b === 'A'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : b === 'B'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-amber-600 text-white border-amber-600';
                    return (
                      <button
                        key={b}
                        onClick={() => onUpdateQuestion(q.id, { overrideBucket: b })}
                        className={`w-7 h-7 rounded-lg text-xs font-mono font-bold border transition cursor-pointer ${
                          active ? activeCls : 'hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                        style={active ? undefined : { borderColor: 'var(--border-hairline)', color: 'var(--ink-muted)' }}
                      >
                        {b}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => onUpdateQuestion(q.id, { overrideTrap: !q.isTrap })}
                    className={`w-7 h-7 rounded-lg text-xs font-mono font-bold border transition cursor-pointer ${
                      q.isTrap ? 'bg-rose-600 text-white border-rose-600' : 'hover:bg-rose-500/10 hover:text-rose-600'
                    }`}
                    style={q.isTrap ? undefined : { borderColor: 'var(--border-hairline)', color: 'var(--ink-muted)' }}
                    title="Gắn / Bỏ cờ Bẫy lệch chuẩn (T)"
                  >
                    T
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Mini Sanity Check Modal */}
      {sanityQuiz && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="rounded-2xl border max-w-xl w-full p-6 shadow-2xl space-y-4"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-amber-500" />
                Kiểm tra độ thật Nhóm A ({Math.min(sanityQuiz.idx + 1, sanityQuiz.items.length)}/{sanityQuiz.items.length})
              </div>
              <button onClick={() => setSanityQuiz(null)} className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {sanityQuiz.idx < sanityQuiz.items.length ? (() => {
              const item = sanityQuiz.items[sanityQuiz.idx];
              return (
                <div className="space-y-3">
                  <div className="text-sm font-semibold leading-relaxed">#{item.num}. {item.stem}</div>
                  {item.img && <ImageThumb imgKey={item.img} imageBank={imageBank} compact />}
                  <div className="space-y-2">
                    {item.options.map((opt, oi) => (
                      <button
                        key={oi}
                        onClick={() => {
                          const ok = oi === item.correctIndex;
                          if (!ok) onUpdateQuestion(item.id, { overrideBucket: 'B' });
                          setSanityQuiz((prev) => ({
                            ...prev,
                            idx: prev.idx + 1,
                            results: [...prev.results, { q: item, ok }],
                          }));
                        }}
                        className="w-full text-left p-3 rounded-xl border text-xs sm:text-sm cursor-pointer transition hover:border-blue-500"
                        style={{ borderColor: 'var(--border-hairline)' }}
                      >
                        <span className="font-mono font-bold mr-2">{LETTERS[oi]}.</span>
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })() : (
              <div className="space-y-3">
                {(() => {
                  const okCount = sanityQuiz.results.filter((r) => r.ok).length;
                  const missed = sanityQuiz.results.filter((r) => !r.ok);
                  return (
                    <>
                      <div className="flex items-center gap-2 text-base font-bold">
                        <CheckCircle2 className={`w-5 h-5 ${okCount >= 4 ? 'text-emerald-600' : 'text-amber-500'}`} />
                        <span>Đúng {okCount}/{sanityQuiz.items.length} câu Nhóm A</span>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                        {okCount >= 4
                          ? 'Nền tảng Nhóm A vững — yên tâm bỏ qua để dồn thời gian vào B, C và TRAP.'
                          : 'Có câu bạn chưa chắc như dự kiến. Các câu vừa sai đã được tự động chuyển về Nhóm B.'}
                      </p>
                      {missed.length > 0 && (
                        <div className="space-y-1.5">
                          {missed.map(({ q }) => (
                            <div key={q.id} className="p-2.5 rounded-lg bg-rose-500/10 text-xs">
                              <div className="font-bold">#{q.num} ({q.category}) — Đã đẩy về Nhóm B</div>
                              <div className="text-emerald-700 dark:text-emerald-400">Đáp án đúng: {q.options[q.correctIndex]}</div>
                            </div>
                          ))}
                        </div>
                      )}
                      <button
                        onClick={() => setSanityQuiz(null)}
                        className="w-full py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer"
                        style={{ backgroundColor: 'var(--accent)' }}
                      >
                        Đóng
                      </button>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
