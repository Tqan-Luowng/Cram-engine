import React, { useState, useRef, useEffect } from 'react';
import {
  Compass,
  SlidersHorizontal,
  BookOpen,
  Zap,
  Flame,
  FileCheck2,
  Search,
  ShieldAlert,
  Smartphone,
  Upload,
  Sun,
  Moon,
  RotateCcw,
  Play,
  Pause,
  Plus,
  Minus,
  ChevronDown,
  Clock,
  Library,
} from 'lucide-react';
import { formatClock } from '../utils/helpers';

const PHASES = [
  { id: 'strategy', num: '0', label: 'Chiến lược', icon: Compass },
  { id: 'triage', num: '1', label: 'Phân loại A/B/C', icon: SlidersHorizontal },
  { id: 'compress', num: '2', label: 'Cụm khái niệm', icon: BookOpen },
  { id: 'drill', num: '3', label: 'Làm đề mù', icon: Zap },
  { id: 'deathlist', num: '4', label: 'Danh sách tử thần', icon: Flame },
  { id: 'lastlook', num: '5', label: 'Tờ chốt hạ', icon: FileCheck2 },
];

export default function TopNavPacing({
  decks,
  activeDeckId,
  onSelectDeck,
  activePhase,
  onSelectPhase,
  deathCount,
  guideCount = 0,
  pacingSeconds,
  pacingTotalMin,
  pacingRunning,
  onTogglePacing,
  onAddPacingMin,
  onOpenSearch,
  onOpenRules,
  onOpenImport,
  onOpenQr,
  darkMode,
  onToggleDark,
  fontScale,
  onChangeFontScale,
  onReset,
}) {
  const [resetOpen, setResetOpen] = useState(false);
  const resetRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (resetRef.current && !resetRef.current.contains(e.target)) {
        setResetOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const totalSec = (pacingTotalMin || 60) * 60;
  const remainingSec = Math.max(0, totalSec - pacingSeconds);
  const pctElapsed = Math.min(100, (pacingSeconds / Math.max(1, totalSec)) * 100);
  const isFinal5Min = remainingSec <= 300;

  return (
    <>
      {/* Desktop Left Study Rail */}
      <aside
        className="no-print hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col z-30 border-r"
        style={{ backgroundColor: 'var(--bg-rail)', borderColor: 'var(--border-hairline)' }}
      >
        {/* Brand Header */}
        <div className="px-4 pt-5 pb-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-extrabold text-sm tracking-tight"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              C
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight leading-none">CramEngine</div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                Local Study Cockpit
              </div>
            </div>
          </div>
          <button
            onClick={onToggleDark}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
            title={darkMode ? 'Chế độ sáng' : 'Chế độ tối'}
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Deck Switcher */}
        <div className="px-3 pb-3 space-y-1.5">
          <select
            value={activeDeckId || ''}
            onChange={(e) => onSelectDeck(e.target.value)}
            className="w-full text-xs font-semibold rounded-lg px-2.5 py-2 border transition focus:outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--ink-primary)',
            }}
            title="Chọn bộ đề"
          >
            {decks.map((d) => (
              <option key={d.meta.deckId} value={d.meta.deckId}>
                {d.meta.title} ({d.counts.total})
              </option>
            ))}
          </select>

          <button
            onClick={onOpenImport}
            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--ink-secondary)',
            }}
          >
            <Upload className="w-3.5 h-3.5" />
            Nạp bộ đề JSON
          </button>
        </div>

        <div className="mx-3 border-t" style={{ borderColor: 'var(--border-hairline)' }} />

        {/* 6-Phase Vertical Stepper */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {PHASES.map((p) => {
            const Icon = p.icon;
            const active = activePhase === p.id;
            return (
              <button
                key={p.id}
                onClick={() => onSelectPhase(p.id)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-semibold transition cursor-pointer"
                style={
                  active
                    ? { backgroundColor: 'var(--accent)', color: '#ffffff' }
                    : { color: 'var(--ink-secondary)' }
                }
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                  <span className="truncate">{p.label}</span>
                </span>
                {p.id === 'deathlist' && deathCount > 0 ? (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-rose-600 text-white'
                    }`}
                  >
                    {deathCount}
                  </span>
                ) : (
                  <span
                    className="font-mono text-[10.5px] opacity-60 tabular-nums"
                  >
                    {p.num}
                  </span>
                )}
              </button>
            );
          })}

          <div className="my-2 border-t" style={{ borderColor: 'var(--border-hairline)' }} />

          <button
            onClick={() => onSelectPhase('guides')}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-semibold transition cursor-pointer"
            style={
              activePhase === 'guides'
                ? { backgroundColor: 'var(--accent)', color: '#ffffff' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Library className="w-4 h-4 shrink-0" strokeWidth={1.85} />
              <span className="truncate">Tài liệu</span>
            </span>
            {guideCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                  activePhase === 'guides' ? 'bg-white/20 text-white' : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                }`}
              >
                {guideCount}
              </span>
            )}
          </button>
        </nav>

        {/* Pacing Timer Widget */}
        <div className="px-3 pb-3">
          <div
            className={`p-3 rounded-xl border space-y-2 ${
              isFinal5Min ? 'border-rose-400/70 bg-rose-50/70 dark:bg-rose-950/30' : ''
            }`}
            style={
              isFinal5Min
                ? undefined
                : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }
            }
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                <Clock className="w-3.5 h-3.5" />
                Nhịp ôn thi
              </span>
              <span
                className={`font-mono text-sm font-bold tabular-nums ${
                  isFinal5Min ? 'text-rose-600 dark:text-rose-400' : ''
                }`}
              >
                {formatClock(remainingSec)}
              </span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-subtle)' }}>
              <div
                style={{ width: `${pctElapsed}%`, backgroundColor: isFinal5Min ? '#dc2626' : 'var(--accent)' }}
                className="h-full transition-all duration-500"
              />
            </div>
            <div className="flex items-center justify-between gap-1.5 pt-0.5">
              <button
                onClick={onTogglePacing}
                className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded-md text-xs font-semibold border transition cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                {pacingRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {pacingRunning ? 'Tạm dừng' : 'Chạy'}
              </button>
              <button
                onClick={() => onAddPacingMin(5)}
                className="px-2.5 py-1 rounded-md text-xs font-mono font-semibold border transition cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                style={{ borderColor: 'var(--border-hairline)' }}
                title="Cộng thêm 5 phút"
              >
                +5p
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Utility Dock */}
        <div
          className="px-3 py-2.5 border-t space-y-1.5"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={onOpenSearch}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }}
              title="Tìm kiếm toàn bộ ngân hàng đề (/)"
            >
              <span className="inline-flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5" />
                Tìm
              </span>
              <span className="kbd">/</span>
            </button>
            <button
              onClick={onOpenRules}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }}
              title="Quy tắc loại trừ (R)"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                Luật
              </span>
              <span className="kbd">R</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-1">
            <button
              onClick={onOpenQr}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold border transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }}
              title="Mở trên điện thoại cùng Wi-Fi"
            >
              <Smartphone className="w-3.5 h-3.5" />
              LAN
            </button>

            <div
              className="inline-flex items-center rounded-lg border overflow-hidden"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <button
                onClick={() => onChangeFontScale(-1)}
                disabled={fontScale <= -1}
                className="px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30 cursor-pointer"
                title="Giảm cỡ chữ"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                onClick={() => onChangeFontScale(1)}
                disabled={fontScale >= 2}
                className="px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30 cursor-pointer border-l"
                style={{ borderColor: 'var(--border-hairline)' }}
                title="Tăng cỡ chữ"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            <div className="relative" ref={resetRef}>
              <button
                onClick={() => setResetOpen((v) => !v)}
                className="inline-flex items-center gap-0.5 px-2 py-1.5 rounded-lg border transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                style={{ borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }}
                title="Reset 3 tầng an toàn"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <ChevronDown className="w-3 h-3" />
              </button>
              {resetOpen && (
                <div
                  className="fixed left-3 bottom-14 w-72 rounded-xl border shadow-xl p-1.5 z-50 text-left"
                  style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                >
                  <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
                    Reset 3 tầng an toàn
                  </div>
                  <button
                    onClick={() => { setResetOpen(false); onReset('session'); }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <div className="text-xs font-semibold">1. Chỉ reset lượt quiz đang dở</div>
                    <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>Giữ nguyên toàn bộ lịch sử & ghi chú.</div>
                  </button>
                  <button
                    onClick={() => { setResetOpen(false); onReset('history'); }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-amber-500/10 cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">2. Xóa lịch sử Đúng/Sai để luyện lại</div>
                    <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      Bảo toàn 100% phân loại A/B/C, cờ Bẫy, ghi chú, mẹo nhớ và câu đã sửa.
                    </div>
                  </button>
                  <button
                    onClick={() => { setResetOpen(false); onReset('factory'); }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-rose-500/10 cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-rose-700 dark:text-rose-400">3. Khôi phục về file .cram.json gốc</div>
                    <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>Xóa sạch tiến độ và mọi ghi chú cá nhân.</div>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Compact Header */}
      <header
        className="no-print lg:hidden sticky top-0 z-30 border-b"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
      >
        <div className="px-3 h-12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-6 h-6 rounded-md flex items-center justify-center text-white font-extrabold text-xs shrink-0"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              C
            </div>
            <select
              value={activeDeckId || ''}
              onChange={(e) => onSelectDeck(e.target.value)}
              className="max-w-[180px] sm:max-w-[260px] truncate text-xs font-semibold rounded-lg px-2 py-1 border"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              {decks.map((d) => (
                <option key={d.meta.deckId} value={d.meta.deckId}>
                  {d.meta.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={onTogglePacing}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-mono font-semibold tabular-nums cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              {pacingRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {formatClock(remainingSec)}
            </button>
            <button
              onClick={onOpenSearch}
              className="p-1.5 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)' }}
              title="Tìm kiếm"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={onOpenRules}
              className="p-1.5 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)' }}
              title="Quy tắc"
            >
              <ShieldAlert className="w-4 h-4 text-amber-500" />
            </button>
            <button
              onClick={onToggleDark}
              className="p-1.5 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)' }}
              title="Sáng / Tối"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="px-3 pb-2 flex items-center gap-1 overflow-x-auto">
          {PHASES.map((p) => {
            const Icon = p.icon;
            const active = activePhase === p.id;
            return (
              <button
                key={p.id}
                onClick={() => onSelectPhase(p.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer"
                style={
                  active
                    ? { backgroundColor: 'var(--accent)', color: '#ffffff' }
                    : { color: 'var(--ink-secondary)' }
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{p.label}</span>
                {p.id === 'deathlist' && deathCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-600 text-white tabular-nums">
                    {deathCount}
                  </span>
                )}
              </button>
            );
          })}

          <button
            onClick={() => onSelectPhase('guides')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer"
            style={
              activePhase === 'guides'
                ? { backgroundColor: 'var(--accent)', color: '#ffffff' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            <Library className="w-3.5 h-3.5" />
            <span>Tài liệu</span>
            {guideCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 tabular-nums">
                {guideCount}
              </span>
            )}
          </button>
        </div>
      </header>
    </>
  );
}
