import React, { useState } from 'react';
import { X, Smartphone, Copy, Check } from 'lucide-react';

export default function QrLanModal({ open, onClose, lanUrls = [] }) {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const primaryUrl = lanUrls[0] || window.location.origin;

  const copyUrl = () => {
    navigator.clipboard?.writeText(primaryUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Smartphone className="w-5 h-5 text-indigo-500" />
            <span>Học tiếp & Đọc Tờ Chốt Hạ trên Điện thoại (Wi-Fi LAN)</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
          Chỉ cần điện thoại bắt chung Wi-Fi với máy tính này, mở trình duyệt điện thoại và truy cập địa chỉ bên dưới. Toàn bộ Danh sách tử thần và Tờ Chốt Hạ được đồng bộ trực tiếp từ ổ cứng máy tính.
        </p>

        <div className="space-y-2">
          {(lanUrls.length ? lanUrls : [primaryUrl]).map((u) => (
            <div
              key={u}
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 font-mono text-xs"
            >
              <span className="truncate">{u}</span>
              <button
                onClick={copyUrl}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-indigo-600 text-white text-[11px] font-sans font-semibold cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Đã copy' : 'Copy'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
