import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Star, Zap, AlertTriangle, ArrowRight, GitCompare, Lightbulb } from 'lucide-react';
import { LETTERS } from '../utils/helpers';
import ImageThumb from './ImageThumb';

export default function CheatSheetView({
  clusters = [],
  questions = [],
  imageBank = {},
  starredCues = [],
  onToggleStarCue,
  onDrillCluster,
  onNextPhase,
}) {
  const [clozeMode, setClozeMode] = useState(false);
  const [revealed, setRevealed] = useState({});

  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        setClozeMode((v) => !v);
        setRevealed({});
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const traps = questions.filter((q) => q.isTrap);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 max-w-[65ch]">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-[-0.02em]">
            Cụm khái niệm nén & Bẫy đề
          </h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--ink-secondary)' }}>
            Bấm <span className="kbd">Tab</span> để che cột đáp án tự nhẩm phản xạ. Gắn sao vào dòng dễ quên để đẩy thẳng lên Tờ Chốt Hạ.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => { setClozeMode((v) => !v); setRevealed({}); }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              clozeMode ? 'bg-amber-600 text-white border-amber-600' : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
            style={clozeMode ? undefined : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
          >
            {clozeMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {clozeMode ? 'Đang che đáp án' : 'Che đáp án tự nhẩm'}
            <span className="kbd ml-0.5">Tab</span>
          </button>
          <button
            onClick={onNextPhase}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white transition hover:opacity-95 cursor-pointer"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Sang Làm đề mù
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Concept Clusters */}
      {clusters.map((cl) => (
        <section key={cl.id} className="surface-card overflow-hidden">
          <div
            className="px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-2"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold ${
                  cl.priority === 'high'
                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    : cl.priority === 'medium'
                    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'bg-black/5 dark:bg-white/10'
                }`}
              >
                {cl.priority === 'high' ? 'Ưu tiên cao' : cl.priority === 'medium' ? 'Trung bình' : 'Lướt nhanh'}
              </span>
              <h2 className="font-bold text-sm sm:text-base tracking-tight">{cl.title}</h2>
            </div>

            {cl.questionIds?.length > 0 && (
              <button
                onClick={() => onDrillCluster(cl.id, cl.questionIds)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition hover:opacity-90 cursor-pointer shrink-0"
                style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'transparent', color: 'var(--accent)' }}
              >
                <Zap className="w-3.5 h-3.5" />
                Luyện cụm này ({cl.questionIds.length} câu)
              </button>
            )}
          </div>

          <div className="p-5 space-y-5">
            {cl.mentalModel && (
              <div
                className="p-3.5 rounded-xl text-xs sm:text-[13.5px] leading-relaxed max-w-[75ch]"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <span className="font-bold mr-1.5" style={{ color: 'var(--accent)' }}>Mô hình bản chất:</span>
                {cl.mentalModel}
              </div>
            )}

            {cl.images?.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {cl.images.map((im) => (
                  <ImageThumb
                    key={im.key}
                    imgKey={im.key}
                    imageBank={imageBank}
                    caption={im.caption}
                    compact
                  />
                ))}
              </div>
            )}

            {cl.keywordMap?.length > 0 && (
              <div className="overflow-hidden rounded-xl border" style={{ borderColor: 'var(--border-hairline)' }}>
                <table className="w-full text-left text-xs sm:text-[13px]">
                  <thead>
                    <tr
                      className="border-b text-[11px] font-semibold uppercase tracking-wider"
                      style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)', color: 'var(--ink-muted)' }}
                    >
                      <th className="py-2 px-3.5 w-[38%]">Từ khóa / Dấu hiệu hỏi</th>
                      <th className="py-2 px-3.5">Đáp án chốt phản xạ</th>
                      <th className="py-2 px-2.5 w-11 text-center">Ghim</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                    {cl.keywordMap.map((row, idx) => {
                      const key = `${cl.id}::${idx}`;
                      const isStarred = starredCues.includes(key);
                      const hidden = clozeMode && !revealed[key];
                      return (
                        <tr key={key} className="hover:bg-black/[0.015] dark:hover:bg-white/[0.02]" style={{ borderColor: 'var(--border-hairline)' }}>
                          <td className="py-2.5 px-3.5 font-semibold align-top leading-snug">{row.cue}</td>
                          <td
                            onClick={() => clozeMode && setRevealed((r) => ({ ...r, [key]: !r[key] }))}
                            className={`py-2.5 px-3.5 align-top leading-relaxed transition ${
                              hidden
                                ? 'cursor-pointer select-none blur-xs opacity-35 hover:opacity-65'
                                : 'text-emerald-800 dark:text-emerald-300 font-medium'
                            }`}
                            title={hidden ? 'Bấm để hé mở đáp án' : ''}
                          >
                            {row.target}
                          </td>
                          <td className="py-2 px-2.5 text-center align-top">
                            <button
                              onClick={() => onToggleStarCue(key)}
                              className={`p-1 rounded cursor-pointer transition ${
                                isStarred ? 'text-amber-500' : 'opacity-30 hover:opacity-80 hover:text-amber-500'
                              }`}
                              title="Ghim lên Tờ Chốt Hạ"
                            >
                              <Star className="w-4 h-4" fill={isStarred ? 'currentColor' : 'none'} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {cl.confusablePairs?.length > 0 && (
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                  <GitCompare className="w-3.5 h-3.5" />
                  Cặp dễ nhầm & Điểm khác biệt duy nhất
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {cl.confusablePairs.map((pair, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border text-xs space-y-1 bg-amber-500/[0.06] border-amber-500/25"
                    >
                      <div className="font-bold">
                        {pair.conceptA} <span className="text-amber-600 dark:text-amber-400 mx-1">vs</span> {pair.conceptB}
                      </div>
                      <div className="leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                        {pair.distinction}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      ))}

      {/* Red Trap Vault */}
      {traps.length > 0 && (
        <section className="rounded-2xl border border-rose-500/40 bg-rose-500/[0.04] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-rose-500/25 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold text-sm sm:text-base">
              <AlertTriangle className="w-4 h-4" />
              Hộp Bẫy Đề TRAP ({traps.length} câu — Học nguyên văn đáp án của đề)
            </div>
            <button
              onClick={() => onDrillCluster('TRAPS', traps.map((t) => t.id))}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
            >
              Luyện riêng {traps.length} câu Bẫy
            </button>
          </div>
          <div className="divide-y divide-rose-500/20">
            {traps.map((q) => (
              <div key={q.id} className="p-4 text-xs sm:text-[13px] space-y-1.5">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">#{q.num}</span>
                  <span className="font-semibold">{q.keyCue || q.stem}</span>
                </div>
                <div className="text-emerald-700 dark:text-emerald-400 font-bold">
                  Chọn theo đề ({LETTERS[q.correctIndex]}): {q.options[q.correctIndex]}
                </div>
                {q.img && (
                  <div className="pt-1">
                    <ImageThumb imgKey={q.img} imageBank={imageBank} compact />
                  </div>
                )}
                {(q.shortExplain || q.mnemonic) && (
                  <div className="text-xs leading-relaxed flex flex-wrap items-center gap-2" style={{ color: 'var(--ink-secondary)' }}>
                    {q.shortExplain && <span>{q.shortExplain}</span>}
                    {q.mnemonic && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-800 dark:text-amber-300 font-semibold">
                        <Lightbulb className="w-3 h-3" /> {q.mnemonic}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
