import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import {
  isChunkLoadError,
  triggerStaleChunkReload,
  cleanCacheBustParamFromUrl,
  startBuildVersionWatcher,
} from './utils/lazyWithRetry';

// Remove temporary cache-buster query param after an automatic post-deploy reload
cleanCacheBustParamFromUrl();

// Guard against browser extensions / Google Translate mutating React text nodes (prevents insertBefore/removeChild crashes)
if (typeof Node === 'function' && Node.prototype) {
  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function (child) {
    if (child && child.parentNode !== this) {
      return child;
    }
    return originalRemoveChild.apply(this, arguments);
  };

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function (newNode, referenceNode) {
    if (referenceNode && referenceNode.parentNode !== this) {
      return newNode;
    }
    return originalInsertBefore.apply(this, arguments);
  };
}

// Auto-recover if a newly deployed build invalidates a cached Vite JS/CSS chunk
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  triggerStaleChunkReload();
});

// Catch unhandled dynamic import rejections anywhere in the platform
window.addEventListener('unhandledrejection', (event) => {
  if (isChunkLoadError(event?.reason)) {
    event.preventDefault();
    triggerStaleChunkReload();
  }
});

// Proactively watch for new deploys while tabs or PWA shortcuts stay open
startBuildVersionWatcher();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Register PWA Service Worker for installable app support & check for SW updates cleanly
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {});
  });
}
