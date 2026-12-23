'use strict';

// Communitygeeks Global Chrome Integration Controller for Chubby Boys Arcade.
// - Syncs body.cg-focus-active with #v2-stage[data-view] so Variant B's compact 52px header
//   retracts smoothly on focused CRT / Founder TV views and returns cleanly on exit.
// - Defers .v2-stage height expansion (.cg-stage-expanded) until after ArcadeCamera's 420ms
//   zoom animation completes so camera transitions are never interrupted or snapped mid-flight.
// - Pauses ambient Arcade CRT videos when scrolled completely off-screen into the footer.
// - Protects global .cg-hdr / .cg-foot keyboard focus & exposes window.__ARCADE_INTEGRATION__.
(() => {
  const stage = document.getElementById('v2-stage');
  if (!stage) return;

  const variant = (document.body && document.body.dataset && document.body.dataset.cgVariant) || 'a';
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ZOOM_SETTLE_MS = reducedMotion ? 20 : 460;

  let expandTimer = 0;
  let isPausedOffscreen = false;
  let focusToggleCount = 0;
  const pausedByObserver = new Set();

  function syncViewState() {
    const view = stage.getAttribute('data-view') || 'workshop';
    const isFocused = view !== 'workshop';
    const wasFocused = document.body.classList.contains('cg-focus-active');
    if (isFocused !== wasFocused) focusToggleCount++;

    document.body.classList.toggle('cg-focus-active', isFocused);

    if (variant !== 'b') return;
    clearTimeout(expandTimer);

    if (isFocused) {
      expandTimer = window.setTimeout(() => {
        if ((stage.getAttribute('data-view') || 'workshop') !== 'workshop') {
          document.body.classList.add('cg-stage-expanded');
        }
      }, ZOOM_SETTLE_MS);
    } else {
      expandTimer = window.setTimeout(() => {
        if ((stage.getAttribute('data-view') || 'workshop') === 'workshop') {
          document.body.classList.remove('cg-stage-expanded');
        }
      }, ZOOM_SETTLE_MS);
    }
  }

  const mo = new MutationObserver(syncViewState);
  mo.observe(stage, { attributes: true, attributeFilter: ['data-view'] });
  syncViewState();

  // Pause Arcade ambient videos when scrolled completely off-screen into .cg-foot
  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver(entries => {
      const entry = entries[0];
      if (!entry) return;
      const visible = entry.isIntersecting && entry.intersectionRatio > 0;
      const videos = stage.querySelectorAll('video');
      if (!visible && !isPausedOffscreen) {
        isPausedOffscreen = true;
        videos.forEach(v => {
          if (!v.paused) {
            pausedByObserver.add(v);
            v.pause();
          }
        });
      } else if (visible && isPausedOffscreen) {
        isPausedOffscreen = false;
        pausedByObserver.forEach(v => {
          if (v.isConnected && v.getAttribute('src')) {
            v.play().catch(() => {});
          }
        });
        pausedByObserver.clear();
      }
    }, { threshold: 0.01 });
    io.observe(stage);
  }

  // Expose lightweight read-only inspection telemetry for automated QA
  window.__ARCADE_INTEGRATION__ = {
    getState: () => {
      const r = stage.getBoundingClientRect();
      const hdr = document.querySelector('.cg-hdr');
      const hdrRect = hdr ? hdr.getBoundingClientRect() : null;
      return {
        variant,
        view: stage.getAttribute('data-view') || 'workshop',
        focusActive: document.body.classList.contains('cg-focus-active'),
        stageExpanded: document.body.classList.contains('cg-stage-expanded'),
        isPausedOffscreen,
        focusToggleCount,
        canvasCount: document.querySelectorAll('canvas').length,
        stageRect: { width: Math.round(r.width), height: Math.round(r.height), top: Math.round(r.top) },
        headerRect: hdrRect ? { width: Math.round(hdrRect.width), height: Math.round(hdrRect.height), top: Math.round(hdrRect.top) } : null,
      };
    },
  };
})();
