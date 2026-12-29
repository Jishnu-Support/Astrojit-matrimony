import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, ShieldAlert, Lock, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
import { isConstrainedMobileBrowser } from '../utils/mobilePerf';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export default function ProtectedBookReaderModal({ book, onClose }) {
  const { user } = useAuth();
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);
  const isMobileLite = isConstrainedMobileBrowser();
  const maxScale = isMobileLite ? 1.75 : 2.2;

  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const loadedDocRef = useRef(null);

  const [pdfDoc, setPdfDoc] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 0.9 : 1.25
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [shieldActive, setShieldActive] = useState(false);

  // Load protected PDF stream via authenticated fetch into memory (never exposed as downloadable URL)
  useEffect(() => {
    if (!book?.id) return;
    let cancelled = false;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setPdfDoc(null);
    setPageNum(1);

    // Destroy any previously loaded PDF document before allocating a new one
    if (loadedDocRef.current) {
      loadedDocRef.current.destroy?.().catch(() => {});
      loadedDocRef.current = null;
    }

    const token = localStorage.getItem('astrojit_token');
    fetch(`/api/library/books/${encodeURIComponent(book.id)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(res.status === 401 ? 'Please sign in to read portal books.' : `Failed to load book (${res.status})`);
        return res.arrayBuffer();
      })
      .then((buf) =>
        pdfjsLib.getDocument({
          data: new Uint8Array(buf),
          wasmUrl: '/pdfjs/wasm/',
          standardFontDataUrl: '/pdfjs/standard_fonts/',
          disableAutoFetch: true,
          disableStream: true,
        }).promise
      )
      .then((doc) => {
        if (cancelled) {
          doc.destroy?.().catch(() => {});
          return;
        }
        loadedDocRef.current = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled || err?.name === 'AbortError') return;
        setError(err.message || 'Unable to open protected book.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
      if (renderTaskRef.current) {
        try { renderTaskRef.current.cancel(); } catch {}
        renderTaskRef.current = null;
      }
      if (loadedDocRef.current) {
        loadedDocRef.current.destroy?.().catch(() => {});
        loadedDocRef.current = null;
      }
      if (canvasRef.current) {
        canvasRef.current.width = 0;
        canvasRef.current.height = 0;
      }
    };
  }, [book?.id]);

  // Render current page onto protected canvas + diagonal user watermark
  const renderPage = useCallback(async () => {
    if (!pdfDoc || !canvasRef.current) return;
    try {
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      const task = page.render({ canvasContext: ctx, viewport });
      renderTaskRef.current = task;
      await task.promise;

      // Burn subtle dynamic watermark onto the rendered canvas
      const watermarkText = `ASTROJIT PORTAL · ${user?.name || user?.email || 'Member'} · ${new Date().toLocaleDateString()}`;
      ctx.save();
      ctx.globalAlpha = 0.13;
      ctx.fillStyle = '#7A1A22';
      ctx.font = 'bold 16px sans-serif';
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(-Math.PI / 5);
      ctx.textAlign = 'center';
      for (let y = -canvas.height; y <= canvas.height; y += 170) {
        ctx.fillText(watermarkText, 0, y);
      }
      ctx.restore();
    } catch (err) {
      if (err?.name !== 'RenderingCancelledException') {
        // Ignore cancelled renders on rapid page turns
      }
    }
  }, [pdfDoc, pageNum, scale, user]);

  useEffect(() => {
    renderPage();
  }, [renderPage]);

  // Deterrent shields: block Ctrl+S/P/C/U, F12, PrintScreen, OS/Meta keys, and blackout on focus loss or pointer leave
  useEffect(() => {
    const triggerShield = (ms = 0) => {
      setShieldActive(true);
      if (ms > 0) {
        setTimeout(() => setShieldActive(false), ms);
      }
    };
    const onKeyDown = (e) => {
      const k = (e.key || '').toLowerCase();
      if (
        e.key === 'PrintScreen' ||
        e.key === 'Meta' ||
        e.key === 'OS' ||
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && ['s', 'p', 'c', 'u', 'a'].includes(k)) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c', 's'].includes(k))
      ) {
        if (e.key !== 'Meta' && e.key !== 'OS') {
          e.preventDefault();
          e.stopPropagation();
        }
        triggerShield(e.key === 'PrintScreen' || e.key === 'Meta' || e.key === 'OS' ? 3000 : 0);
      }
    };
    const onKeyUp = (e) => {
      if (e.key === 'PrintScreen') {
        try { navigator.clipboard?.writeText(''); } catch {}
        triggerShield(3000);
      }
    };
    const onBlur = () => triggerShield();
    const onFocus = () => setShieldActive(false);
    const onVisChange = () => {
      if (document.hidden) triggerShield();
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  if (!book) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-sm flex flex-col select-none print:hidden"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      onMouseLeave={() => {
        if (!isMobileLite) setShieldActive(true);
      }}
    >
      <style>{`@media print { body * { display: none !important; } }`}</style>

      {/* Top Reader Bar */}
      <div className="bg-[#1B1210] text-white border-b border-amber-800/50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30">
            <Lock className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-black truncate text-amber-200">
              {isTa ? book.titleTa : book.titleEn}
            </h3>
            <p className="text-[10.5px] text-stone-400">
              {tr('Protected In-Portal Reader · View Only (Download & Print Disabled)', 'பாதுகாக்கப்பட்ட நூலக வாசிப்பு · பதிவிறக்கம் & அச்சு தடை செய்யப்பட்டது')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {numPages > 0 && (
            <>
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.7, Number((s - 0.15).toFixed(2))))}
                className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                title={tr('Zoom Out', 'சிறிதாக்கு')}
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono text-stone-300 w-12 text-center">{Math.round(scale * 100)}%</span>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(maxScale, Number((s + 0.15).toFixed(2))))}
                className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                title={tr('Zoom In', 'பெரிதாக்கு')}
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              <div className="h-5 w-px bg-stone-700 mx-1" />

              <button
                type="button"
                disabled={pageNum <= 1}
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-200 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1 text-xs font-mono text-amber-300 px-1">
                <input
                  type="number"
                  min={1}
                  max={numPages}
                  value={pageNum}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (Number.isFinite(v) && v >= 1 && v <= numPages) setPageNum(v);
                  }}
                  className="w-12 px-1.5 py-0.5 rounded bg-stone-800 border border-stone-700 text-center text-amber-300 font-mono text-xs focus:outline-none focus:border-amber-500"
                />
                <span>/ {numPages}</span>
              </div>
              <button
                type="button"
                disabled={pageNum >= numPages}
                onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-200 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="ml-2 p-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-white cursor-pointer"
            title={tr('Close Reader', 'மூடு')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div className="flex-1 overflow-auto flex items-start justify-center p-4 sm:p-6 relative bg-stone-900">
        {loading && (
          <div className="my-auto flex flex-col items-center gap-2 text-amber-300">
            <Loader2 className="w-8 h-8 animate-spin" />
            <span className="text-xs font-bold">{tr('Loading protected portal book...', 'பாதுகாக்கப்பட்ட நூல் ஏற்றப்படுகிறது...')}</span>
          </div>
        )}

        {error && !loading && (
          <div className="my-auto max-w-md p-4 rounded-xl bg-rose-950/70 border border-rose-700 text-rose-200 text-xs font-semibold text-center">
            {error}
          </div>
        )}

        {!loading && !error && (
          <div className={`relative shadow-2xl border border-stone-700 ${shieldActive ? 'opacity-0 invisible' : 'opacity-100 visible'}`}>
            <canvas ref={canvasRef} className="block max-w-full h-auto bg-white pointer-events-none" />
          </div>
        )}

        {/* Focus-Loss / Screenshot Deterrent Shield */}
        {shieldActive && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/75 pointer-events-auto" onClick={() => setShieldActive(false)}>
            <div className="bg-[#1B1210] border border-amber-600 rounded-2xl p-5 max-w-sm text-center space-y-2 text-white shadow-2xl">
              <ShieldAlert className="w-8 h-8 text-amber-400 mx-auto" />
              <div className="text-sm font-black text-amber-300">
                {tr('Protected Content Shield Active', 'பாதுகாப்புத் திரை செயலில் உள்ளது')}
              </div>
              <p className="text-xs text-stone-300">
                {tr(
                  'Screen capture / focus loss detected. Click here or return focus to resume reading.',
                  'திரை விலகல் கண்டறியப்பட்டது. தொடர்ந்து படிக்க இங்கே கிளிக் செய்யவும்.'
                )}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
