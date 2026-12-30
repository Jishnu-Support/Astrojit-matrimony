import { API } from '../api';

function detectPrintType(elementId = '', customTitle = '', explicitType = '') {
  if (explicitType) return explicitType === 'babyNaming' ? 'numerology' : explicitType;
  const id = String(elementId || '').toLowerCase();
  const title = String(customTitle || '').toLowerCase();
  if (id.includes('multipage') || title.includes('halfa4_booklet') || title.includes('multipage')) return 'horoscopeMultiPage';
  if (id.includes('horoscope-1page') || id.includes('horoscope-predictions') || id.includes('horoscope-print-wrapper') || title.includes('jathagam')) return 'horoscopeOnePage';
  if (id === 'printable-marriage-biodata' || title.includes('marriage_biodata')) return 'marriageBiodata';
  if (id.includes('matchmaking') || id.includes('matching-nakshatras') || id.includes('marriage-biodata') || title.includes('matchmaking') || title.includes('biodata')) return 'matchmaking';
  if (id.includes('daily-panchangam') || title.includes('daily_panchangam')) return 'panchangam';
  if (id.includes('panchangam-sheet') || title.includes('muhurtham')) return 'muhurtham';
  if (id.includes('medical-astrology') || title.includes('medical_astrology')) return 'medical';
  if (id.includes('career-guidance') || title.includes('career_guidance')) return 'career';
  if (id.includes('business-guidance') || title.includes('business_guidance')) return 'business';
  if (id.includes('finance-guidance') || title.includes('finance_guidance') || title.includes('finance_investment')) return 'finance';
  if (id.includes('education-guidance') || title.includes('education_guidance')) return 'education';
  if (id.includes('marriage-guidance') || title.includes('marriage_guidance')) return 'marriageGuidance';
  if (id.includes('vastu-shastram') || title.includes('vastu_shastram')) return 'vastu';
  if (id.includes('manaiyadi-shastram') || title.includes('manaiyadi')) return 'manaiyadi';
  if (id.includes('numerology') || title.includes('numerology') || id.includes('baby-naming') || title.includes('baby_naming')) return 'numerology';
  if (id.includes('prasannam') || title.includes('prasannam')) return 'prasannam';
  if (id.includes('client-receipt-slip') || title.includes('registration_slip')) return 'registrationSlip';
  return '';
}

/**
 * Astrojit Isolated Element Printing Utility
 * Opens a dedicated, isolated print frame containing ONLY the targeted element.
 * Guarantees zero page bleed from background dashboards, multi-page dossiers, or app chrome.
 * Enforces subscription per-report & monthly print limits via /api/subscriptions/consume-print.
 */
export async function printElementById(elementId, customTitle = 'Astrojit_Document', options = {}) {
  const isPaymentInvoice = (/payment.*receipt|invoice/i.test(String(customTitle || '')) && !String(elementId || '').includes('client-receipt-slip')) || Boolean(options.skipQuota);
  const hasAuthToken = Boolean(localStorage.getItem('token') || localStorage.getItem('astrojit_token'));

  if (!isPaymentInvoice && hasAuthToken) {
    const printType = detectPrintType(elementId, customTitle, options.printType);
    try {
      await API.consumePrintQuota(printType, customTitle);
      try { window.dispatchEvent(new Event('astrojit-subscription-updated')); } catch {}
    } catch (err) {
      const msg = String(err?.message || '');
      // Only block printing on explicit subscription quota/plan errors; never block on network timeouts!
      const isQuotaRejection = /limit|quota|upgrade|plan|expired|subscription|403|429/i.test(msg);
      if (isQuotaRejection) {
        const errText = msg || 'Monthly print limit reached on your current subscription plan. Please upgrade.';
        try {
          window.dispatchEvent(new CustomEvent('astrojit-print-error', { detail: { message: errText, isQuota: true } }));
        } catch {}
        window.alert(errText);
        return { ok: false, error: errText, isQuota: true };
      }
      console.warn('Print quota check skipped due to transient network error:', msg);
    }
  }

  const element = document.getElementById(elementId);
  if (!element) {
    window.print();
    return;
  }

  const pageSize = options.pageSize || 'A4 portrait';
  const pageMargin = options.pageMargin || '4mm 5mm';

  // Find or create the hidden print iframe
  let iframe = document.getElementById('astrojit-print-frame');
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.id = 'astrojit-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.right = '-9999px';
    iframe.style.top = '-9999px';
    iframe.style.width = '794px';
    iframe.style.height = '1123px';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    document.body.appendChild(iframe);
  } else {
    iframe.style.width = '794px';
    iframe.style.height = '1123px';
  }

  const iframeDoc = iframe.contentWindow.document;
  iframeDoc.open();

  // Extract all active link stylesheets and style tags
  const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
    .map((s) => s.outerHTML)
    .join('\n');

  // Synchronously inline accessible CSSStyleSheet rules (covers Vite dev, adoptedStyleSheets, and Tailwind layers)
  const inlinedCss = [];
  const collectSheetRules = (sheet) => {
    try {
      if (sheet.cssRules) {
        const rules = Array.from(sheet.cssRules).map((r) => r.cssText).join('\n');
        if (rules) inlinedCss.push(rules);
      }
    } catch {
      // Cross-origin stylesheets cannot have cssRules read; their <link> tag handles them.
    }
  };
  Array.from(document.styleSheets || []).forEach(collectSheetRules);
  Array.from(document.adoptedStyleSheets || []).forEach(collectSheetRules);
  const inlinedStyleTag = inlinedCss.length
    ? `<style id="astrojit-inlined-styles">\n${inlinedCss.join('\n')}\n</style>`
    : '';

  iframeDoc.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <base href="${window.location.origin}/" />
        <title>${customTitle}</title>
        ${styles}
        ${inlinedStyleTag}
        <style>
          @page {
            size: ${pageSize};
            margin: ${pageMargin} !important;
          }
          *, *::before, *::after {
            box-sizing: border-box !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          html, body {
            background-color: #ffffff !important;
            color: #0f172a !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          .print\\:hidden, .no-print {
            display: none !important;
          }
          .astrojit-isolated-print-target {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 auto !important;
            padding: 0 !important;
            background: #ffffff !important;
          }
          .a4-booklet-sheet {
            page-break-after: always !important;
            break-after: page !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            height: 282mm !important;
            max-height: 282mm !important;
            box-sizing: border-box !important;
          }
          .a5-booklet-sheet {
            width: 140mm !important;
            max-width: 140mm !important;
            height: 202mm !important;
            min-height: 202mm !important;
            max-height: 202mm !important;
            margin: 0 auto !important;
            padding: 0 !important;
            page-break-after: always !important;
            break-after: page !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            box-sizing: border-box !important;
          }
          .half-a4-sheet {
            width: 190mm !important;
            max-width: 190mm !important;
            height: 287mm !important;
            min-height: 287mm !important;
            max-height: 287mm !important;
            margin: 0 auto !important;
            padding: 0 !important;
            page-break-after: always !important;
            break-after: page !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            overflow: hidden !important;
          }
          .a5-strict-frame {
            width: 100% !important;
            height: 142mm !important;
            min-height: 142mm !important;
            max-height: 142mm !important;
            overflow: hidden !important;
            box-sizing: border-box !important;
          }
          #astrojit-horoscope-1page {
            width: 198mm !important;
            max-width: 198mm !important;
            height: 285mm !important;
            min-height: 285mm !important;
            max-height: 285mm !important;
            box-sizing: border-box !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
            overflow: hidden !important;
          }
          #astrojit-horoscope-1page > div {
            height: 100% !important;
            min-height: 100% !important;
            max-height: 100% !important;
            box-sizing: border-box !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
          }
          .break-inside-avoid,
          #printable-daily-panchangam .rounded-xl,
          #printable-daily-panchangam .rounded-2xl {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          #printable-daily-panchangam > * + * {
            margin-top: 10px !important;
          }
          /* Repeating Top/Bottom/Side Safe Margin Table for Multi-Page Guidance Double-Border Reports */
          table.guidance-frame-layout-table {
            width: 100% !important;
            border-collapse: collapse !important;
            border: none !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          table.guidance-frame-layout-table > thead {
            display: table-header-group !important;
          }
          table.guidance-frame-layout-table > tfoot {
            display: table-footer-group !important;
          }
          table.guidance-frame-layout-table > thead > tr > td.guidance-frame-spacer-top {
            height: 5.5mm !important;
            border: none !important;
            padding: 0 !important;
          }
          table.guidance-frame-layout-table > tfoot > tr > td.guidance-frame-spacer-bottom {
            height: 6.5mm !important;
            border: none !important;
            padding: 0 !important;
          }
          table.guidance-frame-layout-table > tbody > tr > td.guidance-frame-layout-body {
            border: none !important;
            padding: 0 4.5mm !important;
            vertical-align: top !important;
          }
        </style>
      </head>
      <body>
        ${element.querySelector('.guidance-page-frame')
          ? `<table class="guidance-frame-layout-table"><thead><tr><td class="guidance-frame-spacer-top"></td></tr></thead><tbody><tr><td class="guidance-frame-layout-body">${element.outerHTML}</td></tr></tbody><tfoot><tr><td class="guidance-frame-spacer-bottom"></td></tr></tfoot></table>`
          : element.outerHTML}
      </body>
    </html>
  `);
  iframeDoc.close();

  const safeTitle = String(customTitle || 'Astrojit_Document')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '') || 'Astrojit_Document';

  // Allow styles, images, and fonts to load before triggering native print dialog on iframe
  const triggerPrint = () => {
    const prevTitle = document.title;
    document.title = safeTitle;
    const restoreTitle = () => {
      document.title = prevTitle;
    };

    // Native Android Capacitor bridge: send isolated HTML directly to AndroidPrint (Download PDF or PrintManager)
    if (window.AndroidPrint && typeof window.AndroidPrint.printHtml === 'function') {
      try {
        const html = `<!DOCTYPE html>${iframeDoc.documentElement.outerHTML}`;
        const nativeMode = options.mode === 'download' ? 'download' : 'print';
        if (nativeMode === 'download' && typeof window.__ASTROJIT_DOWNLOAD_PDF__ === 'function') {
          window.__ASTROJIT_DOWNLOAD_PDF__(safeTitle, html);
        } else if (typeof window.__ASTROJIT_PRINT_HTML__ === 'function') {
          window.__ASTROJIT_PRINT_HTML__(safeTitle, html, nativeMode);
        } else {
          window.AndroidPrint.printHtml(safeTitle, html);
        }
      } catch (e) {
        console.warn('AndroidPrint.printHtml failed, falling back:', e);
        window.AndroidPrint.print(safeTitle);
      } finally {
        setTimeout(restoreTitle, 1500);
      }
      return;
    }

    try {
      iframe.contentWindow.addEventListener('afterprint', restoreTitle, { once: true });
      window.addEventListener('afterprint', restoreTitle, { once: true });
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (e) {
      console.warn('Iframe print failed, falling back to window.print():', e);
      window.print();
    } finally {
      setTimeout(restoreTitle, 3000);
    }
  };

  const pendingImages = Array.from(iframeDoc.images || []).filter((img) => !img.complete);
  const pendingLinks = Array.from(iframeDoc.querySelectorAll('link[rel="stylesheet"]')).filter(
    (link) => !link.sheet
  );
  const fontsReady =
    iframeDoc.fonts && typeof iframeDoc.fonts.ready?.then === 'function'
      ? iframeDoc.fonts.ready.catch(() => {})
      : Promise.resolve();

  return new Promise((resolveDone) => {
    let printed = false;
    const runOnce = () => {
      if (printed) return;
      printed = true;
      setTimeout(() => {
        triggerPrint();
        resolveDone({ ok: true });
      }, 200);
    };

    if (pendingImages.length === 0 && pendingLinks.length === 0) {
      fontsReady.then(runOnce);
      setTimeout(runOnce, 600);
    } else {
      const waiters = [
        fontsReady,
        ...pendingImages.map(
          (img) =>
            new Promise((resolve) => {
              img.addEventListener('load', resolve, { once: true });
              img.addEventListener('error', resolve, { once: true });
            })
        ),
        ...pendingLinks.map(
          (link) =>
            new Promise((resolve) => {
              link.addEventListener('load', resolve, { once: true });
              link.addEventListener('error', resolve, { once: true });
            })
        ),
      ];
      Promise.all(waiters).then(runOnce);
      setTimeout(runOnce, 2000);
    }
  });
}
