import React, { useState, useEffect, useRef } from 'react';
import { X, Search, AlertTriangle } from 'lucide-react';
import { LETTERS } from '../utils/helpers';

export default function GlobalSearchDrawer({ open, onClose, questions, onJumpToQuestion }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 40);
  }, [open]);

  if (!open) return null;

  const qLower = query.trim().toLowerCase();
  const matches = qLower
    ? questions.filter(
        (q) =>
          q.stem.toLowerCase().includes(qLower) ||
          String(q.num).includes(qLower) ||
          q.options.some((o) => o.toLowerCase().includes(qLower)) ||
          q.category.toLowerCase().includes(qLower)
      )
    : questions.slice(0, 25);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs" onClick={onClose}>
      <div
        className="w-full max-w-xl border-l h-full flex flex-col shadow-2xl"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b flex items-center gap-2.5" style={{ borderColor: 'var(--border-hairline)' }}>
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nhanh trong ngân hàng đề (vd: VLOOKUP, Input Mask, #36)..."
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          <span className="kbd">ESC</span>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className="px-4 py-2 text-xs border-b flex justify-between tabular-nums"
          style={{ borderColor: 'var(--border-hairline)', color: 'var(--ink-muted)' }}
        >
          <span>Tìm thấy {matches.length} / {questions.length} câu</span>
          <span>Bấm vào câu để mở ngay trong Đấu trường</span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {matches.slice(0, 60).map((q) => (
            <div
              key={q.id}
              onClick={() => {
                onJumpToQuestion?.(q.id);
                onClose();
              }}
              className="p-3.5 rounded-xl border hover:border-blue-500 cursor-pointer transition space-y-1.5"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono font-bold tabular-nums" style={{ color: 'var(--accent)' }}>#{q.num}</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}>
                  Nhóm {q.bucket}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>{q.category}</span>
                {q.isTrap && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300">
                    <AlertTriangle className="w-3 h-3" /> TRAP
                  </span>
                )}
              </div>
              <div className="text-xs font-medium leading-relaxed">{q.stem}</div>
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
