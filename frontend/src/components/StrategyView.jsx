import React from 'react';
import { Play, ShieldAlert, AlertTriangle, Clock, ArrowRight, Layers, CheckCircle2 } from 'lucide-react';

export default function StrategyView({ pack, questions, onStartPhase }) {
  const counts = { A: 0, B: 0, C: 0, traps: 0, death: 0, done: 0 };
  for (const q of questions) {
    counts[q.bucket] = (counts[q.bucket] || 0) + 1;
    if (q.isTrap) counts.traps += 1;
    if (q.inDeathList) counts.death += 1;
    if (q.attempts > 0) counts.done += 1;
  }
  const total = questions.length || 1;
  const pctA = Math.round((counts.A / total) * 100);
  const pctB = Math.round((counts.B / total) * 100);
  const pctC = Math.round((counts.C / total) * 100);

  const byCategory = Object.entries(
    questions.reduce((acc, q) => {
      if (!acc[q.category]) acc[q.category] = { total: 0, A: 0, B: 0, C: 0, traps: 0 };
      acc[q.category].total++;
      acc[q.category][q.bucket]++;
      if (q.isTrap) acc[q.category].traps++;
      return acc;
    }, {})
  );

  return (
    <div className="space-y-8">
      {/* Header Thesis */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-[68ch]">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] leading-tight">
              {pack.meta.title}
            </h1>
            {pack.meta.learnerProfile && (
              <p className="text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                Hồ sơ nền tảng: {pack.meta.learnerProfile}
              </p>
            )}
            <p className="text-sm sm:text-[15px] leading-relaxed pt-1" style={{ color: 'var(--ink-secondary)' }}>
              {pack.strategy?.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => onStartPhase('triage')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-bold transition hover:opacity-95 cursor-pointer"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Play className="w-4 h-4" />
              Bắt đầu lộ trình ({pack.meta.recommendedMinutes || 60}p)
            </button>
            <button
              onClick={() => onStartPhase('drill')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
            >
              Vào thẳng làm đề mù
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Distribution Bar Sheet */}
        <div className="surface-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold tabular-nums">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                Nhóm A (Bỏ qua): <strong>{counts.A}</strong> ({pctA}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
                Nhóm B (Hiểu): <strong>{counts.B}</strong> ({pctB}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                Nhóm C (Nhớ thô): <strong>{counts.C}</strong> ({pctC}%)
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                <AlertTriangle className="w-3.5 h-3.5" />
                Bẫy TRAP: <strong>{counts.traps}</strong>
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--ink-secondary)' }}>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Đã luyện {counts.done}/{questions.length} · Tử thần:{' '}
              <strong className="text-rose-600 dark:text-rose-400">{counts.death}</strong>
            </span>
          </div>

          <div className="h-2.5 rounded-full overflow-hidden flex" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            <div style={{ width: `${pctA}%` }} className="bg-emerald-600 transition-all" />
            <div style={{ width: `${pctB}%` }} className="bg-sky-600 transition-all" />
            <div style={{ width: `${pctC}%` }} className="bg-amber-500 transition-all" />
          </div>
        </div>
      </div>

      {/* 5-Phase Sequence Rail */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-tight">Lộ trình thực chiến theo thời gian</h2>
          <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
            Bấm vào bất kỳ pha nào để nhảy thẳng
          </span>
        </div>
        <div className="surface-card divide-y sm:divide-y-0 sm:divide-x grid grid-cols-1 sm:grid-cols-5 overflow-hidden" style={{ borderColor: 'var(--border-hairline)' }}>
          {(pack.strategy?.timeAllocation || []).map((step, idx) => (
            <button
              key={step.phase}
              onClick={() => onStartPhase(step.phase)}
              className="text-left p-4 transition hover:bg-black/[0.025] dark:hover:bg-white/[0.03] cursor-pointer group"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-mono text-[11px] font-bold" style={{ color: 'var(--accent)' }}>
                  0{idx + 1}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                  <Clock className="w-3 h-3" /> {step.minutes}p
                </span>
              </div>
              <div className="text-[13px] font-bold leading-snug group-hover:underline underline-offset-4">
                {step.label}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Elimination Rules Table */}
      {pack.strategy?.eliminationRules?.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-tight inline-flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              {pack.strategy.eliminationRules.length} quy tắc loại trừ nhanh của bộ đề
            </h2>
            <span className="text-xs hidden sm:inline-flex items-center gap-1.5" style={{ color: 'var(--ink-muted)' }}>
              Mở lại bất kỳ lúc nào bằng phím <span className="kbd">R</span>
            </span>
          </div>
          <div className="surface-card overflow-hidden">
            <table className="w-full text-left text-xs sm:text-[13px]">
              <thead>
                <tr className="border-b text-[11px] font-semibold uppercase tracking-wider" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)', color: 'var(--ink-muted)' }}>
                  <th className="py-2.5 px-4 w-16">Mã</th>
                  <th className="py-2.5 px-4 w-[24%]">Quy tắc</th>
                  <th className="py-2.5 px-4 w-[38%]">Dấu hiệu đáp án nhiễu</th>
                  <th className="py-2.5 px-4">Cách xử lý</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                {pack.strategy.eliminationRules.map((r) => (
                  <tr key={r.id} className="hover:bg-black/[0.015] dark:hover:bg-white/[0.02]" style={{ borderColor: 'var(--border-hairline)' }}>
                    <td className="py-3 px-4 align-top">
                      <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        {r.id}
                      </span>
                    </td>
                    <td className="py-3 px-4 align-top font-semibold">{r.title}</td>
                    <td className="py-3 px-4 align-top font-mono text-xs text-rose-700 dark:text-rose-400 leading-relaxed">
                      {r.spot}
                    </td>
                    <td className="py-3 px-4 align-top text-emerald-700 dark:text-emerald-400 font-medium leading-relaxed">
                      {r.action}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Category Breakdown Table */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold tracking-tight inline-flex items-center gap-2">
          <Layers className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          Cơ cấu câu hỏi theo chủ đề
        </h2>
        <div className="surface-card overflow-hidden">
          <table className="w-full text-left text-xs sm:text-[13px] tabular-nums">
            <thead>
              <tr className="border-b text-[11px] font-semibold uppercase tracking-wider" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)', color: 'var(--ink-muted)' }}>
                <th className="py-2.5 px-4">Chủ đề</th>
                <th className="py-2.5 px-3 text-right">Tổng</th>
                <th className="py-2.5 px-3 text-right text-emerald-600 dark:text-emerald-400">Nhóm A</th>
                <th className="py-2.5 px-3 text-right text-sky-600 dark:text-sky-400">Nhóm B</th>
                <th className="py-2.5 px-3 text-right text-amber-600 dark:text-amber-400">Nhóm C</th>
                <th className="py-2.5 px-4 text-right text-rose-600 dark:text-rose-400">TRAP</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
              {byCategory.map(([cat, st]) => (
                <tr key={cat} className="hover:bg-black/[0.015] dark:hover:bg-white/[0.02]" style={{ borderColor: 'var(--border-hairline)' }}>
                  <td className="py-2.5 px-4 font-semibold">{cat}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold">{st.total}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{st.A}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{st.B}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{st.C}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                    {st.traps || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
