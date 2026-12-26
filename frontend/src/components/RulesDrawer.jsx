import React from 'react';
import { X, ShieldAlert } from 'lucide-react';

export default function RulesDrawer({ open, onClose, rules = [], strategySummary }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs" onClick={onClose}>
      <div
        className="w-full max-w-lg border-l h-full flex flex-col shadow-2xl"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-hairline)' }}>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            <h2 className="font-bold text-sm">Quy tắc loại trừ nhanh</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="kbd">R</span>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {strategySummary && (
            <div className="p-3.5 rounded-xl text-xs leading-relaxed" style={{ backgroundColor: 'var(--accent-soft)' }}>
              <div className="font-bold mb-1" style={{ color: 'var(--accent)' }}>Chiến lược tổng thể</div>
              {strategySummary}
            </div>
          )}

          {rules.length === 0 ? (
            <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>Bộ đề này chưa có bảng quy tắc loại trừ riêng.</div>
          ) : (
            rules.map((r) => (
              <div
                key={r.id}
                className="p-3.5 rounded-xl border space-y-1.5"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 font-mono text-[11px] font-bold">
                    {r.id}
                  </span>
                  <span className="font-bold text-xs">{r.title}</span>
                </div>
                <div className="text-xs text-rose-700 dark:text-rose-400">
                  <span className="font-semibold">Dấu hiệu nhiễu: </span>
                  <span className="font-mono text-[11px]">{r.spot}</span>
                </div>
                <div className="text-xs text-emerald-700 dark:text-emerald-400">
                  <span className="font-semibold">Xử lý: </span>
                  {r.action}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
