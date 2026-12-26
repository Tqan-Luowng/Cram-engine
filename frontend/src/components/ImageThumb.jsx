import React, { useState, useEffect } from 'react';
import { ZoomIn, X } from 'lucide-react';

export function resolveImageSrc(imgKeyOrUrl, imageBank = {}) {
  if (!imgKeyOrUrl) return null;
  if (imageBank && imageBank[imgKeyOrUrl]) return imageBank[imgKeyOrUrl];
  if (/^(data:|https?:\/\/|\/)/.test(imgKeyOrUrl)) return imgKeyOrUrl;
  return null;
}

export default function ImageThumb({ imgKey, imageBank, caption, compact = false }) {
  const [open, setOpen] = useState(false);
  const src = resolveImageSrc(imgKey, imageBank);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!src) return null;

  return (
    <>
      <div className={`inline-flex flex-col gap-1 ${compact ? 'max-w-[260px]' : 'w-full'}`}>
        <div
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
          className="group relative rounded-xl overflow-hidden border border-slate-200 dark:border-zinc-700 bg-white cursor-zoom-in inline-block max-w-full"
          title="Bấm để phóng to hình ảnh"
        >
          <img
            src={src}
            alt={caption || imgKey}
            className={`${compact ? 'max-h-36' : 'max-h-72'} w-auto object-contain mx-auto block`}
          />
          <div className="absolute bottom-2 right-2 px-2 py-1 rounded-lg bg-black/65 text-white text-[11px] font-semibold inline-flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
            <ZoomIn className="w-3.5 h-3.5" />
            Phóng to
          </div>
        </div>
        {caption && <span className="text-[11px] text-slate-500 dark:text-zinc-400">{caption}</span>}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <button
            onClick={() => setOpen(false)}
            className="fixed top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            title="Đóng (ESC)"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="max-w-[95vw] max-h-[92vh] flex flex-col items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <img
              src={src}
              alt={caption || imgKey}
              className="max-w-full max-h-[86vh] object-contain rounded-xl bg-white shadow-2xl"
            />
            {caption && <div className="text-xs text-white/90 font-medium">{caption}</div>}
          </div>
        </div>
      )}
    </>
  );
}
