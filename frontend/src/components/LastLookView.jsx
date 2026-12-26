import React from 'react';
import { Printer, Download, Smartphone, Flame, AlertTriangle, Star, Lightbulb, StickyNote } from 'lucide-react';
import { LETTERS } from '../utils/helpers';
import ImageThumb from './ImageThumb';

export default function LastLookView({ pack, questions, imageBank = {}, starredCues = [], onOpenQr }) {
  const bossAndDeath = questions
    .filter((q) => q.inDeathList || q.wrongCount >= 2 || q.isStarred)
    .sort((a, b) => b.wrongCount - a.wrongCount || Number(b.inDeathList) - Number(a.inDeathList));

  const traps = questions.filter((q) => q.isTrap);

  const starredRows = [];
  for (const cl of pack.clusters || []) {
    (cl.keywordMap || []).forEach((row, idx) => {
      if (starredCues.includes(`${cl.id}::${idx}`)) {
        starredRows.push({ cluster: cl.title, ...row });
      }
    });
  }

  const exportMarkdown = () => {
    const lines = [`# Tờ Chốt Hạ 5 Phút Cuối — ${pack.meta.title}`, ''];
    if (bossAndDeath.length) {
      lines.push('## 1. Câu Tử huyệt & Còn yếu (ẩn phương án nhiễu)', '');
      bossAndDeath.forEach((q) => {
        lines.push(`- **#${q.num} ${q.keyCue || q.stem}**`);
        lines.push(`  - Đáp án: **${q.options[q.correctIndex]}**`);
        if (q.userNote) lines.push(`  - Ghi chú của bạn: ${q.userNote}`);
        if (q.mnemonic) lines.push(`  - Mẹo nhớ: ${q.mnemonic}`);
      });
      lines.push('');
    }
    if (traps.length) {
      lines.push('## 2. Toàn bộ câu Bẫy TRAP', '');
      traps.forEach((q) => {
        lines.push(`- **#${q.num} ${q.keyCue || q.stem}** → **${q.options[q.correctIndex]}**`);
        if (q.shortExplain) lines.push(`  - ${q.shortExplain}`);
      });
      lines.push('');
    }
    if (starredRows.length) {
      lines.push('## 3. Từ khóa phản xạ đã ghim', '');
      starredRows.forEach((r) => lines.push(`- **${r.cue}** → ${r.target}`));
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `chot-ha-${pack.meta.deckId}.md`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 max-w-[65ch]">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-[-0.02em]">
            Tờ chốt hạ 5 phút cuối
          </h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--ink-secondary)' }}>
            Đã ẩn hoàn toàn 3 phương án nhiễu để không ám thị đáp án sai sát giờ thi. Đọc lướt 1 lần rồi nghỉ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={onOpenQr}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
          >
            <Smartphone className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            Mở trên điện thoại
          </button>
          <button
            onClick={exportMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
          >
            <Download className="w-3.5 h-3.5" />
            Tải Markdown
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Printer className="w-3.5 h-3.5" />
            In / Lưu PDF
          </button>
        </div>
      </div>

      {/* Section 1: Boss & Remaining Death List */}
      <section className="print-card surface-card overflow-hidden">
        <div
          className="px-5 py-3 border-b flex items-center gap-2 font-bold text-sm"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
        >
          <Flame className="w-4 h-4 text-rose-500" />
          Câu tử huyệt, đang sai & đã gắn sao ({bossAndDeath.length})
        </div>
        {bossAndDeath.length === 0 ? (
          <div className="p-6 text-xs" style={{ color: 'var(--ink-muted)' }}>
            Chưa có câu nào nằm trong Danh sách tử thần. Hoàn thành một lượt Làm đề mù để tự động gom các điểm yếu của riêng bạn về đây.
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
            {bossAndDeath.map((q) => (
              <div key={q.id} className="px-5 py-3.5 space-y-1.5 text-xs sm:text-[13.5px]" style={{ borderColor: 'var(--border-hairline)' }}>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">#{q.num}</span>
                  {q.wrongCount >= 2 && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                      BOSS · Sai {q.wrongCount} lần
                    </span>
                  )}
                  <span className="font-semibold">{q.keyCue || q.stem}</span>
                </div>
                <div className="font-bold text-emerald-700 dark:text-emerald-400">
                  {q.options[q.correctIndex]}
                </div>
                {q.img && <ImageThumb imgKey={q.img} imageBank={imageBank} compact />}
                {q.userNote && (
                  <div className="text-xs inline-flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
                    <StickyNote className="w-3.5 h-3.5 shrink-0" />
                    <span>{q.userNote}</span>
                  </div>
                )}
                {q.mnemonic && (
                  <div className="text-xs inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-medium">
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    <span>{q.mnemonic}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: All TRAP questions */}
      <section className="print-card surface-card overflow-hidden">
        <div
          className="px-5 py-3 border-b flex items-center gap-2 font-bold text-sm text-rose-700 dark:text-rose-300"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
        >
          <AlertTriangle className="w-4 h-4" />
          Toàn bộ câu Bẫy đề TRAP ({traps.length})
        </div>
        <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
          {traps.map((q) => (
            <div key={q.id} className="px-5 py-3 text-xs sm:text-[13.5px] space-y-1" style={{ borderColor: 'var(--border-hairline)' }}>
              <div>
                <span className="font-mono font-bold text-rose-600 dark:text-rose-400 mr-2 tabular-nums">#{q.num}</span>
                <span className="font-semibold">{q.keyCue || q.stem}</span>
              </div>
              <div className="font-bold text-emerald-700 dark:text-emerald-400">
                ({LETTERS[q.correctIndex]}) {q.options[q.correctIndex]}
              </div>
              {q.img && <ImageThumb imgKey={q.img} imageBank={imageBank} compact />}
              {q.shortExplain && (
                <div className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {q.shortExplain}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Starred Cues */}
      {starredRows.length > 0 && (
        <section className="print-card surface-card overflow-hidden">
          <div
            className="px-5 py-3 border-b flex items-center gap-2 font-bold text-sm text-amber-700 dark:text-amber-300"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            <Star className="w-4 h-4" fill="currentColor" />
            Từ khóa phản xạ đã ghim ({starredRows.length})
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
            {starredRows.map((r, i) => (
              <div key={i} className="px-5 py-2.5 text-xs sm:text-[13px] flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4" style={{ borderColor: 'var(--border-hairline)' }}>
                <span className="font-bold sm:w-2/5">{r.cue}</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-medium sm:w-3/5">{r.target}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
