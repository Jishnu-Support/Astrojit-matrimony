import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Browser } from '@capacitor/browser';
import { Share } from '@capacitor/share';

const DEFAULT_API_BASE = (typeof __ASTROJIT_API_BASE__ !== 'undefined' ? __ASTROJIT_API_BASE__ : 'https://astrojit.co.in/api').replace(/\/+$/, '');

// One-time migration: clear stale local LAN overrides when upgrading to live production build
try {
  if (DEFAULT_API_BASE.startsWith('https://astrojit.co.in') && localStorage.getItem('astrojit_api_env_v') !== 'live-astrojit-v1') {
    const prev = localStorage.getItem('astrojit_api_override') || '';
    if (/^http:\/\/(10\.|172\.|192\.168\.|localhost|127\.)/i.test(prev)) {
      localStorage.removeItem('astrojit_api_override');
    }
    localStorage.setItem('astrojit_api_env_v', 'live-astrojit-v1');
  }
} catch {
  // Ignore storage errors
}

function getActiveApiBase() {
  try {
    const custom = localStorage.getItem('astrojit_api_override');
    if (custom && /^https?:\/\//i.test(custom.trim())) {
      return custom.trim().replace(/\/+$/, '');
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_API_BASE;
}

// 1. Rewrite relative /api/... & build-time API_BASE calls to active backend (supports live IP override!)
const originalFetch = window.fetch.bind(window);
window.fetch = (input, init) => {
  try {
    const activeBase = getActiveApiBase();
    const activeOrigin = activeBase.replace(/\/api$/i, '');

    if (typeof input === 'string') {
      if (input.startsWith('/api/')) {
        input = `${activeBase}${input.slice(4)}`;
      } else if (input === '/api') {
        input = activeBase;
      } else if (input.startsWith('/uploads/')) {
        input = `${activeOrigin}${input}`;
      } else if (activeBase !== DEFAULT_API_BASE && input.startsWith(DEFAULT_API_BASE)) {
        input = `${activeBase}${input.slice(DEFAULT_API_BASE.length)}`;
      }
    } else if (input instanceof Request) {
      const url = new URL(input.url);
      if (url.origin === window.location.origin) {
        if (url.pathname.startsWith('/api/')) {
          input = new Request(`${activeBase}${url.pathname.slice(4)}${url.search}`, input);
        } else if (url.pathname.startsWith('/uploads/')) {
          input = new Request(`${activeOrigin}${url.pathname}${url.search}`, input);
        }
      } else if (activeBase !== DEFAULT_API_BASE && input.url.startsWith(DEFAULT_API_BASE)) {
        input = new Request(`${activeBase}${input.url.slice(DEFAULT_API_BASE.length)}`, input);
      }
    }
  } catch {
    // Fallback to original input
  }
  const reqUrl = typeof input === 'string' ? input : (input && input.url) || '';
  const isApiCall = /\/api(\/|$|\?)/i.test(reqUrl);
  if (!isApiCall) {
    return originalFetch(input, init);
  }

  // Enforce a 18s timeout on API calls so Login/OTP never stalls for 3 minutes on flaky mobile networks
  const TIMEOUT_MS = 18000;
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error('Request timed out. Please check your internet connection and try again.'));
    }, TIMEOUT_MS);
  });

  return Promise.race([
    originalFetch(input, init).finally(() => clearTimeout(timerId)),
    timeoutPromise,
  ]);
};

// Expose native helper namespace
window.__ASTROJIT_MOBILE__ = {
  isNative: Capacitor.isNativePlatform(),
  platform: Capacitor.getPlatform(),
  get apiBase() {
    return getActiveApiBase();
  },
  defaultApiBase: DEFAULT_API_BASE,
  setApiOverride(url) {
    if (!url || !url.trim()) {
      localStorage.removeItem('astrojit_api_override');
    } else {
      localStorage.setItem('astrojit_api_override', url.trim().replace(/\/+$/, ''));
    }
  },
  async share(options) {
    return Share.share(options);
  },
  async openExternal(url) {
    return Browser.open({ url, toolbarColor: '#7A1A22' });
  },
};

function showNativeToast(message) {
  let toast = document.getElementById('astrojit-native-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'astrojit-native-toast';
    toast.className = 'astrojit-native-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(window.__astrojitToastTimer);
  window.__astrojitToastTimer = setTimeout(() => {
    toast.classList.remove('visible');
  }, 2000);
}

function isExternalAppUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return /^(https?:\/\/(meet\.google\.com|wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|play\.google\.com|maps\.google\.com|goo\.gl|youtu\.be|www\.youtube\.com))/i.test(url);
}

function isSystemSchemeUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return /^(tel:|mailto:|sms:|whatsapp:|intent:|geo:)/i.test(url);
}

async function initNativeMobile() {
  if (!Capacitor.isNativePlatform()) return;

  document.documentElement.classList.add('astrojit-native-app', `astrojit-platform-${Capacitor.getPlatform()}`);

  // Unregister any stale web service workers inside native WebView so APK updates load immediately
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations()
      .then((regs) => regs.forEach((r) => r.unregister()))
      .catch(() => {});
  }

  // 2. Configure native StatusBar (Maroon #7A1A22 with light icons)
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: '#7A1A22' });
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    // Ignore on unsupported platforms
  }

  // 3. Always override navigator.share on native Android (WebView's built-in navigator.share fails silently!)
  navigator.share = async (data = {}) => {
    const title = data.title || 'Astrojit';
    const text = [data.text, data.url].filter(Boolean).join('\n');
    if (window.AndroidShare && typeof window.AndroidShare.shareText === 'function') {
      window.AndroidShare.shareText(title, text);
      return;
    }
    await Share.share({
      title,
      text: data.text || '',
      url: data.url || '',
      dialogTitle: title,
    });
  };

  // 4. Native Android PrintManager bridge for 1-Page A4, Multi-Page Booklet & isolated iframe prints
  if (window.AndroidPrint && typeof window.AndroidPrint.print === 'function') {
    window.print = () => {
      try {
        window.AndroidPrint.print(document.title || 'Astrojit_Horoscope');
      } catch {
        // Fallback
      }
    };

    // Helper: inline all local /rasi/, /pakshi/, /astrojit-*, and same-origin <img> URLs as base64 data URIs
    // so Android's offscreen print WebView renders 100% of images offline without broken icons.
    const inlinePrintImages = async (rawHtml) => {
      if (!rawHtml) return rawHtml;
      const srcRegex = /(<img\b[^>]*?\bsrc=["'])([^"']+)(["'])/gi;
      const uniqueSrcs = new Set();
      let m;
      while ((m = srcRegex.exec(rawHtml)) !== null) {
        const s = m[2];
        if (s && !s.startsWith('data:') && !s.startsWith('blob:')) {
          uniqueSrcs.add(s);
        }
      }
      if (uniqueSrcs.size === 0) return rawHtml;

      // Use XMLHttpRequest (NOT CapacitorHttp-patched fetch) so local WebViewAssetLoader assets
      // at https://localhost/... load in <5ms offline without failing on a real TCP socket!
      const readUrlAsDataUri = (url) =>
        new Promise((resolve) => {
          try {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', url, true);
            xhr.responseType = 'blob';
            xhr.timeout = 1800;
            xhr.onload = () => {
              if (xhr.status >= 200 && xhr.status < 300 && xhr.response) {
                const reader = new FileReader();
                reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
                reader.onerror = () => resolve(null);
                reader.readAsDataURL(xhr.response);
              } else {
                resolve(null);
              }
            };
            xhr.onerror = () => resolve(null);
            xhr.ontimeout = () => resolve(null);
            xhr.send();
          } catch {
            resolve(null);
          }
        });

      const cache = new Map();
      await Promise.race([
        Promise.all(
          Array.from(uniqueSrcs).map(async (src) => {
            try {
              let fetchUrl = src;
              if (src.startsWith('/')) {
                fetchUrl = `${window.location.origin}${src}`;
              } else if (src.startsWith('https://astrojit.co.in/')) {
                fetchUrl = `${window.location.origin}/${src.replace(/^https:\/\/astrojit\.co\.in\//, '')}`;
              }
              const dataUrl = await readUrlAsDataUri(fetchUrl);
              if (dataUrl && dataUrl.startsWith('data:')) {
                cache.set(src, dataUrl);
              }
            } catch {
              // Ignore unreachable external image
            }
          })
        ),
        new Promise((resolve) => setTimeout(resolve, 2200)),
      ]);

      if (cache.size === 0) return rawHtml;
      return rawHtml.replace(srcRegex, (full, pre, src, post) => {
        const inlined = cache.get(src);
        return inlined ? `${pre}${inlined}${post}` : full;
      });
    };

    const deliverChunkedHtml = (title, finalHtml, mode = 'print') => {
      const useDownload = mode === 'download' && typeof window.AndroidPrint.finishDownloadPdf === 'function';
      if (
        typeof window.AndroidPrint.startPrintHtml === 'function' &&
        typeof window.AndroidPrint.appendPrintHtml === 'function' &&
        (useDownload || typeof window.AndroidPrint.finishPrintHtml === 'function')
      ) {
        const CHUNK_SIZE = 128 * 1024;
        window.AndroidPrint.startPrintHtml(title);
        for (let i = 0; i < finalHtml.length; i += CHUNK_SIZE) {
          window.AndroidPrint.appendPrintHtml(finalHtml.slice(i, i + CHUNK_SIZE));
        }
        if (useDownload) {
          window.AndroidPrint.finishDownloadPdf();
        } else {
          window.AndroidPrint.finishPrintHtml();
        }
      } else if (mode === 'download' && typeof window.AndroidPrint.downloadPdfHtml === 'function') {
        window.AndroidPrint.downloadPdfHtml(title, finalHtml);
      } else {
        window.AndroidPrint.printHtml(title, finalHtml);
      }
    };

    const sendHtmlToAndroidPrint = (title, html, mode = 'print') => {
      if (!html || typeof window.AndroidPrint.printHtml !== 'function') {
        window.AndroidPrint.print(title);
        return;
      }
      // Strip broken/redundant <link rel="stylesheet"> tags if styles are already inlined
      const cleanedHtml = html.includes('astrojit-inlined-styles')
        ? html.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi, '')
        : html;

      inlinePrintImages(cleanedHtml)
        .then((finalHtml) => deliverChunkedHtml(title, finalHtml, mode))
        .catch(() => deliverChunkedHtml(title, cleanedHtml, mode));
    };

    // Direct global hooks called by printHelper.js so BOTH direct PDF Download and Print work 100% natively!
    window.__ASTROJIT_PRINT_HTML__ = (title, html, mode = 'print') => sendHtmlToAndroidPrint(title, html, mode);
    window.__ASTROJIT_DOWNLOAD_PDF__ = (title, html) => sendHtmlToAndroidPrint(title, html, 'download');

    // Patch printHelper.js's hidden #astrojit-print-frame iframe so iframe.contentWindow.print()
    // sends the exact isolated HTML document (with all Rasi/Bird/Logo images inlined!) to Android PrintManager.
    const patchPrintIframe = (iframe) => {
      if (!iframe || iframe.__astrojitPrintPatched) return;
      try {
        const win = iframe.contentWindow;
        if (!win) return;
        iframe.__astrojitPrintPatched = true;
        win.print = () => {
          try {
            const doc = iframe.contentDocument || win.document;
            const title = (doc && doc.title) || document.title || 'Astrojit_Document';
            const html = doc && doc.documentElement ? `<!DOCTYPE html>${doc.documentElement.outerHTML}` : '';
            sendHtmlToAndroidPrint(title, html);
          } catch {
            window.AndroidPrint.print(document.title || 'Astrojit_Document');
          }
        };
      } catch {
        // Ignore cross-origin iframe
      }
    };

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node && node.tagName === 'IFRAME') {
            patchPrintIframe(node);
            node.addEventListener('load', () => patchPrintIframe(node));
          }
        }
      }
      const existing = document.getElementById('astrojit-print-frame');
      if (existing) patchPrintIframe(existing);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  // 5. Native Google Meet / WhatsApp / External link & blank print-popup handoff
  const originalWindowOpen = window.open.bind(window);
  window.open = (url, target, features) => {
    // Handle blank print popups (window.open('', '_blank')) used by printable report components
    if ((!url || url === '' || url === 'about:blank') && window.AndroidPrint?.printHtml) {
      let buffer = '';
      const virtualWin = {
        document: {
          title: document.title || 'Astrojit_Print',
          open() { buffer = ''; },
          write(chunk) { buffer += String(chunk || ''); },
          writeln(chunk) { buffer += `${String(chunk || '')}\n`; },
          close() {},
        },
        focus() {},
        close() {},
        print() {
          const titleMatch = buffer.match(/<title[^>]*>([^<]+)<\/title>/i);
          const title = (titleMatch && titleMatch[1]) || virtualWin.document.title || 'Astrojit_Print';
          if (buffer.trim()) {
            sendHtmlToAndroidPrint(title, buffer);
          } else {
            window.AndroidPrint.print(title);
          }
        },
      };
      return virtualWin;
    }

    if (typeof url === 'string' && url.length > 0) {
      if (isSystemSchemeUrl(url)) {
        if (window.AndroidShare?.openExternal) {
          window.AndroidShare.openExternal(url);
        } else {
          window.location.href = url;
        }
        return null;
      }
      if (isExternalAppUrl(url)) {
        // Intercept wa.me / api.whatsapp.com share links and hand raw decoded text to native Android WhatsApp Intent
        // so long Tamil/Unicode Rasi Palan broadcasts NEVER fail with wa.me 4xx URI-Too-Long error!
        if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(url) && window.AndroidShare?.openWhatsApp) {
          try {
            const parsed = new URL(url);
            const rawText = parsed.searchParams.get('text') || '';
            const phone = parsed.searchParams.get('phone') || parsed.pathname.replace(/[^0-9]/g, '');
            if (rawText) {
              window.AndroidShare.openWhatsApp(rawText, phone);
              return null;
            }
          } catch {
            // Fall through to openExternal
          }
        }
        // Launch native WhatsApp / Google Meet directly via Android ACTION_VIEW Intent!
        if (window.AndroidShare?.openExternal) {
          window.AndroidShare.openExternal(url);
        } else {
          Browser.open({ url, toolbarColor: '#7A1A22' }).catch(() => {
            window.location.href = url;
          });
        }
        return null;
      }
      if (/^https?:\/\//i.test(url) && !url.startsWith(window.location.origin)) {
        Browser.open({ url, toolbarColor: '#7A1A22' }).catch(() => {
          window.location.href = url;
        });
        return null;
      }
    }
    return originalWindowOpen(url, target, features);
  };

  document.addEventListener('click', (event) => {
    const anchor = event.target?.closest?.('a[href]');
    if (!anchor) return;
    const href = anchor.getAttribute('href') || '';
    if (isSystemSchemeUrl(href) || isExternalAppUrl(href)) {
      event.preventDefault();
      if (window.AndroidShare?.openExternal) {
        window.AndroidShare.openExternal(href);
      } else {
        window.location.href = href;
      }
      return;
    }
    const isBlank = anchor.getAttribute('target') === '_blank';
    if (isBlank && /^https?:\/\//i.test(href) && !href.startsWith(window.location.origin)) {
      event.preventDefault();
      Browser.open({ url: href, toolbarColor: '#7A1A22' }).catch(() => {
        window.location.href = href;
      });
    }
  }, true);

  // 6. Android Hardware Back Button handling (app step-back -> history back -> double-press exit)
  let lastBackPress = 0;
  App.addListener('backButton', ({ canGoBack }) => {
    // Let the mobile React app handle step-by-step & module back navigation first
    if (typeof window.__ASTROJIT_ON_BACK__ === 'function') {
      try {
        const handled = window.__ASTROJIT_ON_BACK__();
        if (handled) return;
      } catch {
        // Fallback below
      }
    }

    // Check if an open modal has a close button with standard aria-label or ESC behavior
    const openDialog = document.querySelector('[role="dialog"], .fixed.inset-0');
    if (openDialog) {
      const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      document.dispatchEvent(escEvent);
      if (canGoBack) {
        window.history.back();
        return;
      }
    }

    if (canGoBack && window.location.pathname !== '/' && window.location.pathname !== '/login') {
      window.history.back();
      return;
    }

    const now = Date.now();
    if (now - lastBackPress < 2000) {
      App.exitApp();
    } else {
      lastBackPress = now;
      showNativeToast('Press back again to exit Astrojit');
    }
  });

  // 7. Smoothly hide splash screen once React has rendered
  requestAnimationFrame(() => {
    setTimeout(() => {
      SplashScreen.hide({ fadeOutDuration: 350 }).catch(() => {});
    }, 350);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initNativeMobile);
} else {
  initNativeMobile();
}
