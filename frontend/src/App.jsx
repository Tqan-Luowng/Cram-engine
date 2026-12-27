import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { api } from './api';
import { mergeQuestion } from './utils/helpers';
import TopNavPacing from './components/TopNavPacing';
import StrategyView from './components/StrategyView';
import TriageView from './components/TriageView';
import CheatSheetView from './components/CheatSheetView';
import QuizArena from './components/QuizArena';
import LastLookView from './components/LastLookView';
import GuidesView from './components/GuidesView';
import ImportModal from './components/ImportModal';
import GlobalSearchDrawer from './components/GlobalSearchDrawer';
import RulesDrawer from './components/RulesDrawer';
import QrLanModal from './components/QrLanModal';

export default function App() {
  const [decks, setDecks] = useState([]);
  const [guides, setGuides] = useState([]);
  const [activeDeckId, setActiveDeckId] = useState(() => localStorage.getItem('cram_deck') || '');
  const [pack, setPack] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activePhase, setActivePhase] = useState('strategy');
  const [customDrillIds, setCustomDrillIds] = useState(null);
  const [lanUrls, setLanUrls] = useState([]);

  // Modals & Drawers
  const [importOpen, setImportOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  // Theme & Typography
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('cram_theme') === 'dark');
  const [fontScale, setFontScale] = useState(() => Number(localStorage.getItem('cram_font') || 0));

  // 60-minute Pacing Timer
  const [pacingSeconds, setPacingSeconds] = useState(0);
  const [pacingTotalMin, setPacingTotalMin] = useState(60);
  const [pacingRunning, setPacingRunning] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('cram_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('cram_font', String(fontScale));
  }, [fontScale]);

  const loadGuidesList = useCallback(async () => {
    try {
      const g = await api.listGuides();
      setGuides(g.guides || []);
    } catch {
      // Non-fatal if guides endpoint is empty
    }
  }, []);

  const loadDeckList = useCallback(async (preferredId) => {
    try {
      const [h, d] = await Promise.all([api.health(), api.listDecks()]);
      loadGuidesList();
      setLanUrls(h.lanUrls || []);
      setDecks(d.decks || []);
      const target =
        preferredId ||
        (d.decks?.some((x) => x.meta.deckId === activeDeckId) ? activeDeckId : d.decks?.[0]?.meta.deckId);
      if (target) {
        setActiveDeckId(target);
        localStorage.setItem('cram_deck', target);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError(`Không kết nối được Node.js Backend: ${err.message}`);
      setLoading(false);
    }
  }, [activeDeckId]);

  useEffect(() => {
    loadDeckList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeDeckId) return;
    setLoading(true);
    setError('');
    api
      .getDeck(activeDeckId)
      .then((res) => {
        setPack(res.pack);
        setProgress(res.progress);
        setPacingTotalMin(res.progress?.pacing?.totalMinutes || res.pack?.meta?.recommendedMinutes || 60);
        setPacingSeconds(res.progress?.pacing?.elapsedSeconds || 0);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [activeDeckId]);

  // Pacing timer tick
  useEffect(() => {
    if (!pacingRunning) return;
    const t = setInterval(() => {
      setPacingSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [pacingRunning]);

  // Global keyboard shortcuts: `/` Search, `R` Rules, `Escape` close drawers
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setRulesOpen(false);
        setImportOpen(false);
        setQrOpen(false);
        return;
      }
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key === '/') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setRulesOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const mergedQuestions = useMemo(() => {
    if (!pack) return [];
    return pack.questions.map((q) => mergeQuestion(q, progress));
  }, [pack, progress]);

  const allQuestionsMap = useMemo(() => {
    const map = {};
    mergedQuestions.forEach((q) => {
      map[q.id] = q;
    });
    return map;
  }, [mergedQuestions]);

  const deathCount = useMemo(
    () => mergedQuestions.filter((q) => q.inDeathList).length,
    [mergedQuestions]
  );

  const handleRecordAnswer = useCallback(
    async (payload) => {
      if (!activeDeckId) return;
      const res = await api.recordAnswer(activeDeckId, payload);
      setProgress(res.progress);
    },
    [activeDeckId]
  );

  const handleUpdateQuestion = useCallback(
    async (qid, patch) => {
      if (!activeDeckId) return;
      const res = await api.patchQuestion(activeDeckId, qid, patch);
      setProgress(res.progress);
    },
    [activeDeckId]
  );

  const handleBulkBucket = useCallback(
    async (qids, bucket) => {
      if (!activeDeckId) return;
      const res = await api.bulkBucket(activeDeckId, qids, bucket);
      setProgress(res.progress);
    },
    [activeDeckId]
  );

  const handleToggleStarCue = useCallback(
    async (cueKey) => {
      if (!activeDeckId || !progress) return;
      const cur = progress.starredCues || [];
      const next = cur.includes(cueKey) ? cur.filter((k) => k !== cueKey) : [...cur, cueKey];
      const res = await api.patchProgress(activeDeckId, { starredCues: next });
      setProgress(res.progress);
    },
    [activeDeckId, progress]
  );

  const handleUpdateSettings = useCallback(
    async (patch) => {
      if (!activeDeckId || !progress) return;
      const res = await api.patchProgress(activeDeckId, { settings: { ...(progress.settings || {}), ...patch } });
      setProgress(res.progress);
    },
    [activeDeckId, progress]
  );

  const handleReset = useCallback(
    async (level) => {
      if (!activeDeckId) return;
      const msg =
        level === 'session'
          ? 'Reset lượt quiz đang làm dở?'
          : level === 'history'
          ? 'Xóa lịch sử Đúng/Sai để luyện lại từ đầu? (Vẫn GIỮ NGUYÊN phân loại A/B/C, cờ TRAP, ghi chú, mẹo nhớ và câu đã sửa)'
          : 'Khôi phục hoàn toàn về file .cram.json gốc? (Xóa sạch tiến độ và mọi ghi chú cá nhân)';
      if (!window.confirm(msg)) return;
      const res = await api.resetDeck(activeDeckId, level);
      setProgress(res.progress);
      if (level !== 'session') setPacingSeconds(0);
    },
    [activeDeckId]
  );

  const fontStyle = {
    fontSize: fontScale === -1 ? '92%' : fontScale === 1 ? '108%' : fontScale === 2 ? '116%' : '100%',
  };

  return (
    <div className="min-h-screen flex flex-col" style={fontStyle}>
      <TopNavPacing
        decks={decks}
        activeDeckId={activeDeckId}
        onSelectDeck={(id) => {
          setActiveDeckId(id);
          localStorage.setItem('cram_deck', id);
          setCustomDrillIds(null);
          setActivePhase('strategy');
        }}
        activePhase={activePhase}
        onSelectPhase={(phase) => {
          setActivePhase(phase);
          if (phase !== 'drill') setCustomDrillIds(null);
        }}
        deathCount={deathCount}
        guideCount={guides.length}
        pacingSeconds={pacingSeconds}
        pacingTotalMin={pacingTotalMin}
        pacingRunning={pacingRunning}
        onTogglePacing={() => setPacingRunning((r) => !r)}
        onAddPacingMin={(m) => setPacingTotalMin((t) => t + m)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenRules={() => setRulesOpen(true)}
        onOpenImport={() => setImportOpen(true)}
        onOpenQr={() => setQrOpen(true)}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        fontScale={fontScale}
        onChangeFontScale={(delta) => setFontScale((f) => Math.max(-1, Math.min(2, f + delta)))}
        onReset={handleReset}
      />

      <main className="flex-1 lg:pl-64">
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm mb-4">
            {error}
          </div>
        )}

        {activePhase === 'guides' ? (
          <GuidesView
            guides={guides}
            activeDeckId={activeDeckId}
            onRefreshGuides={loadGuidesList}
            onJumpToDeck={(deckId) => {
              setActiveDeckId(deckId);
              localStorage.setItem('cram_deck', deckId);
              setCustomDrillIds(null);
              setActivePhase('strategy');
            }}
          />
        ) : loading ? (
          <div className="py-20 text-center text-sm text-slate-500">Đang tải bộ đề từ ổ cứng...</div>
        ) : !pack ? (
          <div className="py-20 text-center space-y-3">
            <div className="text-base font-bold">Chưa có bộ đề nào trong thư mục packs/</div>
            <button
              onClick={() => setImportOpen(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold cursor-pointer"
            >
              + Nạp file JSON ngay
            </button>
          </div>
        ) : (
          <>
            {activePhase === 'strategy' && (
              <StrategyView
                pack={pack}
                questions={mergedQuestions}
                onStartPhase={(phase) => {
                  setPacingRunning(true);
                  setActivePhase(phase);
                }}
              />
            )}

            {activePhase === 'triage' && (
              <TriageView
                questions={mergedQuestions}
                imageBank={pack.images}
                onUpdateQuestion={handleUpdateQuestion}
                onBulkBucket={handleBulkBucket}
                onNextPhase={() => setActivePhase('compress')}
              />
            )}

            {activePhase === 'compress' && (
              <CheatSheetView
                clusters={pack.clusters}
                questions={mergedQuestions}
                imageBank={pack.images}
                starredCues={progress?.starredCues || []}
                onToggleStarCue={handleToggleStarCue}
                onDrillCluster={(cid, qids) => {
                  setCustomDrillIds(qids);
                  setActivePhase('drill');
                }}
                onNextPhase={() => {
                  setCustomDrillIds(null);
                  setActivePhase('drill');
                }}
              />
            )}

            {activePhase === 'drill' && (
              <QuizArena
                mode="drill"
                questions={mergedQuestions}
                allQuestionsMap={allQuestionsMap}
                imageBank={pack.images}
                clusters={pack.clusters}
                sourceDocId={pack?.meta?.sourceDocId || null}
                initialCustomIds={customDrillIds}
                onClearCustomIds={() => setCustomDrillIds(null)}
                settings={progress?.settings}
                onUpdateSettings={handleUpdateSettings}
                onRecordAnswer={handleRecordAnswer}
                onUpdateQuestion={handleUpdateQuestion}
                onGoToPhase={setActivePhase}
              />
            )}

            {activePhase === 'deathlist' && (
              <QuizArena
                mode="deathlist"
                questions={mergedQuestions}
                allQuestionsMap={allQuestionsMap}
                imageBank={pack.images}
                clusters={pack.clusters}
                sourceDocId={pack?.meta?.sourceDocId || null}
                settings={progress?.settings}
                onUpdateSettings={handleUpdateSettings}
                onRecordAnswer={handleRecordAnswer}
                onUpdateQuestion={handleUpdateQuestion}
                onGoToPhase={setActivePhase}
              />
            )}

            {activePhase === 'lastlook' && (
              <LastLookView
                pack={pack}
                questions={mergedQuestions}
                imageBank={pack.images}
                starredCues={progress?.starredCues || []}
                onOpenQr={() => setQrOpen(true)}
              />
            )}
          </>
        )}
        </div>
      </main>

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(newId) => {
          loadDeckList(newId);
          setActivePhase('strategy');
        }}
      />

      <GlobalSearchDrawer
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        questions={mergedQuestions}
        onJumpToQuestion={(qid) => {
          setCustomDrillIds([qid]);
          setActivePhase('drill');
        }}
      />

      <RulesDrawer
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        rules={pack?.strategy?.eliminationRules || []}
        strategySummary={pack?.strategy?.summary}
      />

      <QrLanModal open={qrOpen} onClose={() => setQrOpen(false)} lanUrls={lanUrls} />
    </div>
  );
}
