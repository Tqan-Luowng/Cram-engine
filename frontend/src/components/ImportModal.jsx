import React, { useState, useEffect, useRef } from 'react';
import { X, Upload, FileJson, FileText, CheckCircle2, AlertCircle, Sparkles, Loader2 } from 'lucide-react';
import { api } from '../api';
import { LETTERS } from '../utils/helpers';

export default function ImportModal({ open, onClose, onImported }) {
  const [tab, setTab] = useState('json'); // 'json' | 'cortex'
  const [title, setTitle] = useState('');
  const [rawText, setRawText] = useState('');
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // CortexPrep PDF/DOCX state
  const [cortexStatus, setCortexStatus] = useState(null);
  const [ingestedDoc, setIngestedDoc] = useState(null);
  const [cortexMode, setCortexMode] = useState('study_material');
  const [targetQuestions, setTargetQuestions] = useState('auto');
  const [jobState, setJobState] = useState(null);
  const pollRef = useRef(null);

  useEffect(() => {
    if (!open || tab !== 'cortex') return;
    api.cortexHealth().then(setCortexStatus).catch(() => setCortexStatus({ online: false }));
  }, [open, tab]);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  if (!open) return null;

  const stopPoll = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const handleClose = () => {
    stopPoll();
    onClose();
  };

  const handleFile = (file) => {
    if (!file) return;
    const baseName = file.name.replace(/\.cram\.json$/i, '').replace(/\.json$/i, '');
    if (!title) setTitle(baseName);
    const reader = new FileReader();
    reader.onload = async (e) => {
      const content = String(e.target?.result || '');
      setRawText(content);
      await runPreview(content, title || baseName);
    };
    reader.readAsText(file, 'utf-8');
  };

  const runPreview = async (textToCheck = rawText, customTitle = title) => {
    setError('');
    setPreview(null);
    if (!textToCheck.trim()) return;
    setLoading(true);
    try {
      const res = await api.previewImport(textToCheck, customTitle || 'bo-de-moi');
      setPreview(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.importDeck(rawText, title || preview?.meta?.title || 'bo-de-moi');
      onImported(res.deckId);
      setTitle('');
      setRawText('');
      setPreview(null);
      handleClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCortexUpload = async (file) => {
    if (!file) return;
    setError('');
    setIngestedDoc(null);
    setJobState(null);
    setLoading(true);
    try {
      const doc = await api.cortexIngestFile(file);
      setIngestedDoc(doc);
      setCortexMode(doc.suggested_mode || 'study_material');
      if (!title) {
        setTitle(file.name.replace(/\.(pdf|docx)$/i, ''));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStartCortexPack = async () => {
    if (!ingestedDoc) return;
    setError('');
    setLoading(true);
    try {
      const tq = targetQuestions === 'auto' ? 'auto' : Math.max(10, Math.min(200, Number(targetQuestions) || 30));
      const created = await api.cortexCreatePackJob({
        doc_id: ingestedDoc.doc_id,
        mode: cortexMode,
        title: title || ingestedDoc.filename.replace(/\.(pdf|docx)$/i, ''),
        target_questions: tq,
      });
      setJobState({ job_id: created.job_id, status: 'queued', progress_pct: 0, message: 'Đã gửi vào hàng đợi...' });

      stopPoll();
      pollRef.current = setInterval(async () => {
        try {
          const st = await api.cortexGetJob(created.job_id);
          setJobState(st);
          if (st.status === 'completed' && st.result) {
            stopPoll();
            const imported = await api.importDeck(st.result, st.result.meta?.title || title || 'bo-de-ai');
            setLoading(false);
            onImported(imported.deckId);
            setIngestedDoc(null);
            setJobState(null);
            setTitle('');
            handleClose();
          } else if (st.status === 'failed') {
            stopPoll();
            setLoading(false);
            setError(st.error_message || 'Tạo gói đề thất bại.');
          }
        } catch (err) {
          stopPoll();
          setLoading(false);
          setError(err.message);
        }
      }, 1200);
    } catch (err) {
      setLoading(false);
      setError(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            {tab === 'json' ? <FileJson className="w-5 h-5 text-indigo-600" /> : <Sparkles className="w-5 h-5 text-indigo-600" />}
            <h2 className="font-bold text-base">Nạp bộ đề mới</h2>
          </div>
          <button onClick={handleClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 dark:border-zinc-800 px-5 gap-4 text-xs font-bold">
          <button
            onClick={() => { setTab('json'); setError(''); }}
            className={`py-2.5 border-b-2 transition cursor-pointer ${tab === 'json' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            Nạp JSON (.cram.json)
          </button>
          <button
            onClick={() => { setTab('cortex'); setError(''); }}
            className={`py-2.5 border-b-2 transition cursor-pointer inline-flex items-center gap-1.5 ${tab === 'cortex' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            <FileText className="w-3.5 h-3.5" />
            Nạp PDF / DOCX (CortexPrep AI)
          </button>
        </div>

        {tab === 'json' ? (
          <>
            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-600 dark:text-zinc-400">
                Hỗ trợ cả gói chiến lược <code className="px-1 py-0.5 bg-slate-100 dark:bg-zinc-800 rounded">.cram.json</code> do Agent xuất lẫn mọi file JSON câu hỏi thô (tự động nhận diện tên trường, dạng đáp án 0-based/1-based/A-D, câu trùng biến thể). Bạn cũng có thể thả thẳng file vào thư mục <code className="px-1 py-0.5 bg-slate-100 dark:bg-zinc-800 rounded">backend/data/packs/</code>.
              </p>

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-slate-300 dark:border-zinc-700 rounded-xl hover:border-indigo-500 transition cursor-pointer bg-slate-50/50 dark:bg-zinc-950/50"
              >
                <Upload className="w-6 h-6 text-indigo-500" />
                <span className="text-sm font-semibold">Kéo thả file .json vào đây hoặc bấm để chọn</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
              </label>

              <div className="space-y-2">
                <label className="block text-xs font-semibold">Tên bộ đề (tùy chọn)</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Mạng máy tính - HK2 2026"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Hoặc dán trực tiếp nội dung JSON</label>
                  <button
                    onClick={() => runPreview()}
                    disabled={!rawText.trim() || loading}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-40 cursor-pointer"
                  >
                    Kiểm tra & Xem trước
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder='[{"q": "...", "opts": ["...", "..."], "ans": 0}]'
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {preview && (
                <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-sm font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      Nhận diện thành công: {preview.totalQuestions} câu hỏi · {preview.clusterCount} cụm kiến thức
                      {preview.hasStrategy ? ' · Có sẵn Chiến lược & Quy tắc loại trừ' : ''}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {preview.samples.map((s) => (
                      <div key={s.id} className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs">
                        <div className="font-semibold mb-1">#{s.num}. {s.stem}</div>
                        <div className="text-emerald-700 dark:text-emerald-400 font-medium">
                          ✓ Đáp án máy hiểu ({LETTERS[s.correctIndex]}): {s.options[s.correctIndex]}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-end gap-2">
              <button onClick={handleClose} className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer">
                Hủy
              </button>
              <button
                onClick={handleImport}
                disabled={!rawText.trim() || loading}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
              >
                {loading ? 'Đang xử lý...' : 'Lưu & Mở Bộ Đề Ngay'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="p-5 space-y-4">
              {cortexStatus && (
                <div className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs border ${cortexStatus.online ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300' : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'}`}>
                  <span>
                    {cortexStatus.online
                      ? `CortexPrep API đang chạy (${cortexStatus.gemini_key_configured ? 'đã có GEMINI_API_KEY' : 'chế độ parse/export — chưa có GEMINI_API_KEY'})`
                      : 'Chưa kết nối được CortexPrep API (chạy uvicorn cổng 8000 ở smart_ai_tutor/api).'}
                  </span>
                </div>
              )}

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleCortexUpload(e.dataTransfer.files?.[0]);
                }}
                className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-slate-300 dark:border-zinc-700 rounded-xl hover:border-indigo-500 transition cursor-pointer bg-slate-50/50 dark:bg-zinc-950/50"
              >
                {loading && !jobState ? <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" /> : <Upload className="w-6 h-6 text-indigo-500" />}
                <span className="text-sm font-semibold">Tải lên tài liệu PDF hoặc DOCX</span>
                <span className="text-xs text-slate-500">Tự động chuyển Markdown, giữ dấu đáp án tô màu/highlight/bold & trích ảnh</span>
                <input
                  type="file"
                  accept=".pdf,.docx"
                  className="hidden"
                  onChange={(e) => handleCortexUpload(e.target.files?.[0])}
                />
              </label>

              {ingestedDoc && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 space-y-3 text-xs">
                  <div className="font-bold text-sm">{ingestedDoc.filename}</div>
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-semibold">
                      Gợi ý: {ingestedDoc.suggested_mode === 'question_bank' ? 'Ngân hàng đề' : 'Slide / Giáo trình'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-zinc-800">{ingestedDoc.chunk_count} chunk</span>
                    <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-zinc-800">{ingestedDoc.word_count} từ</span>
                    {ingestedDoc.asset_count > 0 && (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">{ingestedDoc.asset_count} ảnh</span>
                    )}
                    {ingestedDoc.has_marked_answers && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-semibold">Có đáp án đánh dấu trực quan</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    doc_id: <code className="font-mono">{ingestedDoc.doc_id}</code> (có thể dùng <code className="font-mono">/api/v1/documents/{ingestedDoc.doc_id}/export-bundle</code> để nhờ Agent soạn không tốn quota API)
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block font-semibold mb-1">Chế độ xử lý</label>
                      <select
                        value={cortexMode}
                        onChange={(e) => setCortexMode(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      >
                        <option value="study_material">Slide / Giáo trình (hiểu sâu)</option>
                        <option value="question_bank">Ngân hàng đề (giữ nguyên câu gốc)</option>
                      </select>
                    </div>
                    {cortexMode === 'study_material' && (
                      <div>
                        <label className="block font-semibold mb-1">Số lượng câu hỏi</label>
                        <input
                          type="text"
                          value={targetQuestions}
                          onChange={(e) => setTargetQuestions(e.target.value)}
                          placeholder="auto hoặc 10..200"
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Tên bộ đề</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    />
                  </div>
                </div>
              )}

              {jobState && (
                <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between font-bold text-indigo-800 dark:text-indigo-300">
                    <span>{jobState.stage || jobState.status}</span>
                    <span>{jobState.progress_pct || 0}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-indigo-200/70 dark:bg-indigo-900 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 transition-all duration-300"
                      style={{ width: `${jobState.progress_pct || 0}%` }}
                    />
                  </div>
                  <div className="text-slate-600 dark:text-zinc-400">{jobState.message}</div>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-end gap-2">
              <button onClick={handleClose} className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer">
                Đóng
              </button>
              <button
                onClick={handleStartCortexPack}
                disabled={!ingestedDoc || loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
              >
                {loading && jobState ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {loading && jobState ? 'Đang sinh bộ đề...' : 'Tạo & Nạp Vào CramEngine'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
