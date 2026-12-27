import React, { useState, useEffect, useMemo } from 'react';
import {
  Library,
  Search,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  Bookmark,
  Circle,
  Zap,
  ChevronsUpDown,
  Code2,
  Lightbulb,
  Eye,
  EyeOff,
} from 'lucide-react';
import { api } from '../api';

const IMPORTANCE_META = {
  core: { label: 'Cốt lõi', cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
  important: { label: 'Quan trọng', cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300' },
  optional: { label: 'Mở rộng', cls: 'bg-slate-500/15 text-slate-700 dark:text-zinc-300' },
};

export default function GuidesView({
  guides = [],
  activeDeckId = '',
  onRefreshGuides,
  onJumpToDeck,
}) {
  const [selectedGuideId, setSelectedGuideId] = useState('');
  const [guide, setGuide] = useState(null);
  const [progress, setProgress] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | unread | understood | deep_dive
  const [collapsed, setCollapsed] = useState({});
  const [openPractice, setOpenPractice] = useState({});
  const [openStuck, setOpenStuck] = useState({});
  const [openCodeHint, setOpenCodeHint] = useState({});
  const [copiedKey, setCopiedKey] = useState('');

  // Auto-select guide matching activeDeckId if available, else first guide
  useEffect(() => {
    if (!guides.length) {
      setSelectedGuideId('');
      setGuide(null);
      return;
    }
    const linked = guides.find((g) => g.meta.linkedDeckId && g.meta.linkedDeckId === activeDeckId);
    if (linked && !selectedGuideId) {
      setSelectedGuideId(linked.meta.guideId);
      return;
    }
    if (!selectedGuideId || !guides.some((g) => g.meta.guideId === selectedGuideId)) {
      setSelectedGuideId((linked || guides[0]).meta.guideId);
    }
  }, [guides, activeDeckId, selectedGuideId]);

  useEffect(() => {
    if (!selectedGuideId) return;
    setLoading(true);
    setError('');
    api
      .getGuide(selectedGuideId)
      .then((res) => {
        setGuide(res.guide);
        setProgress(res.progress || {});
        setCollapsed({});
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [selectedGuideId]);

  const stats = useMemo(() => {
    if (!guide) return { total: 0, understood: 0, deepDive: 0, totalProblems: 0, solvedProblems: 0 };
    let total = 0;
    let understood = 0;
    let deepDive = 0;
    let totalProblems = 0;
    let solvedProblems = 0;
    for (const br of guide.branches || []) {
      for (const t of br.topics || []) {
        total += 1;
        if (progress[t.id] === 'understood') understood += 1;
        if (progress[t.id] === 'deep_dive') deepDive += 1;
      }
      for (const p of br.practiceProblems || []) {
        totalProblems += 1;
        if (progress[`prob:${p.id}`] === 'solved') solvedProblems += 1;
      }
    }
    return { total, understood, deepDive, totalProblems, solvedProblems };
  }, [guide, progress]);

  const filteredBranches = useMemo(() => {
    if (!guide) return [];
    const q = query.trim().toLowerCase();
    return (guide.branches || [])
      .map((br) => {
        const branchMatches =
          !q ||
          br.title.toLowerCase().includes(q) ||
          (br.summary || '').toLowerCase().includes(q);

        const topics = (br.topics || []).filter((t) => {
          const st = progress[t.id] || 'unread';
          if (statusFilter !== 'ALL' && st !== statusFilter) return false;
          if (!q || branchMatches) return true;
          const haystack = [
            t.title,
            t.summary,
            ...(t.keyPoints || []),
            ...(t.commonMistakes || []),
            ...(t.deepDiveKeywords || []),
          ]
            .join(' ')
            .toLowerCase();
          return haystack.includes(q);
        });

        return { ...br, topics };
      })
      .filter((br) => br.topics.length > 0);
  }, [guide, query, statusFilter, progress]);

  const handleSetTopicStatus = async (topicId, nextStatus) => {
    if (!guide) return;
    const current = progress[topicId] || 'unread';
    const finalStatus = current === nextStatus ? 'unread' : nextStatus;
    try {
      const res = await api.patchGuideProgress(guide.meta.guideId, topicId, finalStatus, 'topic');
      setProgress(res.progress || {});
      onRefreshGuides?.();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSetProblemStatus = async (problemId, nextStatus) => {
    if (!guide) return;
    const current = progress[`prob:${problemId}`] || 'todo';
    const finalStatus = current === nextStatus ? 'todo' : nextStatus;
    try {
      const res = await api.patchGuideProgress(guide.meta.guideId, problemId, finalStatus, 'problem');
      setProgress(res.progress || {});
      onRefreshGuides?.();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCopyKeyword = async (kw) => {
    try {
      await navigator.clipboard.writeText(kw);
      setCopiedKey(kw);
      setTimeout(() => setCopiedKey(''), 1400);
    } catch {
      // Ignore clipboard failures in insecure LAN context
    }
  };

  const toggleAllBranches = () => {
    if (!guide) return;
    const anyExpanded = guide.branches.some((b) => !collapsed[b.id]);
    const next = {};
    if (anyExpanded) {
      guide.branches.forEach((b) => {
        next[b.id] = true;
      });
    }
    setCollapsed(next);
  };

  if (!guides.length) {
    return (
      <div className="surface-card p-10 text-center space-y-3">
        <Library className="w-10 h-10 mx-auto opacity-40" />
        <h2 className="text-lg font-extrabold">Chưa có tài liệu môn học nào</h2>
        <p className="text-xs sm:text-sm max-w-md mx-auto" style={{ color: 'var(--ink-secondary)' }}>
          Đưa slide/đề cương hoặc tên môn học cho Agent để tổng hợp file <code className="px-1 py-0.5 rounded bg-black/5 dark:bg-white/10">.guide.json</code> vào thư mục <code className="px-1 py-0.5 rounded bg-black/5 dark:bg-white/10">backend/data/guides/</code> — CramEngine sẽ tự động nạp ngay.
        </p>
      </div>
    );
  }

  const pctMastered = stats.total ? Math.round((stats.understood / stats.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header & Subject Selector */}
      <div className="surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
              <Library className="w-3.5 h-3.5" />
              Thư viện Tài liệu Môn học
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-[-0.02em]">
              {guide?.meta?.title || 'Tài liệu môn học'}
            </h1>
            {guide?.meta?.overview && (
              <p className="text-xs sm:text-sm leading-relaxed max-w-[75ch]" style={{ color: 'var(--ink-secondary)' }}>
                {guide.meta.overview}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={selectedGuideId}
              onChange={(e) => setSelectedGuideId(e.target.value)}
              className="text-xs font-semibold rounded-xl px-3 py-2 border cursor-pointer focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-strong)',
                color: 'var(--ink-primary)',
              }}
              title="Chọn tài liệu môn học"
            >
              {guides.map((g) => (
                <option key={g.meta.guideId} value={g.meta.guideId}>
                  {g.meta.subject} — {g.meta.title} ({g.counts.totalTopics} mục)
                </option>
              ))}
            </select>

            {guide?.meta?.linkedDeckId && onJumpToDeck && (
              <button
                type="button"
                onClick={() => onJumpToDeck(guide.meta.linkedDeckId)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white transition hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <Zap className="w-3.5 h-3.5" />
                Luyện trắc nghiệm môn này
              </button>
            )}
          </div>
        </div>

        {/* Prerequisites + Progress Bar */}
        {guide && (
          <div className="space-y-2.5 pt-1">
            {guide.meta.prerequisites?.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-semibold" style={{ color: 'var(--ink-muted)' }}>Kiến thức nền:</span>
                {guide.meta.prerequisites.map((pre, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded-md text-[11px] font-medium"
                    style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)' }}
                  >
                    {pre}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 font-semibold">
                <span className="text-emerald-700 dark:text-emerald-400">
                  Đã nắm: {stats.understood}/{stats.total} ({pctMastered}%)
                </span>
                <span className="text-amber-700 dark:text-amber-400">
                  Cần đào sâu: {stats.deepDive}
                </span>
                {stats.totalProblems > 0 && (
                  <span className="text-indigo-700 dark:text-indigo-300">
                    Bài code: {stats.solvedProblems}/{stats.totalProblems} đã xong
                  </span>
                )}
                <span style={{ color: 'var(--ink-muted)' }}>
                  {guide.branches.length} nhánh lớn
                </span>
              </div>
              <button
                type="button"
                onClick={toggleAllBranches}
                className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline cursor-pointer"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <ChevronsUpDown className="w-3.5 h-3.5" />
                Thu gọn / Mở tất cả
              </button>
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-subtle)' }}>
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${pctMastered}%` }}
              />
            </div>
          </div>
        )}

        {/* Search & Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm nhánh, mục con, khái niệm hoặc từ khóa đào sâu..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-primary)',
              }}
            />
          </div>

          <div className="flex items-center gap-1 text-xs font-semibold">
            {[
              { id: 'ALL', label: 'Tất cả' },
              { id: 'unread', label: 'Chưa đọc' },
              { id: 'deep_dive', label: 'Cần đào sâu' },
              { id: 'understood', label: 'Đã nắm' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className="px-2.5 py-1.5 rounded-lg border transition cursor-pointer"
                style={
                  statusFilter === f.id
                    ? { backgroundColor: 'var(--accent)', color: '#ffffff', borderColor: 'transparent' }
                    : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }
                }
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm" style={{ color: 'var(--ink-muted)' }}>
          Đang tải tài liệu...
        </div>
      ) : filteredBranches.length === 0 ? (
        <div className="surface-card p-8 text-center text-xs sm:text-sm" style={{ color: 'var(--ink-secondary)' }}>
          Không tìm thấy mục kiến thức nào khớp bộ lọc hiện tại.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBranches.map((br) => {
            const isClosed = Boolean(collapsed[br.id]);
            const imp = IMPORTANCE_META[br.importance] || IMPORTANCE_META.important;
            const brDone = br.topics.filter((t) => progress[t.id] === 'understood').length;

            return (
              <section key={br.id} className="surface-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setCollapsed((prev) => ({ ...prev, [br.id]: !prev[br.id] }))}
                  className="w-full px-5 py-3.5 border-b flex items-center justify-between gap-3 text-left cursor-pointer transition hover:opacity-95"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: isClosed ? 'transparent' : 'var(--border-hairline)' }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isClosed ? <ChevronRight className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                    <span className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold shrink-0 ${imp.cls}`}>
                      {imp.label}
                    </span>
                    <h2 className="font-bold text-sm sm:text-base tracking-tight truncate">
                      {br.order}. {br.title}
                    </h2>
                  </div>
                  <span className="text-[11px] font-semibold shrink-0 tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                    {brDone}/{br.topics.length} mục
                  </span>
                </button>

                {!isClosed && (
                  <div className="p-5 space-y-4">
                    {br.summary && (
                      <p className="text-xs sm:text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                        {br.summary}
                      </p>
                    )}

                    <div className="space-y-3.5">
                      {br.topics.map((t) => {
                        const st = progress[t.id] || 'unread';
                        return (
                          <article
                            key={t.id}
                            className="p-4 rounded-xl border space-y-3"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor:
                                st === 'understood'
                                  ? 'rgba(16, 185, 129, 0.45)'
                                  : st === 'deep_dive'
                                  ? 'rgba(245, 158, 11, 0.55)'
                                  : 'var(--border-hairline)',
                            }}
                          >
                            {/* Topic Header + Status Toggles */}
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <h3 className="font-bold text-sm sm:text-[15px] leading-snug">{t.title}</h3>
                              <div className="flex items-center gap-1 shrink-0 text-[11px] font-semibold">
                                <button
                                  type="button"
                                  onClick={() => handleSetTopicStatus(t.id, 'understood')}
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border cursor-pointer transition ${
                                    st === 'understood'
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'hover:bg-emerald-500/10'
                                  }`}
                                  style={st === 'understood' ? undefined : { borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }}
                                >
                                  {st === 'understood' ? <CheckCircle2 className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                                  Đã nắm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetTopicStatus(t.id, 'deep_dive')}
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border cursor-pointer transition ${
                                    st === 'deep_dive'
                                      ? 'bg-amber-500 text-white border-amber-500'
                                      : 'hover:bg-amber-500/10'
                                  }`}
                                  style={st === 'deep_dive' ? undefined : { borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }}
                                >
                                  <Bookmark className="w-3 h-3" />
                                  Đào sâu
                                </button>
                              </div>
                            </div>

                            {/* Summary */}
                            {t.summary && (
                              <p className="text-xs sm:text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                                {t.summary}
                              </p>
                            )}

                            {/* Key Points */}
                            {t.keyPoints?.length > 0 && (
                              <ul className="list-disc pl-5 space-y-1 text-xs sm:text-[13px] leading-relaxed">
                                {t.keyPoints.map((kp, i) => (
                                  <li key={i}>{kp}</li>
                                ))}
                              </ul>
                            )}

                            {/* Code or Example */}
                            {t.codeOrExample && (
                              <pre
                                className="p-3 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed border"
                                style={{
                                  backgroundColor: 'var(--bg-subtle)',
                                  borderColor: 'var(--border-hairline)',
                                  color: 'var(--ink-primary)',
                                }}
                              >
                                <code>{t.codeOrExample}</code>
                              </pre>
                            )}

                            {/* Common Mistakes */}
                            {t.commonMistakes?.length > 0 && (
                              <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/70 space-y-1 text-xs">
                                <div className="font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  Bẫy hay nhầm & Lưu ý thực tế
                                </div>
                                <ul className="list-disc pl-4 space-y-0.5 text-amber-900 dark:text-amber-200 leading-relaxed">
                                  {t.commonMistakes.map((m, i) => (
                                    <li key={i}>{m}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Deep-Dive Search Keywords */}
                            {t.deepDiveKeywords?.length > 0 && (
                              <div className="pt-1 flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-bold mr-1" style={{ color: 'var(--ink-muted)' }}>
                                  Tự đào sâu:
                                </span>
                                {t.deepDiveKeywords.map((kw, i) => (
                                  <span
                                    key={i}
                                    className="inline-flex items-center rounded-lg border text-[11px] font-medium overflow-hidden"
                                    style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
                                  >
                                    <a
                                      href={`https://www.google.com/search?q=${encodeURIComponent(kw)}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 px-2 py-1 hover:underline"
                                      style={{ color: 'var(--accent)' }}
                                      title={`Tìm Google: ${kw}`}
                                    >
                                      {kw}
                                      <ExternalLink className="w-2.5 h-2.5 opacity-75" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyKeyword(kw)}
                                      className="px-1.5 py-1 border-l hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                                      style={{ borderColor: 'var(--border-hairline)' }}
                                      title="Copy từ khóa"
                                    >
                                      {copiedKey === kw ? (
                                        <Check className="w-2.5 h-2.5 text-emerald-600" />
                                      ) : (
                                        <Copy className="w-2.5 h-2.5 opacity-60" />
                                      )}
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>

                    {/* Collapsible LeetCode / Codeforces Practice Section */}
                    {br.practiceProblems?.length > 0 && (() => {
                      const probs = br.practiceProblems;
                      const isProbOpen = Boolean(openPractice[br.id]);
                      const solvedCount = probs.filter((p) => progress[`prob:${p.id}`] === 'solved').length;

                      return (
                        <div
                          className="rounded-xl border overflow-hidden"
                          style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
                        >
                          <button
                            type="button"
                            onClick={() => setOpenPractice((prev) => ({ ...prev, [br.id]: !prev[br.id] }))}
                            className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold cursor-pointer hover:opacity-90 transition"
                          >
                            <span className="inline-flex items-center gap-2 text-indigo-700 dark:text-indigo-300">
                              <Code2 className="w-4 h-4 shrink-0" />
                              Luyện LeetCode / Codeforces
                            </span>
                            <span className="inline-flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 tabular-nums">
                                {solvedCount}/{probs.length} đã xong
                              </span>
                              {isProbOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            </span>
                          </button>

                          {isProbOpen && (
                            <div className="p-3.5 pt-1 space-y-2.5 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                              {probs.map((p) => {
                                const pSt = progress[`prob:${p.id}`] || 'todo';
                                const isCF = p.platform === 'codeforces';
                                const stuckVisible = Boolean(openStuck[p.id]);
                                const codeVisible = Boolean(openCodeHint[p.id]);

                                return (
                                  <div
                                    key={p.id}
                                    className="p-3 rounded-xl border space-y-2 text-xs"
                                    style={{
                                      backgroundColor: 'var(--bg-surface)',
                                      borderColor:
                                        pSt === 'solved'
                                          ? 'rgba(16, 185, 129, 0.45)'
                                          : pSt === 'stuck'
                                          ? 'rgba(245, 158, 11, 0.55)'
                                          : 'var(--border-hairline)',
                                    }}
                                  >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                      <div className="space-y-1 min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span
                                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                              isCF
                                                ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                                : 'bg-orange-500/15 text-orange-700 dark:text-orange-300'
                                            }`}
                                          >
                                            {p.code || (isCF ? 'CF' : 'LC')}
                                          </span>
                                          {p.difficulty && (
                                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-black/5 dark:bg-white/10">
                                              {p.difficulty}
                                            </span>
                                          )}
                                          <a
                                            href={p.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="font-bold text-[13px] hover:underline inline-flex items-center gap-1"
                                            style={{ color: 'var(--accent)' }}
                                          >
                                            {p.title}
                                            <ExternalLink className="w-3 h-3 opacity-75" />
                                          </a>
                                        </div>
                                        {p.focus && (
                                          <div className="leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                                            {p.focus}
                                          </div>
                                        )}
                                        {p.relatedTopic && (
                                          <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                                            Mục liên quan: {p.relatedTopic}
                                          </div>
                                        )}
                                      </div>

                                      <div className="flex items-center gap-1 shrink-0 text-[11px] font-semibold">
                                        <button
                                          type="button"
                                          onClick={() => handleSetProblemStatus(p.id, 'solved')}
                                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border cursor-pointer transition ${
                                            pSt === 'solved'
                                              ? 'bg-emerald-600 text-white border-emerald-600'
                                              : 'hover:bg-emerald-500/10'
                                          }`}
                                          style={pSt === 'solved' ? undefined : { borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }}
                                        >
                                          <CheckCircle2 className="w-3 h-3" />
                                          Đã xong
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleSetProblemStatus(p.id, 'stuck')}
                                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border cursor-pointer transition ${
                                            pSt === 'stuck'
                                              ? 'bg-amber-500 text-white border-amber-500'
                                              : 'hover:bg-amber-500/10'
                                          }`}
                                          style={pSt === 'stuck' ? undefined : { borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }}
                                        >
                                          <AlertTriangle className="w-3 h-3" />
                                          Đang kẹt
                                        </button>
                                      </div>
                                    </div>

                                    {/* 2-Tier Anti-Spoiler Stuck Guide */}
                                    {p.stuckGuide && (
                                      <div className="pt-1 space-y-2">
                                        <button
                                          type="button"
                                          onClick={() => setOpenStuck((prev) => ({ ...prev, [p.id]: !prev[p.id] }))}
                                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                                        >
                                          <Lightbulb className="w-3 h-3" />
                                          {stuckVisible ? 'Ẩn gợi ý' : 'Bị kẹt? Xem gợi ý & giải thích'}
                                        </button>

                                        {stuckVisible && (
                                          <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/70 space-y-2 leading-relaxed">
                                            {p.stuckGuide.hint && (
                                              <div>
                                                <strong className="text-amber-900 dark:text-amber-200">Hướng nghĩ: </strong>
                                                <span>{p.stuckGuide.hint}</span>
                                              </div>
                                            )}
                                            {p.stuckGuide.whyThisApproach && (
                                              <div>
                                                <strong className="text-amber-900 dark:text-amber-200">Tại sao lại code như này: </strong>
                                                <span>{p.stuckGuide.whyThisApproach}</span>
                                              </div>
                                            )}
                                            {p.stuckGuide.knowledgeApplied && (
                                              <div>
                                                <strong className="text-amber-900 dark:text-amber-200">Áp dụng kiến thức vừa học: </strong>
                                                <span>{p.stuckGuide.knowledgeApplied}</span>
                                              </div>
                                            )}

                                            {p.stuckGuide.codeHint && (
                                              <div className="pt-1 space-y-1.5">
                                                <button
                                                  type="button"
                                                  onClick={() => setOpenCodeHint((prev) => ({ ...prev, [p.id]: !prev[p.id] }))}
                                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
                                                >
                                                  {codeVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                                  {codeVisible ? 'Ẩn gợi ý code' : 'Hiện gợi ý code'}
                                                </button>
                                                {codeVisible && (
                                                  <pre
                                                    className="p-3 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed border"
                                                    style={{
                                                      backgroundColor: 'var(--bg-surface)',
                                                      borderColor: 'var(--border-hairline)',
                                                      color: 'var(--ink-primary)',
                                                    }}
                                                  >
                                                    <code>{p.stuckGuide.codeHint}</code>
                                                  </pre>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
