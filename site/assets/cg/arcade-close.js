/* Chubby Boys Arcade — Production A-Close Desktop & Portrait Mobile Controller
 * - Exact 1672x941 coordinate lock on unmodified /arcade/assets/close/A-Close.png
 * - Dynamic 5-slot manifest hydration from /arcade/editions/issue-01.json (live vs reserved)
 * - Separate physical slot geometry (0..4) and live cycling order (liveGames)
 * - Instant posters + deferred video fade-in (readyState >= 2); respects prefers-reduced-motion
 * - Full hash/query/history back navigation (#game=, ?game=, #tv=, #character=) with focus & scroll restore
 * - Intact A-Close cabinet + portrait mobile roster rail & thumb controls
 * - Single-owner /assets/cg/arcade-analytics.js Umami integration; ZERO literal colour strings
 */

(function () {
  "use strict";

  const EDITION_URL = "/arcade/editions/issue-01.json";
  const STORAGE_KEY = "chubby_boys_arcade_close_prefs";
  const PRESERVED_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref", "qa_no_track"];
  const STAGE_W = 1672;
  const STAGE_H = 941;
  const PANE_GEOM = [
    { x: 278, y: 171, w: 538, h: 266, focus: "48% 50%" },
    { x: 861, y: 171, w: 535, h: 266, focus: "50% 50%" },
    { x: 244, y: 478, w: 374, h: 281, focus: "55% 50%" },
    { x: 650, y: 478, w: 373, h: 281, focus: "50% 50%" },
    { x: 1055, y: 478, w: 373, h: 281, focus: "50% 50%" }
  ];
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const state = {
    edition: null,
    view: "workshop", // "workshop" | "game" | "tv" | "character"
    activeGameId: null,
    highlightLiveIdx: -1, // -1 = resting; 0..liveGames.length-1 when deck arrows/stick used
    tvGameId: null,
    tvBeatIdx: 0,
    charWho: null,
    reducedMotion: reducedMotionQuery.matches,
    spinning: false,
    sfxEnabled: false,
    scale: 1,
    tx: 0,
    ty: 0,
    savedReturn: { scrollY: 0, triggerEl: null, gameId: null },
    pendingManualCopy: null,
    listenersBound: false
  };

  const dom = {
    stage: document.getElementById("ac-stage"),
    cabinet: document.getElementById("ac-cabinet"),
    soundBtn: document.getElementById("ac-sound-btn"),
    screens: [0, 1, 2, 3, 4].map((i) => document.getElementById(`ac-screen-${i}`)),
    hlPaths: [0, 1, 2, 3, 4].map((i) => document.getElementById(`ac-hl-${i}`)),
    hitCrt: [0, 1, 2, 3, 4].map((i) => document.getElementById(`ac-hit-crt-${i}`)),
    hitPrev: document.getElementById("ac-hit-prev"),
    hitStick: document.getElementById("ac-hit-stick"),
    hitSpin: document.getElementById("ac-hit-spin"),
    hitNext: document.getElementById("ac-hit-next"),
    hitTv: document.getElementById("ac-hit-tv"),
    hitMarley: document.getElementById("ac-hit-marley"),
    hitNell: document.getElementById("ac-hit-nell"),
    hitMastiff: document.getElementById("ac-hit-mastiff"),
    mobileCards: document.getElementById("ac-mobile-cards"),
    mobileReserved: document.getElementById("ac-mobile-reserved"),
    mobileSpin: document.getElementById("ac-m-spin"),
    mobileTv: document.getElementById("ac-m-tv"),
    mobileMarley: document.getElementById("ac-m-marley"),
    mobileNell: document.getElementById("ac-m-nell"),
    mobileMastiff: document.getElementById("ac-m-mastiff"),
    toast: document.getElementById("ac-toast"),
    copyFallback: document.getElementById("ac-copy-fallback"),
    copyFallbackHint: document.getElementById("ac-copy-fallback-hint"),
    copyFallbackInput: document.getElementById("ac-copy-fallback-input"),
    copyFallbackClose: document.getElementById("ac-copy-fallback-close"),
    // Character bubble (Marley / Nell)
    charOverlay: document.getElementById("ac-char-overlay"),
    charWho: document.getElementById("ac-char-who"),
    charSub: document.getElementById("ac-char-sub"),
    charClose: document.getElementById("ac-char-close"),
    charLine: document.getElementById("ac-char-line"),
    charCraft: document.getElementById("ac-char-craft"),
    charCraftTitle: document.getElementById("ac-char-craft-title"),
    charCraftDesc: document.getElementById("ac-char-craft-desc"),
    charOpenGame: document.getElementById("ac-char-open-game"),
    charOpenTv: document.getElementById("ac-char-open-tv"),
    // Game modal
    gameStage: document.getElementById("ac-game-stage"),
    gameShell: document.getElementById("ac-game-shell"),
    gameBack: document.getElementById("ac-game-back"),
    gameShare: document.getElementById("ac-game-share"),
    gamePoster: document.getElementById("ac-game-poster"),
    gameVideo: document.getElementById("ac-game-video"),
    gameTitle: document.getElementById("ac-game-title"),
    gameCredit: document.getElementById("ac-game-credit"),
    gameVerdict: document.getElementById("ac-game-verdict"),
    gamePlayBtn: document.getElementById("ac-game-play-btn"),
    gameSubactions: document.getElementById("ac-game-subactions"),
    gameDesktopBadge: document.getElementById("ac-game-desktop-badge"),
    gameCopyUrl: document.getElementById("ac-game-copy-url"),
    gameContactRow: document.getElementById("ac-game-contact-row"),
    gameDiscordPill: document.getElementById("ac-game-discord-pill"),
    gameDiscordHandle: document.getElementById("ac-game-discord-handle"),
    gameDiscordCopy: document.getElementById("ac-game-discord-copy"),
    gameDiscordInvite: document.getElementById("ac-game-discord-invite"),
    gameTvEntry: document.getElementById("ac-game-tv-entry"),
    gameTvAvatar: document.getElementById("ac-game-tv-avatar"),
    gameTvKicker: document.getElementById("ac-game-tv-kicker"),
    gameTvHook: document.getElementById("ac-game-tv-hook"),
    gameCounter: document.getElementById("ac-game-counter"),
    gamePrev: document.getElementById("ac-game-prev"),
    gameNext: document.getElementById("ac-game-next"),
    // Founder TV modal
    tvStage: document.getElementById("ac-tv-stage"),
    tvShell: document.getElementById("ac-tv-shell"),
    tvBack: document.getElementById("ac-tv-back"),
    tvChannels: document.getElementById("ac-tv-channels"),
    tvShare: document.getElementById("ac-tv-share"),
    tvAvatar: document.getElementById("ac-tv-avatar"),
    tvCh: document.getElementById("ac-tv-ch"),
    tvGameName: document.getElementById("ac-tv-game-name"),
    tvCreatorName: document.getElementById("ac-tv-creator-name"),
    tvPrompt: document.getElementById("ac-tv-prompt"),
    tvContactRow: document.getElementById("ac-tv-contact-row"),
    tvDiscordPill: document.getElementById("ac-tv-discord-pill"),
    tvDiscordHandle: document.getElementById("ac-tv-discord-handle"),
    tvDiscordCopy: document.getElementById("ac-tv-discord-copy"),
    tvDiscordInvite: document.getElementById("ac-tv-discord-invite"),
    tvQ: document.getElementById("ac-tv-q"),
    tvA: document.getElementById("ac-tv-a"),
    tvPrevQ: document.getElementById("ac-tv-prev-q"),
    tvQCounter: document.getElementById("ac-tv-q-counter"),
    tvNextQ: document.getElementById("ac-tv-next-q"),
    tvDesktopBadge: document.getElementById("ac-tv-desktop-badge"),
    tvCopyUrl: document.getElementById("ac-tv-copy-url"),
    tvViewGame: document.getElementById("ac-tv-view-game"),
    tvPlayBtn: document.getElementById("ac-tv-play-btn")
  };

  function A() {
    return window.ArcadeAnalytics || window.ArcadeAnalyticsV32 || null;
  }

  function isPortraitLayout() {
    return window.matchMedia("(max-width: 760px), (max-aspect-ratio: 11/10)").matches;
  }

  function isCoarseTouchOnly() {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const fine = window.matchMedia("(any-pointer: fine)").matches;
    if (coarse && !fine) return true;
    if (navigator.maxTouchPoints > 0 && !fine) return true;
    return false;
  }

  function isLiveGame(g) {
    return Boolean(g && !g.is_reserved && g.status !== "reserved" && g.game_id && g.url);
  }

  function getLiveGames() {
    if (!state.edition || !Array.isArray(state.edition.games)) return [];
    return state.edition.games.filter(isLiveGame);
  }

  function physIndexOf(game) {
    if (!game) return 0;
    if (Number.isInteger(game.cabinet_position) && game.cabinet_position >= 1 && game.cabinet_position <= 5) {
      return game.cabinet_position - 1;
    }
    if (state.edition && Array.isArray(state.edition.games)) {
      const idx = state.edition.games.indexOf(game);
      if (idx >= 0) return idx;
    }
    return 0;
  }

  function findLiveGameById(gameId) {
    if (!gameId) return null;
    return getLiveGames().find((g) => g.game_id === gameId) || null;
  }

  function findLiveGameByParam(raw) {
    if (!raw) return null;
    const clean = String(raw).trim();
    return (
      getLiveGames().find(
        (g) =>
          g.game_id === clean ||
          g.slot === clean ||
          String(Number(g.slot)) === String(Number(clean))
      ) || null
    );
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // =========================================================================
  // UNIFORM 1672x941 STAGE SCALING (SNAPS TO EXACT 1.000 AT 1672x941)
  // =========================================================================
  function fitCabinet() {
    if (!dom.stage || !dom.cabinet) return;
    const r = dom.stage.getBoundingClientRect();
    const sw = r.width || window.innerWidth;
    const sh = r.height || window.innerHeight;
    let scale = Math.min(sw / STAGE_W, sh / STAGE_H);
    let tx = Math.round((sw - STAGE_W * scale) / 2);
    let ty = Math.round((sh - STAGE_H * scale) / 2);

    if (Math.abs(scale - 1) < 0.0005 && Math.abs(tx) <= 1 && Math.abs(ty) <= 1) {
      scale = 1;
      tx = 0;
      ty = 0;
    }

    state.scale = scale;
    state.tx = tx;
    state.ty = ty;
    dom.cabinet.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  }

  // =========================================================================
  // PREFERENCES & OPTIONAL WEB AUDIO SYNTH (MUTED BY DEFAULT)
  // =========================================================================
  function loadPrefs() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.sfxEnabled === "boolean") state.sfxEnabled = parsed.sfxEnabled;
    } catch (_err) {}
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ sfxEnabled: state.sfxEnabled }));
    } catch (_err) {}
  }

  let audioCtx = null;

  function ensureAudio() {
    if (!state.sfxEnabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playTone(freq, duration, type, peak, delay) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak || 0.06, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const sfx = {
    click() { playTone(520, 0.045, "triangle", 0.05, 0); },
    open() { playTone(310, 0.075, "triangle", 0.05, 0); playTone(460, 0.095, "triangle", 0.055, 0.05); },
    close() { playTone(420, 0.065, "triangle", 0.045, 0); playTone(280, 0.08, "triangle", 0.045, 0.05); },
    tick(n) { playTone(320 + (n % 5) * 64, 0.04, "square", 0.036, 0); },
    lock() { playTone(523.25, 0.08, "triangle", 0.07, 0); playTone(783.99, 0.14, "triangle", 0.08, 0.08); },
    bark() { playTone(290, 0.085, "sawtooth", 0.06, 0); playTone(340, 0.09, "sawtooth", 0.065, 0.12); },
    launch() { playTone(440, 0.07, "triangle", 0.07, 0); playTone(660, 0.14, "triangle", 0.08, 0.07); }
  };

  function syncSoundButton() {
    if (!dom.soundBtn) return;
    dom.soundBtn.setAttribute("aria-pressed", state.sfxEnabled ? "true" : "false");
    const lab = dom.soundBtn.querySelector("[data-sound-label]");
    if (lab) lab.textContent = state.sfxEnabled ? "Sound on" : "Sound off";
  }

  let toastTimer = null;
  function showToast(msg, ms) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { dom.toast.hidden = true; }, ms || 2400);
  }

  // =========================================================================
  // HONEST ASYNC COPY & SHARE (NEVER FIRES arcade_outbound_launch)
  // =========================================================================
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
        sfx.click();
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
      ta.setSelectionRange(0, text.length);
      execOk = Boolean(document.execCommand && document.execCommand("copy"));
    } catch (_err) {
      execOk = false;
    } finally {
      if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
    }

    if (execOk) {
      closeCopyFallback();
      sfx.click();
      showToast(successMsg || "Copied", 2200);
      if (shareMeta && A()) A().trackShare(shareMeta.edition, shareMeta.game, shareMeta.surface, text, "exec_command_fallback");
      return { ok: true, method: "exec_command_fallback", text };
    }

    state.pendingManualCopy = { text, successMsg, shareMeta };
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
  // DYNAMIC 5-SLOT CABINET & MOBILE ROSTER HYDRATION
  // =========================================================================
  function getCabinetLiveVideos() {
    return dom.screens
      .filter((el) => el && el.classList.contains("is-live"))
      .map((el) => el.querySelector(".ac-video"))
      .filter(Boolean);
  }

  function wakeVideo(videoEl) {
    if (!videoEl || state.reducedMotion) return;
    const src = videoEl.dataset.src;
    if (!src) return;
    if (!videoEl.getAttribute("src")) {
      videoEl.addEventListener(
        "loadeddata",
        () => {
          if (videoEl.readyState >= 2) videoEl.classList.add("is-ready");
        },
        { once: true }
      );
      videoEl.addEventListener(
        "error",
        () => {
          videoEl.classList.remove("is-ready");
        },
        { once: true }
      );
      videoEl.preload = "auto";
      videoEl.src = src;
      videoEl.load();
    } else if (videoEl.readyState >= 2) {
      videoEl.classList.add("is-ready");
    }
    const p = videoEl.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  }

  function startAmbientCabinetVideos() {
    if (state.reducedMotion || state.view !== "workshop") return;
    getCabinetLiveVideos().forEach((v) => wakeVideo(v));
  }

  function pauseAmbientCabinetVideos() {
    getCabinetLiveVideos().forEach((v) => {
      try { v.pause(); } catch (_err) {}
    });
  }

  function syncHighlightUi(spinPhysIdx) {
    const live = getLiveGames();
    const activePhysIdx =
      spinPhysIdx != null
        ? spinPhysIdx
        : state.highlightLiveIdx >= 0 && live[state.highlightLiveIdx]
          ? physIndexOf(live[state.highlightLiveIdx])
          : -1;

    dom.screens.forEach((screenEl, idx) => {
      if (!screenEl) return;
      const isLive = screenEl.classList.contains("is-live");
      const active = isLive && idx === activePhysIdx;
      screenEl.classList.toggle("is-active", active);
      const hl = dom.hlPaths[idx];
      if (hl) {
        hl.classList.toggle("is-active", active && spinPhysIdx == null);
        hl.classList.toggle("is-spin", active && spinPhysIdx != null);
      }
    });
  }

  function hydrateSlot(physIdx, game) {
    const screenEl = dom.screens[physIdx];
    const hitBtn = dom.hitCrt[physIdx];
    const geom = PANE_GEOM[physIdx];
    if (!screenEl || !geom) return;

    const glassSvg = screenEl.querySelector(".ac-glass");
    const slotLabel = String(physIdx + 1).padStart(2, "0");

    if (isLiveGame(game)) {
      const focusPos = game.cabinet_focus || geom.focus || "50% 50%";
      screenEl.classList.add("is-live");
      screenEl.classList.remove("is-reserved");
      screenEl.removeAttribute("aria-disabled");
      screenEl.removeAttribute("aria-label");
      screenEl.dataset.gameId = game.game_id;

      // Remove any reserved standby node if previously reserved
      const oldStandby = screenEl.querySelector(".ac-standby");
      if (oldStandby) oldStandby.remove();

      let pane = screenEl.querySelector(".ac-pane");
      if (!pane) {
        pane = document.createElement("div");
        pane.className = "ac-pane";
        pane.style.left = `${geom.x}px`;
        pane.style.top = `${geom.y}px`;
        pane.style.width = `${geom.w}px`;
        pane.style.height = `${geom.h}px`;
        pane.innerHTML = `
          <img class="ac-poster" alt="" width="1280" height="720">
          <video class="ac-video" muted loop playsinline preload="none" aria-hidden="true"></video>
          <div class="ac-crt-caption" aria-hidden="true">
            <span class="ac-crt-title"></span>
            <span class="ac-crt-creator"></span>
          </div>`;
        screenEl.insertBefore(pane, glassSvg || null);
      }

      const poster = pane.querySelector(".ac-poster");
      const video = pane.querySelector(".ac-video");
      const titleEl = pane.querySelector(".ac-crt-title");
      const creatorEl = pane.querySelector(".ac-crt-creator");

      if (poster) {
        if (poster.getAttribute("src") !== game.preview_poster) poster.src = game.preview_poster;
        poster.alt = `${game.title} gameplay`;
        poster.style.objectPosition = focusPos;
      }
      if (video) {
        video.dataset.src = game.preview_video;
        video.style.objectPosition = focusPos;
      }
      if (titleEl) titleEl.textContent = game.title;
      if (creatorEl) creatorEl.textContent = game.creator;

      if (hitBtn) {
        hitBtn.disabled = false;
        hitBtn.removeAttribute("aria-disabled");
        hitBtn.removeAttribute("tabindex");
        hitBtn.dataset.openGame = game.game_id;
        hitBtn.setAttribute("aria-label", `Open ${game.title} by ${game.creator}`);
        const sr = hitBtn.querySelector(".ac-sr");
        if (sr) sr.textContent = game.title;
      }
    } else {
      screenEl.classList.remove("is-live", "is-hovered", "is-active");
      screenEl.classList.add("is-reserved");
      screenEl.setAttribute("aria-disabled", "true");
      screenEl.setAttribute("aria-label", `Slot ${slotLabel} coming soon`);
      delete screenEl.dataset.gameId;

      const oldPane = screenEl.querySelector(".ac-pane");
      if (oldPane) oldPane.remove();

      let standby = screenEl.querySelector(".ac-standby");
      if (!standby) {
        standby = document.createElement("div");
        standby.className = "ac-standby";
        standby.style.left = `${geom.x}px`;
        standby.style.top = `${geom.y}px`;
        standby.style.width = `${geom.w}px`;
        standby.style.height = `${geom.h}px`;
        standby.innerHTML = `<span class="ac-standby-slot" aria-hidden="true">Slot ${slotLabel}</span><span class="ac-standby-label"></span>`;
        screenEl.insertBefore(standby, glassSvg || null);
      }
      const labelEl = standby.querySelector(".ac-standby-label");
      if (labelEl) labelEl.textContent = (game && game.label) || "Coming soon";

      if (hitBtn) {
        hitBtn.disabled = true;
        hitBtn.setAttribute("aria-disabled", "true");
        hitBtn.setAttribute("tabindex", "-1");
        delete hitBtn.dataset.openGame;
        hitBtn.setAttribute("aria-label", `Slot ${slotLabel} coming soon`);
      }
    }
  }

  function renderMobileRail() {
    if (!dom.mobileCards || !state.edition) return;
    const live = getLiveGames();
    dom.mobileCards.innerHTML = live
      .map((g) => {
        const slot = escapeHtml(g.slot || String(physIndexOf(g) + 1).padStart(2, "0"));
        return `
          <button type="button" class="ac-mcard" data-open-game="${escapeHtml(g.game_id)}" aria-label="Open ${escapeHtml(g.title)} by ${escapeHtml(g.creator)}">
            <img class="ac-mcard-thumb" src="${escapeHtml(g.preview_poster)}" alt="" width="112" height="63">
            <span class="ac-mcard-body">
              <span class="ac-mcard-kicker">CRT ${slot} · ${escapeHtml(g.creator)} · ${escapeHtml(g.platform)}</span>
              <span class="ac-mcard-title">${escapeHtml(g.title)}</span>
              <span class="ac-mcard-verdict">${escapeHtml(g.editorial_verdict)}</span>
            </span>
          </button>`;
      })
      .join("");

    if (dom.mobileReserved) {
      const reservedSlots = (state.edition.games || [])
        .filter((g) => !isLiveGame(g))
        .map((g, i) => g.slot || String(i + 1).padStart(2, "0"));
      if (reservedSlots.length) {
        const joined =
          reservedSlots.length > 2
            ? `Slots ${reservedSlots[0]}–${reservedSlots[reservedSlots.length - 1]}`
            : reservedSlots.length === 2
              ? `Slots ${reservedSlots[0]} & ${reservedSlots[1]}`
              : `Slot ${reservedSlots[0]}`;
        dom.mobileReserved.textContent = `${joined} · Coming soon`;
        dom.mobileReserved.hidden = false;
      } else {
        dom.mobileReserved.hidden = true;
      }
    }
  }

  function hydrateCabinetFromEdition() {
    if (!state.edition || !Array.isArray(state.edition.games)) return;
    const byPhys = [null, null, null, null, null];
    state.edition.games.forEach((g, idx) => {
      const p = Number.isInteger(g.cabinet_position) && g.cabinet_position >= 1 && g.cabinet_position <= 5
        ? g.cabinet_position - 1
        : idx;
      if (p >= 0 && p < 5) byPhys[p] = g;
    });
    for (let i = 0; i < 5; i++) {
      hydrateSlot(i, byPhys[i]);
    }
    renderMobileRail();
  }

  // =========================================================================
  // CREDITS, CONTACTS, DEVICE NOTE & URL STATE
  // =========================================================================
  function formatCredit(game) {
    const parts = [game.creator, game.platform];
    if (game.engine_verified === true && game.engine) parts.push(game.engine);
    return parts.filter(Boolean).join(" · ");
  }

  function populateContacts(prefix, game) {
    const row = prefix === "tv" ? dom.tvContactRow : dom.gameContactRow;
    const pill = prefix === "tv" ? dom.tvDiscordPill : dom.gameDiscordPill;
    const handle = prefix === "tv" ? dom.tvDiscordHandle : dom.gameDiscordHandle;
    const copyBtn = prefix === "tv" ? dom.tvDiscordCopy : dom.gameDiscordCopy;
    const invite = prefix === "tv" ? dom.tvDiscordInvite : dom.gameDiscordInvite;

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

    row.hidden = !hasAny;
  }

  function syncDesktopOnlySubactions(game) {
    const showHint = Boolean(game && game.desktop_only === true && (isPortraitLayout() || isCoarseTouchOnly()));
    if (dom.gameSubactions && dom.gameDesktopBadge && dom.gameCopyUrl) {
      dom.gameDesktopBadge.hidden = !showHint;
      dom.gameCopyUrl.hidden = !showHint;
      dom.gameCopyUrl.dataset.copyUrl = (game && game.url) || "";
      dom.gameSubactions.hidden = !showHint;
    }
    if (dom.tvDesktopBadge && dom.tvCopyUrl) {
      dom.tvDesktopBadge.hidden = !showHint;
      dom.tvCopyUrl.hidden = !showHint;
      dom.tvCopyUrl.dataset.copyUrl = (game && game.url) || "";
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
    const edId = (state.edition && state.edition.edition_id) || "issue-01";
    const slot = game.slot || String(physIndexOf(game) + 1).padStart(2, "0");
    return `${window.location.origin}/arcade/share/${encodeURIComponent(edId)}-${encodeURIComponent(slot)}.html`;
  }

  function captureReturnState(triggerEl, gameId) {
    if (state.view === "workshop") {
      state.savedReturn = {
        scrollY: window.scrollY || document.documentElement.scrollTop || 0,
        triggerEl: triggerEl || document.activeElement || null,
        gameId: gameId || null
      };
    }
  }

  // =========================================================================
  // ZOOM-ORIGIN COMPUTATION FROM CLICKED CRT RECT
  // =========================================================================
  function setShellZoomOrigin(shellEl, sourceEl) {
    if (!shellEl) return;
    if (state.reducedMotion || !sourceEl || isPortraitLayout()) {
      shellEl.style.setProperty("--zoom-dx", "0px");
      shellEl.style.setProperty("--zoom-dy", "0px");
      shellEl.style.setProperty("--zoom-s", "1");
      return;
    }
    const r = sourceEl.getBoundingClientRect();
    if (!r.width || !r.height) {
      shellEl.style.setProperty("--zoom-dx", "0px");
      shellEl.style.setProperty("--zoom-dy", "0px");
      shellEl.style.setProperty("--zoom-s", "0.94");
      return;
    }
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const vcx = window.innerWidth / 2;
    const vcy = window.innerHeight / 2;
    const dx = Math.round(cx - vcx);
    const dy = Math.round(cy - vcy);
    const s = Math.max(0.24, Math.min(0.85, r.width / Math.min(1140, window.innerWidth - 40)));
    shellEl.style.setProperty("--zoom-dx", `${dx}px`);
    shellEl.style.setProperty("--zoom-dy", `${dy}px`);
    shellEl.style.setProperty("--zoom-s", s.toFixed(3));
  }

  // =========================================================================
  // FULL-SCREEN CRT GAME VIEW (UNCROPPED FULL FRAMING)
  // =========================================================================
  function openGameView(gameId, opts) {
    const options = opts || {};
    const game = findLiveGameById(gameId);
    if (!game) {
      closeAllModals(false);
      return;
    }

    const live = getLiveGames();
    const liveIdx = live.findIndex((g) => g.game_id === game.game_id);
    const physIdx = physIndexOf(game);
    captureReturnState(options.triggerEl || dom.hitCrt[physIdx], game.game_id);

    closeCopyFallback();
    dom.charOverlay.hidden = true;
    dom.tvStage.classList.remove("is-open");
    dom.tvStage.hidden = true;

    state.view = "game";
    state.activeGameId = game.game_id;
    state.highlightLiveIdx = liveIdx;
    state.charWho = null;
    dom.stage.dataset.view = "game";
    pauseAmbientCabinetVideos();
    syncHighlightUi(null);

    dom.gamePoster.src = game.preview_poster;
    dom.gamePoster.alt = `${game.title} gameplay preview`;
    dom.gameTitle.textContent = game.title;
    dom.gameCredit.textContent = formatCredit(game);
    dom.gameVerdict.textContent = game.editorial_verdict;
    dom.gameCounter.textContent = `${String(liveIdx + 1).padStart(2, "0")} / ${String(live.length).padStart(2, "0")}`;

    dom.gamePlayBtn.href = game.url;
    dom.gamePlayBtn.classList.toggle("is-cobalt", game.track === "ai");
    syncDesktopOnlySubactions(game);
    populateContacts("game", game);

    dom.gameTvAvatar.src = game.dev_portrait;
    dom.gameTvKicker.textContent = `Founder TV · ${game.creator}`;
    dom.gameTvHook.textContent = game.broadcast_prompt || game.editorial_verdict;

    // Instant poster underneath deferred video (fade-in only at readyState >= 2; full framing in modal!)
    dom.gameVideo.classList.remove("is-ready");
    if (dom.gameVideo.dataset.loadedSrc !== game.preview_video) {
      try {
        dom.gameVideo.pause();
        dom.gameVideo.removeAttribute("src");
        dom.gameVideo.dataset.loadedSrc = "";
      } catch (_err) {}
      if (!state.reducedMotion) {
        dom.gameVideo.src = game.preview_video;
        dom.gameVideo.dataset.loadedSrc = game.preview_video;
        dom.gameVideo.load();
      }
    } else if (dom.gameVideo.readyState >= 2 && !state.reducedMotion) {
      dom.gameVideo.classList.add("is-ready");
    }

    if (!state.reducedMotion) {
      const p = dom.gameVideo.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    }

    const originEl = options.fromCrt === false ? null : dom.hitCrt[physIdx] || options.triggerEl;
    setShellZoomOrigin(dom.gameShell, originEl);
    dom.gameStage.hidden = false;
    dom.gameStage.classList.remove("is-open");
    void dom.gameShell.offsetWidth;
    requestAnimationFrame(() => dom.gameStage.classList.add("is-open"));

    if (options.source !== "silent") sfx.open();
    if (A()) A().trackScreenSelect(state.edition, game, options.source || "click");
    if (options.pushHistory !== false) syncUrlHash(`#game=${encodeURIComponent(game.game_id)}`, true);

    dom.gameBack.focus({ preventScroll: true });
  }

  function stepGameView(delta) {
    const live = getLiveGames();
    if (!live.length) return;
    const cur = live.findIndex((g) => g.game_id === state.activeGameId);
    const nextIdx = (((cur === -1 ? 0 : cur) + delta) % live.length + live.length) % live.length;
    openGameView(live[nextIdx].game_id, { source: "glide", fromCrt: false, pushHistory: true });
  }

  // =========================================================================
  // FOUNDER TV MODAL (LIVE CHANNELS ONLY + DISTINCT PREV/NEXT QUESTION)
  // =========================================================================
  function renderTvChannels() {
    const live = getLiveGames();
    dom.tvChannels.innerHTML = "";
    live.forEach((g, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ac-tv-ch-btn";
      btn.setAttribute("role", "tab");
      btn.dataset.tvGameId = g.game_id;
      const selected = g.game_id === state.tvGameId;
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      btn.textContent = `CH ${String(idx + 1).padStart(2, "0")} · ${g.creator}`;
      dom.tvChannels.appendChild(btn);
    });
  }

  function renderTvContent(game, beatIdx, emitComplete) {
    const live = getLiveGames();
    const chNum = live.findIndex((g) => g.game_id === game.game_id) + 1;
    const qa = Array.isArray(game.qa) && game.qa.length ? game.qa : [["About this build", game.editorial_verdict]];
    const b = ((beatIdx % qa.length) + qa.length) % qa.length;
    state.tvBeatIdx = b;

    renderTvChannels();

    dom.tvCh.textContent = `CH ${String(chNum).padStart(2, "0")}`;
    dom.tvAvatar.src = game.dev_portrait;
    dom.tvAvatar.alt = `${game.creator} portrait`;
    dom.tvCreatorName.textContent = game.creator;
    dom.tvGameName.textContent = game.title;
    dom.tvPrompt.textContent = game.broadcast_prompt || "";
    populateContacts("tv", game);
    syncDesktopOnlySubactions(game);

    const [q, a] = qa[b];
    dom.tvQ.textContent = q;
    dom.tvA.textContent = a;
    dom.tvQCounter.textContent = `${b + 1} / ${qa.length}`;

    dom.tvPlayBtn.href = game.url;
    dom.tvPlayBtn.classList.toggle("is-cobalt", game.track === "ai");

    if (emitComplete && b === qa.length - 1 && A()) {
      A().trackTvComplete(state.edition, game, chNum);
    }
  }

  function openTvView(gameId, opts) {
    const options = opts || {};
    const live = getLiveGames();
    if (!live.length) return;
    const game = findLiveGameById(gameId) || findLiveGameById(state.tvGameId) || live[0];

    captureReturnState(options.triggerEl || dom.hitTv, game.game_id);

    closeCopyFallback();
    dom.charOverlay.hidden = true;
    try { dom.gameVideo.pause(); } catch (_err) {}
    dom.gameStage.classList.remove("is-open");
    dom.gameStage.hidden = true;

    state.view = "tv";
    state.tvGameId = game.game_id;
    state.charWho = null;
    dom.stage.dataset.view = "tv";
    pauseAmbientCabinetVideos();

    renderTvContent(game, 0, false);

    setShellZoomOrigin(dom.tvShell, options.triggerEl || dom.hitTv);
    dom.tvStage.hidden = false;
    dom.tvStage.classList.remove("is-open");
    void dom.tvShell.offsetWidth;
    requestAnimationFrame(() => dom.tvStage.classList.add("is-open"));

    if (options.source !== "silent") sfx.open();
    if (A()) A().trackTvOpen(state.edition, game, options.source || "tv");
    if (options.pushHistory !== false) syncUrlHash(`#tv=${encodeURIComponent(game.game_id)}`, true);

    dom.tvBack.focus({ preventScroll: true });
  }

  function switchTvChannel(gameId) {
    const live = getLiveGames();
    const game = findLiveGameById(gameId);
    if (!game) return;
    state.tvGameId = game.game_id;
    const chNum = live.findIndex((g) => g.game_id === game.game_id) + 1;
    sfx.click();
    renderTvContent(game, 0, false);
    syncUrlHash(`#tv=${encodeURIComponent(game.game_id)}`, false);
    if (A()) A().trackTvChannel(state.edition, game, chNum);
  }

  function stepTvQuestion(delta) {
    const game = findLiveGameById(state.tvGameId);
    if (!game) return;
    sfx.click();
    renderTvContent(game, state.tvBeatIdx + delta, delta > 0);
  }

  // =========================================================================
  // MARLEY BUBBLE & NELL WORKBENCH CRAFT SPOTLIGHT
  // =========================================================================
  function openCharacterView(who, opts) {
    const options = opts || {};
    const live = getLiveGames();
    if (!live.length || !state.edition) return;
    const isNell = who === "nell";
    captureReturnState(options.triggerEl || (isNell ? dom.hitNell : dom.hitMarley), null);

    closeCopyFallback();
    try { dom.gameVideo.pause(); } catch (_err) {}
    dom.gameStage.classList.remove("is-open");
    dom.gameStage.hidden = true;
    dom.tvStage.classList.remove("is-open");
    dom.tvStage.hidden = true;

    const order = isNell ? state.edition.nell_order : state.edition.mali_order;
    const pickIdx = (Array.isArray(order) && order.find((i) => isLiveGame(state.edition.games[i]))) ?? 0;
    const pickGame =
      state.edition.games[pickIdx] && isLiveGame(state.edition.games[pickIdx]) ? state.edition.games[pickIdx] : live[0];
    const slotNum = String(pickGame.cabinet_position || pickIdx + 1).padStart(2, "0");

    state.view = "character";
    state.charWho = isNell ? "nell" : "mali";
    dom.stage.dataset.view = "character";

    dom.charWho.textContent = isNell ? "Nell" : "Marley";
    dom.charWho.classList.toggle("is-nell", isNell);
    dom.charSub.textContent = isNell ? "Repair workbench" : "Combat and feel pick";
    dom.charLine.textContent = isNell ? pickGame.nell_line : pickGame.mali_line;

    if (isNell && state.edition.craft_spotlight && state.edition.craft_spotlight.title) {
      dom.charCraftTitle.textContent = state.edition.craft_spotlight.title;
      dom.charCraftDesc.textContent = state.edition.craft_spotlight.desc || "";
      dom.charCraft.hidden = false;
    } else {
      dom.charCraft.hidden = true;
    }

    dom.charOpenGame.textContent = isNell ? `Inspect CRT ${slotNum}` : `Open CRT ${slotNum}`;
    dom.charOpenGame.dataset.gameId = pickGame.game_id;
    dom.charOpenGame.dataset.who = isNell ? "nell" : "mali";
    dom.charOpenTv.dataset.gameId = pickGame.game_id;

    dom.charOverlay.hidden = false;
    if (options.source !== "silent") sfx.click();
    if (A()) {
      A().trackCharacterOpen(isNell ? "nell" : "mali", state.edition, pickGame);
      if (isNell) A().trackWorkbenchOpen(state.edition, pickGame, "nell");
    }
    if (options.pushHistory !== false) syncUrlHash(`#character=${isNell ? "nell" : "mali"}`, true);

    dom.charOpenGame.focus({ preventScroll: true });
  }

  function closeAllModals(updateUrl) {
    closeCopyFallback();
    try { dom.gameVideo.pause(); } catch (_err) {}
    dom.gameStage.classList.remove("is-open");
    dom.gameStage.hidden = true;
    dom.tvStage.classList.remove("is-open");
    dom.tvStage.hidden = true;
    dom.charOverlay.hidden = true;

    const wasOpen = state.view !== "workshop";
    state.view = "workshop";
    state.charWho = null;
    dom.stage.dataset.view = "workshop";
    if (wasOpen) sfx.close();
    if (A()) A().clearPendingAttributions();
    if (updateUrl !== false) syncUrlHash("", false);

    if (!state.reducedMotion) startAmbientCabinetVideos();

    const targetScrollY = state.savedReturn.scrollY || 0;
    const restore = () => {
      if (isPortraitLayout()) {
        window.scrollTo({ top: targetScrollY, left: 0, behavior: "instant" });
      }
      let focusTarget = state.savedReturn.triggerEl;
      if (!focusTarget || !document.contains(focusTarget) || focusTarget.offsetParent === null) {
        if (state.savedReturn.gameId) {
          const g = findLiveGameById(state.savedReturn.gameId);
          if (g) focusTarget = dom.hitCrt[physIndexOf(g)];
        }
      }
      if (focusTarget && typeof focusTarget.focus === "function") {
        focusTarget.focus({ preventScroll: true });
      }
    };
    restore();
    requestAnimationFrame(restore);
  }

  // =========================================================================
  // PHYSICAL DECK CONTROLS (ARROWS, JOYSTICK, SPIN — LIVE GAMES ONLY!)
  // =========================================================================
  function stepDeckHighlight(delta) {
    const live = getLiveGames();
    if (!live.length) return;
    if (state.highlightLiveIdx < 0) {
      state.highlightLiveIdx = delta >= 0 ? 0 : live.length - 1;
    } else {
      state.highlightLiveIdx = ((state.highlightLiveIdx + delta) % live.length + live.length) % live.length;
    }
    sfx.click();
    syncHighlightUi(null);
    const chosen = live[state.highlightLiveIdx];
    const slotNum = String(physIndexOf(chosen) + 1).padStart(2, "0");
    showToast(`CRT ${slotNum} · ${chosen.title}`, 1800);
  }

  function triggerSpin(triggerEl) {
    if (state.spinning) return;
    const live = getLiveGames();
    if (!live.length) return;

    state.spinning = true;
    sfx.click();

    const winnerLiveIdx = Math.floor(Math.random() * live.length);
    const winner = live[winnerLiveIdx];
    if (A()) A().trackSpinUse(state.edition, winner, false);

    if (state.reducedMotion) {
      state.spinning = false;
      state.highlightLiveIdx = winnerLiveIdx;
      syncHighlightUi(null);
      sfx.lock();
      openGameView(winner.game_id, { source: "spin", triggerEl: triggerEl || dom.hitSpin });
      return;
    }

    const totalSteps = Math.max(6, live.length * 3);
    const startOffset = ((winnerLiveIdx - (totalSteps % live.length)) + live.length) % live.length;
    let step = 0;

    function tick() {
      const liveIdx = (startOffset + step) % live.length;
      const physIdx = physIndexOf(live[liveIdx]);
      syncHighlightUi(physIdx);
      sfx.tick(step);
      step += 1;

      if (step <= totalSteps) {
        setTimeout(tick, Math.round(70 + Math.pow(step / totalSteps, 2) * 140));
      } else {
        state.spinning = false;
        state.highlightLiveIdx = winnerLiveIdx;
        syncHighlightUi(null);
        sfx.lock();
        setTimeout(() => {
          openGameView(winner.game_id, { source: "spin", triggerEl: triggerEl || dom.hitSpin });
        }, 160);
      }
    }
    tick();
  }

  function petMastiff() {
    sfx.bark();
    showToast("Furnace Mastiff puffed steam and perked up!", 2000);
  }

  // =========================================================================
  // SINGLE-ATTACHMENT EVENT LISTENERS
  // =========================================================================
  function bindEventsOnce() {
    if (state.listenersBound) return;
    state.listenersBound = true;

    // Top bar sound toggle
    dom.soundBtn.addEventListener("click", () => {
      state.sfxEnabled = !state.sfxEnabled;
      savePrefs();
      syncSoundButton();
      if (state.sfxEnabled) {
        ensureAudio();
        sfx.click();
        showToast("Workshop sound on", 1800);
      } else {
        showToast("Workshop sound off", 1800);
      }
    });

    // All 5 physical CRT hit buttons (only live slots are enabled; reserved stay disabled!)
    dom.hitCrt.forEach((btn, physIdx) => {
      if (!btn) return;
      const onEnter = () => {
        if (btn.disabled) return;
        if (dom.screens[physIdx]) dom.screens[physIdx].classList.add("is-hovered");
        if (dom.hlPaths[physIdx] && !state.spinning) dom.hlPaths[physIdx].classList.add("is-active");
      };
      const onLeave = () => {
        if (dom.screens[physIdx]) dom.screens[physIdx].classList.remove("is-hovered");
        const live = getLiveGames();
        const activePhys = state.highlightLiveIdx >= 0 && live[state.highlightLiveIdx] ? physIndexOf(live[state.highlightLiveIdx]) : -1;
        if (dom.hlPaths[physIdx] && activePhys !== physIdx && !state.spinning) {
          dom.hlPaths[physIdx].classList.remove("is-active");
        }
      };
      btn.addEventListener("pointerenter", onEnter);
      btn.addEventListener("focus", onEnter);
      btn.addEventListener("pointerleave", onLeave);
      btn.addEventListener("blur", onLeave);
      btn.addEventListener("click", () => {
        if (btn.disabled || !btn.dataset.openGame) return;
        openGameView(btn.dataset.openGame, { source: "click", triggerEl: btn });
      });
    });

    // Deck controls
    dom.hitPrev.addEventListener("click", () => stepDeckHighlight(-1));
    dom.hitNext.addEventListener("click", () => stepDeckHighlight(1));
    dom.hitStick.addEventListener("click", () => stepDeckHighlight(1));
    dom.hitSpin.addEventListener("click", () => triggerSpin(dom.hitSpin));

    // Cast & props on cabinet
    dom.hitTv.addEventListener("click", () => openTvView(state.tvGameId, { source: "tv", triggerEl: dom.hitTv }));
    dom.hitMarley.addEventListener("click", () => openCharacterView("mali", { triggerEl: dom.hitMarley }));
    dom.hitNell.addEventListener("click", () => openCharacterView("nell", { triggerEl: dom.hitNell }));
    dom.hitMastiff.addEventListener("click", () => petMastiff());

    // Portrait mobile roster rail & thumb controls
    if (dom.mobileCards) {
      dom.mobileCards.addEventListener("click", (ev) => {
        const card = ev.target.closest("[data-open-game]");
        if (!card) return;
        openGameView(card.dataset.openGame, { source: "click", triggerEl: card, fromCrt: false });
      });
    }
    if (dom.mobileSpin) dom.mobileSpin.addEventListener("click", () => triggerSpin(dom.mobileSpin));
    if (dom.mobileTv) dom.mobileTv.addEventListener("click", () => openTvView(state.tvGameId, { source: "tv", triggerEl: dom.mobileTv }));
    if (dom.mobileMarley) dom.mobileMarley.addEventListener("click", () => openCharacterView("mali", { triggerEl: dom.mobileMarley }));
    if (dom.mobileNell) dom.mobileNell.addEventListener("click", () => openCharacterView("nell", { triggerEl: dom.mobileNell }));
    if (dom.mobileMastiff) dom.mobileMastiff.addEventListener("click", () => petMastiff());

    // Character bubble controls
    dom.charClose.addEventListener("click", () => closeAllModals(true));
    dom.charOverlay.addEventListener("click", (ev) => {
      if (ev.target === dom.charOverlay) closeAllModals(true);
    });
    dom.charOpenGame.addEventListener("click", () => {
      const gid = dom.charOpenGame.dataset.gameId;
      const who = dom.charOpenGame.dataset.who || "mali";
      const game = findLiveGameById(gid);
      if (A() && game) A().trackRecommendationClick(who, state.edition, game, "crt");
      openGameView(gid, { source: who, pushHistory: true });
    });
    dom.charOpenTv.addEventListener("click", () => {
      const gid = dom.charOpenTv.dataset.gameId;
      const who = dom.charOpenGame.dataset.who || "mali";
      const game = findLiveGameById(gid);
      if (A() && game) A().trackRecommendationClick(who, state.edition, game, "tv");
      openTvView(gid, { source: who, pushHistory: true });
    });

    // Game modal controls
    dom.gameBack.addEventListener("click", () => closeAllModals(true));
    dom.gameStage.addEventListener("click", (ev) => {
      if (ev.target === dom.gameStage) closeAllModals(true);
    });
    dom.gamePrev.addEventListener("click", () => stepGameView(-1));
    dom.gameNext.addEventListener("click", () => stepGameView(1));
    dom.gameVideo.addEventListener("loadeddata", () => {
      if (dom.gameVideo.readyState >= 2) dom.gameVideo.classList.add("is-ready");
    });
    dom.gameVideo.addEventListener("error", () => {
      dom.gameVideo.classList.remove("is-ready");
    });

    dom.gameShare.addEventListener("click", () => {
      const game = findLiveGameById(state.activeGameId);
      if (!game) return;
      copyTextWithFallback(buildShareUrl(game), "Share link copied", "Press Ctrl+C to copy share link", {
        edition: state.edition,
        game,
        surface: "game_view"
      });
    });

    dom.gamePlayBtn.addEventListener("click", () => {
      const game = findLiveGameById(state.activeGameId);
      if (!game) return;
      try {
        if (A()) A().trackOutboundLaunch(state.edition, game, "crt");
      } catch (_err) {}
      sfx.launch();
    });

    if (dom.gameCopyUrl) {
      dom.gameCopyUrl.addEventListener("click", () => {
        copyTextWithFallback(dom.gameCopyUrl.dataset.copyUrl || "", "Game link copied", "Press Ctrl+C to copy game link", null);
      });
    }

    dom.gameDiscordCopy.addEventListener("click", () => {
      copyTextWithFallback(
        dom.gameDiscordCopy.dataset.copyValue || "",
        "Discord handle copied",
        "Press Ctrl+C to copy Discord handle",
        null
      );
    });

    dom.gameTvEntry.addEventListener("click", () => {
      openTvView(state.activeGameId, { source: "game_view", triggerEl: dom.gameTvEntry, pushHistory: true });
    });

    // Founder TV modal controls
    dom.tvBack.addEventListener("click", () => closeAllModals(true));
    dom.tvStage.addEventListener("click", (ev) => {
      if (ev.target === dom.tvStage) closeAllModals(true);
    });
    dom.tvChannels.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-tv-game-id]");
      if (btn) switchTvChannel(btn.dataset.tvGameId);
    });
    dom.tvShare.addEventListener("click", () => {
      const game = findLiveGameById(state.tvGameId);
      if (!game) return;
      copyTextWithFallback(buildShareUrl(game), "Share link copied", "Press Ctrl+C to copy share link", {
        edition: state.edition,
        game,
        surface: "tv"
      });
    });
    dom.tvPrevQ.addEventListener("click", () => stepTvQuestion(-1));
    dom.tvNextQ.addEventListener("click", () => stepTvQuestion(1));
    dom.tvViewGame.addEventListener("click", () => {
      openGameView(state.tvGameId, { source: "tv_view_game", fromCrt: false, pushHistory: true });
    });
    dom.tvPlayBtn.addEventListener("click", () => {
      const game = findLiveGameById(state.tvGameId);
      if (!game) return;
      try {
        if (A()) A().trackOutboundLaunch(state.edition, game, "tv");
      } catch (_err) {}
      sfx.launch();
    });
    if (dom.tvCopyUrl) {
      dom.tvCopyUrl.addEventListener("click", () => {
        copyTextWithFallback(dom.tvCopyUrl.dataset.copyUrl || "", "Game link copied", "Press Ctrl+C to copy game link", null);
      });
    }
    dom.tvDiscordCopy.addEventListener("click", () => {
      copyTextWithFallback(
        dom.tvDiscordCopy.dataset.copyValue || "",
        "Discord handle copied",
        "Press Ctrl+C to copy Discord handle",
        null
      );
    });

    // Manual copy fallback controls
    dom.copyFallbackClose.addEventListener("click", () => closeCopyFallback());
    dom.copyFallbackInput.addEventListener("copy", () => {
      const pending = state.pendingManualCopy;
      if (!pending) return;
      state.pendingManualCopy = null;
      sfx.click();
      showToast(pending.successMsg || "Copied", 2200);
      if (pending.shareMeta && A()) {
        A().trackShare(
          pending.shareMeta.edition,
          pending.shareMeta.game,
          pending.shareMeta.surface,
          pending.text,
          "manual_copy_fallback"
        );
      }
      closeCopyFallback();
    });

    // Keyboard navigation (workshop controls and modal navigation only)
    window.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        if (dom.copyFallback && !dom.copyFallback.hidden) {
          ev.preventDefault();
          closeCopyFallback();
          return;
        }
        if (state.view !== "workshop") {
          ev.preventDefault();
          closeAllModals(true);
        }
        return;
      }

      const tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea") return;

      if (state.view === "game") {
        if (ev.key === "ArrowLeft") { ev.preventDefault(); stepGameView(-1); return; }
        if (ev.key === "ArrowRight") { ev.preventDefault(); stepGameView(1); return; }
      } else if (state.view === "tv") {
        if (ev.key === "ArrowLeft") { ev.preventDefault(); stepTvQuestion(-1); return; }
        if (ev.key === "ArrowRight") { ev.preventDefault(); stepTvQuestion(1); return; }
      } else if (state.view === "workshop") {
        if (ev.key === "ArrowLeft") { ev.preventDefault(); stepDeckHighlight(-1); return; }
        if (ev.key === "ArrowRight") { ev.preventDefault(); stepDeckHighlight(1); return; }
        if (ev.key === "Enter" && state.highlightLiveIdx >= 0 && document.activeElement === document.body) {
          const live = getLiveGames();
          const chosen = live[state.highlightLiveIdx];
          if (chosen) {
            ev.preventDefault();
            openGameView(chosen.game_id, { source: "keyboard", triggerEl: dom.hitCrt[physIndexOf(chosen)] });
          }
        }
      }
    });

    // Genuine return from external game
    window.addEventListener("blur", () => {
      if (A()) A().markTabHiddenOrBlurred();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        if (A()) A().markTabHiddenOrBlurred();
      } else if (document.visibilityState === "visible" && A()) {
        const vs = A().getVisitState();
        const dep = vs && vs.pending_departure;
        if (!dep) return;
        const game = findLiveGameById(dep.game_id);
        if (game) A().consumeGenuineGameReturn(state.edition, game);
      }
    });

    const onResize = () => {
      fitCabinet();
      if (state.view === "game") syncDesktopOnlySubactions(findLiveGameById(state.activeGameId));
      else if (state.view === "tv") syncDesktopOnlySubactions(findLiveGameById(state.tvGameId));
    };
    window.addEventListener("resize", onResize);
    if (typeof ResizeObserver === "function" && dom.stage) {
      new ResizeObserver(fitCabinet).observe(dom.stage);
    }

    window.addEventListener("popstate", () => applyRoute(false));
    window.addEventListener("hashchange", () => applyRoute(false));
    reducedMotionQuery.addEventListener("change", (ev) => {
      state.reducedMotion = ev.matches;
      if (state.reducedMotion) pauseAmbientCabinetVideos();
      else if (state.view === "workshop") startAmbientCabinetVideos();
    });
  }

  function parseRoute() {
    const params = new URLSearchParams(window.location.search || "");
    const hash = window.location.hash || "";

    const gameHash = /^#game=([^&]+)/i.exec(hash);
    if (gameHash) {
      const g = findLiveGameByParam(decodeURIComponent(gameHash[1]));
      if (g) return { type: "game", game: g };
    }
    const tvHash = /^#tv=([^&]+)/i.exec(hash);
    if (tvHash) {
      const g = findLiveGameByParam(decodeURIComponent(tvHash[1]));
      if (g) return { type: "tv", game: g };
    }
    const charHash = /^#character=(mali|marley|nell)$/i.exec(hash);
    if (charHash) {
      const who = charHash[1].toLowerCase() === "nell" ? "nell" : "mali";
      return { type: "character", who };
    }
    const qGame = params.get("game");
    if (qGame) {
      const g = findLiveGameByParam(qGame);
      if (g) return { type: "game", game: g };
    }
    return { type: "workshop" };
  }

  function applyRoute(isInitial) {
    const route = parseRoute();
    if (route.type === "game") {
      if (state.view !== "game" || state.activeGameId !== route.game.game_id) {
        openGameView(route.game.game_id, {
          source: isInitial ? "deeplink" : "silent",
          fromCrt: false,
          pushHistory: false
        });
      }
      return;
    }
    if (route.type === "tv") {
      if (state.view !== "tv" || state.tvGameId !== route.game.game_id) {
        openTvView(route.game.game_id, {
          source: isInitial ? "deeplink" : "silent",
          pushHistory: false
        });
      }
      return;
    }
    if (route.type === "character") {
      if (state.view !== "character" || state.charWho !== route.who) {
        openCharacterView(route.who, { source: "silent", pushHistory: false });
      }
      return;
    }
    if (state.view !== "workshop") {
      closeAllModals(false);
    }
  }

  async function init() {
    loadPrefs();
    syncSoundButton();
    fitCabinet();
    bindEventsOnce();

    const resp = await fetch(EDITION_URL, { cache: "no-cache" });
    if (!resp.ok) throw new Error(`Failed loading ${EDITION_URL}: ${resp.status}`);
    state.edition = await resp.json();
    hydrateCabinetFromEdition();

    const initialRoute = parseRoute();
    const arrivalGame = initialRoute.type === "game" ? initialRoute.game : null;
    if (A()) {
      A().initSession({
        edition: state.edition,
        arrivalGame,
        theme: "d"
      });
    }

    if (initialRoute.type !== "workshop") {
      applyRoute(true);
    } else if (!state.reducedMotion) {
      requestAnimationFrame(() => {
        setTimeout(startAmbientCabinetVideos, 80);
      });
    }

    window.__ARCADE_CLOSE__ = {
      getEditionId: () => (state.edition ? state.edition.edition_id : null),
      getView: () => state.view,
      getActiveGameId: () => state.activeGameId,
      getHighlightIdx: () => state.highlightLiveIdx,
      getTvState: () => ({ gameId: state.tvGameId, beatIdx: state.tvBeatIdx }),
      getTransform: () => ({ scale: state.scale, tx: state.tx, ty: state.ty }),
      getLiveGames: () => getLiveGames().map((g) => g.game_id),
      getScreenSummary: () =>
        dom.screens.map((el, idx) => {
          const v = el ? el.querySelector(".ac-video") : null;
          const p = el ? el.querySelector(".ac-poster") : null;
          const hit = dom.hitCrt[idx];
          return {
            slot: idx + 1,
            isLive: Boolean(el && el.classList.contains("is-live")),
            isReserved: Boolean(el && el.classList.contains("is-reserved")),
            hitEnabled: Boolean(hit && !hit.disabled),
            gameId: el ? el.dataset.gameId || null : null,
            posterComplete: Boolean(p && p.complete && p.naturalWidth > 0),
            videoReady: Boolean(v && v.classList.contains("is-ready")),
            videoPaused: Boolean(v ? v.paused : true)
          };
        }),
      getHitRects: () => {
        const out = {};
        document.querySelectorAll(".ac-hit").forEach((el) => {
          if (el.disabled) return;
          const r = el.getBoundingClientRect();
          out[el.dataset.hit] = {
            left: Math.round(r.left),
            top: Math.round(r.top),
            right: Math.round(r.right),
            bottom: Math.round(r.bottom),
            width: Math.round(r.width),
            height: Math.round(r.height)
          };
        });
        return out;
      },
      fitCabinet,
      openGameView,
      openTvView,
      openCharacterView,
      closeAllModals: () => closeAllModals(true),
      triggerSpin
    };
  }

  init().catch((err) => {
    console.error("[Chubby Boys Arcade A-Close] Init failed:", err);
  });
})();
