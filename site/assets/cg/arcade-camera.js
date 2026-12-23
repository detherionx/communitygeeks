/* Chubby Boys Arcade V2 — Physical Camera Engine, CRT Geometry & Transitions
 * Exposes window.ArcadeCamera per docs/integration-contract.md.
 * - Smooth interruptible rAF camera engine on 1672x941 .v2-cabinet stage
 *   using V1 cubic-out curve + 0.008 mechanical settle at tail (0ms under reduced motion)
 * - Exact geometry for all 5 physical CRTs (upper 2:1 + lower 4:3 + outer bolted bezels)
 *   and wooden Founder TV (synced with assets/tv-glass-geometry.json)
 * - Exact Coin Lamp mounting coordinates on the steel rim directly beneath CRTs 01-05
 * - Strictly clamped workshop overview mouse parallax (+/-4px max) with slight overscan
 *   and bounds guards so zero underlying artwork edges expose at any aspect ratio
 * - Live per-frame projected glass-rect callback (onFrame) & objectBoundingBox HUD clipPaths
 * - ZERO literal colour strings; ZERO external dependencies
 */

(function (globalScope) {
  "use strict";

  const WORLD_W = 1672;
  const WORLD_H = 941;

  const DEFAULT_OVERVIEW_MS = 420;
  const DEFAULT_CRT_ZOOM_MS = 420;
  const DEFAULT_CRT_PAN_MS = 400;
  const DEFAULT_TV_ZOOM_MS = 450;
  const DEFAULT_SPEAKER_MS = 360;

  const SPEAKER_ZOOM = 1.09;
  const SPEAKER_SHIFT_WORLD = {
    mali: { dx: -135, dy: 75 },
    nell: { dx: 135, dy: 75 },
    ci: { dx: -145, dy: -85 }
  };

  const SETTLE_THRESHOLD = 0.7;
  const SETTLE_AMPLITUDE = 0.008;

  const PARALLAX_MAX_X = 4;
  const PARALLAX_MAX_Y = 2;
  const PARALLAX_OVERSCAN_PX = 3;
  const PARALLAX_DAMPING = 10;

  // Exact Coin Lamp mounting coordinates on the illustrated steel rim directly beneath CRTs 01-05
  // Upper row glass bottom curves peak at y ~ 435, lower bezel top at y ~ 458 -> rim center y = 447
  // Lower row glass bottom curves peak at y ~ 755, deck seam at y ~ 777 -> rim center y = 766
  const COIN_LAMP_POSITIONS = [
    { index: 0, id: "01", x: 547, y: 447 },
    { index: 1, id: "02", x: 1129, y: 447 },
    { index: 2, id: "03", x: 431, y: 766 },
    { index: 3, id: "04", x: 837, y: 766 },
    { index: 4, id: "05", x: 1242, y: 766 }
  ];

  // Exact 5 A-Close physical CRT glass + outer bolted bezel geometries
  const PANE_GEOM = [
    {
      index: 0,
      id: "01",
      row: "upper",
      aspect: "2:1",
      x: 278,
      y: 171,
      w: 538,
      h: 266,
      focus: "48% 50%",
      bezel: { x: 256, y: 150, w: 582, h: 308 },
      lamp: { x: COIN_LAMP_POSITIONS[0].x, y: COIN_LAMP_POSITIONS[0].y },
      clipD:
        "M320 180 Q541 165 765 180 C794 182 800 188 805 207 Q817 310 807 395 C805 418 799 424 777 427 Q551 442 312 426 C291 424 287 414 285 399 Q277 313 296 209 C299 191 305 183 320 180Z"
    },
    {
      index: 1,
      id: "02",
      row: "upper",
      aspect: "2:1",
      x: 861,
      y: 171,
      w: 535,
      h: 266,
      focus: "50% 50%",
      bezel: { x: 839, y: 150, w: 579, h: 308 },
      lamp: { x: COIN_LAMP_POSITIONS[1].x, y: COIN_LAMP_POSITIONS[1].y },
      clipD:
        "M897 181 Q1115 165 1345 180 C1364 181 1371 192 1376 208 Q1397 311 1387 397 C1385 417 1378 424 1357 426 Q1126 442 900 427 C880 425 872 419 870 398 Q857 303 871 206 C874 190 880 183 897 181Z"
    },
    {
      index: 2,
      id: "03",
      row: "lower",
      aspect: "4:3",
      x: 244,
      y: 478,
      w: 374,
      h: 281,
      focus: "55% 50%",
      bezel: { x: 224, y: 458, w: 414, h: 321 },
      lamp: { x: COIN_LAMP_POSITIONS[2].x, y: COIN_LAMP_POSITIONS[2].y },
      clipD:
        "M295 486 Q434 474 574 485 C598 487 605 493 609 517 Q618 614 603 721 C601 741 594 747 575 749 Q436 760 296 749 L292 744 Q279 731 258 720 Q253 714 252 702 Q241 610 267 516 C272 496 278 489 295 486Z"
    },
    {
      index: 3,
      id: "04",
      row: "lower",
      aspect: "4:3",
      x: 650,
      y: 478,
      w: 373,
      h: 281,
      focus: "50% 50%",
      bezel: { x: 630, y: 458, w: 413, h: 321 },
      lamp: { x: COIN_LAMP_POSITIONS[3].x, y: COIN_LAMP_POSITIONS[3].y },
      clipD:
        "M695 486 Q837 474 977 486 C1002 488 1007 497 1011 518 Q1024 620 1012 719 C1010 740 1002 747 982 749 Q837 759 691 749 C670 747 663 742 661 718 Q649 613 663 516 C666 496 674 488 695 486Z"
    },
    {
      index: 4,
      id: "05",
      row: "lower",
      aspect: "4:3",
      x: 1055,
      y: 478,
      w: 373,
      h: 281,
      focus: "50% 50%",
      bezel: { x: 1035, y: 458, w: 413, h: 321 },
      lamp: { x: COIN_LAMP_POSITIONS[4].x, y: COIN_LAMP_POSITIONS[4].y },
      clipD:
        "M1094 485 Q1236 474 1377 486 C1396 488 1402 495 1407 517 Q1430 614 1420 711 Q1419 719 1412 725 Q1398 739 1394 746 Q1370 754 1248 754 Q1167 754 1098 749 C1078 747 1071 741 1069 719 Q1053 613 1063 518 C1066 494 1072 487 1094 485Z"
    }
  ];

  // Alias .d alongside .clipD for callers reading either property
  PANE_GEOM.forEach((pane) => {
    pane.d = pane.clipD;
  });

  const DEFAULT_TV_GEO = {
    glassRect: { x: 38, y: 273, w: 137, h: 119 },
    housingRect: { x: 0, y: 238, w: 222, h: 173 },
    knobs: {
      top: { cx: 197.5, cy: 297.5, r: 14.5 },
      bottom: { cx: 197.5, cy: 331.5, r: 14.5 }
    },
    clipPathD:
      "M 52,273 Q 107,274 161,281 Q 174,283 175,296 Q 176,336 174,376 Q 173,389 160,390 Q 106,393 52,390 Q 39,389 38,376 Q 37,333 38,288 Q 39,274 52,273 Z"
  };

  function cloneRect(r) {
    return { x: Number(r.x), y: Number(r.y), w: Number(r.w), h: Number(r.h) };
  }

  function cloneTvGeo(geo) {
    return {
      glassRect: cloneRect(geo.glassRect),
      housingRect: cloneRect(geo.housingRect),
      knobs: {
        top: { cx: Number(geo.knobs.top.cx), cy: Number(geo.knobs.top.cy), r: Number(geo.knobs.top.r) },
        bottom: { cx: Number(geo.knobs.bottom.cx), cy: Number(geo.knobs.bottom.cy), r: Number(geo.knobs.bottom.r) }
      },
      clipPathD: String(geo.clipPathD)
    };
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function clampInt(v, lo, hi) {
    const n = Number.isFinite(v) ? Math.round(v) : lo;
    return Math.max(lo, Math.min(hi, n));
  }

  function isValidRect(r) {
    return Boolean(
      r &&
        typeof r === "object" &&
        Number.isFinite(Number(r.x)) &&
        Number.isFinite(Number(r.y)) &&
        Number.isFinite(Number(r.w)) &&
        Number.isFinite(Number(r.h)) &&
        Number(r.w) > 0 &&
        Number(r.h) > 0
    );
  }

  function isValidKnob(k) {
    return Boolean(
      k &&
        typeof k === "object" &&
        Number.isFinite(Number(k.cx)) &&
        Number.isFinite(Number(k.cy)) &&
        Number.isFinite(Number(k.r)) &&
        Number(k.r) > 0
    );
  }

  // =========================================================================
  // INTERNAL CAMERA STATE
  // =========================================================================
  const internal = {
    initialized: false,
    stageEl: null,
    cabinetEl: null,
    svgDefsEl: null,
    onFrame: null,
    isPortraitFn: null,
    reducedMotion: false,
    parallaxEnabled: true,

    tvGeo: cloneTvGeo(DEFAULT_TV_GEO),

    // Base target camera pose (without parallax offset)
    s: 1,
    tx: 0,
    ty: 0,

    // Final rendered transform (including clamped workshop parallax)
    renderS: 1,
    renderTx: 0,
    renderTy: 0,

    // Cached stage dimensions (zero per-frame getBoundingClientRect layout thrash)
    stageW: WORLD_W,
    stageH: WORLD_H,
    stageMeasured: false,

    // Focal-point interpolation state (recovers V1 cubic-out + 0.008 settle)
    fromCx: WORLD_W / 2,
    fromCy: WORLD_H / 2,
    fromS: 1,
    toCx: WORLD_W / 2,
    toCy: WORLD_H / 2,
    toS: 1,
    startTs: null,
    duration: 0,
    animating: false,
    onComplete: null,

    // Semantic view state
    view: "workshop", // "workshop" | "crt" | "tv" | "character"
    activePhysIdx: 0,
    activeSpeaker: null,

    // Workshop overview mouse parallax state
    pointerNormX: 0,
    pointerNormY: 0,
    parallaxX: 0,
    parallaxY: 0,

    // Single rAF loop & resize bindings
    rafId: 0,
    resizeRafId: 0,
    lastTs: 0,
    resizeBound: false,
    resizeObserver: null,
    mediaQuery: null,
    onMediaChange: null,
    onResizeBound: null,
    onVisibilityBound: null
  };

  function isPortraitActive() {
    if (typeof internal.isPortraitFn === "function") {
      return Boolean(internal.isPortraitFn());
    }
    if (typeof internal.isPortraitFn === "boolean") {
      return internal.isPortraitFn;
    }
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      return window.matchMedia("(max-width: 760px), (max-aspect-ratio: 11/10)").matches;
    }
    return false;
  }

  function measureStageBox() {
    let w = WORLD_W;
    let h = WORLD_H;
    if (internal.stageEl && typeof internal.stageEl.getBoundingClientRect === "function") {
      const r = internal.stageEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        w = r.width;
        h = r.height;
      } else if (typeof window !== "undefined") {
        w = Math.max(1, window.innerWidth || WORLD_W);
        h = Math.max(1, window.innerHeight || WORLD_H);
      }
    } else if (typeof window !== "undefined") {
      w = Math.max(1, window.innerWidth || WORLD_W);
      h = Math.max(1, window.innerHeight || WORLD_H);
    }
    internal.stageW = Math.max(1, w);
    internal.stageH = Math.max(1, h);
    internal.stageMeasured = true;
    return { w: internal.stageW, h: internal.stageH };
  }

  function getStageBox() {
    if (!internal.stageMeasured) {
      return measureStageBox();
    }
    return { w: internal.stageW, h: internal.stageH };
  }

  function getStageSize() {
    const box = getStageBox();
    return { w: box.w, h: box.h };
  }

  function isAnimating() {
    return Boolean(internal.animating);
  }

  function shouldUseOverviewParallax() {
    return (
      internal.view === "workshop" &&
      internal.parallaxEnabled &&
      !internal.reducedMotion &&
      !isPortraitActive()
    );
  }

  // =========================================================================
  // NORMALIZED objectBoundingBox <clipPath> BUILDER FOR NATIVE-DPI HUDS
  // =========================================================================
  function normalizePathToObjectBoundingBox(d, rect) {
    const tokens = String(d || "").match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
    if (!tokens || !rect || !rect.w || !rect.h) return d;
    let out = "";
    let cmd = "";
    let pairIdx = 0;

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (/^[a-zA-Z]$/.test(tok)) {
        cmd = tok;
        pairIdx = 0;
        out += (out ? " " : "") + tok;
      } else {
        const val = parseFloat(tok);
        if (cmd === "H" || cmd === "h") {
          const norm = cmd === "H" ? (val - rect.x) / rect.w : val / rect.w;
          out += " " + clamp(norm, 0, 1).toFixed(5);
        } else if (cmd === "V" || cmd === "v") {
          const norm = cmd === "V" ? (val - rect.y) / rect.h : val / rect.h;
          out += " " + clamp(norm, 0, 1).toFixed(5);
        } else {
          const isX = pairIdx % 2 === 0;
          const norm = isX ? (val - rect.x) / rect.w : (val - rect.y) / rect.h;
          out += " " + clamp(norm, 0, 1).toFixed(5);
          pairIdx += 1;
        }
      }
    }
    return out;
  }

  function upsertHudClipPath(id, d, rect) {
    if (!internal.svgDefsEl || typeof document === "undefined") return;
    let cp = document.getElementById(id);
    if (!cp) {
      cp = document.createElementNS("http://www.w3.org/2000/svg", "clipPath");
      cp.setAttribute("id", id);
      cp.setAttribute("clipPathUnits", "objectBoundingBox");
      const pathEl = document.createElementNS("http://www.w3.org/2000/svg", "path");
      cp.appendChild(pathEl);
      internal.svgDefsEl.appendChild(cp);
    }
    const pathNode = cp.querySelector("path") || cp.firstChild;
    if (pathNode) {
      pathNode.setAttribute("d", normalizePathToObjectBoundingBox(d, rect));
    }
  }

  function rebuildHudClipPaths() {
    PANE_GEOM.forEach((geom, idx) => {
      upsertHudClipPath(`cut${idx}-hud`, geom.clipD, geom);
    });
    upsertHudClipPath("cutTv-hud", internal.tvGeo.clipPathD, internal.tvGeo.glassRect);
  }

  // =========================================================================
  // ASPECT-RATIO-SAFE POSE MATH (OVERVIEW, ALL 5 CRTS, FOUNDER TV)
  // =========================================================================
  function computeOverviewPose() {
    const { w: sw, h: sh } = getStageBox();
    const isPort = isPortraitActive();
    // Reserve crisp vertical breathing room on desktop/landscape so the top of "CHUBBY BOYS ARCADE"
    // never touches or clips under the 52px header while keeping the full control deck visible.
    const topClear = isPort ? 0 : 14;
    const botClear = isPort ? 0 : 4;
    const availH = Math.max(1, sh - topClear - botClear);
    const sContain = Math.min(sw / WORLD_W, availH / WORLD_H);

    let s = sContain;
    const useOverscan = !internal.reducedMotion && !isPort;
    if (useOverscan) {
      const fitMin = Math.max(1, Math.min(WORLD_W * sContain, WORLD_H * sContain));
      s = sContain * (1 + (PARALLAX_OVERSCAN_PX * 2) / fitMin);
    }

    let tx = (sw - WORLD_W * s) / 2;
    let ty = isPort
      ? (sh - WORLD_H * s) / 2
      : Math.max(topClear, topClear + (availH - WORLD_H * s) / 2);

    if (!useOverscan) {
      tx = Math.round(tx);
      ty = Math.round(ty);
      if (Math.abs(s - 1) < 0.0005 && Math.abs(tx) <= 1 && Math.abs(ty) <= 1) {
        s = 1;
        tx = 0;
        ty = 0;
      }
    }

    return { s, tx, ty };
  }

  function computeCrtPose(physIdx) {
    if (isPortraitActive()) {
      return computeOverviewPose();
    }
    const { w: sw, h: sh } = getStageBox();
    const idx = clampInt(physIdx, 0, PANE_GEOM.length - 1);
    const geom = PANE_GEOM[idx] || PANE_GEOM[0];
    const b = geom.bezel;

    // Aspect-ratio-safe framing for BOTH upper 2:1 CRTs (538x266) and lower 4:3 CRTs (374x281),
    // maximizing usable physical glass area while keeping full bolted steel bezel visible.
    const fillW = geom.row === "lower" ? 0.94 : 0.95;
    const fillH = geom.row === "lower" ? 0.93 : 0.94;
    const s = Math.min((sw * fillW) / b.w, (sh * fillH) / b.h);

    const bx = b.x + b.w / 2;
    const by = b.y + b.h / 2;
    let tx = sw / 2 - bx * s;
    let ty = sh / 2 - by * s;

    // Bounds guard: never expose stage void past artwork edges even on ultrawide monitors
    if (WORLD_W * s >= sw) {
      tx = clamp(tx, sw - WORLD_W * s, 0);
    }
    if (WORLD_H * s >= sh) {
      ty = clamp(ty, sh - WORLD_H * s, 0);
    }

    return { s, tx, ty };
  }

  function computeTvPose() {
    if (isPortraitActive()) {
      return computeOverviewPose();
    }
    const { w: sw, h: sh } = getStageBox();
    const g = internal.tvGeo.glassRect;
    const h = internal.tvGeo.housingRect;

    // Frame wooden TV glass generously while preserving BOTH rotary knobs
    // (cx=197.5) and CI peeking above top bezel completely visible across desktop/tablet viewports.
    const s = Math.min(
      (sw * 0.62) / g.w,
      (sh * 0.84) / g.h,
      (sh * 0.95) / (h.h + 24)
    );
    const focusX = g.x + g.w * 0.58;
    const focusY = g.y + g.h * 0.44;
    const tx = sw / 2 - focusX * s;
    let ty = sh / 2 - focusY * s;

    const maxTy = sh - (h.y + h.h) * s - 10;
    if (ty > maxTy) ty = maxTy;
    if (WORLD_H * s >= sh) {
      ty = clamp(ty, sh - WORLD_H * s, 0);
    }

    return { s, tx, ty };
  }

  function normalizeSpeakerKey(who) {
    if (who === "nell" || who === "ci" || who === "mali") return who;
    return "mali";
  }

  function computeSpeakerPose(who) {
    if (isPortraitActive() || internal.reducedMotion) {
      return computeOverviewPose();
    }
    const { w: sw, h: sh } = getStageBox();
    const base = computeOverviewPose();
    const s = base.s * SPEAKER_ZOOM;
    const key = normalizeSpeakerKey(who);
    const shift = SPEAKER_SHIFT_WORLD[key] || SPEAKER_SHIFT_WORLD.mali;

    const cx = WORLD_W / 2 + shift.dx;
    const cy = WORLD_H / 2 + shift.dy;
    const scaledW = WORLD_W * s;
    const scaledH = WORLD_H * s;

    let tx = sw / 2 - cx * s;
    let ty = sh / 2 - cy * s;

    if (scaledW >= sw) {
      tx = clamp(tx, sw - scaledW, 0);
    } else {
      const centerTx = (sw - scaledW) / 2;
      const maxShiftX = Math.min(48, Math.max(0, centerTx * 0.45));
      tx = clamp(tx, centerTx - maxShiftX, centerTx + maxShiftX);
    }

    if (scaledH >= sh) {
      ty = clamp(ty, sh - scaledH, 0);
    } else {
      const centerTy = (sh - scaledH) / 2;
      const maxShiftY = Math.min(36, Math.max(0, centerTy * 0.45));
      ty = clamp(ty, centerTy - maxShiftY, centerTy + maxShiftY);
    }

    return { s, tx, ty };
  }

  // =========================================================================
  // PARALLAX CLAMPING (STRICT +/-4px MAX + ZERO ARTWORK EDGE EXPOSURE)
  // =========================================================================
  function computeClampedParallaxTargets(baseTx, baseTy, scale, sw, sh) {
    if (!shouldUseOverviewParallax()) {
      return { px: 0, py: 0 };
    }

    const scaledW = WORLD_W * scale;
    const scaledH = WORLD_H * scale;

    let rawPx = clamp(-internal.pointerNormX * PARALLAX_MAX_X, -PARALLAX_MAX_X, PARALLAX_MAX_X);
    let rawPy = clamp(-internal.pointerNormY * PARALLAX_MAX_Y, -PARALLAX_MAX_Y, PARALLAX_MAX_Y);

    // If the scaled artwork covers the stage on an axis, clamp strictly within overscan slack
    // so tx stays in [sw - scaledW, 0] and NEVER exposes a hairline edge gap!
    if (scaledW >= sw) {
      const minPx = sw - scaledW - baseTx;
      const maxPx = -baseTx;
      rawPx = clamp(rawPx, Math.min(minPx, 0), Math.max(maxPx, 0));
    } else {
      // Pillarboxed axis (e.g. 2560x1080 ultrawide): never shift cabinet past stage edge
      const maxSlideX = Math.min(PARALLAX_MAX_X, Math.max(0, baseTx));
      rawPx = clamp(rawPx, -maxSlideX, maxSlideX);
    }

    if (scaledH >= sh) {
      const minPy = sh - scaledH - baseTy;
      const maxPy = -baseTy;
      rawPy = clamp(rawPy, Math.min(minPy, 0), Math.max(maxPy, 0));
    } else {
      // Letterboxed axis (e.g. 1024x768 4:3): never shift cabinet past stage edge
      const maxSlideY = Math.min(PARALLAX_MAX_Y, Math.max(0, baseTy));
      rawPy = clamp(rawPy, -maxSlideY, maxSlideY);
    }

    return {
      px: clamp(rawPx, -PARALLAX_MAX_X, PARALLAX_MAX_X),
      py: clamp(rawPy, -PARALLAX_MAX_Y, PARALLAX_MAX_Y)
    };
  }

  function applyBoundsGuard(val, scaledDim, stageDim) {
    if (scaledDim >= stageDim) {
      return clamp(val, stageDim - scaledDim, 0);
    }
    return clamp(val, 0, Math.max(0, stageDim - scaledDim));
  }

  // =========================================================================
  // PROJECTION & TRANSFORM APPLICATION
  // =========================================================================
  function getProjectedRect(rect) {
    if (!rect) {
      return { left: 0, top: 0, width: 0, height: 0 };
    }
    return {
      left: internal.renderTx + rect.x * internal.renderS,
      top: internal.renderTy + rect.y * internal.renderS,
      width: rect.w * internal.renderS,
      height: rect.h * internal.renderS
    };
  }

  function getProjectedPoint(x, y) {
    return {
      x: internal.renderTx + x * internal.renderS,
      y: internal.renderTy + y * internal.renderS
    };
  }

  function projectKnob(knob) {
    if (!knob) return null;
    const size = Math.max(36, knob.r * 2.2 * internal.renderS);
    const cx = internal.renderTx + knob.cx * internal.renderS;
    const cy = internal.renderTy + knob.cy * internal.renderS;
    return {
      cx,
      cy,
      left: cx - size / 2,
      top: cy - size / 2,
      size
    };
  }

  function clampStageScroll() {
    if (!internal.stageEl) return;
    if (internal.stageEl.scrollTop !== 0) internal.stageEl.scrollTop = 0;
    if (internal.stageEl.scrollLeft !== 0) internal.stageEl.scrollLeft = 0;
  }

  function setCameraMoving(_moving) {
    // .v2-cabinet keeps permanent will-change: transform so Chromium does not re-rasterize
    // the 1672x941 painted cabinet at 6.5x scale (cc/tile_memory explosion) when zooms settle.
  }

  function applyTransformAndNotify() {
    clampStageScroll();

    if (internal.cabinetEl) {
      internal.cabinetEl.style.transform =
        `translate3d(${internal.renderTx.toFixed(2)}px, ${internal.renderTy.toFixed(2)}px, 0) scale(${internal.renderS.toFixed(6)})`;
    }

    // Expose smooth TV left-edge bleed opacity hint ONLY during TV zoom
    if (internal.stageEl) {
      const bleedVal = internal.view === "tv" ? "1" : "0";
      if (internal.stageEl.style.getPropertyValue("--v2-tv-bleed-active") !== bleedVal) {
        internal.stageEl.style.setProperty("--v2-tv-bleed-active", bleedVal);
      }
    }

    if (typeof internal.onFrame === "function") {
      const activeGeom = PANE_GEOM[internal.activePhysIdx] || PANE_GEOM[0];
      internal.onFrame({
        s: internal.renderS,
        tx: internal.renderTx,
        ty: internal.renderTy,
        animating: internal.animating,
        view: internal.view,
        activePhysIdx: internal.activePhysIdx,
        parallaxX: internal.parallaxX,
        parallaxY: internal.parallaxY,
        crtRect: getProjectedRect(activeGeom),
        tvRect: getProjectedRect(internal.tvGeo.glassRect),
        tvKnobs: {
          top: projectKnob(internal.tvGeo.knobs.top),
          bottom: projectKnob(internal.tvGeo.knobs.bottom)
        }
      });
    }
  }

  // =========================================================================
  // SINGLE INTERRUPTIBLE rAF ENGINE (CUBIC-OUT + 0.008 SETTLE + PARALLAX)
  // =========================================================================
  function stopLoop() {
    if (internal.rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(internal.rafId);
    }
    internal.rafId = 0;
    internal.lastTs = 0;
    setCameraMoving(false);
  }

  function ensureLoop() {
    if (internal.rafId || typeof requestAnimationFrame !== "function") return;
    if (typeof document !== "undefined" && document.hidden) return;
    internal.lastTs = 0;
    setCameraMoving(true);
    internal.rafId = requestAnimationFrame(stepFrame);
  }

  function stepFrame(now) {
    internal.rafId = 0;
    const dt = internal.lastTs ? clamp((now - internal.lastTs) / 1000, 0.001, 0.05) : 1 / 60;
    internal.lastTs = now;

    const { w: sw, h: sh } = getStageBox();

    if (internal.animating) {
      // Stamp startTs on the FIRST rAF frame so Frame 1 evaluates at exact rawT = 0.0 (0.0px jump!)
      if (internal.startTs === null) {
        internal.startTs = now;
      }
      const rawT = internal.duration > 0 ? clamp((now - internal.startTs) / internal.duration, 0, 1) : 1;
      // V1 cubic-out curve + 0.008 subtle mechanical settle at tail (u > 0.7)
      const cubic = 1 - Math.pow(1 - rawT, 3);
      const settle =
        rawT > SETTLE_THRESHOLD
          ? Math.sin(((rawT - SETTLE_THRESHOLD) / (1 - SETTLE_THRESHOLD)) * Math.PI) * SETTLE_AMPLITUDE
          : 0;

      if (rawT < 1) {
        const cx = internal.fromCx + (internal.toCx - internal.fromCx) * cubic;
        const cy = internal.fromCy + (internal.toCy - internal.fromCy) * cubic;
        const s = Math.max(0.05, internal.fromS + (internal.toS - internal.fromS) * (cubic + settle));

        internal.s = s;
        internal.tx = sw / 2 - cx * s;
        internal.ty = sh / 2 - cy * s;
        internal.renderS = internal.s;
        internal.renderTx = internal.tx;
        internal.renderTy = internal.ty;

        applyTransformAndNotify();
        internal.rafId = requestAnimationFrame(stepFrame);
        return;
      }

      // Final frame: land exactly on target pose
      internal.s = internal.toS;
      internal.tx = sw / 2 - internal.toCx * internal.toS;
      internal.ty = sh / 2 - internal.toCy * internal.toS;
      internal.renderS = internal.s;
      internal.renderTx = internal.tx;
      internal.renderTy = internal.ty;
      internal.animating = false;
      setCameraMoving(false);

      const done = internal.onComplete;
      internal.onComplete = null;
      applyTransformAndNotify();

      if (typeof done === "function") {
        done();
      }

      // If we settled back into workshop overview and mouse is off-center, smoothly ease parallax in
      if (!internal.animating && shouldUseOverviewParallax()) {
        const tgt = computeClampedParallaxTargets(internal.tx, internal.ty, internal.s, sw, sh);
        if (Math.abs(tgt.px - internal.parallaxX) > 0.02 || Math.abs(tgt.py - internal.parallaxY) > 0.02) {
          ensureLoop();
        }
      }
      return;
    }

    // Idle parallax damping in workshop overview
    const tgt = computeClampedParallaxTargets(internal.tx, internal.ty, internal.s, sw, sh);
    const alpha = Math.min(1, dt * PARALLAX_DAMPING);
    internal.parallaxX += (tgt.px - internal.parallaxX) * alpha;
    internal.parallaxY += (tgt.py - internal.parallaxY) * alpha;

    const settledX = Math.abs(tgt.px - internal.parallaxX) < 0.02;
    const settledY = Math.abs(tgt.py - internal.parallaxY) < 0.02;
    if (settledX) internal.parallaxX = tgt.px;
    if (settledY) internal.parallaxY = tgt.py;

    internal.renderS = internal.s;
    if (internal.view === "workshop") {
      internal.renderTx = applyBoundsGuard(internal.tx + internal.parallaxX, WORLD_W * internal.s, sw);
      internal.renderTy = applyBoundsGuard(internal.ty + internal.parallaxY, WORLD_H * internal.s, sh);
    } else {
      internal.renderTx = internal.tx;
      internal.renderTy = internal.ty;
    }

    applyTransformAndNotify();

    if (!settledX || !settledY) {
      internal.rafId = requestAnimationFrame(stepFrame);
    } else {
      internal.lastTs = 0;
      setCameraMoving(false);
    }
  }

  function animateToPose(targetPose, durationMs, nextView, nextPhysIdx, onComplete) {
    // Interrupt any in-flight animation cleanly without firing stale completion callback
    internal.onComplete = null;
    internal.animating = false;
    stopLoop();
    clampStageScroll();

    internal.view = nextView;
    if (Number.isInteger(nextPhysIdx)) {
      internal.activePhysIdx = clampInt(nextPhysIdx, 0, PANE_GEOM.length - 1);
    }

    const { w: sw, h: sh } = getStageBox();
    const effectiveDur =
      internal.reducedMotion || isPortraitActive() ? 0 : Math.max(0, Number(durationMs) || 0);

    if (effectiveDur <= 0) {
      internal.s = targetPose.s;
      internal.tx = targetPose.tx;
      internal.ty = targetPose.ty;
      if (nextView !== "workshop") {
        internal.parallaxX = 0;
        internal.parallaxY = 0;
      }
      internal.renderS = internal.s;
      internal.renderTx =
        nextView === "workshop"
          ? applyBoundsGuard(internal.tx + internal.parallaxX, WORLD_W * internal.s, sw)
          : internal.tx;
      internal.renderTy =
        nextView === "workshop"
          ? applyBoundsGuard(internal.ty + internal.parallaxY, WORLD_H * internal.s, sh)
          : internal.ty;

      applyTransformAndNotify();
      if (typeof onComplete === "function") {
        onComplete();
      }
      return;
    }

    // Start smoothly from the exact currently rendered pose (absorbing any current parallax offset seamlessly)
    const curS = Math.max(0.05, internal.renderS || internal.s || 1);
    internal.fromS = curS;
    internal.fromCx = (sw / 2 - internal.renderTx) / curS;
    internal.fromCy = (sh / 2 - internal.renderTy) / curS;

    const targetS = Math.max(0.05, targetPose.s || 1);
    internal.toS = targetS;
    internal.toCx = (sw / 2 - targetPose.tx) / targetS;
    internal.toCy = (sh / 2 - targetPose.ty) / targetS;

    internal.parallaxX = 0;
    internal.parallaxY = 0;
    internal.startTs = null;
    internal.duration = effectiveDur;
    internal.animating = true;
    internal.onComplete = typeof onComplete === "function" ? onComplete : null;

    ensureLoop();
  }

  // =========================================================================
  // PUBLIC API METHODS (docs/integration-contract.md Section 3)
  // =========================================================================
  function normalizeViewName(view) {
    if (view === "overview" || view === "workshop") return "workshop";
    if (view === "crt" || view === "tv" || view === "character") return view;
    return "workshop";
  }

  function snapToView(view, physIdx) {
    internal.onComplete = null;
    internal.animating = false;
    internal.startTs = null;
    stopLoop();
    clampStageScroll();

    measureStageBox();

    const normalized = normalizeViewName(view != null ? view : internal.view);
    internal.view = normalized;
    if (normalized !== "character") {
      internal.activeSpeaker = null;
    }
    if (Number.isInteger(physIdx)) {
      internal.activePhysIdx = clampInt(physIdx, 0, PANE_GEOM.length - 1);
    }

    let pose = computeOverviewPose();
    if (normalized === "crt") {
      pose = computeCrtPose(internal.activePhysIdx);
    } else if (normalized === "tv") {
      pose = computeTvPose();
    } else if (normalized === "character" && internal.activeSpeaker) {
      pose = computeSpeakerPose(internal.activeSpeaker);
    }

    const { w: sw, h: sh } = getStageBox();
    internal.s = pose.s;
    internal.tx = pose.tx;
    internal.ty = pose.ty;

    if (normalized === "workshop") {
      const tgt = computeClampedParallaxTargets(internal.tx, internal.ty, internal.s, sw, sh);
      internal.parallaxX = clamp(internal.parallaxX, -PARALLAX_MAX_X, PARALLAX_MAX_X);
      internal.parallaxY = clamp(internal.parallaxY, -PARALLAX_MAX_Y, PARALLAX_MAX_Y);
      // Re-clamp current parallax inside new viewport bounds immediately
      internal.renderS = internal.s;
      internal.renderTx = applyBoundsGuard(internal.tx + internal.parallaxX, WORLD_W * internal.s, sw);
      internal.renderTy = applyBoundsGuard(internal.ty + internal.parallaxY, WORLD_H * internal.s, sh);
      applyTransformAndNotify();
      if (shouldUseOverviewParallax() && (Math.abs(tgt.px - internal.parallaxX) > 0.02 || Math.abs(tgt.py - internal.parallaxY) > 0.02)) {
        ensureLoop();
      }
      return;
    }

    internal.parallaxX = 0;
    internal.parallaxY = 0;
    internal.renderS = internal.s;
    internal.renderTx = internal.tx;
    internal.renderTy = internal.ty;
    applyTransformAndNotify();
  }

  function animateToOverview(durationMs, onComplete) {
    let dur = durationMs;
    let cb = onComplete;
    if (typeof durationMs === "function") {
      cb = durationMs;
      dur = DEFAULT_OVERVIEW_MS;
    } else if (dur == null) {
      dur = DEFAULT_OVERVIEW_MS;
    }
    internal.activeSpeaker = null;
    animateToPose(computeOverviewPose(), dur, "workshop", null, cb);
  }

  function animateToCrt(physIdx, durationMs, onComplete) {
    let dur = durationMs;
    let cb = onComplete;
    if (typeof durationMs === "function") {
      cb = durationMs;
      dur = DEFAULT_CRT_ZOOM_MS;
    } else if (dur == null) {
      dur = DEFAULT_CRT_ZOOM_MS;
    }
    internal.activeSpeaker = null;
    const idx = clampInt(physIdx, 0, PANE_GEOM.length - 1);
    animateToPose(computeCrtPose(idx), dur, "crt", idx, cb);
  }

  function panToCrt(physIdx, durationMs, onComplete) {
    let dur = durationMs;
    let cb = onComplete;
    if (typeof durationMs === "function") {
      cb = durationMs;
      dur = DEFAULT_CRT_PAN_MS;
    } else if (dur == null) {
      dur = DEFAULT_CRT_PAN_MS;
    }
    internal.activeSpeaker = null;
    const idx = clampInt(physIdx, 0, PANE_GEOM.length - 1);
    animateToPose(computeCrtPose(idx), dur, "crt", idx, cb);
  }

  function animateToTv(durationMs, onComplete) {
    let dur = durationMs;
    let cb = onComplete;
    if (typeof durationMs === "function") {
      cb = durationMs;
      dur = DEFAULT_TV_ZOOM_MS;
    } else if (dur == null) {
      dur = DEFAULT_TV_ZOOM_MS;
    }
    internal.activeSpeaker = null;
    animateToPose(computeTvPose(), dur, "tv", null, cb);
  }

  function animateToSpeaker(who, durationMs, onComplete) {
    let dur = durationMs;
    let cb = onComplete;
    if (typeof durationMs === "function") {
      cb = durationMs;
      dur = DEFAULT_SPEAKER_MS;
    } else if (dur == null) {
      dur = DEFAULT_SPEAKER_MS;
    }
    const key = normalizeSpeakerKey(who);
    internal.activeSpeaker = key;
    animateToPose(computeSpeakerPose(key), dur, "character", null, cb);
  }

  function setTvGeometry(geo) {
    if (!geo || typeof geo !== "object") return;
    if (typeof geo.clipPathD === "string" && geo.clipPathD.trim()) {
      internal.tvGeo.clipPathD = geo.clipPathD.trim();
    }
    if (isValidRect(geo.glassRect)) {
      internal.tvGeo.glassRect = cloneRect(geo.glassRect);
    }
    if (isValidRect(geo.housingRect)) {
      internal.tvGeo.housingRect = cloneRect(geo.housingRect);
    }
    if (geo.knobs && isValidKnob(geo.knobs.top) && isValidKnob(geo.knobs.bottom)) {
      internal.tvGeo.knobs = {
        top: { cx: Number(geo.knobs.top.cx), cy: Number(geo.knobs.top.cy), r: Number(geo.knobs.top.r) },
        bottom: { cx: Number(geo.knobs.bottom.cx), cy: Number(geo.knobs.bottom.cy), r: Number(geo.knobs.bottom.r) }
      };
    }

    rebuildHudClipPaths();
    if (internal.view === "tv") {
      snapToView("tv", internal.activePhysIdx);
    }
  }

  async function loadTvGeometry(url) {
    const targetUrl = typeof url === "string" && url.trim() ? url.trim() : "/arcade/assets/v2/tv-glass-geometry.json";
    if (typeof fetch !== "function") return cloneTvGeo(internal.tvGeo);
    try {
      const resp = await fetch(targetUrl, { cache: "no-cache" });
      if (resp && resp.ok) {
        const json = await resp.json();
        setTvGeometry(json);
      }
    } catch (_err) {}
    return cloneTvGeo(internal.tvGeo);
  }

  function setReducedMotion(bool) {
    const next = Boolean(bool);
    if (next === internal.reducedMotion) return;
    internal.reducedMotion = next;
    if (next) {
      internal.parallaxX = 0;
      internal.parallaxY = 0;
    }
    if (internal.initialized) {
      snapToView(internal.view, internal.activePhysIdx);
    }
  }

  function setParallaxEnabled(bool) {
    const next = Boolean(bool);
    if (next === internal.parallaxEnabled) return;
    internal.parallaxEnabled = next;
    if (!next) {
      // Freeze internal.parallaxX/Y exactly where they are (stop pointer updates, NEVER snap to neutral!)
      if (!internal.animating) {
        stopLoop();
      }
      return;
    }
    // Glide smoothly via rAF instead of snapping when re-enabling parallax
    if (internal.initialized && !internal.animating && shouldUseOverviewParallax()) {
      ensureLoop();
    }
  }

  function setPointerNormalized(nx, ny) {
    if (!internal.parallaxEnabled) return;
    const clampedX = Number.isFinite(nx) ? clamp(nx, -1, 1) : 0;
    const clampedY = Number.isFinite(ny) ? clamp(ny, -1, 1) : 0;
    internal.pointerNormX = clampedX;
    internal.pointerNormY = clampedY;

    if (internal.initialized && !internal.animating && shouldUseOverviewParallax()) {
      ensureLoop();
    }
  }

  function bindViewportWatchers() {
    if (internal.resizeBound || typeof window === "undefined") return;
    internal.resizeBound = true;

    const scheduleSnap = () => {
      if (!internal.initialized || internal.resizeRafId) return;
      internal.resizeRafId = requestAnimationFrame(() => {
        internal.resizeRafId = 0;
        if (!internal.initialized) return;
        measureStageBox();
        snapToView(internal.view, internal.activePhysIdx);
      });
    };

    internal.onResizeBound = scheduleSnap;

    window.addEventListener("resize", internal.onResizeBound, { passive: true });
    window.addEventListener("orientationchange", internal.onResizeBound, { passive: true });

    if (typeof ResizeObserver === "function" && internal.stageEl) {
      internal.resizeObserver = new ResizeObserver(() => {
        if (!internal.initialized) return;
        const prevW = internal.stageW;
        const prevH = internal.stageH;
        measureStageBox();
        if (internal.stageW !== prevW || internal.stageH !== prevH) {
          scheduleSnap();
        }
      });
      internal.resizeObserver.observe(internal.stageEl);
    }

    if (typeof document !== "undefined") {
      internal.onVisibilityBound = () => {
        if (document.hidden) {
          stopLoop();
        } else if (internal.animating) {
          snapToView(internal.view, internal.activePhysIdx);
        }
      };
      document.addEventListener("visibilitychange", internal.onVisibilityBound);
    }

    if (typeof window.matchMedia === "function") {
      internal.mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      internal.onMediaChange = (ev) => {
        setReducedMotion(Boolean(ev.matches));
      };
      if (typeof internal.mediaQuery.addEventListener === "function") {
        internal.mediaQuery.addEventListener("change", internal.onMediaChange);
      }
    }
  }

  function init(opts) {
    const config = opts || {};
    internal.stageEl = config.stageEl || null;
    internal.cabinetEl = config.cabinetEl || null;
    internal.svgDefsEl = config.svgDefsEl || null;
    internal.onFrame = typeof config.onFrame === "function" ? config.onFrame : null;
    internal.isPortraitFn = config.isPortrait != null ? config.isPortrait : null;

    if (typeof config.reducedMotion === "boolean") {
      internal.reducedMotion = config.reducedMotion;
    } else if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      internal.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    if (typeof config.parallaxEnabled === "boolean") {
      internal.parallaxEnabled = config.parallaxEnabled;
    }

    internal.initialized = true;
    measureStageBox();
    rebuildHudClipPaths();
    bindViewportWatchers();
    snapToView("workshop", 0);
    return ArcadeCamera;
  }

  function getState() {
    return {
      s: Number(internal.renderS.toFixed(6)),
      tx: Number(internal.renderTx.toFixed(2)),
      ty: Number(internal.renderTy.toFixed(2)),
      animating: internal.animating,
      parallaxX: Number(internal.parallaxX.toFixed(2)),
      parallaxY: Number(internal.parallaxY.toFixed(2)),
      view: internal.view,
      activePhysIdx: internal.activePhysIdx,
      activeSpeaker: internal.activeSpeaker,
      tvGeo: cloneTvGeo(internal.tvGeo)
    };
  }

  const ArcadeCamera = {
    WORLD_W,
    WORLD_H,
    PANE_GEOM,
    COIN_LAMP_POSITIONS,
    DEFAULT_TV_GEO,
    init,
    setTvGeometry,
    loadTvGeometry,
    rebuildHudClipPaths,
    setReducedMotion,
    setParallaxEnabled,
    setPointerNormalized,
    getStageSize,
    isAnimating,
    computeOverviewPose,
    computeCrtPose,
    computeTvPose,
    computeSpeakerPose,
    animateToOverview,
    animateToCrt,
    panToCrt,
    animateToTv,
    animateToSpeaker,
    snapToView,
    getProjectedRect,
    getProjectedPoint,
    getState
  };

  if (globalScope) {
    globalScope.ArcadeCamera = ArcadeCamera;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = ArcadeCamera;
  }
})(typeof window !== "undefined" ? window : globalThis);
