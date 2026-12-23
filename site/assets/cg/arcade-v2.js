/* Chubby Boys Arcade V2 — Lead Integration Controller (Final Polish Pass)
 * Coordinates:
 *   - /assets/cg/arcade-analytics.js (window.ArcadeAnalytics — single owner of outbound launches)
 *   - /assets/cg/arcade-camera.js        (window.ArcadeCamera — zero-skip 1672x941 rAF camera, parallax, speaker emphasis)
 *   - /assets/cg/arcade-audio-feel.js    (window.ArcadeAudioFeel — procedural Web Audio, voiceTick, SPIN, Coin Lamps, tab-return)
 *   - Atomic zero-skip 24-frame (6f x 4 cast) ImageBitmap character engine + staggered origin clocks + breakdown poses
 *   - Single persistent <video> decoder per occupied CRT (transparent desktop HUD + portrait-mobile reparenting)
 *   - Study B hand-inked character comic speech system + progressive text reveal + instant skip + Nell CAD Craft Bench
 *   - Live Canvas2D Founder TV broadcast station + upgraded zoomed In-TV Studio + Mali Return Whisper
 * ZERO literal hex/rgb/hsl/named colours — 100% CSS custom properties from /assets/cg/tokens.css.
 */

(function () {
  "use strict";

  const EDITION_URL = "/arcade/editions/issue-01.json";
  const TV_GEO_URL = "/arcade/assets/v2/tv-glass-geometry.json";
  const PRESERVED_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref", "qa_no_track"];
  const TYPING_CHAR_MS = 22;
  const MALI_TURN_DUR_S = 0.38;
  const STEAM_ORIGIN_X = 1452;
  const STEAM_ORIGIN_Y = 10;

  const CHAR_SPECS = {
    mali: {
      name: "mali",
      animUrl: "/arcade/assets/v2/mali-anim.json",
      sheetUrl: "/arcade/assets/v2/mali-sheet.webp",
      defaultPlacement: { x: 0, y: 435, w: 304, h: 506 },
      staggerMs: 900,
      breathMs: 3400,
      blinkMinMs: 4500,
      blinkSpanMs: 2800,
      blinkDurMs: 140
    },
    nell: {
      name: "nell",
      animUrl: "/arcade/assets/v2/nell-anim.json",
      sheetUrl: "/arcade/assets/v2/nell-sheet.webp",
      defaultPlacement: { x: 1394, y: 451, w: 278, h: 490 },
      staggerMs: 1550,
      breathMs: 3800,
      blinkMinMs: 4800,
      blinkSpanMs: 3000,
      blinkDurMs: 140
    },
    ci: {
      name: "ci",
      animUrl: "/arcade/assets/v2/ci-anim.json",
      sheetUrl: "/arcade/assets/v2/ci-sheet.webp",
      defaultPlacement: { x: 58, y: 120, w: 148, h: 148 },
      staggerMs: 2200,
      breathMs: 2900,
      blinkMinMs: 4000,
      blinkSpanMs: 2600,
      blinkDurMs: 130
    },
    mastiff: {
      name: "mastiff",
      animUrl: "/arcade/assets/v2/mastiff-anim.json",
      sheetUrl: "/arcade/assets/v2/mastiff-sheet.webp",
      defaultPlacement: { x: 1454, y: 176, w: 204, h: 232 },
      staggerMs: 2750,
      breathMs: 2600,
      blinkMinMs: 5000,
      blinkSpanMs: 3000,
      blinkDurMs: 140
    }
  };

  function getCiLines() {
    const n = getLiveGames().length;
    const countWords = ["Zero", "One", "Two", "Three", "Four", "All five"];
    const lead = n >= 5
      ? "All five CRTs are live on the cabinet. Hit Spin if you want the machine to choose."
      : n === 1
        ? "One playable build is live on the cabinet. Hit Spin or click the screen to jump in."
        : `${countWords[n] || String(n)} playable builds are live on the cabinet. Hit Spin if you want the machine to choose.`;
    return [
      lead,
      "Founder TV is tuned straight to the creators — click the wooden set or flip the rotary knobs.",
      "Every game you launch lights its brass Coin Lamp beneath the screen when you head back."
    ];
  }

  const reducedMotionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const portraitMediaQuery = window.matchMedia ? window.matchMedia("(max-width: 760px), (max-aspect-ratio: 11/10)") : null;
  const coarsePointerQuery = window.matchMedia ? window.matchMedia("(hover: none) and (pointer: coarse)") : null;

  function A() { return window.ArcadeAnalytics || null; }
  function Cam() { return window.ArcadeCamera || null; }
  function AF() { return window.ArcadeAudioFeel || null; }

  function isPortraitLayout() {
    if (portraitMediaQuery) return portraitMediaQuery.matches;
    return window.innerWidth <= 760 || window.innerWidth / Math.max(1, window.innerHeight) <= 1.1;
  }

  function isCoarseTouchOnly() {
    return Boolean(coarsePointerQuery && coarsePointerQuery.matches);
  }

  function detectDeviceTier(reducedMotion) {
    try {
      const qp = new URLSearchParams(window.location.search || "");
      const override = (qp.get("perf_tier") || "").toLowerCase();
      if (override === "full" || override === "mobile" || override === "constrained") return override;
    } catch (_err) {}
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
    const saveData = Boolean(conn && conn.saveData);
    const mem = Number(navigator.deviceMemory || 0);
    const cores = Number(navigator.hardwareConcurrency || 0);
    if (reducedMotion || saveData || (mem > 0 && mem <= 2) || (cores > 0 && cores <= 2)) {
      return "constrained";
    }
    if (isPortraitLayout() || isCoarseTouchOnly() || (mem > 0 && mem <= 4 && window.innerWidth <= 1024)) {
      return "mobile";
    }
    return "full";
  }

  function detectSpriteRenderMode() {
    try {
      const qp = new URLSearchParams(window.location.search || "");
      const m = (qp.get("sprite_mode") || "").toLowerCase();
      if (m === "direct" || m === "bitmap") return m;
    } catch (_err) {}
    return "direct";
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shortGameTitle(title) {
    const raw = String(title || "").trim();
    if (!raw) return "Game";
    if (raw.indexOf(":") !== -1) {
      const parts = raw.split(":");
      const head = parts[0].trim();
      const tail = parts.slice(1).join(":").trim();
      if (head.length >= 3) return head;
      if (tail.length >= 3) return tail;
    }
    const words = raw.split(/\s+/);
    if (words.length > 2 || raw.length > 14) return words[0];
    return raw;
  }

  function makeCharState(name) {
    const spec = CHAR_SPECS[name];
    const base = {
      name,
      ready: false,
      meta: null,
      ctx: null,
      scale: 1,
      sheetImg: null,
      bitmaps: [],
      frames: [],
      frameNames: [],
      nameToIdx: {},
      placement: { ...spec.defaultPlacement },
      currentFrame: 0,
      manualLockFrame: null,
      phaseOrigin: Infinity,
      hovered: false,
      wasHovered: false,
      talking: false,
      attentive: false,
      excitedUntil: 0,
      seqQueue: [], // [{ frameIdx, endAt }]
      talkStepIdx: 0,
      talkStepAt: 0,
      nextBlinkAt: Infinity,
      blinkUntil: 0,
      nextAccentAt: Infinity,
      accentUntil: 0
    };
    if (name === "mali") {
      base.turnPos = 0;
      base.manualTurnLock = null;
    } else if (name === "mastiff") {
      base.glowImg = null;
      base.glowBitmaps = [];
      base.glowFrames = [];
      base.glowRect = { x: 8, y: 72, w: 64, h: 84 };
      base.eyeGlow = 0;
      base.lastRenderedGlow = -1;
      base.manualGlowLock = null;
      base.nextIdleGlowAt = Infinity;
      base.idleGlowStartAt = 0;
      base.petStartedAt = 0;
      base.petActiveUntil = 0;
      base.petSteamStage = 0;
    }
    return base;
  }

  const state = {
    edition: null,
    view: "workshop", // "workshop" | "crt" | "tv" | "character"
    activeGameId: null,
    activePhysIdx: 0,
    highlightLiveIdx: -1,
    hoveredPhysIdx: -1,
    focusedPhysIdx: -1,
    suppressCrtFocusCaption: false,
    lastInputWasKeyboard: false,
    tvGameId: null,
    tvBeatIdx: 0,
    tvPreviewIdx: 0,
    tvPreviewTimer: null,
    tvHovered: false,
    charWho: null, // "mali" | "nell" | "ci"
    charRecGameId: null,
    maliCursor: 0,
    nellCursor: 0,
    ciCursor: 0,
    balloonClosingTimer: null,
    typingActive: false,
    typingWho: null,
    typingFullText: "",
    typingShownCount: 0,
    typingTimer: null,
    whisperOpen: false,
    whisperGameId: null,
    whisperTimer: null,
    spinning: false,
    spinHandle: null,
    reducedMotion: Boolean(reducedMotionQuery && reducedMotionQuery.matches),
    deviceTier: "full",
    spriteRenderMode: "direct",
    savedReturn: { scrollY: 0, triggerEl: null, gameId: null, wasKeyboard: false },
    pendingManualCopy: null,
    hudVideoToken: 0,
    hudVideoTimer: null,
    hudVideoSeekTimer: null,
    hudVideoReq: null,
    mobileVideoTimer: null,
    mobileVideoIdx: 0,
    tvBlinkTimer: null,
    tvTuneTimer: null,
    orientTimer: null,
    copyCloseTimer: null,
    lampShimmerTimers: Object.create(null),
    pendingMastiffPetAt: 0,
    pendingCiPerkAt: 0,
    palette: null,
    bgPlate: "all4-bg",
    tvBgCache: null,
    tvCtx: null,
    steamCtx: null,
    lastTvDrawTs: -Infinity,
    lastSteamDrawTs: -Infinity,
    steamCanvasHasPixels: false,
    cast: {
      mali: makeCharState("mali"),
      nell: makeCharState("nell"),
      ci: makeCharState("ci"),
      mastiff: makeCharState("mastiff")
    },
    vents: [
      { x: 1553.0, y: 247.0 },
      { x: 1582.5, y: 257.0 }
    ],
    steamPuffs: [],
    lastAmbientSteamAt: 0,
    masterRafId: 0,
    masterLoopActive: false,
    lastFrameTs: 0
  };

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================
  const $ = (id) => document.getElementById(id);
  const dom = {
    soundBtn: $("v2-sound-btn"),
    cabSoundBtn: $("v2-cab-sound"),
    soundToggles: Array.from(document.querySelectorAll("[data-sound-toggle]")),
    stage: $("v2-stage"),
    cabinet: $("v2-cabinet"),
    leftWallBleed: $("v2-left-wall-bleed"),
    artBg: $("v2-art-bg"),
    svgDefs: $("v2-svg-defs"),
    cutTvPath: $("cutTv-path"),
    tvGlassSvg: document.querySelector(".v2-tv-glass-svg"),
    tvGlassTop: $("v2-tv-glass-top"),
    tvGlassSide: $("v2-tv-glass-side"),
    hlTv: $("v2-hl-tv"),
    screens: [0, 1, 2, 3, 4].map((i) => $(`v2-screen-${i}`)),
    hlPaths: [0, 1, 2, 3, 4].map((i) => $(`v2-hl-${i}`)),
    lamps: [0, 1, 2, 3, 4].map((i) => $(`v2-lamp-${i}`)),
    hitCrt: [0, 1, 2, 3, 4].map((i) => $(`v2-hit-crt-${i}`)),
    hitPrev: $("v2-hit-prev"),
    hitStick: $("v2-hit-stick"),
    hitSpin: $("v2-hit-spin"),
    hitNext: $("v2-hit-next"),
    hitTv: $("v2-hit-tv"),
    hitCi: $("v2-hit-ci"),
    hitMali: $("v2-hit-mali"),
    hitNell: $("v2-hit-nell"),
    hitMastiff: $("v2-hit-mastiff"),
    tvPreviewWrap: $("v2-tv-preview-wrap"),
    tvLivePreview: $("v2-tv-live-preview"),
    tvCanvas: $("v2-tv-canvas"),
    tvPreviewCh: $("v2-tv-preview-ch"),
    tvPreviewAvatar: $("v2-tv-preview-avatar"),
    tvPreviewName: $("v2-tv-preview-name"),
    charLayers: {
      mali: $("v2-char-mali"),
      nell: $("v2-char-nell"),
      ci: $("v2-char-ci"),
      mastiff: $("v2-char-mastiff")
    },
    charCanvases: {
      mali: $("v2-canvas-mali"),
      nell: $("v2-canvas-nell"),
      ci: $("v2-canvas-ci"),
      mastiff: $("v2-canvas-mastiff")
    },
    steamCanvas: $("v2-canvas-steam"),
    backdropDismiss: $("v2-backdrop-dismiss"),
    crtHud: $("v2-crt-hud"),
    hudMedia: $("v2-hud-media"),
    hudPoster: $("v2-hud-poster"),
    hudVideo: $("v2-hud-video"),
    hudBadge: $("v2-hud-badge"),
    hudTvBtn: $("v2-hud-tv-btn"),
    hudTvAvatar: $("v2-hud-tv-avatar"),
    hudShare: $("v2-hud-share"),
    hudBack: $("v2-hud-back"),
    hudPrev: $("v2-hud-prev"),
    hudNext: $("v2-hud-next"),
    hudTitle: $("v2-hud-title"),
    hudCreator: $("v2-hud-creator"),
    hudTech: $("v2-hud-tech"),
    hudCredit: $("v2-hud-credit"),
    hudVerdict: $("v2-hud-verdict"),
    hudContactRow: $("v2-hud-contact-row"),
    hudDiscordPill: $("v2-hud-discord-pill"),
    hudDiscordHandle: $("v2-hud-discord-handle"),
    hudDiscordCopy: $("v2-hud-discord-copy"),
    hudDiscordInvite: $("v2-hud-discord-invite"),
    hudSocialLink: $("v2-hud-social-link"),
    hudPlay: $("v2-hud-play"),
    hudSubactions: $("v2-hud-subactions"),
    hudDesktopBadge: $("v2-hud-desktop-badge"),
    hudCopyUrl: $("v2-hud-copy-url"),
    tvHud: $("v2-tv-hud"),
    tvChannels: $("v2-tv-channels"),
    tvShare: $("v2-tv-share"),
    tvBack: $("v2-tv-back"),
    tvAvatar: $("v2-tv-avatar"),
    tvCh: $("v2-tv-ch"),
    tvGameName: $("v2-tv-game-name"),
    tvCreatorName: $("v2-tv-creator-name"),
    tvPrompt: $("v2-tv-prompt"),
    tvContactRow: $("v2-tv-contact-row"),
    tvDiscordPill: $("v2-tv-discord-pill"),
    tvDiscordHandle: $("v2-tv-discord-handle"),
    tvDiscordCopy: $("v2-tv-discord-copy"),
    tvDiscordInvite: $("v2-tv-discord-invite"),
    tvSocialLink: $("v2-tv-social-link"),
    tvQ: $("v2-tv-q"),
    tvA: $("v2-tv-a"),
    tvDots: $("v2-tv-dots"),
    tvPrevQ: $("v2-tv-prev-q"),
    tvQCounter: $("v2-tv-q-counter"),
    tvNextQ: $("v2-tv-next-q"),
    tvSubactions: $("v2-tv-subactions"),
    tvDesktopBadge: $("v2-tv-desktop-badge"),
    tvCopyUrl: $("v2-tv-copy-url"),
    tvViewCrt: $("v2-tv-view-crt"),
    tvPlay: $("v2-tv-play"),
    tvKnobTop: $("v2-tv-knob-top"),
    tvKnobBottom: $("v2-tv-knob-bottom"),
    balloon: $("v2-speech-balloon"),
    balloonEmblem: $("v2-balloon-emblem"),
    balloonWho: $("v2-balloon-who"),
    balloonSub: $("v2-balloon-sub"),
    balloonClose: $("v2-balloon-close"),
    balloonLine: $("v2-balloon-line"),
    cadBench: $("v2-cad-bench"),
    cadSlot: $("v2-cad-slot"),
    cadTitle: $("v2-cad-title"),
    cadDesc: $("v2-cad-desc"),
    balloonZoomCrt: $("v2-balloon-zoom-crt"),
    balloonTuneTv: $("v2-balloon-tune-tv"),
    whisper: $("v2-return-whisper"),
    whisperText: $("v2-whisper-text"),
    whisperNext: $("v2-whisper-next"),
    whisperDismiss: $("v2-whisper-dismiss"),
    mobileSub: $("v2-mobile-sub"),
    mobileCards: $("v2-mobile-cards"),
    mobileReserved: $("v2-mobile-reserved"),
    mSpin: $("v2-m-spin"),
    mTv: $("v2-m-tv"),
    mMali: $("v2-m-mali"),
    mNell: $("v2-m-nell"),
    mCi: $("v2-m-ci"),
    mMastiff: $("v2-m-mastiff"),
    toast: $("v2-toast"),
    copyFallback: $("v2-copy-fallback"),
    copyFallbackHint: $("v2-copy-fallback-hint"),
    copyFallbackClose: $("v2-copy-fallback-close"),
    copyFallbackInput: $("v2-copy-fallback-input")
  };

  // =========================================================================
  // TOKEN PALETTE FOR CANVAS2D (ZERO LITERAL COLOURS)
  // =========================================================================
  function readTokenPalette() {
    const cs = window.getComputedStyle(document.documentElement);
    const g = (prop) => (cs.getPropertyValue(prop) || "").trim();
    state.palette = {
      ink: g("--arcade-ink"),
      paper: g("--arcade-paper"),
      surface: g("--surface"),
      bezelHi: g("--arcade-bezel-hi"),
      crimson: g("--arcade-crimson"),
      crimsonHi: g("--arcade-crimson-hi"),
      amber: g("--arcade-amber"),
      emerald: g("--arcade-emerald"),
      phosphor: g("--arcade-phosphor"),
      cad: g("--arcade-cad"),
      tvHi: g("--arcade-tv-glass-hi"),
      tvMid: g("--arcade-tv-glass-mid"),
      tvLo: g("--arcade-tv-glass-lo")
    };
    return state.palette;
  }

  // =========================================================================
  // EDITION HELPERS
  // =========================================================================
  function isLiveGame(g) {
    return Boolean(g && g.is_reserved !== true && g.status !== "reserved" && g.game_id && g.url);
  }

  function getLiveGames() {
    if (!state.edition || !Array.isArray(state.edition.games)) return [];
    return state.edition.games.filter(isLiveGame);
  }

  function findLiveGameById(gameId) {
    if (!gameId) return null;
    const raw = String(gameId).trim();
    const live = getLiveGames();
    return (
      live.find((g) => g.game_id === raw) ||
      live.find((g) => g.slot === raw || String(g.cabinet_position) === raw) ||
      null
    );
  }

  function physIndexOf(game) {
    if (!game) return 0;
    if (Number.isInteger(game.cabinet_position) && game.cabinet_position >= 1 && game.cabinet_position <= 5) {
      return game.cabinet_position - 1;
    }
    return 0;
  }

  // =========================================================================
  // SOUND, TOAST (CLIPBOARD / ERRORS ONLY) & HONEST ASYNC COPY / SHARE
  // =========================================================================
  function syncSoundButton() {
    const enabled = Boolean(AF() && AF().isSfxEnabled());
    const toggles = dom.soundToggles && dom.soundToggles.length
      ? dom.soundToggles
      : [dom.soundBtn, dom.cabSoundBtn].filter(Boolean);
    toggles.forEach((btn) => {
      btn.setAttribute("aria-pressed", enabled ? "true" : "false");
      btn.classList.toggle("is-on", enabled);
      const lab = btn.querySelector("[data-sound-label]");
      if (lab) lab.textContent = enabled ? "Sound on" : "Sound off";
    });
    if (AF()) AF().setAmbient(enabled && document.visibilityState === "visible");
  }

  let toastTimer = null;
  function hideToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    if (dom.toast) dom.toast.hidden = true;
  }

  function showToast(msg, ms) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastTimer = null;
      if (dom.toast) dom.toast.hidden = true;
    }, ms || 2200);
  }

  function closeCopyFallback() {
    state.pendingManualCopy = null;
    if (dom.copyFallback) dom.copyFallback.hidden = true;
  }

  async function copyTextWithFallback(text, successMsg, fallbackHint, shareMeta) {
    if (!text) return { ok: false, method: "none" };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        closeCopyFallback();
        if (AF()) AF().sfx.click();
        showToast(successMsg || "Copied", 2200);
        if (shareMeta && A()) A().trackShare(shareMeta.edition, shareMeta.game, shareMeta.surface, text, "clipboard");
        return { ok: true, method: "clipboard", text };
      } catch (_err) {}
    }

    let execOk = false;
    let ta = null;
    try {
      ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      execOk = document.execCommand("copy");
    } catch (_err) {
      execOk = false;
    } finally {
      if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
    }

    if (execOk) {
      closeCopyFallback();
      if (AF()) AF().sfx.click();
      showToast(successMsg || "Copied", 2200);
      if (shareMeta && A()) A().trackShare(shareMeta.edition, shareMeta.game, shareMeta.surface, text, "execCommand");
      return { ok: true, method: "execCommand", text };
    }

    state.pendingManualCopy = { text, shareMeta };
    if (dom.copyFallback && dom.copyFallbackInput) {
      if (dom.copyFallbackHint) dom.copyFallbackHint.textContent = fallbackHint || "Press Ctrl+C to copy";
      dom.copyFallbackInput.value = text;
      dom.copyFallback.hidden = false;
      dom.copyFallbackInput.focus();
      dom.copyFallbackInput.select();
      try { dom.copyFallbackInput.setSelectionRange(0, text.length); } catch (_err) {}
    }
    return { ok: false, fallbackOpen: true, method: "manual_fallback", text };
  }

  // =========================================================================
  // PHYSICAL COIN LAMPS (MOUNTED ON STEEL RIM BELOW CRTS 01-05)
  // =========================================================================
  function mountCoinLamps() {
    const cam = Cam();
    const positions = (cam && cam.COIN_LAMP_POSITIONS) || [
      { x: 547, y: 447 },
      { x: 1129, y: 447 },
      { x: 431, y: 766 },
      { x: 837, y: 766 },
      { x: 1242, y: 766 }
    ];
    dom.lamps.forEach((el, idx) => {
      if (!el || !positions[idx]) return;
      el.style.left = `${positions[idx].x}px`;
      el.style.top = `${positions[idx].y}px`;
    });
  }

  function syncCoinLamps(shimmerPhysIdx) {
    const edId = (state.edition && state.edition.edition_id) || "issue-01";
    const byPhys = [null, null, null, null, null];
    getLiveGames().forEach((g) => { byPhys[physIndexOf(g)] = g; });

    dom.lamps.forEach((el, idx) => {
      if (!el) return;
      const g = byPhys[idx];
      if (!g) {
        el.classList.add("is-reserved");
        el.classList.remove("is-lit", "is-shimmer");
        return;
      }
      el.classList.remove("is-reserved");
      const lit = Boolean(AF() && AF().isLampLit(edId, g.game_id));
      el.classList.toggle("is-lit", lit);
      if (shimmerPhysIdx === idx) {
        if (state.lampShimmerTimers[idx]) {
          clearTimeout(state.lampShimmerTimers[idx]);
          state.lampShimmerTimers[idx] = null;
        }
        el.classList.remove("is-shimmer");
        void el.offsetWidth;
        el.classList.add("is-shimmer");
        state.lampShimmerTimers[idx] = setTimeout(() => {
          state.lampShimmerTimers[idx] = null;
          el.classList.remove("is-shimmer");
        }, 2400);
      }
    });

    if (dom.mobileCards) {
      dom.mobileCards.querySelectorAll(".v2-mcard").forEach((card) => {
        const gid = card.dataset.openGame;
        const lit = Boolean(gid && AF() && AF().isLampLit(edId, gid));
        card.classList.toggle("is-lamp-lit", lit);
        const lampDot = card.querySelector(".v2-mcard-lamp");
        if (lampDot) lampDot.classList.toggle("is-lit", lit);
      });
    }
  }

  // =========================================================================
  // ZERO-THRASH PROJECTED OVERLAY POSITIONING (USES CACHED ArcadeCamera.getStageSize)
  // =========================================================================
  function positionProjectedOverlays() {
    if (isPortraitLayout()) return;
    const cam = Cam();
    if (!cam) return;
    const camState = cam.getState();

    if (state.view === "crt" && !dom.crtHud.hidden) {
      const geom = cam.PANE_GEOM[state.activePhysIdx] || cam.PANE_GEOM[0];
      const p = cam.getProjectedRect(geom);
      dom.crtHud.style.left = `${p.left.toFixed(1)}px`;
      dom.crtHud.style.top = `${p.top.toFixed(1)}px`;
      dom.crtHud.style.width = `${p.width.toFixed(1)}px`;
      dom.crtHud.style.height = `${p.height.toFixed(1)}px`;
      dom.crtHud.style.clipPath = `url(#cut${state.activePhysIdx}-hud)`;
    }

    if (state.view === "tv" && !dom.tvHud.hidden) {
      const tvGeo = camState.tvGeo || cam.DEFAULT_TV_GEO;
      const p = cam.getProjectedRect(tvGeo.glassRect);
      dom.tvHud.style.left = `${p.left.toFixed(1)}px`;
      dom.tvHud.style.top = `${p.top.toFixed(1)}px`;
      dom.tvHud.style.width = `${p.width.toFixed(1)}px`;
      dom.tvHud.style.height = `${p.height.toFixed(1)}px`;
      dom.tvHud.style.clipPath = "url(#cutTv-hud)";

      const placeKnob = (el, k) => {
        if (!el || !k) return;
        const size = Math.max(36, k.r * 2.25 * camState.s);
        const pt = cam.getProjectedPoint(k.cx, k.cy);
        el.style.left = `${(pt.x - size / 2).toFixed(1)}px`;
        el.style.top = `${(pt.y - size / 2).toFixed(1)}px`;
        el.style.width = `${size.toFixed(1)}px`;
        el.style.height = `${size.toFixed(1)}px`;
      };
      if (tvGeo.knobs) {
        placeKnob(dom.tvKnobTop, tvGeo.knobs.top);
        placeKnob(dom.tvKnobBottom, tvGeo.knobs.bottom);
      }
    }

    // Zero getBoundingClientRect() thrash — read cached stage dimensions from ArcadeCamera!
    const sz = typeof cam.getStageSize === "function" ? cam.getStageSize() : { w: window.innerWidth, h: window.innerHeight - 30 };
    const sw = Math.max(1, sz.w);
    const sh = Math.max(1, sz.h);

    if (state.view === "character" && !dom.balloon.hidden) {
      const bw = dom.balloon.offsetWidth || (state.charWho === "nell" ? 544 : state.charWho === "ci" ? 472 : 516);
      const bh = dom.balloon.offsetHeight || (state.charWho === "nell" ? 370 : state.charWho === "ci" ? 236 : 264);
      if (state.charWho === "nell") {
        // Point Nell's curved right tail directly at her upper-mid face/shoulder
        const pt = cam.getProjectedPoint(1395, 560);
        const left = Math.max(14, Math.min(sw - bw - 14, pt.x - bw - 8));
        const top = Math.max(26, Math.min(sh - bh - 14, pt.y - bh * 0.78));
        dom.balloon.style.left = `${left.toFixed(1)}px`;
        dom.balloon.style.top = `${top.toFixed(1)}px`;
      } else if (state.charWho === "ci") {
        // Point CI's sharp top-left angled tail directly at CI's visor
        const pt = cam.getProjectedPoint(208, 178);
        const left = Math.max(14, Math.min(sw - bw - 14, pt.x + 8));
        const top = Math.max(26, Math.min(sh - bh - 14, pt.y - 24));
        dom.balloon.style.left = `${left.toFixed(1)}px`;
        dom.balloon.style.top = `${top.toFixed(1)}px`;
      } else {
        // Point Mali's curved left tail directly at her upper-mid face/shoulder
        const pt = cam.getProjectedPoint(244, 540);
        const left = Math.max(14, Math.min(sw - bw - 14, pt.x + 6));
        const top = Math.max(26, Math.min(sh - bh - 14, pt.y - bh * 0.74));
        dom.balloon.style.left = `${left.toFixed(1)}px`;
        dom.balloon.style.top = `${top.toFixed(1)}px`;
      }
    }

    if (state.whisperOpen && !dom.whisper.hidden) {
      const ww = dom.whisper.offsetWidth || 356;
      const wh = dom.whisper.offsetHeight || 168;
      const pt = cam.getProjectedPoint(238, 536);
      const left = Math.max(14, Math.min(sw - ww - 14, pt.x + 8));
      const top = Math.max(26, Math.min(sh - wh - 14, pt.y - wh * 0.65));
      dom.whisper.style.left = `${left.toFixed(1)}px`;
      dom.whisper.style.top = `${top.toFixed(1)}px`;
    }
  }

  // =========================================================================
  // TV GEOMETRY & LIVE CANVAS2D FOUNDER TV BROADCAST STATION
  // =========================================================================
  function translateSvgPath(d, dx, dy) {
    const tokens = String(d || "").match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
    if (!tokens) return d;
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
        let n = val;
        if (cmd === "H") n = val + dx;
        else if (cmd === "V") n = val + dy;
        else if (cmd !== "h" && cmd !== "v") {
          n = pairIdx % 2 === 0 ? val + dx : val + dy;
          pairIdx += 1;
        }
        const s = Math.abs(n - Math.round(n)) < 0.001 ? String(Math.round(n)) : n.toFixed(2).replace(/\.?0+$/, "");
        out += " " + s;
      }
    }
    return out;
  }

  function applyTvGeometry(geo) {
    if (!geo || typeof geo !== "object") return;
    if (Cam()) Cam().setTvGeometry(geo);
    const clipD = geo.clipPathD || (Cam() && Cam().DEFAULT_TV_GEO.clipPathD);
    const gr = geo.glassRect || (Cam() && Cam().DEFAULT_TV_GEO.glassRect) || { x: 38, y: 273, w: 137, h: 119 };
    if (clipD) {
      if (dom.cutTvPath) dom.cutTvPath.setAttribute("d", translateSvgPath(clipD, -gr.x, -gr.y));
      if (dom.tvGlassTop) dom.tvGlassTop.setAttribute("d", clipD);
      if (dom.tvGlassSide) dom.tvGlassSide.setAttribute("d", clipD);
      if (dom.hlTv) dom.hlTv.setAttribute("d", clipD);
    }
    if (dom.tvPreviewWrap) {
      dom.tvPreviewWrap.style.left = `${gr.x}px`;
      dom.tvPreviewWrap.style.top = `${gr.y}px`;
      dom.tvPreviewWrap.style.width = `${gr.w}px`;
      dom.tvPreviewWrap.style.height = `${gr.h}px`;
    }
    if (dom.tvGlassSvg) {
      dom.tvGlassSvg.setAttribute("viewBox", `${gr.x} ${gr.y} ${gr.w} ${gr.h}`);
      dom.tvGlassSvg.setAttribute("width", String(gr.w));
      dom.tvGlassSvg.setAttribute("height", String(gr.h));
    }
    if (state.view === "tv" && Cam()) Cam().snapToView("tv", state.activePhysIdx);
  }

  async function loadTvGeometry() {
    try {
      const resp = await fetch(TV_GEO_URL, { cache: "no-cache" });
      if (resp.ok) applyTvGeometry(await resp.json());
    } catch (_err) {}
  }

  function renderTvOverviewPreview(idx, blink) {
    const live = getLiveGames();
    if (!live.length) return;
    const i = ((idx % live.length) + live.length) % live.length;
    state.tvPreviewIdx = i;
    const g = live[i];
    const apply = () => {
      if (dom.tvPreviewCh) dom.tvPreviewCh.textContent = `CH ${String(i + 1).padStart(2, "0")}`;
      if (dom.tvPreviewAvatar) dom.tvPreviewAvatar.src = g.dev_portrait;
      if (dom.tvPreviewName) dom.tvPreviewName.textContent = g.creator;
    };
    if (state.tvBlinkTimer) {
      clearTimeout(state.tvBlinkTimer);
      state.tvBlinkTimer = null;
    }
    if (blink && !state.reducedMotion && dom.tvLivePreview) {
      dom.tvLivePreview.classList.add("is-blinking");
      state.tvBlinkTimer = setTimeout(() => {
        state.tvBlinkTimer = null;
        apply();
        dom.tvLivePreview.classList.remove("is-blinking");
      }, 130);
    } else {
      apply();
    }
  }

  function stopTvOverviewCycle() {
    if (state.tvPreviewTimer) {
      clearInterval(state.tvPreviewTimer);
      state.tvPreviewTimer = null;
    }
  }

  function startTvOverviewCycle() {
    stopTvOverviewCycle();
    renderTvOverviewPreview(state.tvPreviewIdx || 0, false);
    if (state.reducedMotion || document.hidden || state.view !== "workshop") return;
    state.tvPreviewTimer = setInterval(() => {
      if (state.view === "workshop" && document.visibilityState === "visible") {
        renderTvOverviewPreview(state.tvPreviewIdx + 1, true);
      }
    }, 5500);
  }

  function ensureTvBgCache(w, h, pal) {
    if (state.tvBgCache && state.tvBgCache.width === w && state.tvBgCache.height === h) {
      return state.tvBgCache;
    }
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return null;

    const grad = ctx.createRadialGradient(w * 0.5, h * 0.38, 8, w * 0.5, h * 0.5, w * 0.72);
    grad.addColorStop(0, pal.tvHi || pal.ink);
    grad.addColorStop(0.62, pal.tvMid || pal.ink);
    grad.addColorStop(1, pal.tvLo || pal.ink);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.globalAlpha = 0.11;
    ctx.strokeStyle = pal.phosphor || pal.cad;
    ctx.lineWidth = 1;
    for (let x = 16; x < w; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 15; y < h; y += 15) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.restore();

    state.tvBgCache = c;
    return c;
  }

  function drawFounderTvCanvas(timeSec, force) {
    if (!dom.tvCanvas) return;
    const minIntervalMs = state.deviceTier === "constrained" ? 100 : 66;
    const nowMs = timeSec * 1000;
    if (!force && nowMs - state.lastTvDrawTs < minIntervalMs) return;
    state.lastTvDrawTs = nowMs;

    const ctx = state.tvCtx || (state.tvCtx = dom.tvCanvas.getContext("2d"));
    if (!ctx) return;
    const pal = state.palette || readTokenPalette();
    const w = dom.tvCanvas.width;
    const h = dom.tvCanvas.height;

    const bg = ensureTvBgCache(w, h, pal);
    if (bg) ctx.drawImage(bg, 0, 0);
    else { ctx.fillStyle = pal.tvMid || pal.ink; ctx.fillRect(0, 0, w, h); }

    const waveY = Math.round(h * 0.66);
    const padX = Math.round(w * 0.09);
    const spanW = w - padX * 2;
    ctx.save();
    ctx.strokeStyle = pal.cad || pal.emerald;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let x = padX; x <= padX + spanW; x += 4) {
      const u = (x - padX) / Math.max(1, spanW);
      const env = Math.sin(u * Math.PI);
      const amp = (7 + 3 * Math.sin(timeSec * 2.7)) * env;
      const y = waveY + Math.sin(u * 13 + timeSec * 4.4) * amp + Math.cos(u * 21 - timeSec * 2.6) * (amp * 0.34);
      if (x === padX) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    const bars = 10;
    const barW = Math.max(6, Math.round(w * 0.05));
    const gap = Math.max(3, Math.round(w * 0.022));
    const totalW = bars * barW + (bars - 1) * gap;
    const startX = Math.round((w - totalW) / 2);
    const baseY = h - 13;
    for (let i = 0; i < bars; i++) {
      const level = state.reducedMotion
        ? 0.36 + 0.38 * Math.abs(Math.sin(i * 0.72 + 0.6))
        : 0.24 + 0.68 * Math.abs(Math.sin(timeSec * (2.5 + (i % 4) * 0.55) + i * 0.65));
      const bh = Math.round(level * 17);
      ctx.fillStyle = i >= 8 ? pal.crimsonHi : i >= 5 ? pal.amber : pal.cad;
      ctx.fillRect(startX + i * (barW + gap), baseY - bh, barW, bh);
    }

    ctx.save();
    ctx.globalAlpha = 0.20;
    ctx.fillStyle = pal.ink;
    const shift = state.reducedMotion ? 0 : Math.floor((timeSec * 12) % 3);
    for (let y = shift; y < h; y += 3) {
      ctx.fillRect(0, y, w, 1);
    }
    ctx.restore();
  }

  // =========================================================================
  // ATOMIC ZERO-SKIP 24-FRAME (6f x 4 CAST) IMAGEBITMAP ANIMATION ENGINE
  // =========================================================================
  function loadAndDecodeImage(src, targetImgEl) {
    return new Promise((resolve) => {
      const img = targetImgEl || new Image();
      img.decoding = "async";
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        resolve(ok ? img : null);
      };
      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().then(() => finish(true)).catch(() => finish(true));
        } else {
          finish(true);
        }
      };
      img.onerror = () => finish(false);
      img.src = src;
      if (img.complete && img.naturalWidth > 0) {
        if (typeof img.decode === "function") {
          img.decode().then(() => finish(true)).catch(() => finish(true));
        } else {
          finish(true);
        }
      }
    });
  }

  function parseSpriteFrames(meta, img, defaultPlacement, scale) {
    const sc = scale || 1;
    const rects = [];
    const names = [];
    const nameToIdx = {};
    if (meta && Array.isArray(meta.frames) && meta.frames.length && typeof meta.frames[0] === "string") {
      const fw = Math.round(Number(meta.frameW || defaultPlacement.w) * sc);
      const fh = Math.round(Number(meta.frameH || defaultPlacement.h) * sc);
      const cols = Number(meta.cols || meta.frames.length);
      meta.frames.forEach((n, i) => {
        names.push(n);
        nameToIdx[n] = i;
        rects.push({ x: (i % cols) * fw, y: Math.floor(i / cols) * fh, w: fw, h: fh });
      });
    } else if (meta && Array.isArray(meta.frames) && meta.frames.length) {
      meta.frames.forEach((f, i) => {
        if (f && Number.isFinite(f.x)) {
          const n = f.name || `frame_${i}`;
          names.push(n);
          nameToIdx[n] = i;
          rects.push({
            x: Math.round(f.x * sc),
            y: Math.round(f.y * sc),
            w: Math.round(f.w * sc),
            h: Math.round(f.h * sc)
          });
        }
      });
    } else if (img && img.naturalWidth && img.naturalHeight) {
      const fw = Math.round(Number((meta && meta.frameW) || defaultPlacement.w) * sc);
      const fh = Math.round(Number((meta && meta.frameH) || defaultPlacement.h) * sc);
      const count = Math.max(1, Math.round(img.naturalWidth / fw));
      for (let i = 0; i < count; i++) {
        const n = `frame_${i}`;
        names.push(n);
        nameToIdx[n] = i;
        rects.push({ x: i * fw, y: 0, w: fw, h: fh });
      }
    }
    return { rects, names, nameToIdx };
  }

  function parseGlowFrames(meta, count, scale) {
    const sc = scale || 1;
    const fw = Math.round(Number((meta && meta.glowFrameW) || 64) * sc);
    const fh = Math.round(Number((meta && meta.glowFrameH) || 84) * sc);
    const cols = Number((meta && meta.glowCols) || count || 1);
    const rects = [];
    for (let i = 0; i < count; i++) {
      rects.push({ x: (i % cols) * fw, y: Math.floor(i / cols) * fh, w: fw, h: fh });
    }
    return {
      rects,
      dest: {
        x: Math.round(Number((meta && meta.glowOffsetX) || 0) * sc),
        y: Math.round(Number((meta && meta.glowOffsetY) || 0) * sc),
        w: fw,
        h: fh
      }
    };
  }

  async function sliceFrameBitmaps(sheetImg, rects) {
    if (typeof window.createImageBitmap !== "function" || !sheetImg || !rects.length) return [];
    try {
      return await Promise.all(
        rects.map((f) => window.createImageBitmap(sheetImg, f.x, f.y, f.w, f.h))
      );
    } catch (_err) {
      return [];
    }
  }

  function closeBitmaps(list) {
    if (!Array.isArray(list)) return;
    for (let i = 0; i < list.length; i++) {
      const bmp = list[i];
      if (bmp && typeof bmp.close === "function") {
        try { bmp.close(); } catch (_err) {}
      }
    }
    list.length = 0;
  }

  function resolveFrameIdx(cs, candidates, fallbackIdx) {
    for (const key of candidates) {
      if (Number.isInteger(cs.nameToIdx[key])) return cs.nameToIdx[key];
    }
    return Math.min(Math.max(0, fallbackIdx || 0), Math.max(0, cs.frames.length - 1));
  }

  function drawCharFrame(name, frameIdx) {
    const cs = state.cast[name];
    const canvas = dom.charCanvases[name];
    if (!cs || !cs.ready || !canvas || !cs.frames.length) return;
    const idx = Math.max(0, Math.min(cs.frames.length - 1, frameIdx));
    const ctx = cs.ctx || (cs.ctx = canvas.getContext("2d"));
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const bmp = cs.bitmaps && cs.bitmaps[idx];
    if (bmp) {
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    } else if (cs.sheetImg) {
      const f = cs.frames[idx];
      ctx.drawImage(cs.sheetImg, f.x, f.y, f.w, f.h, 0, 0, canvas.width, canvas.height);
    }
    if (name === "mastiff") {
      const glowAlpha = Math.max(0, Math.min(1, Number(cs.eyeGlow) || 0));
      if (glowAlpha > 0.005) {
        const dst = cs.glowRect || { x: 0, y: 0, w: canvas.width, h: canvas.height };
        const gBmp = cs.glowBitmaps && cs.glowBitmaps[idx];
        if (gBmp) {
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          ctx.globalAlpha = glowAlpha;
          ctx.drawImage(gBmp, dst.x, dst.y, dst.w, dst.h);
          ctx.restore();
        } else if (cs.glowImg) {
          const gf = (cs.glowFrames && cs.glowFrames[idx]) || cs.frames[idx];
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          ctx.globalAlpha = glowAlpha;
          ctx.drawImage(cs.glowImg, gf.x, gf.y, gf.w, gf.h, dst.x, dst.y, dst.w, dst.h);
          ctx.restore();
        }
      }
      cs.lastRenderedGlow = glowAlpha;
    }
    cs.currentFrame = idx;
  }

  function enqueueCharSequence(name, steps) {
    const cs = state.cast[name];
    if (!cs || !cs.ready || state.reducedMotion) return;
    let cursor = performance.now();
    cs.seqQueue = [];
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      const idx = typeof s.frame === "string"
        ? resolveFrameIdx(cs, [s.frame], s.fallback || 0)
        : s.frame;
      cursor += Math.max(60, s.durMs || 140);
      cs.seqQueue.push({ frameIdx: idx, endAt: cursor });
    }
  }

  function consumeSequenceFrame(cs, now) {
    while (cs.seqQueue.length && now >= cs.seqQueue[0].endAt) {
      cs.seqQueue.shift();
    }
    return cs.seqQueue.length ? cs.seqQueue[0].frameIdx : null;
  }

  function triggerCiPerkSequence(holdMs) {
    const cs = state.cast.ci;
    const now = performance.now();
    if (!cs || !cs.ready) {
      state.pendingCiPerkAt = now;
      return;
    }
    cs.phaseOrigin = Math.min(cs.phaseOrigin, now);
    if (state.reducedMotion) {
      cs.excitedUntil = now + (holdMs || 900);
      return;
    }
    enqueueCharSequence("ci", [
      { frame: "perk_mid", fallback: 5, durMs: 110 },
      { frame: "tv_react_perk", fallback: 3, durMs: holdMs || 620 },
      { frame: "perk_mid", fallback: 5, durMs: 110 },
      { frame: "idle_rest", fallback: 0, durMs: 140 }
    ]);
  }

  function triggerMastiffPetSequence() {
    const cs = state.cast.mastiff;
    const now = performance.now();
    if (!cs || !cs.ready) {
      state.pendingMastiffPetAt = now;
      return;
    }
    cs.phaseOrigin = Math.min(cs.phaseOrigin, now);
    cs.idleGlowStartAt = 0;
    cs.petStartedAt = now;
    cs.petSteamStage = 0;
    if (state.reducedMotion) {
      cs.excitedUntil = now + 900;
      cs.petActiveUntil = now + 900;
      return;
    }
    cs.petActiveUntil = now + 2000;
    // Synchronized 2000ms pet choreography & emissive eye glow curve:
    // 0-150ms anticipation -> 150-310ms bow -> 310-1040ms happy peak -> 1040-1220ms recovery -> 1220-1500ms chuff -> 1500-2000ms settle
    enqueueCharSequence("mastiff", [
      { frame: "head_turn_visitor", fallback: 2, durMs: 150 },
      { frame: "bow_mid", fallback: 5, durMs: 160 },
      { frame: "pet_happy_1", fallback: 4, durMs: 730 },
      { frame: "bow_mid", fallback: 5, durMs: 180 },
      { frame: "steam_chuff", fallback: 3, durMs: 280 },
      { frame: "idle_rest", fallback: 0, durMs: 500 }
    ]);
  }

  function triggerSettleToIdle(who) {
    const cs = state.cast[who];
    if (!cs || !cs.ready || state.reducedMotion) return;
    if (who === "mali") {
      if (Number.isInteger(cs.nameToIdx.turn_01_ack)) {
        // Reversible 380ms head-turn state machine handles visitor_ready -> turn_03_arrive -> turn_02_mid -> turn_01_ack -> idle_rest smoothly
        cs.seqQueue = [];
        return;
      }
      enqueueCharSequence("mali", [
        { frame: "talk_smile", fallback: 4, durMs: 200 },
        { frame: "idle_breathe", fallback: 1, durMs: 220 },
        { frame: "idle_rest", fallback: 0, durMs: 180 }
      ]);
    } else if (who === "nell") {
      enqueueCharSequence("nell", [
        { frame: "talk_smile", fallback: 5, durMs: 200 },
        { frame: "look_visitor", fallback: 3, durMs: 220 },
        { frame: "idle_work", fallback: 0, durMs: 180 }
      ]);
    } else if (who === "ci") {
      enqueueCharSequence("ci", [
        { frame: "perk_mid", fallback: 5, durMs: 120 },
        { frame: "idle_rest", fallback: 0, durMs: 160 }
      ]);
    }
  }

  function stepMastiffEyeGlow(cs, now, stepDt) {
    if (cs.manualGlowLock != null) {
      cs.eyeGlow = Math.max(0, Math.min(1, Number(cs.manualGlowLock) || 0));
      return;
    }
    if (state.reducedMotion) {
      if (now < cs.excitedUntil || now < cs.petActiveUntil) cs.eyeGlow = 0.6;
      else if (cs.hovered) cs.eyeGlow = 0.25;
      else cs.eyeGlow = 0;
      return;
    }
    if (cs.petStartedAt > 0 && now < cs.petActiveUntil) {
      const el = Math.max(0, now - cs.petStartedAt);
      if (el < 150) {
        cs.eyeGlow = 0.35 + (0.72 - 0.35) * (el / 150);
      } else if (el < 310) {
        cs.eyeGlow = 0.72 + (0.86 - 0.72) * ((el - 150) / 160);
      } else if (el < 1040) {
        const u = Math.min(1, (el - 310) / 260);
        cs.eyeGlow = 0.86 + 0.10 * (1 - (1 - u) * (1 - u));
      } else if (el < 1220) {
        cs.eyeGlow = 0.96 + (0.60 - 0.96) * ((el - 1040) / 180);
      } else if (el < 1500) {
        cs.eyeGlow = 0.60 + (0.22 - 0.60) * ((el - 1220) / 280);
      } else {
        cs.eyeGlow = 0.22 * Math.max(0, 1 - (el - 1500) / 500);
      }
      if (cs.petSteamStage === 0 && el >= 340) {
        cs.petSteamStage = 1;
        spawnMastiffSteam(4, true);
      } else if (cs.petSteamStage === 1 && el >= 1220) {
        cs.petSteamStage = 2;
        spawnMastiffSteam(5, true);
      }
      return;
    }
    if (cs.hovered) {
      cs.idleGlowStartAt = 0;
      const ease = Math.min(1, stepDt * 7.5);
      cs.eyeGlow += (0.34 - cs.eyeGlow) * ease;
      if (Math.abs(0.34 - cs.eyeGlow) < 0.004) cs.eyeGlow = 0.34;
      return;
    }
    if (!Number.isFinite(cs.nextIdleGlowAt)) {
      cs.nextIdleGlowAt = now + 12000 + Math.random() * 13000;
    }
    if (state.view === "workshop" && now >= cs.phaseOrigin && now >= cs.nextIdleGlowAt) {
      cs.idleGlowStartAt = now;
      cs.nextIdleGlowAt = now + 12000 + Math.random() * 13000;
    }
    if (cs.idleGlowStartAt > 0) {
      const pulseEl = now - cs.idleGlowStartAt;
      if (pulseEl >= 0 && pulseEl < 2200) {
        cs.eyeGlow = 0.36 * Math.sin((pulseEl / 2200) * Math.PI);
        return;
      }
      cs.idleGlowStartAt = 0;
    }
    const easeOut = Math.min(1, stepDt * 6.5);
    cs.eyeGlow += (0 - cs.eyeGlow) * easeOut;
    if (cs.eyeGlow < 0.004) cs.eyeGlow = 0;
  }

  function stepCharacter(name, now, dt) {
    const cs = state.cast[name];
    const spec = CHAR_SPECS[name];
    if (!cs || !cs.ready || !cs.frames.length) return;
    const stepDt = Number.isFinite(dt) && dt > 0 ? dt : 0.016;

    if (name === "mastiff") {
      stepMastiffEyeGlow(cs, now, stepDt);
    }

    let desired = 0;

    if (Number.isInteger(cs.manualLockFrame)) {
      desired = cs.manualLockFrame;
    } else {
      // Smooth hover-out / hover-in breakdown for CI so hover never snaps straight between F0 and F3
      if (name === "ci" && !state.reducedMotion && !cs.talking) {
        if (cs.hovered && !cs.wasHovered && !state.tvHovered && state.view === "workshop") {
          enqueueCharSequence("ci", [{ frame: "perk_mid", fallback: 5, durMs: 110 }]);
        } else if (!cs.hovered && cs.wasHovered && !state.tvHovered && state.view === "workshop") {
          enqueueCharSequence("ci", [{ frame: "perk_mid", fallback: 5, durMs: 110 }]);
        }
      }
      cs.wasHovered = cs.hovered;

      const seqFrame = consumeSequenceFrame(cs, now);
      if (seqFrame !== null) {
        desired = seqFrame;
      } else if (name === "mali") {
        const hasTurnSheet = Number.isInteger(cs.nameToIdx.turn_01_ack);
        const turnTarget = (cs.hovered || cs.attentive || cs.talking || now < cs.excitedUntil) ? 1 : 0;
        if (cs.manualTurnLock != null) {
          cs.turnPos = Math.max(0, Math.min(1, Number(cs.manualTurnLock) || 0));
        } else if (state.reducedMotion) {
          cs.turnPos = turnTarget;
        } else if (cs.turnPos < turnTarget) {
          cs.turnPos = Math.min(turnTarget, cs.turnPos + stepDt / MALI_TURN_DUR_S);
        } else if (cs.turnPos > turnTarget) {
          cs.turnPos = Math.max(turnTarget, cs.turnPos - stepDt / MALI_TURN_DUR_S);
        }

        const fRest = resolveFrameIdx(cs, ["idle_rest"], 0);
        const fBreath = resolveFrameIdx(cs, ["idle_breathe"], 1);
        const fBlink = resolveFrameIdx(cs, ["idle_blink"], 2);

        if (hasTurnSheet) {
          const fTurn1 = resolveFrameIdx(cs, ["turn_01_ack"], 3);
          const fTurn2 = resolveFrameIdx(cs, ["turn_02_mid"], 4);
          const fTurn3 = resolveFrameIdx(cs, ["turn_03_arrive"], 5);
          const fVisitorReady = resolveFrameIdx(cs, ["visitor_ready"], 6);
          const fTalkOpen = resolveFrameIdx(cs, ["talk_open"], 7);
          const fTalkSmile = resolveFrameIdx(cs, ["talk_smile"], 8);

          if (cs.turnPos <= 0.02) {
            if (state.reducedMotion || now < cs.phaseOrigin) {
              desired = fRest;
            } else {
              if (now >= cs.nextBlinkAt) {
                cs.blinkUntil = now + spec.blinkDurMs;
                cs.nextBlinkAt = now + spec.blinkMinMs + Math.random() * spec.blinkSpanMs;
              }
              if (now < cs.blinkUntil) desired = fBlink;
              else {
                const elapsed = Math.max(0, now - cs.phaseOrigin);
                const phase = (elapsed % spec.breathMs) / spec.breathMs;
                desired = phase > 0.50 && phase < 0.88 ? fBreath : fRest;
              }
            }
          } else if (cs.turnPos <= 0.30) {
            desired = fTurn1;
          } else if (cs.turnPos <= 0.60) {
            desired = fTurn2;
          } else if (cs.turnPos <= 0.88) {
            desired = fTurn3;
          } else if (cs.talking) {
            if (state.reducedMotion) {
              desired = fTalkOpen;
            } else {
              const seq = [fTalkOpen, fTalkSmile, fVisitorReady, fTalkOpen, fTalkSmile];
              if (now >= cs.talkStepAt) {
                cs.talkStepIdx = (cs.talkStepIdx + 1) % seq.length;
                cs.talkStepAt = now + 195 + (cs.talkStepIdx % 3) * 55;
              }
              desired = seq[cs.talkStepIdx];
            }
          } else {
            desired = fVisitorReady;
          }
        } else {
          // Backward-compatible 6-frame fallback before the 9-frame turn sheet lands
          const fTalkOpen = resolveFrameIdx(cs, ["talk_open"], 3);
          const fTalkSmile = resolveFrameIdx(cs, ["talk_smile"], 4);
          const fGlance = resolveFrameIdx(cs, ["idle_glance"], 5);

          if (cs.manualTurnLock != null) {
            desired = cs.turnPos > 0.5 ? fTalkSmile : (cs.turnPos > 0.02 ? fGlance : fRest);
          } else if (state.reducedMotion) {
            desired = cs.talking ? fTalkOpen : (cs.attentive || cs.hovered || now < cs.excitedUntil ? fTalkSmile : fRest);
          } else if (cs.talking) {
            const seq = [fTalkOpen, fTalkSmile, fBreath, fTalkOpen, fTalkSmile];
            if (now >= cs.talkStepAt) {
              cs.talkStepIdx = (cs.talkStepIdx + 1) % seq.length;
              cs.talkStepAt = now + 195 + (cs.talkStepIdx % 3) * 55;
            }
            desired = seq[cs.talkStepIdx];
          } else if (cs.attentive || cs.hovered || now < cs.excitedUntil) {
            desired = fTalkSmile;
          } else if (now < cs.phaseOrigin) {
            desired = fRest;
          } else {
            if (now >= cs.nextBlinkAt) {
              cs.blinkUntil = now + spec.blinkDurMs;
              cs.nextBlinkAt = now + spec.blinkMinMs + Math.random() * spec.blinkSpanMs;
            }
            if (now >= cs.nextAccentAt) {
              cs.accentUntil = now + 1250;
              cs.nextAccentAt = now + 9000 + Math.random() * 4800;
            }
            if (now < cs.blinkUntil) desired = fBlink;
            else if (now < cs.accentUntil) desired = fGlance;
            else {
              const elapsed = Math.max(0, now - cs.phaseOrigin);
              const phase = (elapsed % spec.breathMs) / spec.breathMs;
              desired = phase > 0.50 && phase < 0.88 ? fBreath : fRest;
            }
          }
        }
      } else if (name === "nell") {
        const fWork = resolveFrameIdx(cs, ["idle_work", "idle_rest"], 0);
        const fSolder = resolveFrameIdx(cs, ["solder_active", "work_tinker"], 1);
        const fBlink = resolveFrameIdx(cs, ["idle_blink"], 2);
        const fLook = resolveFrameIdx(cs, ["look_visitor"], 3);
        const fTalkOpen = resolveFrameIdx(cs, ["talk_open"], 4);
        const fTalkSmile = resolveFrameIdx(cs, ["talk_smile"], 5);

        if (state.reducedMotion) {
          desired = cs.talking ? fTalkOpen : (cs.attentive || cs.hovered ? fLook : fWork);
        } else if (cs.talking) {
          const seq = [fTalkOpen, fTalkSmile, fLook, fTalkOpen, fTalkSmile];
          if (now >= cs.talkStepAt) {
            cs.talkStepIdx = (cs.talkStepIdx + 1) % seq.length;
            cs.talkStepAt = now + 205 + (cs.talkStepIdx % 3) * 60;
          }
          desired = seq[cs.talkStepIdx];
        } else if (cs.attentive || cs.hovered) {
          desired = fLook;
        } else if (now < cs.phaseOrigin) {
          desired = fWork;
        } else {
          if (now >= cs.nextBlinkAt) {
            cs.blinkUntil = now + spec.blinkDurMs;
            cs.nextBlinkAt = now + spec.blinkMinMs + Math.random() * spec.blinkSpanMs;
          }
          if (now >= cs.nextAccentAt) {
            cs.accentUntil = now + 1350;
            cs.nextAccentAt = now + 9600 + Math.random() * 5200;
          }
          if (now < cs.blinkUntil) desired = fBlink;
          else if (now < cs.accentUntil) desired = fLook;
          else {
            const elapsed = Math.max(0, now - cs.phaseOrigin);
            const phase = (elapsed % spec.breathMs) / spec.breathMs;
            desired = phase > 0.44 && phase < 0.84 ? fSolder : fWork;
          }
        }
      } else if (name === "ci") {
        const fRest = resolveFrameIdx(cs, ["idle_rest"], 0);
        const fLookCrt = resolveFrameIdx(cs, ["look_crt"], 1);
        const fTilt = resolveFrameIdx(cs, ["look_left_tilt"], 2);
        const fPerk = resolveFrameIdx(cs, ["tv_react_perk", "wave_cheer"], 3);
        const fLookTv = resolveFrameIdx(cs, ["look_down_tv", "peek_curious"], 4);
        const fPerkMid = resolveFrameIdx(cs, ["perk_mid"], 5);

        if (state.reducedMotion) {
          if (cs.talking || now < cs.excitedUntil) desired = fPerk;
          else if (state.tvHovered || state.view === "tv") desired = fLookTv;
          else if (cs.attentive || cs.hovered) desired = fLookCrt;
          else desired = fRest;
        } else if (cs.talking) {
          const seq = [fPerkMid, fPerk, fPerkMid, fTilt, fLookCrt];
          if (now >= cs.talkStepAt) {
            cs.talkStepIdx = (cs.talkStepIdx + 1) % seq.length;
            cs.talkStepAt = now + 220 + (cs.talkStepIdx % 3) * 55;
          }
          desired = seq[cs.talkStepIdx];
        } else if (state.tvHovered || state.view === "tv") {
          desired = fLookTv;
        } else if (cs.attentive) {
          desired = fLookCrt;
        } else if (cs.hovered) {
          desired = fPerk;
        } else if (now < cs.phaseOrigin) {
          desired = fRest;
        } else {
          if (now >= cs.nextAccentAt) {
            cs.accentUntil = now + 1500;
            cs.nextAccentAt = now + 7600 + Math.random() * 4400;
          }
          if (now < cs.accentUntil) {
            desired = fTilt;
          } else {
            const elapsed = Math.max(0, now - cs.phaseOrigin);
            const phase = (elapsed % spec.breathMs) / spec.breathMs;
            desired = phase > 0.56 && phase < 0.90 ? fLookCrt : fRest;
          }
        }
      } else if (name === "mastiff") {
        const fRest = resolveFrameIdx(cs, ["idle_rest"], 0);
        const fPiston = resolveFrameIdx(cs, ["idle_breathe_piston", "idle_pant"], 1);
        const fTurn = resolveFrameIdx(cs, ["head_turn_visitor"], 2);
        const fPet = resolveFrameIdx(cs, ["pet_happy_1", "happy_pet"], 4);

        if (state.reducedMotion) {
          desired = now < cs.excitedUntil ? fPet : (cs.hovered ? fTurn : fRest);
        } else if (cs.hovered) {
          desired = fTurn;
        } else if (now < cs.phaseOrigin) {
          desired = fRest;
        } else {
          if (now >= cs.nextAccentAt) {
            cs.accentUntil = now + 1200;
            cs.nextAccentAt = now + 8200 + Math.random() * 4600;
            if (state.view === "workshop") spawnMastiffSteam(2, false);
          }
          if (now < cs.accentUntil) {
            desired = fTurn;
          } else {
            const elapsed = Math.max(0, now - cs.phaseOrigin);
            const phase = (elapsed % spec.breathMs) / spec.breathMs;
            desired = phase > 0.48 && phase < 0.86 ? fPiston : fRest;
          }
        }
      }
    }

    const mastiffGlowDirty =
      name === "mastiff" &&
      (Math.abs((cs.eyeGlow || 0) - cs.lastRenderedGlow) > 0.008 ||
        ((cs.eyeGlow || 0) <= 0.005 && cs.lastRenderedGlow > 0.005));
    if (desired !== cs.currentFrame || mastiffGlowDirty) {
      drawCharFrame(name, desired);
    }
  }

  function spawnMastiffSteam(count, energetic) {
    if (state.reducedMotion) return;
    const vents = Array.isArray(state.vents) && state.vents.length
      ? state.vents
      : [{ x: 1553.0, y: 247.0 }, { x: 1582.5, y: 257.0 }];
    for (let i = 0; i < count; i++) {
      const v = vents[i % vents.length];
      state.steamPuffs.push({
        x: v.x + (Math.random() - 0.5) * 10,
        y: v.y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * (energetic ? 28 : 11),
        vy: -(energetic ? 46 + Math.random() * 30 : 22 + Math.random() * 14),
        r: energetic ? 7 + Math.random() * 6 : 5 + Math.random() * 4,
        age: 0,
        life: energetic ? 1.15 + Math.random() * 0.45 : 1.35 + Math.random() * 0.4
      });
    }
  }

  function stepAndDrawSteam(now) {
    if (!dom.steamCanvas) return;
    const minIntervalMs = state.deviceTier === "constrained" ? 100 : 33;
    if (now - state.lastSteamDrawTs < minIntervalMs) return;
    const dt = Number.isFinite(state.lastSteamDrawTs) && state.lastSteamDrawTs > 0
      ? Math.min(0.1, Math.max(0.001, (now - state.lastSteamDrawTs) / 1000))
      : 0.033;
    state.lastSteamDrawTs = now;

    if (!state.reducedMotion && state.view === "workshop" && now - state.lastAmbientSteamAt > 3100) {
      state.lastAmbientSteamAt = now;
      spawnMastiffSteam(2, false);
    }

    if (!state.steamPuffs.length && !state.steamCanvasHasPixels) return;
    const ctx = state.steamCtx || (state.steamCtx = dom.steamCanvas.getContext("2d"));
    if (!ctx) return;

    ctx.clearRect(0, 0, dom.steamCanvas.width, dom.steamCanvas.height);
    if (!state.steamPuffs.length) {
      state.steamCanvasHasPixels = false;
      return;
    }

    const pal = state.palette || readTokenPalette();
    let drewAny = false;
    for (let i = state.steamPuffs.length - 1; i >= 0; i--) {
      const p = state.steamPuffs[i];
      p.age += dt;
      if (p.age >= p.life) {
        state.steamPuffs.splice(i, 1);
        continue;
      }
      const u = p.age / p.life;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      const lx = p.x - STEAM_ORIGIN_X;
      const ly = p.y - STEAM_ORIGIN_Y;
      const radius = p.r * (1 + u * 1.45);
      const alpha = (1 - u) * (1 - u) * 0.85;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pal.paper || pal.surface;
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(lx, ly, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      drewAny = true;
    }
    state.steamCanvasHasPixels = drewAny;
  }

  function stopMasterLoop() {
    if (state.masterRafId) {
      cancelAnimationFrame(state.masterRafId);
      state.masterRafId = 0;
    }
    state.masterLoopActive = false;
    state.lastFrameTs = 0;
  }

  function startMasterLoop() {
    if (document.hidden || state.view === "crt") {
      stopMasterLoop();
      return;
    }
    if (state.masterRafId) return;
    state.masterLoopActive = true;
    state.lastFrameTs = 0;
    state.masterRafId = requestAnimationFrame(masterLoop);
  }

  // Demand-driven master loop: completely halted when tab is hidden or zoomed into a CRT!
  function masterLoop(now) {
    state.masterRafId = 0;
    if (document.hidden || state.view === "crt") {
      state.masterLoopActive = false;
      state.lastFrameTs = 0;
      return;
    }

    const dt = state.lastFrameTs ? Math.min(0.05, Math.max(0.001, (now - state.lastFrameTs) / 1000)) : 0.016;
    state.lastFrameTs = now;

    const camAnimating = Boolean(Cam() && typeof Cam().isAnimating === "function" && Cam().isAnimating());

    if (state.view === "tv") {
      stepCharacter("ci", now, dt);
    } else {
      stepCharacter("mali", now, dt);
      stepCharacter("nell", now, dt);
      stepCharacter("ci", now, dt);
      stepCharacter("mastiff", now, dt);
      if (!camAnimating) {
        stepAndDrawSteam(now);
        drawFounderTvCanvas(now / 1000, false);
      }
    }

    state.masterRafId = requestAnimationFrame(masterLoop);
  }

  async function loadAllCharactersAndVents() {
    const names = ["mali", "nell", "ci", "mastiff"];
    const useHalf = state.deviceTier !== "full";
    const useBitmaps = state.spriteRenderMode === "bitmap";

    const charRes = await Promise.all(
      names.map(async (name) => {
        const spec = CHAR_SPECS[name];
        const meta = await fetch(spec.animUrl, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        if (!meta) {
          return { name, meta: null, sheetImg: null, parsed: null, bitmaps: [], glowImg: null, glowBitmaps: [], glowParsed: null, scale: 1 };
        }
        const scale = useHalf && meta.halfSheet ? 0.5 : 1;
        const targetSheetUrl = (useHalf && meta.halfSheet) || meta.sheet || spec.sheetUrl;
        const targetGlowUrl = meta.glowSheet ? ((useHalf && meta.halfGlowSheet) || meta.glowSheet) : null;
        const [sheetImg, glowImg] = await Promise.all([
          loadAndDecodeImage(targetSheetUrl),
          targetGlowUrl ? loadAndDecodeImage(targetGlowUrl) : Promise.resolve(null)
        ]);
        if (!sheetImg || !sheetImg.naturalWidth) {
          return { name, meta: null, sheetImg: null, parsed: null, bitmaps: [], glowImg: null, glowBitmaps: [], glowParsed: null, scale };
        }
        const parsed = parseSpriteFrames(meta, sheetImg, spec.defaultPlacement, scale);
        const validGlowImg = glowImg && glowImg.naturalWidth ? glowImg : null;
        const glowParsed = validGlowImg ? parseGlowFrames(meta, parsed.rects.length, scale) : null;
        let bitmaps = [];
        let glowBitmaps = [];
        let keptSheetImg = sheetImg;
        let keptGlowImg = validGlowImg;
        if (useBitmaps) {
          bitmaps = await sliceFrameBitmaps(sheetImg, parsed.rects);
          if (bitmaps.length === parsed.rects.length) {
            try { sheetImg.src = ""; } catch (_err) {}
            keptSheetImg = null;
          }
          if (validGlowImg && glowParsed) {
            glowBitmaps = await sliceFrameBitmaps(validGlowImg, glowParsed.rects);
            if (glowBitmaps.length === glowParsed.rects.length) {
              try { validGlowImg.src = ""; } catch (_err) {}
              keptGlowImg = null;
            }
          }
        }
        return { name, meta, sheetImg: keptSheetImg, parsed, bitmaps, glowImg: keptGlowImg, glowBitmaps, glowParsed, scale };
      })
    );

    const loadedMap = {};
    charRes.forEach((entry) => {
      if (entry.meta && entry.parsed && entry.parsed.rects.length && (entry.sheetImg || entry.bitmaps.length)) {
        loadedMap[entry.name] = entry;
      }
    });

    const all4Ready = names.every((n) => Boolean(loadedMap[n]));
    if (!all4Ready) return;

    names.forEach((name) => {
      const spec = CHAR_SPECS[name];
      const cs = state.cast[name];
      const { meta, sheetImg, parsed, bitmaps, glowImg, glowBitmaps, glowParsed, scale } = loadedMap[name];
      const layer = dom.charLayers[name];
      const canvas = dom.charCanvases[name];
      if (!layer || !canvas) return;

      const pl = meta.placement || {
        x: Number.isFinite(meta.originX) ? meta.originX : spec.defaultPlacement.x,
        y: Number.isFinite(meta.originY) ? meta.originY : spec.defaultPlacement.y,
        w: Number.isFinite(meta.frameW) ? meta.frameW : spec.defaultPlacement.w,
        h: Number.isFinite(meta.frameH) ? meta.frameH : spec.defaultPlacement.h
      };

      closeBitmaps(cs.bitmaps);
      if (name === "mastiff") closeBitmaps(cs.glowBitmaps);

      cs.meta = meta;
      cs.scale = scale;
      cs.sheetImg = sheetImg;
      cs.bitmaps = bitmaps;
      if (name === "mastiff") {
        cs.glowImg = glowImg || null;
        cs.glowBitmaps = glowBitmaps || [];
        cs.glowFrames = glowParsed ? glowParsed.rects : [];
        cs.glowRect = glowParsed ? glowParsed.dest : { x: 0, y: 0, w: Math.round(pl.w * scale), h: Math.round(pl.h * scale) };
      }
      cs.frames = parsed.rects;
      cs.frameNames = parsed.names;
      cs.nameToIdx = parsed.nameToIdx;
      cs.placement = { x: pl.x, y: pl.y, w: pl.w, h: pl.h };
      cs.ready = true;

      if (name === "mastiff" && Array.isArray(meta.vents) && meta.vents.length) {
        const parsedVents = meta.vents
          .map((v) => {
            if (v && v.world && Number.isFinite(Number(v.world.x)) && Number.isFinite(Number(v.world.y))) {
              return { x: Number(v.world.x), y: Number(v.world.y) };
            }
            if (v && Number.isFinite(Number(v.x)) && Number.isFinite(Number(v.y))) {
              return { x: pl.x + Number(v.x), y: pl.y + Number(v.y) };
            }
            return null;
          })
          .filter(Boolean);
        if (parsedVents.length) state.vents = parsedVents;
      }

      layer.style.left = `${pl.x}px`;
      layer.style.top = `${pl.y}px`;
      layer.style.width = `${pl.w}px`;
      layer.style.height = `${pl.h}px`;
      const cw = Math.max(1, Math.round(pl.w * scale));
      const ch = Math.max(1, Math.round(pl.h * scale));
      if (canvas.width !== cw) canvas.width = cw;
      if (canvas.height !== ch) canvas.height = ch;
      cs.ctx = canvas.getContext("2d");
      drawCharFrame(name, 0);
    });

    // ATOMIC SINGLE-rAF REVEAL: drop CSS Frame-0 fallback and stamp staggered animation clocks!
    requestAnimationFrame((revealNow) => {
      state.bgPlate = "all4";
      names.forEach((name) => {
        const spec = CHAR_SPECS[name];
        const cs = state.cast[name];
        cs.phaseOrigin = revealNow + spec.staggerMs;
        cs.nextBlinkAt = revealNow + spec.staggerMs + 2400 + Math.random() * 2200;
        cs.nextAccentAt = revealNow + spec.staggerMs + 4800 + Math.random() * 3400;
        if (name === "mastiff") {
          cs.nextIdleGlowAt = revealNow + 12000 + Math.random() * 13000;
        }
        if (dom.charLayers[name]) {
          dom.charLayers[name].hidden = false;
          dom.charLayers[name].classList.add("is-canvas-ready");
        }
      });
      if (state.view === "character" && state.charWho && state.cast[state.charWho]) {
        const activeCs = state.cast[state.charWho];
        activeCs.phaseOrigin = revealNow;
        activeCs.talking = state.typingActive;
        activeCs.attentive = !state.typingActive;
        stepCharacter(state.charWho, revealNow, 0.016);
      }
      if (state.pendingMastiffPetAt && revealNow - state.pendingMastiffPetAt < 1600) {
        state.pendingMastiffPetAt = 0;
        triggerMastiffPetSequence();
      }
      if (state.pendingCiPerkAt && revealNow - state.pendingCiPerkAt < 1600) {
        state.pendingCiPerkAt = 0;
        triggerCiPerkSequence(650);
      }
    });
  }

  // =========================================================================
  // ADAPTIVE CABINET AMBIENT VIDEOS + SINGLE REUSABLE FOCUSED HD VIDEO
  // =========================================================================
  function getLiveVideoByPhysIdx(physIdx) {
    const el = dom.screens[physIdx];
    if (!el || !el.classList.contains("is-live")) return null;
    return el.querySelector(".v2-video");
  }

  function getCabinetLiveVideos() {
    const vids = [];
    for (let idx = 0; idx < dom.screens.length; idx++) {
      const v = getLiveVideoByPhysIdx(idx);
      if (v && !vids.includes(v)) vids.push(v);
    }
    return vids;
  }

  function releaseVideoElement(videoEl) {
    if (!videoEl) return;
    try { videoEl.pause(); } catch (_err) {}
    videoEl.classList.remove("is-ready");
    if (videoEl.hasAttribute("src")) {
      videoEl.removeAttribute("src");
      try { videoEl.load(); } catch (_err) {}
    }
  }

  function wakeVideo(videoEl) {
    if (!videoEl || state.reducedMotion || document.hidden) return;
    const src = videoEl.dataset.src;
    if (!src) return;
    if (videoEl.getAttribute("src") !== src) {
      videoEl.classList.remove("is-ready");
      if (!videoEl.__v2Bound) {
        videoEl.__v2Bound = true;
        videoEl.addEventListener("loadeddata", () => {
          if (videoEl.readyState >= 2) videoEl.classList.add("is-ready");
        });
        videoEl.addEventListener("error", () => {
          videoEl.classList.remove("is-ready");
        });
      }
      videoEl.preload = "auto";
      videoEl.src = src;
      videoEl.load();
    } else if (videoEl.readyState >= 2) {
      videoEl.classList.add("is-ready");
    }
    const p = videoEl.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  }

  function stopMobileAmbientCycle() {
    if (state.mobileVideoTimer) {
      clearInterval(state.mobileVideoTimer);
      state.mobileVideoTimer = null;
    }
  }

  function startAmbientCabinetVideos() {
    stopMobileAmbientCycle();
    if (state.reducedMotion || document.hidden) {
      pauseOffscreenCabinetVideos(null);
      return;
    }
    const vids = getCabinetLiveVideos();
    if (!vids.length) return;

    if (state.deviceTier === "constrained") {
      // Constrained devices stay on crisp 560x315 posters at overview; single video plays on CRT focus!
      pauseOffscreenCabinetVideos(null);
      return;
    }

    if (state.deviceTier === "mobile") {
      // Mobile tier caps overview to <= 1 active hardware decoder, rotating gently across live CRTs
      const activateSlot = (k) => {
        const list = getCabinetLiveVideos();
        if (!list.length) return;
        const target = list[k % list.length];
        list.forEach((v) => {
          if (v === target) wakeVideo(v);
          else releaseVideoElement(v);
        });
      };
      activateSlot(state.mobileVideoIdx);
      if (vids.length > 1) {
        state.mobileVideoTimer = setInterval(() => {
          if (state.view === "workshop" && !document.hidden) {
            state.mobileVideoIdx = (state.mobileVideoIdx + 1) % Math.max(1, getCabinetLiveVideos().length);
            activateSlot(state.mobileVideoIdx);
          }
        }, 5200);
      }
      return;
    }

    // Full desktop tier: all occupied CRTs (3 now, scales cleanly to 5) play simultaneously!
    vids.forEach((v) => wakeVideo(v));
  }

  function resumeTargetCabinetVideo(physIdx) {
    if (state.reducedMotion || document.hidden) return;
    const v = getLiveVideoByPhysIdx(physIdx);
    if (v) wakeVideo(v);
  }

  function pauseOffscreenCabinetVideos(keepPhysIdx) {
    for (let idx = 0; idx < dom.screens.length; idx++) {
      if (keepPhysIdx != null && idx === keepPhysIdx) continue;
      const v = getLiveVideoByPhysIdx(idx);
      if (v) {
        try { v.pause(); } catch (_err) {}
      }
    }
  }

  function unloadFocusedHudVideo() {
    if (state.hudVideoTimer) {
      clearTimeout(state.hudVideoTimer);
      state.hudVideoTimer = null;
    }
    if (state.hudVideoSeekTimer) {
      clearTimeout(state.hudVideoSeekTimer);
      state.hudVideoSeekTimer = null;
    }
    state.hudVideoReq = null;
    state.hudVideoToken += 1;
    releaseVideoElement(dom.hudVideo);
  }

  function revealFocusedHudVideo(hv, req) {
    if (state.hudVideoSeekTimer) {
      clearTimeout(state.hudVideoSeekTimer);
      state.hudVideoSeekTimer = null;
    }
    if (!hv || !req || req.token !== state.hudVideoToken || state.view !== "crt" || state.activeGameId !== req.gameId) return;
    req.awaitingSeek = false;
    hv.classList.add("is-ready");
    const p = hv.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
    // Enforce single-decoder budget on mobile/portrait; pause underlying ambient videos on desktop
    if (state.deviceTier === "mobile" || isPortraitLayout()) {
      getCabinetLiveVideos().forEach((v) => releaseVideoElement(v));
    } else {
      pauseOffscreenCabinetVideos(null);
    }
  }

  function ensureHudVideoListeners(hv) {
    if (!hv || hv.__v2HudBound) return;
    hv.__v2HudBound = true;
    hv.addEventListener("loadeddata", () => {
      const req = state.hudVideoReq;
      if (!req || req.token !== state.hudVideoToken || state.view !== "crt" || state.activeGameId !== req.gameId) return;
      const amb = getLiveVideoByPhysIdx(req.physIdx);
      let sourceTime = null;
      if (amb && amb.readyState >= 2 && Number.isFinite(amb.currentTime) && amb.currentTime > 0) {
        sourceTime = amb.currentTime;
      } else if (Number.isFinite(req.resumeTime) && req.resumeTime > 0) {
        sourceTime = req.resumeTime;
      }
      if (sourceTime != null && Number.isFinite(hv.duration) && hv.duration > 0) {
        const targetT = sourceTime % hv.duration;
        if (Math.abs((hv.currentTime || 0) - targetT) > 0.12) {
          req.awaitingSeek = true;
          try { hv.currentTime = targetT; } catch (_err) { req.awaitingSeek = false; }
          if (req.awaitingSeek) {
            if (state.hudVideoSeekTimer) clearTimeout(state.hudVideoSeekTimer);
            state.hudVideoSeekTimer = setTimeout(() => revealFocusedHudVideo(hv, req), 120);
            return;
          }
        }
      }
      revealFocusedHudVideo(hv, req);
    });
    hv.addEventListener("seeked", () => {
      const req = state.hudVideoReq;
      if (!req || !req.awaitingSeek || req.token !== state.hudVideoToken || state.view !== "crt" || state.activeGameId !== req.gameId) return;
      revealFocusedHudVideo(hv, req);
    });
    hv.addEventListener("error", () => {
      if (state.hudVideoSeekTimer) {
        clearTimeout(state.hudVideoSeekTimer);
        state.hudVideoSeekTimer = null;
      }
      const req = state.hudVideoReq;
      if (!req || req.token !== state.hudVideoToken) return;
      req.awaitingSeek = false;
      hv.classList.remove("is-ready");
    });
  }

  function resolveFocusedPosterSrc(game) {
    if (!game) return "";
    if (state.deviceTier !== "constrained" && game.focused_poster) return game.focused_poster;
    return game.preview_poster || "";
  }

  function resolveFocusedVideoSrc(game) {
    if (!game) return "";
    if (state.deviceTier === "full") {
      return game.focused_video || game.mobile_focused_video || game.preview_video || "";
    }
    if (state.deviceTier === "mobile") {
      return game.mobile_focused_video || game.focused_video || game.preview_video || "";
    }
    return game.preview_video || "";
  }

  function loadFocusedHudVideo(physIdx, game, resumeTime) {
    if (!dom.hudMedia || !game) return;
    const cam = Cam();
    const geom = (cam && cam.PANE_GEOM && cam.PANE_GEOM[physIdx]) || FALLBACK_PANE_GEOM[physIdx];
    const focusPos = game.cabinet_focus || (geom && geom.focus) || "50% 50%";
    if (dom.hudPoster) {
      dom.hudPoster.src = resolveFocusedPosterSrc(game);
      dom.hudPoster.style.objectPosition = focusPos;
    }
    const hv = dom.hudVideo;
    if (!hv || state.reducedMotion || document.hidden) {
      unloadFocusedHudVideo();
      return;
    }
    const targetSrc = resolveFocusedVideoSrc(game);
    if (!targetSrc) {
      unloadFocusedHudVideo();
      return;
    }
    ensureHudVideoListeners(hv);
    if (state.hudVideoTimer) {
      clearTimeout(state.hudVideoTimer);
      state.hudVideoTimer = null;
    }
    if (state.hudVideoSeekTimer) {
      clearTimeout(state.hudVideoSeekTimer);
      state.hudVideoSeekTimer = null;
    }

    hv.style.objectPosition = focusPos;

    const token = ++state.hudVideoToken;
    const req = {
      token,
      physIdx,
      gameId: game.game_id,
      targetSrc,
      resumeTime: Number.isFinite(resumeTime) && resumeTime > 0 ? resumeTime : null,
      awaitingSeek: false
    };
    state.hudVideoReq = req;
    hv.classList.remove("is-ready");

    const activate = () => {
      state.hudVideoTimer = null;
      const cur = state.hudVideoReq;
      if (!cur || cur.token !== state.hudVideoToken || state.view !== "crt" || state.activeGameId !== cur.gameId || document.hidden) return;
      if (isPortraitLayout()) {
        getCabinetLiveVideos().forEach((v) => releaseVideoElement(v));
      }
      if (hv.getAttribute("src") === targetSrc && hv.readyState >= 2) {
        revealFocusedHudVideo(hv, cur);
        return;
      }
      hv.preload = "auto";
      hv.src = targetSrc;
      hv.load();
      const p = hv.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    };

    const delay = isPortraitLayout() ? 0 : 280;
    if (delay === 0) activate();
    else state.hudVideoTimer = setTimeout(activate, delay);
  }

  function isLivePhysIdx(idx) {
    return Boolean(idx >= 0 && dom.screens[idx] && dom.screens[idx].classList.contains("is-live"));
  }

  function resolveActiveCaptionPhysIdx(spinPhysIdx) {
    if (state.view !== "workshop" || isCoarseTouchOnly()) return -1;
    if (spinPhysIdx != null && isLivePhysIdx(spinPhysIdx)) return spinPhysIdx;
    if (isLivePhysIdx(state.hoveredPhysIdx)) return state.hoveredPhysIdx;
    if (isLivePhysIdx(state.focusedPhysIdx)) return state.focusedPhysIdx;
    const live = getLiveGames();
    if (state.highlightLiveIdx >= 0 && live[state.highlightLiveIdx]) {
      const p = physIndexOf(live[state.highlightLiveIdx]);
      if (isLivePhysIdx(p)) return p;
    }
    return -1;
  }

  function syncHighlightUi(spinPhysIdx) {
    const captionPhysIdx = resolveActiveCaptionPhysIdx(spinPhysIdx);

    dom.screens.forEach((screenEl, idx) => {
      if (!screenEl) return;
      const show = idx === captionPhysIdx;
      screenEl.classList.toggle("is-caption-visible", show);
      screenEl.classList.remove("is-hovered", "is-active");
      const hl = dom.hlPaths[idx];
      if (hl) {
        hl.classList.toggle("is-active", show && spinPhysIdx == null);
        hl.classList.toggle("is-spin", show && spinPhysIdx != null);
      }
    });
  }

  const FALLBACK_PANE_GEOM = [
    { x: 278, y: 171, w: 538, h: 266, focus: "48% 50%" },
    { x: 861, y: 171, w: 535, h: 266, focus: "50% 50%" },
    { x: 244, y: 478, w: 374, h: 281, focus: "55% 50%" },
    { x: 650, y: 478, w: 373, h: 281, focus: "50% 50%" },
    { x: 1055, y: 478, w: 373, h: 281, focus: "50% 50%" }
  ];

  // Fix #1: Reusable live-slot renderer — activating ANY slot 0..4 via issue-01.json builds/updates .v2-pane before .v2-glass!
  function renderCabinetSlot(idx, game, geom) {
    const screenEl = dom.screens[idx];
    const hitBtn = dom.hitCrt[idx];
    if (!screenEl) return;
    const g = geom || FALLBACK_PANE_GEOM[idx];
    const glassEl = screenEl.querySelector(".v2-glass");

    screenEl.style.left = `${g.x}px`;
    screenEl.style.top = `${g.y}px`;
    screenEl.style.width = `${g.w}px`;
    screenEl.style.height = `${g.h}px`;

    if (isLiveGame(game)) {
      const focusPos = game.cabinet_focus || g.focus || "50% 50%";
      screenEl.classList.add("is-live");
      screenEl.classList.remove("is-reserved");
      screenEl.removeAttribute("aria-disabled");
      screenEl.removeAttribute("aria-label");
      screenEl.dataset.gameId = game.game_id;

      const oldStandby = screenEl.querySelector(".v2-standby");
      if (oldStandby) oldStandby.remove();

      let pane = screenEl.querySelector(".v2-pane");
      if (!pane) {
        pane = document.createElement("div");
        pane.className = "v2-pane";
        pane.innerHTML =
          '<img class="v2-poster" width="560" height="315" decoding="async">' +
          '<video class="v2-video" muted loop playsinline preload="none" aria-hidden="true"></video>';
        if (glassEl) screenEl.insertBefore(pane, glassEl);
        else screenEl.appendChild(pane);
      }
      const stalePaneCaption = pane.querySelector(".v2-crt-caption");
      if (stalePaneCaption) stalePaneCaption.remove();

      // Mount .v2-crt-caption strictly ABOVE .v2-glass inside #v2-screen-{idx} (clipped by #cut{idx})
      let caption = Array.from(screenEl.children).find((el) => el.classList && el.classList.contains("v2-crt-caption"));
      if (!caption) {
        caption = document.createElement("div");
        caption.className = "v2-crt-caption";
        caption.setAttribute("aria-hidden", "true");
        caption.innerHTML = '<span class="v2-crt-title"></span><span class="v2-crt-creator"></span>';
        screenEl.appendChild(caption);
      } else if (glassEl && caption.compareDocumentPosition(glassEl) & Node.DOCUMENT_POSITION_FOLLOWING) {
        screenEl.appendChild(caption);
      }

      const poster = pane.querySelector(".v2-poster");
      const video = pane.querySelector(".v2-video");
      const titleEl = caption.querySelector(".v2-crt-title");
      const creatorEl = caption.querySelector(".v2-crt-creator");

      if (poster) {
        poster.src = game.preview_poster;
        poster.alt = `${game.title} gameplay`;
        poster.style.objectPosition = focusPos;
      }
      if (video) {
        video.dataset.src = game.preview_video;
        video.dataset.focusedSrc = game.focused_video || game.preview_video;
        video.style.objectPosition = focusPos;
      }
      if (titleEl) titleEl.textContent = game.title;
      if (creatorEl) creatorEl.textContent = game.creator;

      if (hitBtn) {
        hitBtn.disabled = false;
        hitBtn.removeAttribute("aria-disabled");
        hitBtn.removeAttribute("tabindex");
        hitBtn.dataset.openGame = game.game_id;
        hitBtn.setAttribute("aria-label", `Zoom into ${game.title} by ${game.creator}`);
        const sr = hitBtn.querySelector(".v2-sr");
        if (sr) sr.textContent = game.title;
      }
    } else {
      const slotStr = String(idx + 1).padStart(2, "0");
      const labelStr = (game && game.label) || "Coming soon";
      screenEl.classList.remove("is-live", "is-hovered", "is-active", "is-caption-visible");
      screenEl.classList.add("is-reserved");
      screenEl.setAttribute("aria-disabled", "true");
      screenEl.setAttribute("aria-label", `Slot ${slotStr} ${labelStr.toLowerCase()}`);
      delete screenEl.dataset.gameId;

      const oldPane = screenEl.querySelector(".v2-pane");
      if (oldPane) oldPane.remove();
      const oldCaption = screenEl.querySelector(".v2-crt-caption");
      if (oldCaption) oldCaption.remove();

      let standby = screenEl.querySelector(".v2-standby");
      if (!standby) {
        standby = document.createElement("div");
        standby.className = "v2-standby";
        standby.innerHTML =
          '<span class="v2-standby-slot" aria-hidden="true"></span>' +
          '<span class="v2-standby-label"></span>';
        if (glassEl) screenEl.insertBefore(standby, glassEl);
        else screenEl.appendChild(standby);
      }
      const sSlot = standby.querySelector(".v2-standby-slot");
      const sLab = standby.querySelector(".v2-standby-label");
      if (sSlot) sSlot.textContent = `Slot ${slotStr}`;
      if (sLab) sLab.textContent = labelStr;

      if (hitBtn) {
        hitBtn.disabled = true;
        hitBtn.setAttribute("aria-disabled", "true");
        hitBtn.setAttribute("tabindex", "-1");
        delete hitBtn.dataset.openGame;
        hitBtn.setAttribute("aria-label", `Slot ${slotStr} ${labelStr.toLowerCase()}`);
        const sr = hitBtn.querySelector(".v2-sr");
        if (sr) sr.textContent = `Slot ${slotStr} ${labelStr.toLowerCase()}`;
      }
    }
  }

  function hydrateCabinetFromEdition() {
    if (!state.edition || !Array.isArray(state.edition.games)) return;
    const cam = Cam();
    const byPhys = [null, null, null, null, null];
    state.edition.games.forEach((g, idx) => {
      const p = Number.isInteger(g.cabinet_position) && g.cabinet_position >= 1 && g.cabinet_position <= 5
        ? g.cabinet_position - 1
        : idx;
      if (p >= 0 && p < 5) byPhys[p] = g;
    });

    for (let idx = 0; idx < 5; idx++) {
      const geom = (cam && cam.PANE_GEOM && cam.PANE_GEOM[idx]) || FALLBACK_PANE_GEOM[idx];
      renderCabinetSlot(idx, byPhys[idx], geom);
    }

    const live = getLiveGames();
    if (dom.mobileSub && !dom.mobileSub.hasAttribute("data-keep-label")) {
      dom.mobileSub.textContent = live.length === 1 ? "1 playable game" : `${live.length} playable games`;
    }
    if (dom.mobileReserved && !dom.mobileReserved.hasAttribute("data-keep-label")) {
      const reservedSlots = [];
      for (let i = 0; i < 5; i++) {
        if (!isLiveGame(byPhys[i])) reservedSlots.push(String(i + 1).padStart(2, "0"));
      }
      if (!reservedSlots.length) {
        dom.mobileReserved.hidden = true;
      } else {
        dom.mobileReserved.hidden = false;
        dom.mobileReserved.textContent =
          reservedSlots.length === 1
            ? `Slot ${reservedSlots[0]} · Coming soon`
            : reservedSlots.length === 2
              ? `Slots ${reservedSlots[0]} & ${reservedSlots[1]} · Coming soon`
              : `Slots ${reservedSlots[0]}–${reservedSlots[reservedSlots.length - 1]} · Coming soon`;
      }
    }
    if (dom.mobileCards) {
      dom.mobileCards.innerHTML = live
        .map((g) => `
          <button type="button" class="v2-mcard" data-slot-index="${physIndexOf(g)}" data-open-game="${escapeHtml(g.game_id)}" aria-label="Open ${escapeHtml(g.title)} by ${escapeHtml(g.creator)}">
            <img class="v2-mcard-thumb" src="${escapeHtml(g.preview_poster)}" alt="" width="112" height="63" loading="lazy" decoding="async">
            <span class="v2-mcard-body">
              <span class="v2-mcard-kicker"><span class="v2-mcard-lamp" aria-hidden="true"></span><span>CRT ${escapeHtml(g.slot)} · ${escapeHtml(g.creator)} · ${escapeHtml(g.platform)}</span></span>
              <span class="v2-mcard-title">${escapeHtml(g.title)}</span>
              <span class="v2-mcard-verdict">${escapeHtml(g.editorial_verdict)}</span>
            </span>
          </button>`)
        .join("");
    }
    syncCoinLamps(-1);
  }

  // =========================================================================
  // CREDITS, CONTACTS & URL STATE
  // =========================================================================
  function formatCredit(game) {
    const parts = [game.creator, game.platform];
    if (game.engine_verified === true && game.engine) parts.push(game.engine);
    return parts.filter(Boolean).join(" · ");
  }

  function formatTech(game) {
    const parts = [game.platform];
    if (game.engine_verified === true && game.engine) parts.push(game.engine);
    return parts.filter(Boolean).join(" · ");
  }

  function populateContacts(prefix, game) {
    const row = prefix === "tv" ? dom.tvContactRow : dom.hudContactRow;
    const pill = prefix === "tv" ? dom.tvDiscordPill : dom.hudDiscordPill;
    const handle = prefix === "tv" ? dom.tvDiscordHandle : dom.hudDiscordHandle;
    const copyBtn = prefix === "tv" ? dom.tvDiscordCopy : dom.hudDiscordCopy;
    const invite = prefix === "tv" ? dom.tvDiscordInvite : dom.hudDiscordInvite;
    const social = prefix === "tv" ? dom.tvSocialLink : dom.hudSocialLink;

    let hasAny = false;
    if (game.discord_handle) {
      handle.textContent = game.discord_handle;
      copyBtn.dataset.copyValue = game.discord_copy || game.discord_handle.replace(/^@/, "");
      pill.hidden = false;
      copyBtn.hidden = false;
      hasAny = true;
    } else {
      pill.hidden = true;
      copyBtn.hidden = true;
    }

    if (game.discord_invite_url) {
      invite.href = game.discord_invite_url;
      invite.textContent = game.discord_invite_label || "Discord";
      invite.hidden = false;
      hasAny = true;
    } else {
      invite.href = "#";
      invite.textContent = "";
      invite.hidden = true;
    }

    if (social) {
      if (game.social_url) {
        social.href = game.social_url;
        social.textContent = game.social_label || "Profile";
        social.hidden = false;
        hasAny = true;
      } else {
        social.href = "#";
        social.textContent = "";
        social.hidden = true;
      }
    }

    row.hidden = !hasAny;
  }

  function syncDesktopOnlySubactions(game) {
    const showHint = Boolean(game && game.desktop_only === true && (isPortraitLayout() || isCoarseTouchOnly()));
    if (dom.hudSubactions && dom.hudDesktopBadge && dom.hudCopyUrl) {
      dom.hudDesktopBadge.hidden = !showHint;
      dom.hudCopyUrl.hidden = !showHint;
      dom.hudCopyUrl.dataset.copyUrl = (game && game.url) || "";
      dom.hudSubactions.hidden = !showHint;
    }
    if (dom.tvSubactions && dom.tvDesktopBadge && dom.tvCopyUrl) {
      dom.tvDesktopBadge.hidden = !showHint;
      dom.tvCopyUrl.hidden = !showHint;
      dom.tvCopyUrl.dataset.copyUrl = (game && game.url) || "";
      dom.tvSubactions.hidden = !showHint;
    }
  }

  function syncUrlHash(hashStr, push) {
    try {
      const url = new URL(window.location.href);
      const next = new URL(url.pathname, url.origin);
      for (const k of PRESERVED_PARAMS) {
        const v = url.searchParams.get(k);
        if (v) next.searchParams.set(k, v);
      }
      const cleanHash = hashStr ? (hashStr.startsWith("#") ? hashStr : `#${hashStr}`) : "";
      const href = next.pathname + next.search + cleanHash;
      const st = { view: state.view, gameId: state.activeGameId, tvGameId: state.tvGameId, charWho: state.charWho };
      if (push) window.history.pushState(st, "", href);
      else window.history.replaceState(st, "", href);
    } catch (_err) {}
  }

  function buildShareUrl(game) {
    const edId = (state.edition && (state.edition.edition_id || state.edition.slug)) || "issue-01";
    const slot = game.slot || String(physIndexOf(game) + 1).padStart(2, "0");
    return `${window.location.origin}/arcade/share/${encodeURIComponent(edId)}-${encodeURIComponent(slot)}.html`;
  }

  function cancelActiveSpin() {
    if (state.spinHandle && typeof state.spinHandle.cancel === "function") {
      state.spinHandle.cancel();
    }
    state.spinHandle = null;
    state.spinning = false;
  }

  function pickSmartOrderedGame(orderArr, cursorKey) {
    const live = getLiveGames();
    if (!live.length) return null;
    const edId = (state.edition && state.edition.edition_id) || "issue-01";
    const order = Array.isArray(orderArr) && orderArr.length ? orderArr : live.map((_, i) => i);
    const ordered = [];
    order.forEach((idx) => {
      const g = live[idx % live.length];
      if (g && !ordered.includes(g)) ordered.push(g);
    });
    live.forEach((g) => { if (!ordered.includes(g)) ordered.push(g); });
    const unlit = ordered.filter((g) => !(AF() && AF().isLampLit(edId, g.game_id)));
    const pool = unlit.length ? unlit : ordered;
    const pick = pool[state[cursorKey] % pool.length];
    state[cursorKey] += 1;
    return pick;
  }

  function captureReturnState(triggerEl, gameId, wasKeyboard) {
    if (state.view === "workshop") {
      state.savedReturn = {
        scrollY: window.scrollY || document.documentElement.scrollTop || 0,
        triggerEl: triggerEl || document.activeElement || null,
        gameId: gameId || null,
        wasKeyboard: Boolean(wasKeyboard)
      };
    }
  }

  // =========================================================================
  // PHYSICAL CAMERA NAVIGATION: ZOOM TO CRT / PAN CRT-TO-CRT (SINGLE DECODER!)
  // =========================================================================
  function populateCrtHud(game, liveIdx, liveLen) {
    const slotNum = String(physIndexOf(game) + 1).padStart(2, "0");
    dom.hudBadge.textContent = `CRT ${slotNum} · ${String(liveIdx + 1).padStart(2, "0")} / ${String(liveLen).padStart(2, "0")}`;
    if (dom.hudTvAvatar && game.dev_portrait) dom.hudTvAvatar.src = game.dev_portrait;
    dom.hudTitle.textContent = game.title;
    if (dom.hudCreator) dom.hudCreator.textContent = game.creator || "";
    if (dom.hudTech) {
      const tech = formatTech(game);
      dom.hudTech.textContent = tech;
      dom.hudTech.hidden = !tech;
    }
    if (dom.hudCredit) dom.hudCredit.textContent = formatCredit(game);
    dom.hudVerdict.textContent = game.editorial_verdict;
    dom.hudPlay.href = game.url;
    dom.hudPlay.classList.toggle("is-cobalt", game.track === "ai");
    syncDesktopOnlySubactions(game);
    populateContacts("crt", game);
  }

  function zoomToCrt(gameId, opts) {
    const options = opts || {};
    const game = findLiveGameById(gameId);
    if (!game) {
      pullBackToWorkshop(false);
      return;
    }

    const live = getLiveGames();
    const liveIdx = live.findIndex((g) => g.game_id === game.game_id);
    const physIdx = physIndexOf(game);
    const wasView = state.view;
    const openedViaKeyboard = options.source === "keyboard" || state.lastInputWasKeyboard;
    captureReturnState(options.triggerEl || dom.hitCrt[physIdx], game.game_id, openedViaKeyboard);

    const ambBefore = getLiveVideoByPhysIdx(physIdx);
    const resumeTime = ambBefore && !ambBefore.paused && ambBefore.readyState >= 2 && Number.isFinite(ambBefore.currentTime) && ambBefore.currentTime > 0
      ? ambBefore.currentTime
      : null;

    hideToast();
    closeCopyFallback();
    cancelActiveSpin();
    hideBalloon(true);
    hideWhisper();
    hideTvHud();
    stopTvOverviewCycle();
    stopMobileAmbientCycle();
    unloadFocusedHudVideo();
    // On portrait mobile, release ambient decoder immediately so single-decoder budget holds before HUD video starts;
    // on desktop/landscape, resume target ambient CRT BEFORE Frame 1 of camera flight (zero black frames!).
    if (isPortraitLayout()) {
      getCabinetLiveVideos().forEach((v) => releaseVideoElement(v));
      if (dom.hudPoster) {
        const camObj = Cam();
        const geomObj = (camObj && camObj.PANE_GEOM && camObj.PANE_GEOM[physIdx]) || FALLBACK_PANE_GEOM[physIdx];
        dom.hudPoster.src = resolveFocusedPosterSrc(game);
        dom.hudPoster.style.objectPosition = game.cabinet_focus || (geomObj && geomObj.focus) || "50% 50%";
      }
    } else if (state.deviceTier !== "constrained") {
      resumeTargetCabinetVideo(physIdx);
    }

    state.view = "crt";
    state.activeGameId = game.game_id;
    state.activePhysIdx = physIdx;
    state.highlightLiveIdx = -1;
    state.hoveredPhysIdx = -1;
    state.focusedPhysIdx = -1;
    state.charWho = null;
    dom.stage.dataset.view = "crt";
    dom.crtHud.dataset.slotIndex = String(physIdx);
    dom.backdropDismiss.hidden = false;
    syncHighlightUi(null);
    stopMasterLoop();

    // Pre-populate HUD & begin loading focused HD video in parallel with the 420ms camera flight
    populateCrtHud(game, liveIdx, live.length);
    dom.crtHud.classList.remove("is-visible");
    dom.crtHud.hidden = true;

    if (options.source !== "silent" && AF()) {
      if (wasView === "crt") AF().sfx.pan();
      else AF().sfx.zoomIn();
    }

    if (A()) A().trackScreenSelect(state.edition, game, options.source || "click");
    if (options.pushHistory !== false) syncUrlHash(`#game=${encodeURIComponent(game.game_id)}`, true);

    const onDone = () => {
      if (state.view !== "crt" || state.activeGameId !== game.game_id) return;
      pauseOffscreenCabinetVideos(isPortraitLayout() ? null : physIdx);
      dom.crtHud.hidden = false;
      positionProjectedOverlays();
      loadFocusedHudVideo(physIdx, game, resumeTime);
      requestAnimationFrame(() => dom.crtHud.classList.add("is-visible"));
      dom.hudBack.focus({ preventScroll: true });
    };

    if (Cam()) {
      Cam().setParallaxEnabled(false);
      if (wasView === "crt") Cam().panToCrt(physIdx, 400, onDone);
      else Cam().animateToCrt(physIdx, 420, onDone);
    } else {
      onDone();
    }
  }

  function panCrt(delta) {
    const live = getLiveGames();
    if (!live.length) return;
    const cur = live.findIndex((g) => g.game_id === state.activeGameId);
    const nextIdx = (((cur === -1 ? 0 : cur) + delta) % live.length + live.length) % live.length;
    zoomToCrt(live[nextIdx].game_id, { source: "pan", pushHistory: true });
  }

  // =========================================================================
  // PHYSICAL CAMERA NAVIGATION: ZOOM TO WOODEN FOUNDER TV (450ms)
  // =========================================================================
  function hideTvHud() {
    dom.tvHud.classList.remove("is-visible");
    dom.tvHud.hidden = true;
    dom.tvKnobTop.hidden = true;
    dom.tvKnobBottom.hidden = true;
  }

  function renderTvChannels() {
    const live = getLiveGames();
    dom.tvChannels.innerHTML = "";
    live.forEach((g, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "v2-tv-ch-btn";
      btn.setAttribute("role", "tab");
      btn.dataset.tvGameId = g.game_id;
      btn.setAttribute("aria-selected", g.game_id === state.tvGameId ? "true" : "false");
      btn.textContent = `CH ${String(idx + 1).padStart(2, "0")}`;
      dom.tvChannels.appendChild(btn);
    });
  }

  function renderTvBeatDots(total, activeIdx) {
    if (!dom.tvDots) return;
    dom.tvDots.innerHTML = "";
    for (let i = 0; i < total; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "v2-tv-dot";
      btn.dataset.beatIndex = String(i);
      btn.setAttribute("aria-label", `Interview question ${i + 1} of ${total}`);
      if (i === activeIdx) btn.setAttribute("aria-current", "step");
      btn.textContent = String(i + 1);
      dom.tvDots.appendChild(btn);
    }
  }

  function renderTvContent(game, beatIdx, emitComplete, flicker) {
    const live = getLiveGames();
    const chNum = live.findIndex((g) => g.game_id === game.game_id) + 1;
    const qa = Array.isArray(game.qa) && game.qa.length ? game.qa : [["About this build", game.editorial_verdict]];
    const b = ((beatIdx % qa.length) + qa.length) % qa.length;
    state.tvBeatIdx = b;

    const apply = () => {
      renderTvChannels();
      dom.tvCh.textContent = `CH ${String(chNum).padStart(2, "0")}`;
      dom.tvAvatar.src = game.dev_portrait;
      dom.tvAvatar.alt = `${game.creator} portrait`;
      dom.tvCreatorName.textContent = game.creator;
      dom.tvGameName.textContent = game.title;
      if (dom.tvPrompt) {
        dom.tvPrompt.textContent = game.broadcast_prompt || "";
        dom.tvPrompt.hidden = !game.broadcast_prompt;
      }
      populateContacts("tv", game);

      const [q, a] = qa[b];
      dom.tvQ.textContent = q;
      dom.tvA.textContent = a;
      dom.tvQCounter.textContent = `${b + 1} / ${qa.length}`;
      renderTvBeatDots(qa.length, b);

      dom.tvPlay.href = game.url;
      dom.tvPlay.classList.toggle("is-cobalt", game.track === "ai");
      syncDesktopOnlySubactions(game);

      if (chNum >= 1) renderTvOverviewPreview(chNum - 1, false);

      if (emitComplete && b === qa.length - 1 && A()) {
        A().trackTvComplete(state.edition, game, chNum);
      }
    };

    if (state.tvTuneTimer) {
      clearTimeout(state.tvTuneTimer);
      state.tvTuneTimer = null;
    }
    if (flicker && !state.reducedMotion) {
      dom.tvHud.classList.add("is-tuning");
      state.tvTuneTimer = setTimeout(() => {
        state.tvTuneTimer = null;
        apply();
        dom.tvHud.classList.remove("is-tuning");
      }, 100);
    } else {
      apply();
    }
  }

  function zoomToTv(gameId, opts) {
    const options = opts || {};
    const live = getLiveGames();
    if (!live.length) return;
    const game = findLiveGameById(gameId) || findLiveGameById(state.tvGameId) || live[state.tvPreviewIdx] || live[0];
    captureReturnState(options.triggerEl || dom.hitTv, game.game_id);

    hideToast();
    closeCopyFallback();
    cancelActiveSpin();
    hideBalloon(true);
    hideWhisper();
    stopTvOverviewCycle();
    stopMobileAmbientCycle();
    unloadFocusedHudVideo();
    dom.crtHud.classList.remove("is-visible");
    dom.crtHud.hidden = true;

    state.view = "tv";
    state.tvGameId = game.game_id;
    state.charWho = null;
    dom.stage.dataset.view = "tv";
    dom.backdropDismiss.hidden = false;
    syncHighlightUi(null);

    hideTvHud();
    // Pre-populate Founder TV DOM BEFORE camera flight so final settlement frame has zero DOM hitch!
    renderTvContent(game, 0, false, false);
    startMasterLoop();

    if (options.source !== "silent" && AF()) AF().sfx.zoomIn();
    if (A()) A().trackTvOpen(state.edition, game, options.source || "tv");
    if (options.pushHistory !== false) syncUrlHash(`#tv=${encodeURIComponent(game.game_id)}`, true);

    const onDone = () => {
      if (state.view !== "tv") return;
      pauseOffscreenCabinetVideos(null);
      dom.tvHud.hidden = false;
      if (!isPortraitLayout()) {
        dom.tvKnobTop.hidden = false;
        dom.tvKnobBottom.hidden = false;
      }
      positionProjectedOverlays();
      requestAnimationFrame(() => dom.tvHud.classList.add("is-visible"));
      dom.tvBack.focus({ preventScroll: true });
    };

    if (Cam()) {
      Cam().setParallaxEnabled(false);
      Cam().animateToTv(450, onDone);
    } else {
      onDone();
    }
  }

  function switchTvChannel(gameId) {
    const live = getLiveGames();
    const game = findLiveGameById(gameId);
    if (!game) return;
    state.tvGameId = game.game_id;
    const chNum = live.findIndex((g) => g.game_id === game.game_id) + 1;
    if (AF()) AF().sfx.tvTune();
    renderTvContent(game, 0, false, true);
    syncUrlHash(`#tv=${encodeURIComponent(game.game_id)}`, false);
    if (A()) A().trackTvChannel(state.edition, game, chNum);
  }

  function flipNextTvChannel() {
    const live = getLiveGames();
    if (!live.length) return;
    const cur = live.findIndex((g) => g.game_id === state.tvGameId);
    const next = live[((cur === -1 ? 0 : cur) + 1) % live.length];
    switchTvChannel(next.game_id);
  }

  function stepTvQuestion(delta) {
    const game = findLiveGameById(state.tvGameId);
    if (!game) return;
    if (AF()) AF().sfx.click();
    renderTvContent(game, state.tvBeatIdx + delta, delta > 0, false);
  }

  function jumpTvQuestion(idx) {
    const game = findLiveGameById(state.tvGameId);
    if (!game) return;
    if (AF()) AF().sfx.click();
    renderTvContent(game, idx, true, false);
  }

  // =========================================================================
  // STUDY B COMIC SPEECH SYSTEM + PROGRESSIVE REVEAL + INSTANT COMPLETION
  // =========================================================================
  function stopTypingTimer() {
    if (state.typingTimer) {
      clearTimeout(state.typingTimer);
      state.typingTimer = null;
    }
  }

  function completeTyping() {
    stopTypingTimer();
    const who = state.typingWho || state.charWho;
    const wasActive = state.typingActive;
    state.typingActive = false;
    state.typingShownCount = state.typingFullText.length;
    if (dom.balloonLine) {
      dom.balloonLine.textContent = state.typingFullText;
      dom.balloonLine.classList.remove("is-typing");
    }
    if (dom.balloon) dom.balloon.classList.remove("is-typing");
    if (who && state.cast[who]) {
      state.cast[who].talking = false;
      if (state.view === "character" && state.charWho === who) {
        state.cast[who].attentive = true;
      }
    }
    return wasActive;
  }

  function startTypingReveal(who, fullText) {
    stopTypingTimer();
    const text = String(fullText || "");
    state.typingWho = who;
    state.typingFullText = text;
    if (dom.balloonLine) dom.balloonLine.setAttribute("aria-label", text);

    if (state.reducedMotion || !text.length) {
      state.typingActive = false;
      state.typingShownCount = text.length;
      if (dom.balloonLine) {
        dom.balloonLine.textContent = text;
        dom.balloonLine.classList.remove("is-typing");
      }
      if (dom.balloon) dom.balloon.classList.remove("is-typing");
      if (state.cast[who]) {
        state.cast[who].talking = false;
        state.cast[who].attentive = true;
      }
      return;
    }

    state.typingActive = true;
    state.typingShownCount = 0;
    if (dom.balloonLine) {
      dom.balloonLine.textContent = "";
      dom.balloonLine.classList.add("is-typing");
    }
    if (dom.balloon) dom.balloon.classList.add("is-typing");
    if (state.cast[who]) {
      state.cast[who].talking = true;
      state.cast[who].attentive = false;
    }

    let syllableTick = 0;
    function stepChar() {
      if (!state.typingActive || state.typingWho !== who) return;
      state.typingShownCount += 1;
      const ch = text.charAt(state.typingShownCount - 1);
      if (dom.balloonLine) dom.balloonLine.textContent = text.slice(0, state.typingShownCount);

      if (ch && !/\s/.test(ch)) {
        if (syllableTick % 3 === 0 && AF() && AF().sfx && typeof AF().sfx.voiceTick === "function") {
          AF().sfx.voiceTick(who);
        }
        syllableTick += 1;
      }

      if (state.typingShownCount >= text.length) {
        completeTyping();
        return;
      }
      const pauseBoost = (ch === "." || ch === "?" || ch === "!") ? 95 : (ch === "," || ch === "—") ? 55 : 0;
      state.typingTimer = setTimeout(stepChar, TYPING_CHAR_MS + pauseBoost);
    }

    state.typingTimer = setTimeout(stepChar, 30);
  }

  function hideBalloon(immediate) {
    stopTypingTimer();
    const prevWho = state.charWho;
    state.typingActive = false;
    if (dom.balloonLine) dom.balloonLine.classList.remove("is-typing");
    if (dom.balloon) dom.balloon.classList.remove("is-typing");

    ["mali", "nell", "ci"].forEach((k) => {
      state.cast[k].talking = false;
      state.cast[k].attentive = false;
    });
    if (prevWho && !immediate) triggerSettleToIdle(prevWho);

    if (state.balloonClosingTimer) {
      clearTimeout(state.balloonClosingTimer);
      state.balloonClosingTimer = null;
    }

    if (!dom.balloon || dom.balloon.hidden) return;
    if (immediate || state.reducedMotion) {
      dom.balloon.classList.remove("is-closing");
      dom.balloon.hidden = true;
      return;
    }

    dom.balloon.classList.add("is-closing");
    state.balloonClosingTimer = setTimeout(() => {
      state.balloonClosingTimer = null;
      if (dom.balloon) {
        dom.balloon.classList.remove("is-closing");
        dom.balloon.hidden = true;
      }
    }, 140);
  }

  function hideWhisper() {
    state.whisperOpen = false;
    state.whisperGameId = null;
    if (state.whisperTimer) {
      clearTimeout(state.whisperTimer);
      state.whisperTimer = null;
    }
    if (dom.whisper) {
      dom.whisper.classList.remove("is-visible");
      dom.whisper.hidden = true;
    }
    if (state.charWho !== "mali") {
      state.cast.mali.talking = false;
      state.cast.mali.attentive = false;
      triggerSettleToIdle("mali");
    }
  }

  function openCharacterBalloon(who, opts) {
    const options = opts || {};
    const live = getLiveGames();
    if (!live.length) return;

    captureReturnState(
      options.triggerEl || (who === "nell" ? dom.hitNell : who === "ci" ? dom.hitCi : dom.hitMali),
      null
    );
    hideToast();
    closeCopyFallback();
    cancelActiveSpin();
    hideWhisper();
    hideTvHud();
    unloadFocusedHudVideo();
    dom.crtHud.classList.remove("is-visible");
    dom.crtHud.hidden = true;

    if (state.balloonClosingTimer) {
      clearTimeout(state.balloonClosingTimer);
      state.balloonClosingTimer = null;
      dom.balloon.classList.remove("is-closing");
    }

    state.view = "character";
    state.charWho = who;
    dom.stage.dataset.view = "character";
    dom.backdropDismiss.hidden = false;
    syncHighlightUi(null);

    // Subtle speaker emphasis camera (~1.09x bounded toward speaker, freezing parallax seamlessly!)
    if (Cam()) {
      Cam().setParallaxEnabled(false);
      if (typeof Cam().animateToSpeaker === "function") {
        Cam().animateToSpeaker(who, 360);
      } else {
        Cam().animateToOverview(340);
      }
    }

    ["mali", "nell", "ci"].forEach((k) => {
      state.cast[k].talking = false;
      state.cast[k].attentive = false;
    });
    // Fix #7: Cold-load first-interaction wake — never hold clicked speaker in startup stagger!
    if (state.cast[who]) {
      state.cast[who].phaseOrigin = Math.min(state.cast[who].phaseOrigin, performance.now());
    }
    startMasterLoop();
    startAmbientCabinetVideos();

    dom.balloon.classList.remove("is-mali", "is-nell", "is-ci", "is-right", "is-top", "is-closing");
    dom.balloon.classList.add(`is-${who}`);
    dom.balloonWho.classList.remove("is-nell", "is-ci");

    let spokenLine = "";

    if (who === "nell") {
      const pick = pickSmartOrderedGame(state.edition.nell_order, "nellCursor") || live[0];
      state.charRecGameId = pick.game_id;
      dom.balloon.classList.add("is-right");
      dom.balloonWho.classList.add("is-nell");
      dom.balloonWho.textContent = "Nell";
      spokenLine = pick.nell_line || pick.editorial_verdict;
      if (state.edition.craft_spotlight) {
        dom.cadSlot.textContent = `CRT ${String(state.edition.craft_spotlight.slot || pick.slot).padStart(2, "0")}`;
        dom.cadTitle.textContent = state.edition.craft_spotlight.title;
        dom.cadDesc.textContent = state.edition.craft_spotlight.desc;
        dom.cadBench.hidden = false;
      } else {
        dom.cadBench.hidden = true;
      }
      dom.balloonZoomCrt.textContent = `Inspect ${shortGameTitle(pick.title)} · CRT ${pick.slot}`;
      dom.balloonZoomCrt.dataset.action = "crt";
      dom.balloonTuneTv.textContent = `${pick.creator} on TV`;
      if (A()) {
        A().trackCharacterOpen("nell", state.edition, pick);
        A().trackWorkbenchOpen(state.edition, pick, options.source || "nell");
      }
    } else if (who === "ci") {
      const ciLines = getCiLines();
      spokenLine = ciLines[state.ciCursor % ciLines.length];
      state.ciCursor += 1;
      const pick = live[state.highlightLiveIdx >= 0 ? state.highlightLiveIdx : 0] || live[0];
      state.charRecGameId = pick.game_id;
      dom.balloon.classList.add("is-top");
      dom.balloonWho.classList.add("is-ci");
      dom.balloonWho.textContent = "CI";
      dom.cadBench.hidden = true;
      dom.balloonZoomCrt.textContent = "Spin the Cabinet";
      dom.balloonZoomCrt.dataset.action = "spin";
      dom.balloonTuneTv.textContent = "Tune Founder TV";
      triggerCiPerkSequence(420);
    } else {
      const pick = pickSmartOrderedGame(state.edition.mali_order, "maliCursor") || live[0];
      state.charRecGameId = pick.game_id;
      dom.balloonWho.textContent = "Mali";
      spokenLine = pick.mali_line || pick.editorial_verdict;
      dom.cadBench.hidden = true;
      dom.balloonZoomCrt.textContent = `Inspect ${shortGameTitle(pick.title)} · CRT ${pick.slot}`;
      dom.balloonZoomCrt.dataset.action = "crt";
      dom.balloonTuneTv.textContent = `${pick.creator} on TV`;
      if (A()) A().trackCharacterOpen("mali", state.edition, pick);
    }

    if (AF()) AF().sfx.voiceChirp(who);
    // Restart comic spring entrance cleanly
    dom.balloon.hidden = false;
    positionProjectedOverlays();
    startTypingReveal(who, spokenLine);
    dom.balloonClose.focus({ preventScroll: true });
  }

  function showMaliReturnWhisper(returnedGame, nextGame) {
    if (!nextGame || !dom.whisper) return;
    hideBalloon(true);
    state.whisperOpen = true;
    state.whisperGameId = nextGame.game_id;
    state.cast.mali.attentive = true;
    dom.whisperText.textContent = `Good run on ${shortGameTitle(returnedGame.title)}. CRT ${nextGame.slot} (${shortGameTitle(nextGame.title)}) is worth a shot next.`;
    dom.whisperNext.textContent = `Inspect ${shortGameTitle(nextGame.title)} · CRT ${nextGame.slot}`;
    dom.whisper.hidden = false;
    positionProjectedOverlays();
    requestAnimationFrame(() => dom.whisper.classList.add("is-visible"));
    if (AF()) AF().sfx.voiceChirp("mali");

    if (state.whisperTimer) clearTimeout(state.whisperTimer);
    state.whisperTimer = setTimeout(() => hideWhisper(), 7500);
  }

  function pullBackToWorkshop(pushHistory) {
    const prevView = state.view;
    closeCopyFallback();
    cancelActiveSpin();
    hideBalloon(false);
    hideTvHud();
    unloadFocusedHudVideo();
    dom.crtHud.classList.remove("is-visible");
    dom.crtHud.hidden = true;
    dom.backdropDismiss.hidden = true;

    state.view = "workshop";
    state.activeGameId = null;
    state.charWho = null;
    state.hoveredPhysIdx = -1;
    state.focusedPhysIdx = -1;
    state.highlightLiveIdx = -1;
    dom.stage.dataset.view = "workshop";
    if (A()) A().clearPendingAttributions();

    if (prevView !== "workshop" && AF()) AF().sfx.zoomOut();
    if (pushHistory !== false) syncUrlHash("", true);
    syncHighlightUi(null);
    startMasterLoop();
    startTvOverviewCycle();
    // Immediately resume ambient cabinet videos BEFORE Frame 1 of pull-back flight!
    startAmbientCabinetVideos();

    if (Cam()) {
      const dur = prevView === "character" ? 360 : 420;
      Cam().animateToOverview(dur, () => {
        if (state.view === "workshop" && Cam()) {
          Cam().setParallaxEnabled(!isPortraitLayout() && !state.reducedMotion);
        }
      });
    }

    const restoreKeyboardFocus = Boolean(state.lastInputWasKeyboard || (state.savedReturn && state.savedReturn.wasKeyboard));
    if (state.savedReturn && state.savedReturn.triggerEl && typeof state.savedReturn.triggerEl.focus === "function") {
      if (!restoreKeyboardFocus) state.suppressCrtFocusCaption = true;
      try { state.savedReturn.triggerEl.focus({ preventScroll: true }); } catch (_err) {}
      state.suppressCrtFocusCaption = false;
    }
    if (isPortraitLayout() && state.savedReturn && Number.isFinite(state.savedReturn.scrollY)) {
      window.scrollTo({ top: state.savedReturn.scrollY, behavior: "auto" });
    }
  }

  // =========================================================================
  // PHYSICAL DECK CONTROLS, SPIN ROULETTE & FURNACE MASTIFF (ZERO NOISY TOASTS!)
  // =========================================================================
  function stepDeckHighlight(delta, controlName) {
    const live = getLiveGames();
    if (!live.length) return;
    if (AF()) {
      AF().triggerDeckFeedback(controlName || (delta < 0 ? "prev" : "next"), { direction: delta < 0 ? "left" : "right" });
      if (controlName === "stick") AF().sfx.joystick();
      else AF().sfx.click();
    }
    if (state.view === "crt") {
      panCrt(delta);
      return;
    }
    if (state.view === "tv") {
      flipNextTvChannel();
      return;
    }
    if (state.view !== "workshop") pullBackToWorkshop(false);
    state.focusedPhysIdx = -1;
    const cur = state.highlightLiveIdx < 0 ? 0 : state.highlightLiveIdx;
    state.highlightLiveIdx = (((cur + delta) % live.length) + live.length) % live.length;
    syncHighlightUi(null);
  }

  function triggerSpin() {
    if (state.spinning) return;
    const live = getLiveGames();
    if (!live.length) return;
    hideToast();
    if (state.view !== "workshop") pullBackToWorkshop(false);

    state.spinning = true;
    const edId = (state.edition && state.edition.edition_id) || "issue-01";
    const launchedIds = AF() ? AF().getLitGameIds(edId) : [];
    if (AF()) AF().triggerDeckFeedback("spin", { spinning: true });

    if (AF() && typeof AF().runSpinRoulette === "function") {
      state.spinHandle = AF().runSpinRoulette({
        liveGames: live,
        physIndexOf,
        launchedIds,
        reducedMotion: state.reducedMotion,
        onStep({ physIdx }) {
          syncHighlightUi(physIdx);
        },
        onComplete({ winner, preferredUnlaunched }) {
          state.spinning = false;
          state.spinHandle = null;
          if (AF()) AF().triggerDeckFeedback("spin", { spinning: false });
          if (A()) A().trackSpinUse(state.edition, winner, preferredUnlaunched);
          triggerCiPerkSequence(800);
          state.cast.mali.excitedUntil = performance.now() + 1200;
          syncHighlightUi(null);
          zoomToCrt(winner.game_id, { source: "spin", pushHistory: true, triggerEl: dom.hitSpin });
        }
      });
    } else {
      state.spinning = false;
      const winner = live[Math.floor(Math.random() * live.length)];
      if (A()) A().trackSpinUse(state.edition, winner, false);
      zoomToCrt(winner.game_id, { source: "spin", pushHistory: true, triggerEl: dom.hitSpin });
    }
  }

  function petMastiff() {
    hideToast();
    const live = getLiveGames();
    if (AF()) AF().sfx.bark();
    triggerMastiffPetSequence();
    triggerCiPerkSequence(700);
    spawnMastiffSteam(6, true);
    if (live.length) {
      state.highlightLiveIdx = (state.highlightLiveIdx + 1 + live.length) % live.length;
      syncHighlightUi(null);
    }
  }

  // =========================================================================
  // GENUINE TAB-RETURN CHOREOGRAPHY
  // =========================================================================
  function runTabReturnCheck() {
    if (!AF() || !A() || !state.edition) return false;
    return AF().handleGenuineTabReturn({
      analytics: A(),
      edition: state.edition,
      liveGames: getLiveGames(),
      findGameById: findLiveGameById,
      onReturn({ returnedGame, nextGame }) {
        const retPhys = physIndexOf(returnedGame);
        if (state.view !== "workshop") pullBackToWorkshop(false);
        syncCoinLamps(retPhys);
        if (nextGame) {
          const live = getLiveGames();
          state.highlightLiveIdx = live.findIndex((g) => g.game_id === nextGame.game_id);
          syncHighlightUi(null);
          showMaliReturnWhisper(returnedGame, nextGame);
        }
      }
    });
  }

  function simulateTabReturnForQa(gameId) {
    const live = getLiveGames();
    const returnedGame = findLiveGameById(gameId) || live[0];
    if (!returnedGame || !state.edition) return false;
    const edId = state.edition.edition_id || "issue-01";
    if (AF()) {
      AF().markLampLit(edId, returnedGame.game_id);
      AF().sfx.coinLamp();
    }
    const nextGame = live.find((g) => g.game_id !== returnedGame.game_id) || null;
    if (state.view !== "workshop") pullBackToWorkshop(false);
    syncCoinLamps(physIndexOf(returnedGame));
    if (nextGame) {
      state.highlightLiveIdx = live.findIndex((g) => g.game_id === nextGame.game_id);
      syncHighlightUi(null);
      showMaliReturnWhisper(returnedGame, nextGame);
    }
    return true;
  }

  // =========================================================================
  // HASH & QUERY ROUTING
  // =========================================================================
  function parseHashIntent() {
    const h = (window.location.hash || "").replace(/^#/, "");
    if (h) {
      const params = new URLSearchParams(h);
      const g = params.get("game");
      if (g) return { type: "game", id: g };
      const tv = params.get("tv");
      if (tv) return { type: "tv", id: tv };
      const ch = params.get("character");
      if (ch) {
        const clean = ch.toLowerCase() === "marley" ? "mali" : ch.toLowerCase();
        if (clean === "mali" || clean === "nell" || clean === "ci") return { type: "character", id: clean };
      }
    }
    try {
      const qp = new URLSearchParams(window.location.search || "");
      const qg = qp.get("game");
      if (qg) return { type: "game", id: qg };
    } catch (_err) {}
    return null;
  }

  function applyHashRoute(pushHistory) {
    const intent = parseHashIntent();
    if (!intent) {
      if (state.view !== "workshop") pullBackToWorkshop(false);
      return;
    }
    if (intent.type === "game") {
      const g = findLiveGameById(intent.id);
      if (g) zoomToCrt(g.game_id, { source: "deeplink", pushHistory });
      else pullBackToWorkshop(false);
    } else if (intent.type === "tv") {
      zoomToTv(intent.id, { source: "deeplink", pushHistory });
    } else if (intent.type === "character") {
      openCharacterBalloon(intent.id, { source: "deeplink" });
    }
  }

  // =========================================================================
  // EVENT WIRING
  // =========================================================================
  function bindEvents() {
    window.addEventListener("keydown", (e) => {
      if (e.key === "Tab" || e.key === "Enter" || e.key === " " || e.key === "Escape" || e.key.startsWith("Arrow")) {
        state.lastInputWasKeyboard = true;
      }
    }, true);
    window.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "keyboard") state.lastInputWasKeyboard = false;
    }, true);

    const soundToggles = dom.soundToggles && dom.soundToggles.length
      ? dom.soundToggles
      : [dom.soundBtn, dom.cabSoundBtn].filter(Boolean);
    soundToggles.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (AF()) AF().toggleSfx();
      });
    });

    // Subtle bounded workshop mouse parallax (+/-4px max via cached stage size)
    if (dom.stage) {
      dom.stage.addEventListener("mousemove", (e) => {
        if (state.view !== "workshop" || isPortraitLayout() || state.reducedMotion || !Cam()) return;
        const sz = typeof Cam().getStageSize === "function" ? Cam().getStageSize() : null;
        const w = sz && sz.w > 0 ? sz.w : window.innerWidth;
        const h = sz && sz.h > 0 ? sz.h : Math.max(1, window.innerHeight);
        const topOffset = Math.max(0, window.innerHeight - h);
        const nx = (e.clientX / Math.max(1, w)) * 2 - 1;
        const ny = ((e.clientY - topOffset) / Math.max(1, h)) * 2 - 1;
        Cam().setPointerNormalized(nx, ny);
      });
      dom.stage.addEventListener("mouseleave", () => {
        if (Cam()) Cam().setPointerNormalized(0, 0);
      });
    }

    // CRT hover / keyboard focus / click — strict single-caption exclusivity & identical hover/focus visuals
    dom.hitCrt.forEach((btn, idx) => {
      if (!btn) return;
      btn.addEventListener("mouseenter", () => {
        if (isCoarseTouchOnly() || !isLivePhysIdx(idx)) return;
        state.hoveredPhysIdx = idx;
        state.highlightLiveIdx = -1;
        syncHighlightUi(null);
      });
      btn.addEventListener("mouseleave", () => {
        if (state.hoveredPhysIdx === idx) {
          state.hoveredPhysIdx = -1;
          syncHighlightUi(null);
        }
      });
      btn.addEventListener("focus", () => {
        if (state.view !== "workshop" || isCoarseTouchOnly() || state.suppressCrtFocusCaption || !isLivePhysIdx(idx)) return;
        state.focusedPhysIdx = idx;
        state.highlightLiveIdx = -1;
        syncHighlightUi(null);
      });
      btn.addEventListener("blur", () => {
        if (state.focusedPhysIdx === idx) {
          state.focusedPhysIdx = -1;
          syncHighlightUi(null);
        }
      });
      btn.addEventListener("click", () => {
        const gid = btn.dataset.openGame;
        if (gid) zoomToCrt(gid, { source: state.lastInputWasKeyboard ? "keyboard" : "crt", pushHistory: true, triggerEl: btn });
      });
    });

    // Founder TV hover & click
    if (dom.hitTv) {
      const setTvHover = (on) => {
        state.tvHovered = on;
        if (dom.tvPreviewWrap) dom.tvPreviewWrap.classList.toggle("is-hovered", on);
        if (dom.hlTv) dom.hlTv.classList.toggle("is-active", on);
      };
      dom.hitTv.addEventListener("mouseenter", () => setTvHover(true));
      dom.hitTv.addEventListener("mouseleave", () => setTvHover(false));
      dom.hitTv.addEventListener("focus", () => setTvHover(true));
      dom.hitTv.addEventListener("blur", () => setTvHover(false));
      dom.hitTv.addEventListener("click", () => zoomToTv(null, { source: "tv", pushHistory: true, triggerEl: dom.hitTv }));
    }

    // 4 Cast hover & click
    const bindCharHit = (btn, name, onClick) => {
      if (!btn) return;
      btn.addEventListener("mouseenter", () => { state.cast[name].hovered = true; });
      btn.addEventListener("mouseleave", () => { state.cast[name].hovered = false; });
      btn.addEventListener("focus", () => { state.cast[name].hovered = true; });
      btn.addEventListener("blur", () => { state.cast[name].hovered = false; });
      btn.addEventListener("click", onClick);
    };
    bindCharHit(dom.hitMali, "mali", () => openCharacterBalloon("mali", { triggerEl: dom.hitMali }));
    bindCharHit(dom.hitNell, "nell", () => openCharacterBalloon("nell", { triggerEl: dom.hitNell }));
    bindCharHit(dom.hitCi, "ci", () => openCharacterBalloon("ci", { triggerEl: dom.hitCi }));
    bindCharHit(dom.hitMastiff, "mastiff", petMastiff);

    // Physical deck controls
    if (dom.hitPrev) dom.hitPrev.addEventListener("click", () => stepDeckHighlight(-1, "prev"));
    if (dom.hitNext) dom.hitNext.addEventListener("click", () => stepDeckHighlight(1, "next"));
    if (dom.hitStick) dom.hitStick.addEventListener("click", () => stepDeckHighlight(1, "stick"));
    if (dom.hitSpin) dom.hitSpin.addEventListener("click", triggerSpin);

    // Dismiss outside zoomed CRT / TV / balloon
    if (dom.backdropDismiss) dom.backdropDismiss.addEventListener("click", () => pullBackToWorkshop(true));

    // In-CRT HUD controls
    if (dom.hudBack) dom.hudBack.addEventListener("click", () => pullBackToWorkshop(true));
    if (dom.hudPrev) dom.hudPrev.addEventListener("click", () => panCrt(-1));
    if (dom.hudNext) dom.hudNext.addEventListener("click", () => panCrt(1));
    if (dom.hudTvBtn) {
      dom.hudTvBtn.addEventListener("click", () => {
        zoomToTv(state.activeGameId, { source: "crt_hud", pushHistory: true, triggerEl: dom.hudTvBtn });
      });
    }
    if (dom.hudShare) {
      dom.hudShare.addEventListener("click", () => {
        const g = findLiveGameById(state.activeGameId);
        if (!g) return;
        copyTextWithFallback(buildShareUrl(g), `Copied link to ${g.title}`, "Copy game page link", {
          edition: state.edition, game: g, surface: "crt"
        });
      });
    }
    if (dom.hudDiscordCopy) {
      dom.hudDiscordCopy.addEventListener("click", () => {
        const v = dom.hudDiscordCopy.dataset.copyValue;
        if (v) copyTextWithFallback(v, `Copied Discord: ${v}`, "Copy Discord handle", null);
      });
    }
    if (dom.hudCopyUrl) {
      dom.hudCopyUrl.addEventListener("click", () => {
        const u = dom.hudCopyUrl.dataset.copyUrl;
        if (u) copyTextWithFallback(u, "Copied game link", "Copy game URL", null);
      });
    }
    if (dom.hudPlay) {
      dom.hudPlay.addEventListener("click", () => {
        const g = findLiveGameById(state.activeGameId);
        if (!g) return;
        if (AF()) {
          AF().sfx.launch();
          AF().markLampLit((state.edition && state.edition.edition_id) || "issue-01", g.game_id);
          syncCoinLamps(-1);
        }
        if (A()) A().trackOutboundLaunch(state.edition, g, "crt_hud");
      });
    }

    // Horizontal touch swipe inside focused CRT (>48px)
    if (dom.crtHud) {
      let touchStartX = 0;
      let touchStartY = 0;
      dom.crtHud.addEventListener("touchstart", (e) => {
        if (!e.touches || !e.touches.length) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });
      dom.crtHud.addEventListener("touchend", (e) => {
        if (state.view !== "crt" || !e.changedTouches || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
          panCrt(dx < 0 ? 1 : -1);
        }
      }, { passive: true });
    }

    // In-TV HUD controls + beat dots + clickable rotary knobs
    if (dom.tvBack) dom.tvBack.addEventListener("click", () => pullBackToWorkshop(true));
    if (dom.tvPrevQ) dom.tvPrevQ.addEventListener("click", () => stepTvQuestion(-1));
    if (dom.tvNextQ) dom.tvNextQ.addEventListener("click", () => stepTvQuestion(1));
    if (dom.tvDots) {
      dom.tvDots.addEventListener("click", (e) => {
        const btn = e.target.closest(".v2-tv-dot");
        if (btn && btn.dataset.beatIndex != null) jumpTvQuestion(Number(btn.dataset.beatIndex));
      });
    }
    if (dom.tvKnobTop) dom.tvKnobTop.addEventListener("click", flipNextTvChannel);
    if (dom.tvKnobBottom) dom.tvKnobBottom.addEventListener("click", () => stepTvQuestion(1));
    if (dom.tvChannels) {
      dom.tvChannels.addEventListener("click", (e) => {
        const btn = e.target.closest(".v2-tv-ch-btn");
        if (btn && btn.dataset.tvGameId) switchTvChannel(btn.dataset.tvGameId);
      });
    }
    if (dom.tvViewCrt) {
      dom.tvViewCrt.addEventListener("click", () => {
        if (state.tvGameId) zoomToCrt(state.tvGameId, { source: "tv", pushHistory: true, triggerEl: dom.tvViewCrt });
      });
    }
    if (dom.tvShare) {
      dom.tvShare.addEventListener("click", () => {
        const g = findLiveGameById(state.tvGameId);
        if (!g) return;
        copyTextWithFallback(buildShareUrl(g), `Copied link to ${g.title}`, "Copy game page link", {
          edition: state.edition, game: g, surface: "tv"
        });
      });
    }
    if (dom.tvDiscordCopy) {
      dom.tvDiscordCopy.addEventListener("click", () => {
        const v = dom.tvDiscordCopy.dataset.copyValue;
        if (v) copyTextWithFallback(v, `Copied Discord: ${v}`, "Copy Discord handle", null);
      });
    }
    if (dom.tvCopyUrl) {
      dom.tvCopyUrl.addEventListener("click", () => {
        const u = dom.tvCopyUrl.dataset.copyUrl;
        if (u) copyTextWithFallback(u, "Copied game link", "Copy game URL", null);
      });
    }
    if (dom.tvPlay) {
      dom.tvPlay.addEventListener("click", () => {
        const g = findLiveGameById(state.tvGameId);
        if (!g) return;
        if (AF()) {
          AF().sfx.launch();
          AF().markLampLit((state.edition && state.edition.edition_id) || "issue-01", g.game_id);
          syncCoinLamps(-1);
        }
        if (A()) A().trackOutboundLaunch(state.edition, g, "tv");
      });
    }

    // Speech balloon click-to-complete typing (ignoring close/CTA buttons)
    if (dom.balloon) {
      dom.balloon.addEventListener("click", (e) => {
        if (!state.typingActive) return;
        if (e.target && e.target.closest("button, a")) return;
        e.preventDefault();
        e.stopPropagation();
        completeTyping();
      });
    }

    // Speech balloon buttons
    if (dom.balloonClose) dom.balloonClose.addEventListener("click", () => pullBackToWorkshop(false));
    if (dom.balloonZoomCrt) {
      dom.balloonZoomCrt.addEventListener("click", () => {
        if (dom.balloonZoomCrt.dataset.action === "spin") {
          pullBackToWorkshop(false);
          triggerSpin();
          return;
        }
        const g = findLiveGameById(state.charRecGameId);
        if (!g) return;
        if (A() && (state.charWho === "mali" || state.charWho === "nell")) {
          A().trackRecommendationClick(state.charWho, state.edition, g, "crt");
        }
        zoomToCrt(g.game_id, { source: state.charWho || "mali", pushHistory: true });
      });
    }
    if (dom.balloonTuneTv) {
      dom.balloonTuneTv.addEventListener("click", () => {
        const g = findLiveGameById(state.charRecGameId);
        if (g && A() && (state.charWho === "mali" || state.charWho === "nell")) {
          A().trackRecommendationClick(state.charWho, state.edition, g, "tv");
        }
        zoomToTv(g ? g.game_id : null, { source: state.charWho || "mali", pushHistory: true });
      });
    }

    // Mali Return Whisper controls
    if (dom.whisperDismiss) dom.whisperDismiss.addEventListener("click", hideWhisper);
    if (dom.whisperNext) {
      dom.whisperNext.addEventListener("click", () => {
        const g = findLiveGameById(state.whisperGameId);
        hideWhisper();
        if (!g) return;
        if (A()) A().trackRecommendationClick("mali", state.edition, g, "crt");
        zoomToCrt(g.game_id, { source: "mali_whisper", pushHistory: true });
      });
    }

    // Portrait mobile command deck
    if (dom.mobileCards) {
      dom.mobileCards.addEventListener("click", (e) => {
        const card = e.target.closest("[data-open-game]");
        if (card && card.dataset.openGame) {
          zoomToCrt(card.dataset.openGame, { source: "mobile_card", pushHistory: true, triggerEl: card });
        }
      });
    }
    if (dom.mSpin) dom.mSpin.addEventListener("click", triggerSpin);
    if (dom.mTv) dom.mTv.addEventListener("click", () => zoomToTv(null, { source: "mobile_tv", pushHistory: true, triggerEl: dom.mTv }));
    if (dom.mMali) dom.mMali.addEventListener("click", () => openCharacterBalloon("mali", { triggerEl: dom.mMali }));
    if (dom.mNell) dom.mNell.addEventListener("click", () => openCharacterBalloon("nell", { triggerEl: dom.mNell }));
    if (dom.mCi) dom.mCi.addEventListener("click", () => openCharacterBalloon("ci", { triggerEl: dom.mCi }));
    if (dom.mMastiff) dom.mMastiff.addEventListener("click", petMastiff);

    // Manual copy fallback
    if (dom.copyFallbackClose) dom.copyFallbackClose.addEventListener("click", closeCopyFallback);
    if (dom.copyFallbackInput) {
      dom.copyFallbackInput.addEventListener("copy", () => {
        const pending = state.pendingManualCopy;
        if (pending && pending.shareMeta && A()) {
          A().trackShare(pending.shareMeta.edition, pending.shareMeta.game, pending.shareMeta.surface, pending.text, "manual_copy");
        }
        showToast("Copied", 1800);
        if (state.copyCloseTimer) clearTimeout(state.copyCloseTimer);
        state.copyCloseTimer = setTimeout(() => { state.copyCloseTimer = null; closeCopyFallback(); }, 160);
      });
    }

    // Keyboard navigation (with immediate Space/Enter progressive typing completion!)
    window.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : "";
      const isTypingInput = tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable);

      if (state.view === "character" && state.typingActive && (e.key === " " || e.key === "Enter") && !isTypingInput) {
        e.preventDefault();
        e.stopPropagation();
        completeTyping();
        return;
      }

      if (e.key === "Escape") {
        if (dom.copyFallback && !dom.copyFallback.hidden) {
          closeCopyFallback();
        } else if (state.view !== "workshop") {
          pullBackToWorkshop(true);
        } else if (state.whisperOpen) {
          hideWhisper();
        }
      } else if (isTypingInput) {
        return;
      } else if (e.key === "ArrowLeft") {
        if (state.view === "crt") { e.preventDefault(); panCrt(-1); }
        else if (state.view === "tv") { e.preventDefault(); stepTvQuestion(-1); }
        else if (state.view === "workshop") { e.preventDefault(); stepDeckHighlight(-1, "prev"); }
      } else if (e.key === "ArrowRight") {
        if (state.view === "crt") { e.preventDefault(); panCrt(1); }
        else if (state.view === "tv") { e.preventDefault(); stepTvQuestion(1); }
        else if (state.view === "workshop") { e.preventDefault(); stepDeckHighlight(1, "next"); }
      } else if (e.key === "Enter" && state.view === "workshop" && document.activeElement === document.body) {
        const live = getLiveGames();
        const g = live[state.highlightLiveIdx >= 0 ? state.highlightLiveIdx : 0];
        if (g) { e.preventDefault(); zoomToCrt(g.game_id, { source: "keyboard", pushHistory: true }); }
      } else if ((e.key === "r" || e.key === "R") && state.view === "workshop") {
        e.preventDefault();
        triggerSpin();
      } else if (/^[1-5]$/.test(e.key)) {
        if (state.view === "workshop") {
          const targetPhys = Number(e.key) - 1;
          const g = getLiveGames().find((item) => physIndexOf(item) === targetPhys);
          if (g) zoomToCrt(g.game_id, { source: "keyboard", pushHistory: true });
        }
      }
    });

    // Resize, orientation, history, visibility & genuine tab return
    let resizeRaf = 0;
    const onViewportChange = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        if (state.view === "crt") {
          const g = findLiveGameById(state.activeGameId);
          if (g) syncDesktopOnlySubactions(g);
        } else if (state.view === "tv") {
          const g = findLiveGameById(state.tvGameId);
          if (g) syncDesktopOnlySubactions(g);
        }
        if (Cam()) {
          Cam().setParallaxEnabled(state.view === "workshop" && !isPortraitLayout() && !state.reducedMotion);
        }
      });
    };
    window.addEventListener("resize", onViewportChange, { passive: true });
    window.addEventListener("orientationchange", () => {
      if (state.orientTimer) clearTimeout(state.orientTimer);
      state.orientTimer = setTimeout(() => { state.orientTimer = null; onViewportChange(); }, 120);
    }, { passive: true });
    window.addEventListener("popstate", () => applyHashRoute(false));
    window.addEventListener("hashchange", () => applyHashRoute(false));

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (A()) A().markTabHiddenOrBlurred();
        if (AF()) AF().setAmbient(false);
        stopMasterLoop();
        stopTvOverviewCycle();
        stopMobileAmbientCycle();
        if (state.hudVideoTimer) {
          clearTimeout(state.hudVideoTimer);
          state.hudVideoTimer = null;
        }
        if (state.hudVideoSeekTimer) {
          clearTimeout(state.hudVideoSeekTimer);
          state.hudVideoSeekTimer = null;
        }
        getCabinetLiveVideos().forEach((v) => { try { v.pause(); } catch (_err) {} });
        if (dom.hudVideo) { try { dom.hudVideo.pause(); } catch (_err) {} }
      } else {
        if (AF() && AF().isSfxEnabled()) AF().setAmbient(true);
        if (state.view === "crt") {
          if (dom.hudVideo && dom.hudVideo.getAttribute("src")) {
            const p = dom.hudVideo.play();
            if (p && typeof p.catch === "function") p.catch(() => {});
          } else {
            resumeTargetCabinetVideo(state.activePhysIdx);
            const g = findLiveGameById(state.activeGameId);
            if (g) loadFocusedHudVideo(state.activePhysIdx, g);
          }
        } else {
          startMasterLoop();
          if (state.view === "workshop") startTvOverviewCycle();
          if (state.view !== "tv") startAmbientCabinetVideos();
        }
        runTabReturnCheck();
      }
    });

    window.addEventListener("pagehide", () => {
      stopMasterLoop();
      stopTvOverviewCycle();
      stopMobileAmbientCycle();
      stopTypingTimer();
      cancelActiveSpin();
      unloadFocusedHudVideo();
      getCabinetLiveVideos().forEach((v) => releaseVideoElement(v));
      Object.keys(state.cast).forEach((k) => {
        closeBitmaps(state.cast[k].bitmaps);
        if (k === "mastiff") closeBitmaps(state.cast[k].glowBitmaps);
      });
    });

    window.addEventListener("blur", () => {
      if (A()) A().markTabHiddenOrBlurred();
    });
    window.addEventListener("focus", () => {
      runTabReturnCheck();
    });

    if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === "function") {
      reducedMotionQuery.addEventListener("change", (ev) => {
        state.reducedMotion = ev.matches;
        state.deviceTier = detectDeviceTier(state.reducedMotion);
        if (Cam()) {
          Cam().setReducedMotion(state.reducedMotion);
          Cam().setParallaxEnabled(state.view === "workshop" && !isPortraitLayout() && !state.reducedMotion);
        }
        if (state.reducedMotion) {
          completeTyping();
          stopTvOverviewCycle();
          stopMobileAmbientCycle();
          unloadFocusedHudVideo();
          getCabinetLiveVideos().forEach((v) => { try { v.pause(); } catch (_err) {} });
          state.steamPuffs = [];
          drawFounderTvCanvas(0, true);
        } else {
          startTvOverviewCycle();
          startAmbientCabinetVideos();
        }
      });
    }
  }

  // =========================================================================
  // QA & VERIFICATION HOOKS (window.__ARCADE_V2__)
  // =========================================================================
  window.__ARCADE_V2__ = {
    getState() {
      const edId = (state.edition && state.edition.edition_id) || "issue-01";
      const castSummary = {};
      Object.keys(state.cast).forEach((k) => {
        const c = state.cast[k];
        const entry = {
          ready: c.ready,
          currentFrame: c.currentFrame,
          frameName: c.frameNames[c.currentFrame] || null,
          frameCount: c.frames.length,
          bitmapsReady: c.bitmaps.length,
          talking: c.talking,
          attentive: c.attentive,
          hovered: c.hovered,
          placement: { ...c.placement }
        };
        if (k === "mali") {
          entry.turnPos = c.turnPos;
        } else if (k === "mastiff") {
          entry.eyeGlow = c.eyeGlow;
          entry.glowReady = Boolean((c.glowBitmaps && c.glowBitmaps.length) || c.glowImg);
        }
        castSummary[k] = entry;
      });
      return {
        view: state.view,
        bgPlate: state.bgPlate,
        activeGameId: state.activeGameId,
        activePhysIdx: state.activePhysIdx,
        highlightLiveIdx: state.highlightLiveIdx,
        hoveredPhysIdx: state.hoveredPhysIdx,
        focusedPhysIdx: state.focusedPhysIdx,
        visibleCaptionSlots: dom.screens
          .map((el, i) => (el && el.classList.contains("is-caption-visible") ? i : -1))
          .filter((i) => i >= 0),
        tvGameId: state.tvGameId,
        tvBeatIdx: state.tvBeatIdx,
        tvPreviewIdx: state.tvPreviewIdx,
        charWho: state.charWho,
        typingActive: state.typingActive,
        whisperOpen: state.whisperOpen,
        sfxEnabled: Boolean(AF() && AF().isSfxEnabled()),
        reducedMotion: state.reducedMotion,
        deviceTier: state.deviceTier,
        spriteRenderMode: state.spriteRenderMode,
        masterLoopActive: Boolean(state.masterLoopActive),
        tvTimerActive: Boolean(state.tvPreviewTimer),
        camera: Cam() ? Cam().getState() : null,
        coinLamps: AF() ? AF().getLitGameIds(edId) : [],
        cast: castSummary,
        steamCount: state.steamPuffs.length,
        videoCount: document.querySelectorAll("video").length,
        activeVideoDecoders: Array.from(document.querySelectorAll("video")).filter((v) => !v.paused && v.readyState >= 2).length
      };
    },
    getTypingState() {
      return {
        active: state.typingActive,
        who: state.typingWho,
        shown: state.typingShownCount,
        total: state.typingFullText.length,
        fullText: state.typingFullText
      };
    },
    completeTyping,
    zoomToCrt,
    panCrt,
    zoomToTv,
    pullBack: () => pullBackToWorkshop(false),
    openCharacter: (who) => openCharacterBalloon(who, { source: "qa" }),
    petMastiff,
    triggerSpin,
    setCharFrame(who, frameIdx) {
      const cs = state.cast[who];
      if (!cs || !cs.ready) return false;
      if (frameIdx == null) {
        cs.manualLockFrame = null;
        return true;
      }
      cs.manualLockFrame = frameIdx;
      drawCharFrame(who, frameIdx);
      return true;
    },
    setMaliTurn(val) {
      const cs = state.cast.mali;
      if (!cs || !cs.ready) return false;
      if (val == null) {
        cs.manualTurnLock = null;
        return true;
      }
      const n = Number(val);
      if (!Number.isFinite(n)) return false;
      const clamped = Math.max(0, Math.min(1, n));
      cs.manualTurnLock = clamped;
      cs.turnPos = clamped;
      cs.manualLockFrame = null;
      cs.seqQueue = [];
      stepCharacter("mali", performance.now(), 0.016);
      return true;
    },
    setMastiffGlow(val) {
      const cs = state.cast.mastiff;
      if (!cs || !cs.ready) return false;
      if (val == null) {
        cs.manualGlowLock = null;
        return true;
      }
      const n = Number(val);
      if (!Number.isFinite(n)) return false;
      const clamped = Math.max(0, Math.min(1, n));
      cs.manualGlowLock = clamped;
      cs.eyeGlow = clamped;
      drawCharFrame("mastiff", cs.currentFrame);
      return true;
    },
    simulateTabReturn: simulateTabReturnForQa,
    getAnalyticsSummary: () => (A() ? A().getSummary() : null)
  };

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  async function init() {
    state.deviceTier = detectDeviceTier(state.reducedMotion);
    state.spriteRenderMode = detectSpriteRenderMode();
    readTokenPalette();

    if (AF()) {
      AF().init({
        storageKey: "chubby_boys_arcade_v2_prefs",
        lampStorageKey: "chubby_boys_arcade_v2_lamps",
        onSfxChange: syncSoundButton
      });
    }
    syncSoundButton();

    if (Cam()) {
      Cam().init({
        stageEl: dom.stage,
        cabinetEl: dom.cabinet,
        svgDefsEl: dom.svgDefs,
        onFrame: positionProjectedOverlays,
        isPortrait: isPortraitLayout,
        reducedMotion: state.reducedMotion
      });
      Cam().setParallaxEnabled(!isPortraitLayout() && !state.reducedMotion);
    }

    mountCoinLamps();
    bindEvents();

    try {
      const resp = await fetch(EDITION_URL, { cache: "no-cache" });
      if (resp.ok) state.edition = await resp.json();
    } catch (_err) {}

    if (!state.edition) {
      state.edition = { edition_id: "issue-01", code: "Issue 01", games: [] };
    }

    hydrateCabinetFromEdition();
    startTvOverviewCycle();
    drawFounderTvCanvas(0, true);

    const intent = parseHashIntent();
    const arrivalGame = intent && intent.type === "game" ? findLiveGameById(intent.id) : null;
    if (A()) A().initSession({ edition: state.edition, arrivalGame });

    loadTvGeometry();
    loadAllCharactersAndVents();

    if (Cam()) Cam().snapToView("workshop", 0);
    startAmbientCabinetVideos();

    if (intent) applyHashRoute(false);

    startMasterLoop();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
