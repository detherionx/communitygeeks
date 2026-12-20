/* Chubby Boys Arcade — Production Theme D Living Workshop Engine
 * Self-contained public route (/arcade/) built on PixiJS v8:
 *   - Theme D light workshop locked (instant-boot viewport-matched WebP backdrop)
 *   - Deferred video loading: posters render first; zero <video> src at initial parse
 *   - Strict two-game Opening Edition (CRT 01 & 02 live; CRT 03-05 dim non-interactive "Coming soon")
 *   - Genuine Astroturfed Furnace Mastiff frame-bank animation (strictly uniform scale, zero stretch)
 *   - Creator Discord contacts, mobile "Desktop required" + "Copy game link", honest async Share fallback
 *   - Zero literal colour strings (all Canvas2D fills read from /assets/cg/tokens.css; PixiJS uses 0x ints)
 */

(function () {
  "use strict";

  const VISUAL_STORAGE_KEY = "chubby_boys_arcade_visual";
  const ASSETS_BASE = "/arcade/assets";
  const EDITION_URL = "/arcade/editions/issue-01.json";
  const MOBILE_BREAKPOINT = 760;
  const CAMERA_TWEEN_MS = 400;
  const PRESERVED_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref"];

  const FALLBACK_DESKTOP = {
    bg: "themes/room-d.webp",
    mask: "themes/mask-d.webp",
    worldW: 2560,
    worldH: 1440,
    screens: [
      { id: "01", index: 0, x: 708, y: 355, w: 347, h: 248, lamp: { x: 882, y: 620 } },
      { id: "02", index: 1, x: 1107, y: 354, w: 343, h: 248, lamp: { x: 1278, y: 620 } },
      { id: "03", index: 2, x: 1503, y: 354, w: 347, h: 248, lamp: { x: 1676, y: 620 } },
      { id: "04", index: 3, x: 695, y: 666, w: 555, h: 246, lamp: { x: 972, y: 928 } },
      { id: "05", index: 4, x: 1308, y: 666, w: 556, h: 246, lamp: { x: 1586, y: 928 } }
    ],
    tv: {
      screenRect: { x: 213, y: 772, w: 198, h: 184 },
      mediaRect: { x: 205, y: 764, w: 214, h: 200 },
      bezelRect: { x: 115, y: 730, w: 380, h: 275 },
      hitRect: { x: 85, y: 655, w: 420, h: 625 }
    },
    workbench: {
      hitRect: { x: 2015, y: 760, w: 540, h: 590 },
      monitorRect: { x: 2314, y: 840, w: 105, h: 97 },
      monitorMediaRect: { x: 2308, y: 834, w: 117, h: 109 }
    },
    controls: {
      joystick: { x: 1034, y: 870, w: 103, h: 123 },
      spin: { x: 1402, y: 931, w: 142, h: 99 }
    },
    cast: {
      mali: { x: 524, y: 1396, height: 572, idleFlipX: true, talkFlipX: false, hitRect: { x: 394, y: 824, w: 260, h: 575 } },
      nell: { x: 2095, y: 1388, height: 528, workFlipX: false, talkFlipX: false, hitRect: { x: 1970, y: 860, w: 250, h: 530 } },
      ciStart: { x: 798, y: 1418, height: 376 },
      bulldog: { x: 1785, y: 1420, height: 260, flipX: true, hitRect: { x: 1655, y: 1160, w: 260, h: 260 } }
    },
    floor: { xMin: 260, xMax: 2280, yMin: 1352, yMax: 1426 }
  };

  const FALLBACK_MOBILE = {
    bg: "themes/room-mobile-d.webp",
    mask: "themes/mask-mobile-d.webp",
    worldW: 780,
    worldH: 1688,
    heroScreen: { id: "01", x: 169, y: 365, w: 441, h: 315, lamp: { x: 390, y: 692 } },
    miniScreens: [
      { id: "02", x: 152, y: 730, w: 95, h: 92, lamp: { x: 200, y: 830 } },
      { id: "03", x: 278, y: 729, w: 96, h: 94, lamp: { x: 356, y: 831 } },
      { id: "04", x: 405, y: 729, w: 96, h: 93, lamp: { x: 453, y: 830 } },
      { id: "05", x: 530, y: 729, w: 98, h: 93, lamp: { x: 579, y: 830 } }
    ],
    controls: {
      joystick: { x: 280, y: 811, w: 63, h: 81 },
      spin: { x: 426, y: 847, w: 73, h: 55 }
    },
    tvHit: { x: 0, y: 720, w: 102, h: 270 },
    workbenchHit: { x: 676, y: 730, w: 104, h: 280 },
    cast: {
      mali: { x: 102, y: 1580, height: 340, idleFlipX: true, talkFlipX: false, hitRect: { x: 22, y: 1240, w: 165, h: 342 } },
      nell: { x: 680, y: 1580, height: 324, workFlipX: false, talkFlipX: false, hitRect: { x: 595, y: 1256, w: 165, h: 326 } },
      ciStart: { x: 276, y: 1638, height: 228 },
      bulldog: { x: 484, y: 1644, height: 160, flipX: true, hitRect: { x: 404, y: 1484, w: 160, h: 160 } }
    },
    floor: { xMin: 72, xMax: 708, yMin: 1410, yMax: 1650 }
  };

  const initialParams = new URLSearchParams(window.location.search || "");
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function loadVisualMemory() {
    const defaults = { litLamps: {}, bulldogPets: 0, sfxEnabled: false };
    try {
      const raw = window.localStorage.getItem(VISUAL_STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        litLamps: parsed && typeof parsed.litLamps === "object" && parsed.litLamps ? parsed.litLamps : {},
        bulldogPets: Number(parsed && parsed.bulldogPets) || 0,
        sfxEnabled: Boolean(parsed && parsed.sfxEnabled)
      };
    } catch (_err) {
      return defaults;
    }
  }

  function saveVisualMemory() {
    try {
      window.localStorage.setItem(VISUAL_STORAGE_KEY, JSON.stringify(state.visual));
    } catch (_err) {}
  }

  function isLampLit(editionId, gameId) {
    if (!gameId) return false;
    const list = state.visual.litLamps[editionId];
    return Boolean(Array.isArray(list) && list.includes(gameId));
  }

  function markLampLit(editionId, gameId) {
    if (!gameId) return;
    if (!Array.isArray(state.visual.litLamps[editionId])) {
      state.visual.litLamps[editionId] = [];
    }
    if (!state.visual.litLamps[editionId].includes(gameId)) {
      state.visual.litLamps[editionId].push(gameId);
      saveVisualMemory();
    }
  }

  const state = {
    theme: "d",
    edition: null,
    activeSlot: 0,
    focusState: "overview",
    focusedSlot: 0,
    tvChannelIdx: 0,
    tvBeatIdx: 0,
    hoveredTarget: null,
    isMobile: window.innerWidth <= MOBILE_BREAKPOINT,
    reducedMotion: reducedMotionQuery.matches,
    vw: window.innerWidth,
    vh: window.innerHeight,
    spinning: false,
    spinHighlightSlot: -1,
    returnHighlightSlot: -1,
    returnHighlightTimer: 0,
    lampShimmerSlot: -1,
    lampShimmerTimer: 0,
    bulldogHighlightSlot: -1,
    bulldogHighlightTimer: 0,
    scanlineAlpha: 0.18,
    targetScanlineAlpha: 0.18,
    videoInGlass: false,
    glassVisible: false,
    maliWhisperSlot: -1,
    maliWhisperTimer: 0,
    visual: loadVisualMemory(),
    rawLayout: null,
    layout: null,
    maliPose: "idle",
    nellPose: "work",
    mastiffLoaded: false,
    mastiffMeta: null,
    mastiffAnim: {
      mode: "idle",
      timer: 0,
      petQueue: [],
      petCursor: 0
    },
    ci: {
      x: 798,
      y: 1418,
      targetX: 798,
      targetY: 1418,
      facing: 1,
      anim: "idle",
      animTimer: 0,
      celebrateTimer: 0,
      walking: false,
      alpha: 1
    },
    pointerNormX: 0,
    pointerNormY: 0,
    parallaxX: 0,
    parallaxY: 0,
    keysDown: Object.create(null),
    cam: {
      x: 1280,
      y: 720,
      zoom: 1,
      fromX: 1280,
      fromY: 720,
      fromZoom: 1,
      toX: 1280,
      toY: 720,
      toZoom: 1,
      elapsedMs: CAMERA_TWEEN_MS,
      durationMs: CAMERA_TWEEN_MS
    },
    activeVideoSlot: -1,
    activeVideoSrc: "",
    pendingManualShare: null,
    pixiReady: false,
    swipeStartX: null,
    swipeStartY: null
  };

  function getEdition() {
    return state.edition;
  }

  function isLiveSlot(gameObj) {
    return Boolean(gameObj && !gameObj.is_reserved && gameObj.status !== "reserved" && gameObj.game_id && gameObj.url);
  }

  function getLiveIndices(issue) {
    if (!issue || !Array.isArray(issue.games)) return [];
    const out = [];
    issue.games.forEach((g, idx) => {
      if (isLiveSlot(g)) out.push(idx);
    });
    return out;
  }

  function stepLiveSlot(currentIdx, delta) {
    const live = getLiveIndices(getEdition());
    if (!live.length) return 0;
    const pos = live.indexOf(currentIdx);
    const start = pos === -1 ? 0 : pos;
    const nextPos = ((start + (delta || 1)) % live.length + live.length) % live.length;
    return live[nextPos];
  }

  function activeLayout() {
    return state.isMobile ? state.layout.mobile : state.layout.desktop;
  }

  function A() {
    return window.ArcadeAnalytics || window.ArcadeAnalyticsV32 || null;
  }

  // =========================================================================
  // CSS TOKEN PALETTE FOR CANVAS2D (ZERO LITERAL COLOUR STRINGS IN JS)
  // =========================================================================
  const canvasPalette = {};

  function readTokenPalette() {
    const cs = window.getComputedStyle(document.documentElement);
    const get = (name) => (cs.getPropertyValue(name) || "").trim();
    canvasPalette.tvHi = get("--arcade-tv-glass-hi");
    canvasPalette.tvMid = get("--arcade-tv-glass-mid");
    canvasPalette.tvLo = get("--arcade-tv-glass-lo");
    canvasPalette.wbLo = get("--arcade-wb-lo");
    canvasPalette.ink = get("--arcade-ink");
    canvasPalette.paper = get("--paper");
    canvasPalette.phosphor = get("--arcade-phosphor");
    canvasPalette.cad = get("--arcade-cad");
    canvasPalette.amber = get("--arcade-amber");
    canvasPalette.crimson = get("--arcade-crimson");
    canvasPalette.crimsonHi = get("--arcade-crimson-hi");
    canvasPalette.emerald = get("--arcade-emerald");
  }

  // =========================================================================
  // EDITION LOADER (Single Opening Edition)
  // =========================================================================
  function normalizeEditionData(raw) {
    const games = (raw.games || []).map((g, idx) => {
      const reserved = Boolean(g && (g.is_reserved === true || g.status === "reserved"));
      if (reserved) {
        return {
          slot: g.slot || `0${idx + 1}`,
          slot_index: idx,
          cabinet_position: Number.isFinite(g.cabinet_position) ? g.cabinet_position : idx + 1,
          status: "reserved",
          is_reserved: true,
          label: g.label || "Coming soon"
        };
      }
      return {
        slot: g.slot || `0${idx + 1}`,
        slot_index: idx,
        cabinet_position: Number.isFinite(g.cabinet_position) ? g.cabinet_position : idx + 1,
        status: "live",
        is_reserved: false,
        game_id: g.game_id || `${raw.edition_id}-slot-${idx + 1}`,
        developer_id: g.developer_id || `dev-${idx + 1}`,
        creator: g.creator || "",
        discord_handle: g.discord_handle || null,
        discord_copy: g.discord_copy || null,
        discord_invite_label: g.discord_invite_label || null,
        discord_invite_url: g.discord_invite_url || null,
        title: g.title || "",
        platform: g.platform || "Browser",
        engine: g.engine || null,
        engine_verified: Boolean(g.engine_verified),
        genre: g.genre || "",
        mode: g.mode || null,
        track: g.track || (idx % 2 === 0 ? "gaming" : "ai"),
        desktop_only: Boolean(g.desktop_only),
        url: g.url || "",
        video: g.preview_video || g.video || "",
        poster: g.preview_poster || g.poster || "",
        devPortrait: g.dev_portrait || "",
        socialImage: g.social_image || "",
        verdict: g.editorial_verdict || g.verdict || "",
        maliLine: g.mali_line || "",
        nellLine: g.nell_line || "",
        broadcastPrompt: g.broadcast_prompt || "",
        qa: Array.isArray(g.qa) && g.qa.length ? g.qa : []
      };
    });

    const liveIndices = games.reduce((acc, g, idx) => {
      if (!g.is_reserved) acc.push(idx);
      return acc;
    }, []);

    return {
      edition_id: raw.edition_id || "issue-01",
      code: raw.code || "Issue 01",
      short_week: raw.short_week || "Issue 01",
      published_at: raw.published_at || "2026-12-20T18:00:00Z",
      date_label: raw.date_label || "Issue 01 · Dec 2026",
      campaign_slug: raw.campaign_slug || "arcade_w01",
      social_image: raw.social_image || "/arcade/social/og-arcade.jpg",
      maliOrder: Array.isArray(raw.mali_order) ? raw.mali_order.filter((i) => liveIndices.includes(i)) : liveIndices,
      nellOrder: Array.isArray(raw.nell_order) ? raw.nell_order.filter((i) => liveIndices.includes(i)) : [...liveIndices].reverse(),
      craftSpotlight: raw.craft_spotlight || { slot: 2, title: "", desc: "" },
      games
    };
  }

  async function loadEdition() {
    const resp = await fetch(EDITION_URL, { cache: "no-cache" });
    if (!resp.ok) throw new Error(`Failed to load ${EDITION_URL} (HTTP ${resp.status})`);
    const raw = await resp.json();
    state.edition = normalizeEditionData(raw);
  }

  // =========================================================================
  // LAYOUT NORMALIZER (Theme D Desktop + Mobile)
  // =========================================================================
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function padRect(r, fracX, fracY) {
    const px = r.w * (fracX || 0.08);
    const py = r.h * (fracY != null ? fracY : fracX || 0.08);
    return { x: r.x - px, y: r.y - py, w: r.w + px * 2, h: r.h + py * 2 };
  }

  function pickRect(obj, fallback) {
    if (!obj || typeof obj !== "object") return fallback ? { ...fallback } : null;
    const x = Number.isFinite(obj.x) ? obj.x : fallback ? fallback.x : 0;
    const y = Number.isFinite(obj.y) ? obj.y : fallback ? fallback.y : 0;
    const w = Number.isFinite(obj.w) ? obj.w : Number.isFinite(obj.width) ? obj.width : fallback ? fallback.w : 100;
    const h = Number.isFinite(obj.h) ? obj.h : Number.isFinite(obj.height) ? obj.height : fallback ? fallback.h : 100;
    return { x, y, w, h };
  }

  function normalizeScreen(obj, fallback, idx) {
    const base = pickRect(obj, fallback);
    const mediaRect = obj && obj.mediaRect ? pickRect(obj.mediaRect, base) : { x: base.x - 6, y: base.y - 6, w: base.w + 12, h: base.h + 12 };
    const bezelRect = obj && obj.bezelRect ? pickRect(obj.bezelRect, padRect(base, 0.08)) : padRect(base, 0.08);
    const lamp =
      obj && obj.lamp && Number.isFinite(obj.lamp.x) && Number.isFinite(obj.lamp.y)
        ? { x: obj.lamp.x, y: obj.lamp.y }
        : fallback && fallback.lamp
        ? { ...fallback.lamp }
        : { x: base.x + base.w / 2, y: base.y + base.h + 18 };
    return { id: (obj && obj.id) || `0${idx + 1}`, index: idx, x: base.x, y: base.y, w: base.w, h: base.h, mediaRect, bezelRect, lamp };
  }

  function normalizeActor(obj, fallback) {
    if (!obj || typeof obj !== "object") {
      return {
        ...fallback,
        hitRect: fallback.hitRect ? { ...fallback.hitRect } : null,
        flipX: Boolean(fallback.flipX),
        idleFlipX: Boolean(fallback.idleFlipX),
        workFlipX: Boolean(fallback.workFlipX),
        talkFlipX: Boolean(fallback.talkFlipX)
      };
    }
    return {
      x: Number.isFinite(obj.x) ? obj.x : fallback.x,
      y: Number.isFinite(obj.y) ? obj.y : fallback.y,
      height: Number.isFinite(obj.height) ? obj.height : fallback.height,
      hitRect: obj.hitRect ? pickRect(obj.hitRect, fallback.hitRect) : fallback.hitRect ? { ...fallback.hitRect } : null,
      flipX: obj.flipX != null ? Boolean(obj.flipX) : Boolean(fallback.flipX),
      idleFlipX: obj.idleFlipX != null ? Boolean(obj.idleFlipX) : Boolean(fallback.idleFlipX),
      workFlipX: obj.workFlipX != null ? Boolean(obj.workFlipX) : Boolean(fallback.workFlipX),
      talkFlipX: obj.talkFlipX != null ? Boolean(obj.talkFlipX) : Boolean(fallback.talkFlipX)
    };
  }

  function normalizeLayout(raw) {
    const themeObj = raw && raw.themes && raw.themes.d ? raw.themes.d : null;
    const dRaw = (themeObj && themeObj.desktop) || (raw && raw.desktop) || {};
    const mRaw = (raw && raw.mobile) || {};
    const spritePaths = (raw && raw.sprites) || {};

    const dScreens =
      Array.isArray(dRaw.screens) && dRaw.screens.length >= 5
        ? dRaw.screens.slice(0, 5).map((s, idx) => normalizeScreen(s, FALLBACK_DESKTOP.screens[idx], idx))
        : FALLBACK_DESKTOP.screens.map((s, idx) => normalizeScreen(s, s, idx));

    const dTvRaw = dRaw.tv || {};
    const dTvScreen = pickRect(dTvRaw.screenRect || dTvRaw.screen, FALLBACK_DESKTOP.tv.screenRect);
    const dTv = {
      screenRect: dTvScreen,
      mediaRect: pickRect(dTvRaw.mediaRect, { x: dTvScreen.x - 6, y: dTvScreen.y - 6, w: dTvScreen.w + 12, h: dTvScreen.h + 12 }),
      bezelRect: pickRect(dTvRaw.bezelRect, padRect(dTvScreen, 0.25)),
      hitRect: pickRect(dTvRaw.hitRect, FALLBACK_DESKTOP.tv.hitRect)
    };

    const dWbRaw = dRaw.workbench || {};
    const dWbMon = pickRect(dWbRaw.monitorRect, FALLBACK_DESKTOP.workbench.monitorRect);
    const dWb = {
      hitRect: pickRect(dWbRaw.hitRect, FALLBACK_DESKTOP.workbench.hitRect),
      monitorRect: dWbMon,
      monitorMediaRect: pickRect(dWbRaw.monitorMediaRect, { x: dWbMon.x - 5, y: dWbMon.y - 5, w: dWbMon.w + 10, h: dWbMon.h + 10 })
    };

    const dCtrlRaw = dRaw.controls || {};
    const dCastRaw = dRaw.cast || {};
    const dFloorRaw = dRaw.floor || {};

    const desktop = {
      bg: (themeObj && themeObj.bg) || dRaw.bg || FALLBACK_DESKTOP.bg,
      mask: (themeObj && themeObj.mask) || dRaw.mask || FALLBACK_DESKTOP.mask,
      worldW: Number(dRaw.worldW) || FALLBACK_DESKTOP.worldW,
      worldH: Number(dRaw.worldH) || FALLBACK_DESKTOP.worldH,
      screens: dScreens,
      tv: dTv,
      workbench: dWb,
      controls: {
        joystick: pickRect(dCtrlRaw.joystick, FALLBACK_DESKTOP.controls.joystick),
        spin: pickRect(dCtrlRaw.spin, FALLBACK_DESKTOP.controls.spin)
      },
      cast: {
        mali: normalizeActor(dCastRaw.mali, FALLBACK_DESKTOP.cast.mali),
        nell: normalizeActor(dCastRaw.nell, FALLBACK_DESKTOP.cast.nell),
        ciStart: normalizeActor(dCastRaw.ciStart, FALLBACK_DESKTOP.cast.ciStart),
        bulldog: normalizeActor(dCastRaw.bulldog, FALLBACK_DESKTOP.cast.bulldog)
      },
      floor: {
        xMin: Number.isFinite(dFloorRaw.xMin) ? dFloorRaw.xMin : FALLBACK_DESKTOP.floor.xMin,
        xMax: Number.isFinite(dFloorRaw.xMax) ? dFloorRaw.xMax : FALLBACK_DESKTOP.floor.xMax,
        yMin: Number.isFinite(dFloorRaw.yMin) ? dFloorRaw.yMin : FALLBACK_DESKTOP.floor.yMin,
        yMax: Number.isFinite(dFloorRaw.yMax) ? dFloorRaw.yMax : FALLBACK_DESKTOP.floor.yMax
      }
    };

    const mHero = normalizeScreen(mRaw.heroScreen, FALLBACK_MOBILE.heroScreen, 0);
    const mMinis =
      Array.isArray(mRaw.miniScreens) && mRaw.miniScreens.length >= 4
        ? mRaw.miniScreens.slice(0, 4).map((s, idx) => normalizeScreen(s, FALLBACK_MOBILE.miniScreens[idx], idx + 1))
        : FALLBACK_MOBILE.miniScreens.map((s, idx) => normalizeScreen(s, s, idx + 1));

    const mCtrlRaw = mRaw.controls || {};
    const mCastRaw = mRaw.cast || {};
    const mFloorRaw = mRaw.floor || {};

    const mobile = {
      bg: mRaw.bg || FALLBACK_MOBILE.bg,
      mask: mRaw.mask || FALLBACK_MOBILE.mask,
      worldW: Number(mRaw.worldW) || FALLBACK_MOBILE.worldW,
      worldH: Number(mRaw.worldH) || FALLBACK_MOBILE.worldH,
      heroScreen: mHero,
      miniScreens: mMinis,
      controls: {
        joystick: pickRect(mCtrlRaw.joystick, FALLBACK_MOBILE.controls.joystick),
        spin: pickRect(mCtrlRaw.spin, FALLBACK_MOBILE.controls.spin)
      },
      tv: {
        hitRect: pickRect(mRaw.tvHit || (mRaw.tv && mRaw.tv.hitRect), FALLBACK_MOBILE.tvHit),
        screenRect: pickRect(mRaw.tvHit || (mRaw.tv && mRaw.tv.screenRect), FALLBACK_MOBILE.tvHit)
      },
      workbench: {
        hitRect: pickRect(mRaw.workbenchHit || (mRaw.workbench && mRaw.workbench.hitRect), FALLBACK_MOBILE.workbenchHit)
      },
      cast: {
        mali: normalizeActor(mCastRaw.mali, FALLBACK_MOBILE.cast.mali),
        nell: normalizeActor(mCastRaw.nell, FALLBACK_MOBILE.cast.nell),
        ciStart: normalizeActor(mCastRaw.ciStart, FALLBACK_MOBILE.cast.ciStart),
        bulldog: normalizeActor(mCastRaw.bulldog, FALLBACK_MOBILE.cast.bulldog)
      },
      floor: {
        xMin: Number.isFinite(mFloorRaw.xMin) ? mFloorRaw.xMin : FALLBACK_MOBILE.floor.xMin,
        xMax: Number.isFinite(mFloorRaw.xMax) ? mFloorRaw.xMax : FALLBACK_MOBILE.floor.xMax,
        yMin: Number.isFinite(mFloorRaw.yMin) ? mFloorRaw.yMin : FALLBACK_MOBILE.floor.yMin,
        yMax: Number.isFinite(mFloorRaw.yMax) ? mFloorRaw.yMax : FALLBACK_MOBILE.floor.yMax
      }
    };

    return {
      desktop,
      mobile,
      sprites: {
        maliIdle: spritePaths.maliIdle || "sprites/mali-idle.webp",
        maliTalk: spritePaths.maliTalk || "sprites/mali-talk.webp",
        nellWork: spritePaths.nellWork || "sprites/nell-work.webp",
        nellTalk: spritePaths.nellTalk || "sprites/nell-talk.webp",
        ciSheet: spritePaths.ciSheet || "sprites/ci-sheet.webp",
        ciFrames: spritePaths.ciFrames || "sprites/ci-frames.json",
        mastiffSheet: (raw && raw.mastiffSheet) || spritePaths.mastiffSheet || "sprites/mastiff-sheet.webp",
        mastiffFrames: (raw && raw.mastiffFrames) || spritePaths.mastiffFrames || "sprites/mastiff-frames.json"
      }
    };
  }

  state.layout = normalizeLayout(null);

  // =========================================================================
  // CAMERA PROJECTION MATH
  // =========================================================================
  function getBaseScale() {
    const lay = activeLayout();
    return Math.min(state.vw / Math.max(1, lay.worldW), state.vh / Math.max(1, lay.worldH));
  }

  function worldToScreen(wx, wy) {
    const s = getBaseScale() * state.cam.zoom;
    return {
      x: (wx - state.cam.x) * s + state.vw / 2 + state.parallaxX,
      y: (wy - state.cam.y) * s + state.vh / 2 + state.parallaxY
    };
  }

  function worldRectToScreen(r) {
    const tl = worldToScreen(r.x, r.y);
    const s = getBaseScale() * state.cam.zoom;
    return { x: tl.x, y: tl.y, w: r.w * s, h: r.h * s };
  }

  function screenToWorld(sx, sy) {
    const s = getBaseScale() * state.cam.zoom;
    return {
      x: (sx - state.vw / 2 - state.parallaxX) / s + state.cam.x,
      y: (sy - state.vh / 2 - state.parallaxY) / s + state.cam.y
    };
  }

  function startCameraTween(toX, toY, toZoom, opts) {
    const lay = activeLayout();
    const options = opts || {};
    const targetZoom = Math.max(1, toZoom || 1);
    const s = getBaseScale() * targetZoom;
    const halfViewW = state.vw / (2 * s);
    const halfViewH = state.vh / (2 * s);
    const edgeSlackX = options.allowEdgeSlack ? lay.worldW * 0.08 : 0;
    const edgeSlackY = options.allowEdgeSlack ? lay.worldH * 0.06 : 0;

    let cx = toX;
    let cy = toY;
    cx = halfViewW * 2 >= lay.worldW ? lay.worldW / 2 : clamp(cx, halfViewW - edgeSlackX, lay.worldW - halfViewW + edgeSlackX);
    cy = halfViewH * 2 >= lay.worldH ? lay.worldH / 2 : clamp(cy, halfViewH - edgeSlackY, lay.worldH - halfViewH + edgeSlackY);

    state.cam.fromX = state.cam.x;
    state.cam.fromY = state.cam.y;
    state.cam.fromZoom = state.cam.zoom;
    state.cam.toX = cx;
    state.cam.toY = cy;
    state.cam.toZoom = targetZoom;
    state.cam.elapsedMs = 0;
    state.cam.durationMs = state.reducedMotion || options.instant ? 0 : options.durationMs || CAMERA_TWEEN_MS;

    if (state.cam.durationMs === 0) {
      state.cam.x = cx;
      state.cam.y = cy;
      state.cam.zoom = targetZoom;
    }
  }

  // =========================================================================
  // OPTIONAL WEB AUDIO SYNTH (off by default until user clicks SFX)
  // =========================================================================
  let audioCtx = null;

  function ensureAudio() {
    if (!state.visual.sfxEnabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playTone(freq, duration, type, gainPeak, delaySec) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + (delaySec || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak || 0.07, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const sfx = {
    click() { playTone(540, 0.048, "triangle", 0.055, 0); },
    zoomIn() { playTone(290, 0.085, "triangle", 0.05, 0); playTone(440, 0.11, "triangle", 0.055, 0.05); },
    zoomOut() { playTone(420, 0.07, "triangle", 0.045, 0); playTone(260, 0.09, "triangle", 0.045, 0.05); },
    tick(step) { playTone(300 + (step % 5) * 68, 0.042, "square", 0.038, 0); },
    lock() { playTone(523.25, 0.09, "triangle", 0.075, 0); playTone(659.25, 0.09, "triangle", 0.075, 0.07); playTone(783.99, 0.16, "triangle", 0.085, 0.14); },
    coinLamp() { playTone(659.25, 0.08, "triangle", 0.065, 0); playTone(987.77, 0.14, "triangle", 0.075, 0.065); },
    bark() {
      const ctx = ensureAudio();
      if (!ctx) return;
      const now = ctx.currentTime;
      [0, 0.14].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(idx === 0 ? 295 : 345, now + offset);
        osc.frequency.exponentialRampToValueAtTime(145, now + offset + 0.09);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.075, now + offset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.11);
      });
    },
    launch() { playTone(440, 0.08, "triangle", 0.08, 0); playTone(587.33, 0.08, "triangle", 0.08, 0.06); playTone(880, 0.18, "triangle", 0.09, 0.12); }
  };

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================
  const dom = {
    viewport: document.getElementById("v3-app"),
    stage: document.getElementById("v3-stage"),
    pixiHost: document.getElementById("v3-pixi-host"),
    hotspots: document.getElementById("v3-hotspots"),
    videoDock: document.getElementById("v3-video-dock"),
    sharedVideo: document.getElementById("v3-shared-video"),
    sfxToggle: document.getElementById("v3-sfx-toggle"),
    sfxLabel: document.getElementById("v3-sfx-label"),
    hoverTag: document.getElementById("v3-hover-tag"),
    toast: document.getElementById("v3-toast"),
    shareFallback: document.getElementById("v3-share-fallback"),
    shareFallbackInput: document.getElementById("v3-share-fallback-input"),
    shareFallbackClose: document.getElementById("v3-share-fallback-close"),
    maliWhisper: document.getElementById("v3-mali-whisper"),
    whisperCopy: document.getElementById("v3-whisper-copy"),
    // 1. CRT Glass
    crtStage: document.getElementById("v3-crt-glass-stage"),
    crtBezel: document.getElementById("v3-crt-bezel"),
    crtGlass: document.getElementById("v3-crt-glass"),
    crtPoster: document.getElementById("v3-crt-poster"),
    crtVideoMount: document.getElementById("v3-crt-video-mount"),
    crtExit: document.getElementById("v3-crt-exit"),
    crtShare: document.getElementById("v3-crt-share"),
    crtPrev: document.getElementById("v3-crt-prev"),
    crtNext: document.getElementById("v3-crt-next"),
    crtTitle: document.getElementById("v3-crt-title"),
    crtCredit: document.getElementById("v3-crt-credit"),
    crtVerdict: document.getElementById("v3-crt-verdict"),
    crtCreatorRow: document.getElementById("v3-crt-creator-row"),
    crtDiscordChip: document.getElementById("v3-crt-discord-chip"),
    crtDiscordHandle: document.getElementById("v3-crt-discord-handle"),
    crtDiscordCopy: document.getElementById("v3-crt-discord-copy"),
    crtDiscordInvite: document.getElementById("v3-crt-discord-invite"),
    crtDesktopBadge: document.getElementById("v3-crt-desktop-badge"),
    crtCopyUrl: document.getElementById("v3-crt-copy-url"),
    crtPlay: document.getElementById("v3-crt-play"),
    // 2. Founder TV
    tvStage: document.getElementById("v3-tv-stage"),
    tvGlass: document.getElementById("v3-tv-glass"),
    tvChBadge: document.getElementById("v3-tv-ch-badge"),
    tvExit: document.getElementById("v3-tv-exit"),
    tvPortrait: document.getElementById("v3-tv-portrait"),
    tvTitle: document.getElementById("v3-tv-title"),
    tvCreator: document.getElementById("v3-tv-creator"),
    tvPrompt: document.getElementById("v3-tv-prompt"),
    tvCreatorRow: document.getElementById("v3-tv-creator-row"),
    tvDiscordChip: document.getElementById("v3-tv-discord-chip"),
    tvDiscordHandle: document.getElementById("v3-tv-discord-handle"),
    tvDiscordCopy: document.getElementById("v3-tv-discord-copy"),
    tvDiscordInvite: document.getElementById("v3-tv-discord-invite"),
    tvDesktopBadge: document.getElementById("v3-tv-desktop-badge"),
    tvCopyUrl: document.getElementById("v3-tv-copy-url"),
    tvBeatCounter: document.getElementById("v3-tv-beat-counter"),
    tvBeatDone: document.getElementById("v3-tv-beat-done"),
    tvBeatQ: document.getElementById("v3-tv-beat-q"),
    tvBeatA: document.getElementById("v3-tv-beat-a"),
    tvBeatPrev: document.getElementById("v3-tv-beat-prev"),
    tvBeatNext: document.getElementById("v3-tv-beat-next"),
    tvBeatDots: document.getElementById("v3-tv-beat-dots"),
    tvChannels: document.getElementById("v3-tv-channels"),
    tvShare: document.getElementById("v3-tv-share"),
    tvJump: document.getElementById("v3-tv-jump"),
    tvPlay: document.getElementById("v3-tv-play"),
    // 3. Mali
    maliBubble: document.getElementById("v3-mali-bubble"),
    maliSub: document.getElementById("v3-mali-sub"),
    maliExit: document.getElementById("v3-mali-exit"),
    maliText: document.getElementById("v3-mali-text"),
    maliGoCrt: document.getElementById("v3-mali-go-crt"),
    maliGoTv: document.getElementById("v3-mali-go-tv"),
    // 4. Nell Workbench (Craft Spotlight only when one_more_round is null)
    wbStage: document.getElementById("v3-workbench-stage"),
    wbMonitor: document.getElementById("v3-wb-monitor"),
    wbExit: document.getElementById("v3-wb-exit"),
    wbCraftTitle: document.getElementById("v3-wb-craft-title"),
    wbCraftDesc: document.getElementById("v3-wb-craft-desc"),
    nellBubble: document.getElementById("v3-nell-bubble"),
    nellSub: document.getElementById("v3-nell-sub"),
    nellText: document.getElementById("v3-nell-text"),
    nellGoCrt: document.getElementById("v3-nell-go-crt")
  };

  let toastTimer = null;
  function showToast(msg, ms) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { dom.toast.hidden = true; }, ms || 2600);
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // =========================================================================
  // SINGLE SHARED <video> ELEMENT (DEFERRED LOADING)
  // =========================================================================
  const sharedVideo = dom.sharedVideo;
  const videoCanvas = document.createElement("canvas");
  videoCanvas.width = 960;
  videoCanvas.height = 540;
  const videoCtx = videoCanvas.getContext("2d", { alpha: false });
  let videoCanvasHasFrame = false;
  let videoTexture = null;

  sharedVideo.addEventListener("loadedmetadata", () => {
    const vw = sharedVideo.videoWidth || 960;
    const vh = sharedVideo.videoHeight || 540;
    const targetW = clamp(Math.min(1280, vw), 640, 1280);
    const targetH = Math.max(360, Math.round((targetW * vh) / Math.max(1, vw)));
    if (videoCanvas.width !== targetW || videoCanvas.height !== targetH) {
      videoCanvas.width = targetW;
      videoCanvas.height = targetH;
      if (videoTexture && videoTexture.source) videoTexture.source.resize(targetW, targetH);
      for (const slot of scene.screenSlots) {
        if (slot.videoSprite) {
          coverFitSprite(slot.videoSprite, slot.mediaRect.x, slot.mediaRect.y, slot.mediaRect.w, slot.mediaRect.h);
        }
      }
    }
  });

  function syncGlassVideoReady() {
    if (!sharedVideo) return;
    const ready = sharedVideo.readyState >= 2 && sharedVideo.videoWidth > 0;
    sharedVideo.classList.toggle("is-video-ready", ready);
  }

  sharedVideo.addEventListener("loadeddata", syncGlassVideoReady);
  sharedVideo.addEventListener("canplay", syncGlassVideoReady);
  sharedVideo.addEventListener("playing", syncGlassVideoReady);

  function mountVideoInGlass(enable) {
    state.videoInGlass = Boolean(enable);
    if (enable) {
      syncGlassVideoReady();
      if (sharedVideo.parentNode !== dom.crtVideoMount) dom.crtVideoMount.appendChild(sharedVideo);
    } else if (sharedVideo.parentNode !== dom.videoDock) {
      dom.videoDock.appendChild(sharedVideo);
    }
  }

  function activateStageVideo(clipUrl, targetSlotKey) {
    if (!clipUrl) { stopStageVideo(); return; }
    state.activeVideoSlot = targetSlotKey;
    if (state.activeVideoSrc !== clipUrl) {
      state.activeVideoSrc = clipUrl;
      videoCanvasHasFrame = false;
      sharedVideo.classList.remove("is-video-ready");
      try {
        sharedVideo.pause();
        sharedVideo.preload = "auto";
        sharedVideo.src = clipUrl;
        sharedVideo.load();
      } catch (_err) {}
    } else {
      syncGlassVideoReady();
    }
    if (sharedVideo.paused) {
      const p = sharedVideo.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    }
  }

  function stopStageVideo() {
    state.activeVideoSlot = -1;
    try { sharedVideo.pause(); } catch (_err) {}
  }

  function scheduleDeferredMobileVideo() {
    if (!state.isMobile || state.focusState !== "overview") return;
    const issue = getEdition();
    const activeGame = issue && issue.games[state.activeSlot];
    if (!isLiveSlot(activeGame)) return;
    const kick = () => {
      if (state.isMobile && state.focusState === "overview" && isLiveSlot(activeGame) && !state.activeVideoSrc) {
        activateStageVideo(activeGame.video, 0);
      }
    };
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(kick, { timeout: 600 });
    } else {
      setTimeout(kick, 260);
    }
  }

  // =========================================================================
  // INDEPENDENT OVERVIEW CANVASES (TOKEN-DRIVEN, ZERO LITERAL COLOURS)
  // =========================================================================
  const tvStandbyCanvas = document.createElement("canvas");
  tvStandbyCanvas.width = 320;
  tvStandbyCanvas.height = 240;
  const tvStandbyCtx = tvStandbyCanvas.getContext("2d");
  let tvStandbyTexture = null;

  const wbDiagCanvas = document.createElement("canvas");
  wbDiagCanvas.width = 256;
  wbDiagCanvas.height = 224;
  const wbDiagCtx = wbDiagCanvas.getContext("2d");
  let wbDiagTexture = null;

  function renderIndependentOverviewCanvases(time) {
    if (!canvasPalette.tvHi) readTokenPalette();

    if (tvStandbyCtx && canvasPalette.tvHi) {
      const w = tvStandbyCanvas.width;
      const h = tvStandbyCanvas.height;
      const ctx = tvStandbyCtx;
      const padX = Math.round(w * 0.16);
      const padY = Math.round(h * 0.16);
      const safeW = w - padX * 2;
      const safeH = h - padY * 2;

      const grad = ctx.createRadialGradient(w * 0.5, h * 0.44, 16, w * 0.5, h * 0.5, w * 0.68);
      grad.addColorStop(0, canvasPalette.tvHi);
      grad.addColorStop(1, canvasPalette.tvLo);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalAlpha = 0.09;
      ctx.strokeStyle = canvasPalette.phosphor;
      ctx.lineWidth = 1;
      for (let gx = 32; gx < w; gx += 32) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
      for (let gy = 30; gy < h; gy += 30) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }
      ctx.restore();

      const topY = padY;
      const topH = 26;
      ctx.save();
      ctx.globalAlpha = 0.86;
      ctx.fillStyle = canvasPalette.ink;
      ctx.fillRect(padX, topY, safeW, topH);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 3.8);
      ctx.fillStyle = canvasPalette.crimsonHi;
      ctx.beginPath();
      ctx.arc(padX + 12, topY + topH / 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = canvasPalette.phosphor;
      ctx.font = "700 12px sans-serif";
      ctx.fillText("Founder TV", padX + 22, topY + topH / 2 + 0.5);

      ctx.textAlign = "right";
      ctx.fillStyle = canvasPalette.amber;
      ctx.font = "700 11px sans-serif";
      ctx.fillText("CH 01-02", padX + safeW - 8, topY + topH / 2 + 0.5);

      const waveY = topY + topH + 28;
      ctx.strokeStyle = canvasPalette.cad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = padX + 6; x <= padX + safeW - 6; x += 3) {
        const u = (x - (padX + 6)) / Math.max(1, safeW - 12);
        const env = Math.sin(u * Math.PI);
        const amp = (11 + 6 * Math.sin(time * 2.8)) * env;
        const y = waveY + Math.sin(u * 13 + time * 4.2) * amp + Math.cos(u * 23 - time * 2.5) * (amp * 0.3);
        if (x === padX + 6) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const bars = 10;
      const barW = 13;
      const gap = 6;
      const startX = Math.round((w - (bars * barW + (bars - 1) * gap)) / 2);
      const vuBaseY = padY + safeH - 30;
      for (let i = 0; i < bars; i++) {
        const level = 0.25 + 0.65 * Math.abs(Math.sin(time * (2.6 + (i % 4) * 0.55) + i * 0.65));
        const bh = Math.round(level * 36);
        ctx.fillStyle = i >= 8 ? canvasPalette.crimsonHi : i >= 5 ? canvasPalette.amber : canvasPalette.cad;
        ctx.fillRect(startX + i * (barW + gap), vuBaseY - bh, barW, bh);
      }

      const botH = 24;
      const botY = padY + safeH - botH;
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = canvasPalette.ink;
      ctx.fillRect(padX, botY, safeW, botH);
      ctx.restore();
      ctx.fillStyle = canvasPalette.crimson;
      ctx.fillRect(padX, botY, safeW, 2);
      ctx.textAlign = "center";
      ctx.fillStyle = canvasPalette.paper;
      ctx.font = "700 11px sans-serif";
      ctx.fillText("Creator notes", w / 2, botY + botH / 2 + 1);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";

      if (tvStandbyTexture && tvStandbyTexture.source) tvStandbyTexture.source.update();
    }

    if (wbDiagCtx && canvasPalette.wbLo) {
      const w = wbDiagCanvas.width;
      const h = wbDiagCanvas.height;
      const ctx = wbDiagCtx;
      const padX = Math.round(w * 0.16);
      const padY = Math.round(h * 0.16);
      const safeW = w - padX * 2;
      const safeH = h - padY * 2;

      ctx.fillStyle = canvasPalette.wbLo;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.strokeStyle = canvasPalette.cad;
      ctx.lineWidth = 1;
      for (let x = 16; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 16; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.restore();

      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      ctx.fillStyle = canvasPalette.cad;
      ctx.font = "700 11px sans-serif";
      ctx.fillText("Craft bench", padX, padY);
      ctx.textAlign = "right";
      ctx.fillStyle = canvasPalette.amber;
      ctx.font = "700 10.5px sans-serif";
      ctx.fillText("60 FPS", padX + safeW, padY);
      ctx.textAlign = "left";

      const pulse = Math.sin(time * 2.2) * 2.5;
      const topBoxY = padY + 22;
      ctx.strokeStyle = canvasPalette.cad;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(padX + 6, topBoxY + 46);
      ctx.lineTo(padX + safeW * 0.44, topBoxY + 18 + pulse * 0.4);
      ctx.lineTo(padX + safeW - 6, topBoxY + 34);
      ctx.lineTo(padX + safeW * 0.56, topBoxY + 62);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = canvasPalette.amber;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padX + 26, topBoxY + 36);
      ctx.lineTo(padX + 52, topBoxY + 23);
      ctx.lineTo(padX + 52, topBoxY + 14);
      ctx.lineTo(padX + 80, topBoxY + 2);
      ctx.lineTo(padX + 114, topBoxY + 12);
      ctx.stroke();

      const cols = 10;
      const barW = 11;
      const gap = 5;
      const histX = Math.round((w - (cols * barW + (cols - 1) * gap)) / 2);
      const histBaseY = padY + safeH - 22;
      for (let i = 0; i < cols; i++) {
        const ms = 10 + Math.abs(Math.sin(time * 2.1 + i * 0.72)) * 9;
        const bh = Math.round((ms / 24) * 28);
        ctx.fillStyle = ms > 16.5 ? canvasPalette.amber : canvasPalette.emerald;
        ctx.fillRect(histX + i * (barW + gap), histBaseY - bh, barW, bh);
      }

      const scopeY = padY + safeH - 9;
      ctx.strokeStyle = canvasPalette.phosphor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = padX; x <= padX + safeW; x += 3) {
        const y = scopeY + Math.sin(x * 0.09 + time * 5.2) * 5.5;
        if (x === padX) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.textBaseline = "alphabetic";

      if (wbDiagTexture && wbDiagTexture.source) wbDiagTexture.source.update();
    }
  }

  // =========================================================================
  // PIXIJS V8 SCENE GRAPH
  // =========================================================================
  let app = null;
  let world = null;
  let layerBg = null;
  let layerScreens = null;
  let layerBezel = null;
  let layerLamps = null;
  let layerAtmos = null;
  let layerCast = null;
  let layerFx = null;

  const scene = {
    bgSprite: null,
    bezelSprite: null,
    screenSlots: [],
    tvSlot: null,
    wbMonitorSlot: null,
    dustMotes: [],
    steamPuffs: [],
    floorRipples: [],
    sheenGfx: null,
    coinLampGfx: null,
    cast: { mali: null, nell: null, ci: null, bulldog: null },
    textures: { maliIdle: null, maliTalk: null, nellWork: null, nellTalk: null, ciSheet: null, mastiffSheet: null },
    ciAnimTextures: { idle: [], walk: [], crouch: [], jump: [], celebrate: [] },
    mastiffAnimTextures: { idle: [], pet: [] },
    posterCache: new Map(),
    scanlineTexture: null
  };

  function createScanlineTexture() {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 4;
    const g = c.getContext("2d");
    g.clearRect(0, 0, 4, 4);
    if (!canvasPalette.ink) readTokenPalette();
    g.globalAlpha = 0.34;
    g.fillStyle = canvasPalette.ink || canvasPalette.tvLo;
    g.fillRect(0, 2, 4, 1);
    g.globalAlpha = 0.05;
    g.fillStyle = canvasPalette.paper || canvasPalette.phosphor;
    g.fillRect(0, 0, 4, 1);
    return PIXI.Texture.from(c);
  }

  async function safeLoadTexture(url) {
    try { return await PIXI.Assets.load(url); } catch (_err) { return null; }
  }

  async function getPosterTexture(url) {
    if (!url) return null;
    if (scene.posterCache.has(url)) return scene.posterCache.get(url);
    const tex = await safeLoadTexture(url);
    if (tex) scene.posterCache.set(url, tex);
    return tex;
  }

  function coverFitSprite(sprite, targetX, targetY, targetW, targetH) {
    const tw = sprite.texture && sprite.texture.width ? sprite.texture.width : 16;
    const th = sprite.texture && sprite.texture.height ? sprite.texture.height : 9;
    const scale = Math.max(targetW / tw, targetH / th);
    sprite.anchor.set(0.5, 0.5);
    sprite.x = targetX + targetW / 2;
    sprite.y = targetY + targetH / 2;
    sprite.scale.set(scale, scale);
  }

  function buildCiFrameTextures(sheetTex, framesJson) {
    if (!sheetTex || !sheetTex.source) return;
    const sw = sheetTex.width || sheetTex.source.width || 1200;
    const sh = sheetTex.height || sheetTex.source.height || 1200;
    const cellW = Math.floor(sw / 4);
    const cellH = Math.floor(sh / 4);

    function rectToTex(r) {
      const rx = clamp(Math.round(r.x), 0, sw - 1);
      const ry = clamp(Math.round(r.y), 0, sh - 1);
      const rw = clamp(Math.round(r.w || r.width || cellW), 1, sw - rx);
      const rh = clamp(Math.round(r.h || r.height || cellH), 1, sh - ry);
      return new PIXI.Texture({ source: sheetTex.source, frame: new PIXI.Rectangle(rx, ry, rw, rh) });
    }
    function gridCell(row, col) { return rectToTex({ x: col * cellW, y: row * cellH, w: cellW, h: cellH }); }
    function parseList(entry) {
      if (!entry) return [];
      const arr = Array.isArray(entry) ? entry : [entry];
      const out = [];
      for (const item of arr) {
        if (typeof item === "string" && framesJson && framesJson.frames && framesJson.frames[item]) {
          out.push(rectToTex(framesJson.frames[item].frame || framesJson.frames[item]));
        } else if (item && typeof item === "object" && Number.isFinite(item.x) && Number.isFinite(item.y)) {
          out.push(rectToTex(item));
        }
      }
      return out;
    }

    const anims = (framesJson && framesJson.animations) || {};
    scene.ciAnimTextures.idle = parseList(anims.idle).length ? parseList(anims.idle) : [gridCell(0, 0), gridCell(0, 1)];
    scene.ciAnimTextures.walk = parseList(anims.walk).length ? parseList(anims.walk) : [gridCell(0, 2), gridCell(0, 3), gridCell(1, 0), gridCell(1, 1)];
    scene.ciAnimTextures.crouch = parseList(anims.crouch).length ? parseList(anims.crouch) : [gridCell(1, 2)];
    scene.ciAnimTextures.jump = parseList(anims.jump).length ? parseList(anims.jump) : [gridCell(1, 3)];
    scene.ciAnimTextures.celebrate = parseList(anims.celebrate).length ? parseList(anims.celebrate) : [gridCell(3, 2)];
  }

  function buildMastiffFrameTextures(sheetTex, meta) {
    scene.mastiffAnimTextures.idle = [];
    scene.mastiffAnimTextures.pet = [];
    if (!sheetTex || !sheetTex.source || !meta) return false;

    const sw = sheetTex.width || sheetTex.source.width || 0;
    const sh = sheetTex.height || sheetTex.source.height || 0;
    const cw = Number(meta.cellW) || 0;
    const ch = Number(meta.cellH) || 0;
    if (!sw || !sh || !cw || !ch) return false;

    const cols = Number(meta.cols) || Math.max(1, Math.floor(sw / cw));
    const frameAtIndex = (idx) => {
      if (Array.isArray(meta.frames) && meta.frames[idx] && Number.isFinite(meta.frames[idx].x)) {
        const f = meta.frames[idx];
        return new PIXI.Texture({
          source: sheetTex.source,
          frame: new PIXI.Rectangle(Math.round(f.x), Math.round(f.y), Math.round(f.w || cw), Math.round(f.h || ch))
        });
      }
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const rx = col * cw;
      const ry = row * ch;
      if (rx + cw > sw + 1 || ry + ch > sh + 1) return null;
      return new PIXI.Texture({
        source: sheetTex.source,
        frame: new PIXI.Rectangle(rx, ry, Math.min(cw, sw - rx), Math.min(ch, sh - ry))
      });
    };

    const idleIdxList = Array.isArray(meta.idleFrames) ? meta.idleFrames : [];
    const petIdxList = Array.isArray(meta.petFrames) ? meta.petFrames : [];

    for (const idx of idleIdxList) {
      const t = frameAtIndex(Number(idx));
      if (t) scene.mastiffAnimTextures.idle.push(t);
    }
    for (const idx of petIdxList) {
      const t = frameAtIndex(Number(idx));
      if (t) scene.mastiffAnimTextures.pet.push(t);
    }

    return scene.mastiffAnimTextures.idle.length > 0;
  }

  function createScreenSlot(rect, slotIndex, opts) {
    const options = opts || {};
    const customTex = options.customTex || null;
    const isReserved = Boolean(options.isReserved);
    const labelText = options.label || "Coming soon";
    const mRect = rect.mediaRect || { x: rect.x - 6, y: rect.y - 6, w: rect.w + 12, h: rect.h + 12 };
    const container = new PIXI.Container();
    const maskGfx = new PIXI.Graphics();
    maskGfx.rect(mRect.x, mRect.y, mRect.w, mRect.h).fill({ color: 0xffffff });
    container.addChild(maskGfx);

    const content = new PIXI.Container();
    content.mask = maskGfx;
    container.addChild(content);

    const backing = new PIXI.Graphics();
    backing.rect(mRect.x, mRect.y, mRect.w, mRect.h).fill({ color: isReserved ? 0x0c1016 : 0x07090d });
    content.addChild(backing);

    let posterSprite = null;
    let videoSprite = null;
    let reservedLabel = null;

    if (isReserved) {
      const fontSize = Math.max(11, Math.round(Math.min(rect.w * 0.11, rect.h * 0.14)));
      reservedLabel = new PIXI.Text({
        text: labelText,
        style: {
          fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif",
          fontSize,
          fontWeight: "700",
          fill: 0x93a0b2,
          align: "center"
        }
      });
      reservedLabel.anchor.set(0.5, 0.5);
      reservedLabel.x = rect.x + rect.w / 2;
      reservedLabel.y = rect.y + rect.h / 2;
      reservedLabel.alpha = 0.72;
      content.addChild(reservedLabel);
    } else {
      posterSprite = new PIXI.Sprite(customTex || PIXI.Texture.EMPTY);
      if (customTex) coverFitSprite(posterSprite, mRect.x, mRect.y, mRect.w, mRect.h);
      content.addChild(posterSprite);

      if (!customTex) {
        videoSprite = new PIXI.Sprite(videoTexture);
        videoSprite.alpha = 0;
        videoSprite.visible = false;
        coverFitSprite(videoSprite, mRect.x, mRect.y, mRect.w, mRect.h);
        content.addChild(videoSprite);
      }
    }

    const scanlines = new PIXI.TilingSprite({ texture: scene.scanlineTexture, width: mRect.w, height: mRect.h });
    scanlines.x = mRect.x;
    scanlines.y = mRect.y;
    scanlines.alpha = isReserved ? 0.1 : state.scanlineAlpha;
    content.addChild(scanlines);

    const dimCurtain = new PIXI.Graphics();
    dimCurtain.rect(mRect.x, mRect.y, mRect.w, mRect.h).fill({ color: 0x06080c, alpha: 1 });
    dimCurtain.alpha = 0;
    content.addChild(dimCurtain);

    const pulseOverlay = new PIXI.Graphics();
    pulseOverlay.rect(mRect.x, mRect.y, mRect.w, mRect.h).fill({ color: 0xf5b841, alpha: 1 });
    pulseOverlay.alpha = 0;
    content.addChild(pulseOverlay);

    layerScreens.addChild(container);
    return { slotIndex, isReserved, rect, mediaRect: mRect, container, content, posterSprite, videoSprite, reservedLabel, scanlines, dimCurtain, pulseOverlay };
  }

  function createCastActor(key, texture, anchor, opts) {
    const options = opts || {};
    const container = new PIXI.Container();
    container.x = anchor.x;
    container.y = anchor.y;
    container.zIndex = Math.round(anchor.y);

    const targetHeight = anchor.height || 340;
    const shadow = new PIXI.Graphics();
    const shadowRx = Math.max(30, Math.round(targetHeight * (key === "bulldog" ? 0.54 : 0.27)));
    const shadowRy = Math.max(9, Math.round(shadowRx * 0.26));
    shadow.ellipse(0, 4, shadowRx, shadowRy).fill({ color: 0x050608, alpha: 0.54 });
    container.addChild(shadow);

    const hoverRing = new PIXI.Graphics();
    hoverRing.ellipse(0, 4, shadowRx + 11, shadowRy + 5).stroke({
      width: 2.5,
      color: key === "mali" ? 0xee5452 : key === "nell" ? 0x4fe6c4 : 0xf5b841,
      alpha: 0.85
    });
    hoverRing.alpha = 0;
    container.addChild(hoverRing);

    const sprite = new PIXI.Sprite(texture || PIXI.Texture.EMPTY);
    sprite.anchor.set(options.anchorX != null ? options.anchorX : 0.5, options.anchorY != null ? options.anchorY : 1);

    const sourceH = options.effectiveHeight || (texture && texture.height ? texture.height : targetHeight);
    const baseScale = targetHeight / Math.max(1, sourceH);
    const flipX = Boolean(options.flipX);
    sprite.scale.set(baseScale * (flipX ? -1 : 1), baseScale);
    container.addChild(sprite);

    layerCast.addChild(container);
    return {
      key,
      container,
      shadow,
      hoverRing,
      sprite,
      baseScale,
      flipX,
      baseX: anchor.x,
      baseY: anchor.y,
      targetHeight,
      bobPhase: Math.random() * Math.PI * 2
    };
  }

  function swapCastTexture(actor, nextTex, flipX) {
    if (!actor || !nextTex) return;
    actor.sprite.texture = nextTex;
    const srcH = nextTex.height || actor.targetHeight;
    actor.baseScale = actor.targetHeight / Math.max(1, srcH);
    if (typeof flipX === "boolean") actor.flipX = flipX;
    actor.sprite.scale.set(actor.baseScale * (actor.flipX ? -1 : 1), actor.baseScale);
  }

  function setMaliPose(pose) {
    state.maliPose = pose;
    const mCfg = activeLayout().cast.mali;
    const flipX = pose === "talk" ? Boolean(mCfg.talkFlipX) : Boolean(mCfg.idleFlipX);
    swapCastTexture(scene.cast.mali, pose === "talk" ? scene.textures.maliTalk || scene.textures.maliIdle : scene.textures.maliIdle, flipX);
  }

  function setNellPose(pose) {
    state.nellPose = pose;
    const nCfg = activeLayout().cast.nell;
    const flipX = pose === "talk" ? Boolean(nCfg.talkFlipX) : Boolean(nCfg.workFlipX);
    swapCastTexture(scene.cast.nell, pose === "talk" ? scene.textures.nellTalk || scene.textures.nellWork : scene.textures.nellWork, flipX);
  }

  function getMastiffVentWorldPoints() {
    const actor = scene.cast.bulldog;
    if (!actor || !state.mastiffLoaded) return [];
    const meta = state.mastiffMeta;
    const signX = actor.flipX ? -1 : 1;
    if (meta && Array.isArray(meta.vents) && meta.vents.length && Number(meta.cellW) && Number(meta.cellH)) {
      const ax = Number.isFinite(meta.anchorX) ? meta.anchorX : 0.5;
      const ay = Number.isFinite(meta.anchorY) ? meta.anchorY : 1;
      return meta.vents.map((v) => {
        const vx = Number.isFinite(v.x) ? v.x : Array.isArray(v) ? v[0] : meta.cellW * 0.5;
        const vy = Number.isFinite(v.y) ? v.y : Array.isArray(v) ? v[1] : meta.cellH * 0.25;
        const dx = (vx - ax * meta.cellW) * actor.baseScale * signX;
        const dy = (vy - ay * meta.cellH) * actor.baseScale;
        return { x: actor.container.x + dx, y: actor.container.y + dy };
      });
    }
    return [{ x: actor.container.x, y: actor.container.y - actor.targetHeight * 0.72 }];
  }

  function spawnSteamPuff(x, y, count, energetic) {
    if (!layerAtmos) return;
    const sf = activeLayout().worldH / 900;
    for (let i = 0; i < (count || 1); i++) {
      const g = new PIXI.Graphics();
      const radius = (energetic ? 5 + Math.random() * 8 : 3.5 + Math.random() * 5) * sf;
      g.circle(0, 0, radius).fill({ color: 0xe6edf5, alpha: energetic ? 0.78 : 0.36 });
      g.x = x + (Math.random() - 0.5) * (energetic ? 28 : 14) * sf;
      g.y = y + (Math.random() - 0.5) * 10 * sf;
      layerAtmos.addChild(g);
      scene.steamPuffs.push({
        gfx: g,
        vx: (Math.random() - 0.5) * (energetic ? 60 : 14) * sf,
        vy: -(energetic ? 52 + Math.random() * 56 : 18 + Math.random() * 14) * sf,
        life: 0,
        maxLife: energetic ? 0.72 + Math.random() * 0.38 : 1.35 + Math.random() * 0.7,
        startScale: energetic ? 0.7 : 0.58
      });
    }
  }

  function spawnMastiffSteam(countPerVent, energetic) {
    const pts = getMastiffVentWorldPoints();
    for (const pt of pts) {
      spawnSteamPuff(pt.x, pt.y, countPerVent, energetic);
    }
  }

  function spawnFloorRipple(x, y) {
    if (!layerFx) return;
    const g = new PIXI.Graphics();
    g.x = x;
    g.y = y;
    layerFx.addChild(g);
    scene.floorRipples.push({ gfx: g, life: 0, maxLife: 0.48 });
  }

  function buildAmbientDust(worldW, worldH) {
    scene.dustMotes.length = 0;
    const sf = worldH / 900;
    const count = state.isMobile ? 10 : 18;
    for (let i = 0; i < count; i++) {
      const g = new PIXI.Graphics();
      const r = (1.2 + Math.random() * 1.7) * sf;
      const col = i % 3 === 0 ? 0x9cb5f8 : i % 3 === 1 ? 0xf5b841 : 0xf4f6f8;
      g.circle(0, 0, r).fill({ color: col, alpha: 0.28 });
      const baseX = Math.random() * worldW;
      const baseY = worldH * 0.08 + Math.random() * (worldH * 0.78);
      g.x = baseX;
      g.y = baseY;
      layerAtmos.addChild(g);
      scene.dustMotes.push({
        gfx: g,
        baseX,
        baseY,
        phase: Math.random() * Math.PI * 2,
        speed: 0.3 + Math.random() * 0.4,
        ampX: (9 + Math.random() * 15) * sf,
        ampY: (6 + Math.random() * 11) * sf
      });
    }
  }

  function getMobileOtherLiveIndex() {
    const live = getLiveIndices(getEdition());
    return live.find((idx) => idx !== state.activeSlot) ?? live[0] ?? 0;
  }

  async function refreshScreenPosters() {
    const issue = getEdition();
    if (!issue) return;

    if (state.isMobile) {
      const activeGame = issue.games[state.activeSlot];
      const heroSlot = scene.screenSlots[0];
      if (heroSlot && heroSlot.posterSprite && isLiveSlot(activeGame)) {
        const tex = await getPosterTexture(activeGame.poster);
        if (tex) {
          heroSlot.posterSprite.texture = tex;
          coverFitSprite(heroSlot.posterSprite, heroSlot.mediaRect.x, heroSlot.mediaRect.y, heroSlot.mediaRect.w, heroSlot.mediaRect.h);
        }
      }

      const otherLiveIdx = getMobileOtherLiveIndex();
      const otherGame = issue.games[otherLiveIdx];
      const miniSlot = scene.screenSlots[1];
      if (miniSlot && miniSlot.posterSprite && isLiveSlot(otherGame)) {
        const tex = await getPosterTexture(otherGame.poster);
        if (tex) {
          miniSlot.posterSprite.texture = tex;
          coverFitSprite(miniSlot.posterSprite, miniSlot.mediaRect.x, miniSlot.mediaRect.y, miniSlot.mediaRect.w, miniSlot.mediaRect.h);
        }
      }
      return;
    }

    await Promise.all(
      scene.screenSlots.map(async (slot, idx) => {
        const g = issue.games[idx];
        if (!isLiveSlot(g) || !slot.posterSprite) return;
        const tex = await getPosterTexture(g.poster);
        if (tex) {
          slot.posterSprite.texture = tex;
          coverFitSprite(slot.posterSprite, slot.mediaRect.x, slot.mediaRect.y, slot.mediaRect.w, slot.mediaRect.h);
        }
      })
    );
  }

  async function buildScene() {
    if (!app) return;
    const lay = activeLayout();
    const issue = getEdition();
    const sp = state.layout.sprites;

    app.stage.removeChildren();
    world = new PIXI.Container();
    app.stage.addChild(world);

    layerBg = new PIXI.Container();
    layerScreens = new PIXI.Container();
    layerBezel = new PIXI.Container();
    layerLamps = new PIXI.Container();
    layerAtmos = new PIXI.Container();
    layerCast = new PIXI.Container();
    layerCast.sortableChildren = true;
    layerFx = new PIXI.Container();

    world.addChild(layerBg, layerScreens, layerBezel, layerLamps, layerAtmos, layerCast, layerFx);

    scene.screenSlots = [];
    scene.tvSlot = null;
    scene.wbMonitorSlot = null;
    scene.steamPuffs = [];
    scene.floorRipples = [];

    const [bgTex, maskTex, maliIdleTex, maliTalkTex, nellWorkTex, nellTalkTex, ciSheetTex, ciFramesJson, mastiffSheetTex, mastiffFramesJson] =
      await Promise.all([
        safeLoadTexture(`${ASSETS_BASE}/${lay.bg}`),
        safeLoadTexture(`${ASSETS_BASE}/${lay.mask}`),
        scene.textures.maliIdle || safeLoadTexture(`${ASSETS_BASE}/${sp.maliIdle}`),
        scene.textures.maliTalk || safeLoadTexture(`${ASSETS_BASE}/${sp.maliTalk}`),
        scene.textures.nellWork || safeLoadTexture(`${ASSETS_BASE}/${sp.nellWork}`),
        scene.textures.nellTalk || safeLoadTexture(`${ASSETS_BASE}/${sp.nellTalk}`),
        scene.textures.ciSheet || safeLoadTexture(`${ASSETS_BASE}/${sp.ciSheet}`),
        fetch(`${ASSETS_BASE}/${sp.ciFrames}`, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        scene.textures.mastiffSheet || safeLoadTexture(`${ASSETS_BASE}/${sp.mastiffSheet}`),
        fetch(`${ASSETS_BASE}/${sp.mastiffFrames}`, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      ]);

    scene.textures.maliIdle = maliIdleTex;
    scene.textures.maliTalk = maliTalkTex;
    scene.textures.nellWork = nellWorkTex;
    scene.textures.nellTalk = nellTalkTex;
    scene.textures.ciSheet = ciSheetTex;
    scene.textures.mastiffSheet = mastiffSheetTex;
    state.mastiffMeta = mastiffFramesJson;
    state.mastiffLoaded = buildMastiffFrameTextures(mastiffSheetTex, mastiffFramesJson);

    if (bgTex) {
      const bg = new PIXI.Sprite(bgTex);
      bg.width = lay.worldW;
      bg.height = lay.worldH;
      layerBg.addChild(bg);
      scene.bgSprite = bg;
    }

    renderIndependentOverviewCanvases(0);

    if (state.isMobile) {
      scene.screenSlots.push(createScreenSlot(lay.heroScreen, 0, { isReserved: false }));
      lay.miniScreens.forEach((mRect, idx) => {
        // Mini-screen 0 holds the other live game; mini-screens 1..3 are reserved "Coming soon"
        const reserved = idx > 0;
        scene.screenSlots.push(createScreenSlot(mRect, idx + 1, { isReserved: reserved, label: "Coming soon" }));
      });
    } else {
      lay.screens.forEach((sRect, idx) => {
        const g = issue && issue.games[idx];
        const reserved = !isLiveSlot(g);
        scene.screenSlots.push(createScreenSlot(sRect, idx, { isReserved: reserved, label: (g && g.label) || "Coming soon" }));
      });
      if (lay.tv && lay.tv.screenRect) {
        scene.tvSlot = createScreenSlot({ ...lay.tv.screenRect, mediaRect: lay.tv.mediaRect }, "tv", { customTex: tvStandbyTexture });
      }
      if (lay.workbench && lay.workbench.monitorRect) {
        scene.wbMonitorSlot = createScreenSlot({ ...lay.workbench.monitorRect, mediaRect: lay.workbench.monitorMediaRect }, "wb", { customTex: wbDiagTexture });
      }
    }

    if (maskTex) {
      const bezel = new PIXI.Sprite(maskTex);
      bezel.width = lay.worldW;
      bezel.height = lay.worldH;
      layerBezel.addChild(bezel);
      scene.bezelSprite = bezel;
    }

    scene.coinLampGfx = new PIXI.Graphics();
    layerLamps.addChild(scene.coinLampGfx);

    buildAmbientDust(lay.worldW, lay.worldH);
    scene.sheenGfx = new PIXI.Graphics();
    layerAtmos.addChild(scene.sheenGfx);

    if (ciSheetTex) buildCiFrameTextures(ciSheetTex, ciFramesJson);

    state.ci.x = lay.cast.ciStart.x;
    state.ci.y = lay.cast.ciStart.y;
    state.ci.targetX = lay.cast.ciStart.x;
    state.ci.targetY = lay.cast.ciStart.y;
    state.ci.walking = false;

    scene.cast.mali = createCastActor("mali", state.maliPose === "talk" ? maliTalkTex || maliIdleTex : maliIdleTex, lay.cast.mali, {
      flipX: state.maliPose === "talk" ? Boolean(lay.cast.mali.talkFlipX) : Boolean(lay.cast.mali.idleFlipX)
    });
    scene.cast.nell = createCastActor("nell", state.nellPose === "talk" ? nellTalkTex || nellWorkTex : nellWorkTex, lay.cast.nell, {
      flipX: state.nellPose === "talk" ? Boolean(lay.cast.nell.talkFlipX) : Boolean(lay.cast.nell.workFlipX)
    });

    if (state.mastiffLoaded && scene.mastiffAnimTextures.idle.length) {
      const mAnchorX = mastiffFramesJson && Number.isFinite(mastiffFramesJson.anchorX) ? mastiffFramesJson.anchorX : 0.5;
      const mAnchorY = mastiffFramesJson && Number.isFinite(mastiffFramesJson.anchorY) ? mastiffFramesJson.anchorY : 0.96;
      const effH = mastiffFramesJson && Number.isFinite(mastiffFramesJson.effectiveHeight)
        ? mastiffFramesJson.effectiveHeight
        : mastiffFramesJson && Number.isFinite(mastiffFramesJson.cellH)
        ? mastiffFramesJson.cellH
        : undefined;
      scene.cast.bulldog = createCastActor("bulldog", scene.mastiffAnimTextures.idle[0], lay.cast.bulldog, {
        flipX: Boolean(lay.cast.bulldog.flipX),
        anchorX: mAnchorX,
        anchorY: mAnchorY,
        effectiveHeight: effH
      });
    } else {
      scene.cast.bulldog = null;
    }

    const ciAnchor = ciFramesJson && ciFramesJson.anchor ? ciFramesJson.anchor : { x: 0.5, y: 0.9667 };
    const ciCellH = ciFramesJson && ciFramesJson.cellSize ? ciFramesJson.cellSize.h : 300;
    const ciTightH = ciFramesJson && ciFramesJson.frames && ciFramesJson.frames.r0c0 && ciFramesJson.frames.r0c0.tight ? ciFramesJson.frames.r0c0.tight.h : ciCellH * 0.86;
    scene.cast.ci = createCastActor("ci", scene.ciAnimTextures.idle[0] || PIXI.Texture.EMPTY, lay.cast.ciStart, {
      anchorX: ciAnchor.x,
      anchorY: ciAnchor.y,
      effectiveHeight: ciTightH
    });

    state.cam.x = lay.worldW / 2;
    state.cam.y = lay.worldH / 2;
    state.cam.zoom = 1;
    state.cam.fromX = state.cam.x;
    state.cam.fromY = state.cam.y;
    state.cam.fromZoom = 1;
    state.cam.toX = state.cam.x;
    state.cam.toY = state.cam.y;
    state.cam.toZoom = 1;
    state.cam.elapsedMs = CAMERA_TWEEN_MS;

    await refreshScreenPosters();
    rebuildHotspots();
    dom.stage.classList.add("is-pixi-live");
  }

  // =========================================================================
  // SEMANTIC HIT TARGETS (LIVE SLOTS ONLY — ZERO RESERVED HOTSPOTS!)
  // =========================================================================
  const hotspotRegistry = [];

  function registerHotspot(def) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "v3-hotspot" + (def.extraClass ? " " + def.extraClass : "");
    btn.dataset.fusedTarget = def.target;
    btn.dataset.v3Target = def.target;
    btn.setAttribute("aria-label", def.ariaLabel);

    if (def.crtHoverMeta) {
      const bar = document.createElement("span");
      bar.className = "v3-crt-hover-bar";
      bar.setAttribute("aria-hidden", "true");
      bar.innerHTML = `<span class="v3-crt-hover-title">${escapeHtml(def.crtHoverMeta.slot)} · ${escapeHtml(def.crtHoverMeta.title)}</span>`;
      btn.appendChild(bar);
    }

    btn.addEventListener("pointerenter", () => onTargetHover(def.target, def));
    btn.addEventListener("pointerleave", () => onTargetLeave(def.target));
    btn.addEventListener("focus", () => onTargetHover(def.target, def));
    btn.addEventListener("blur", () => onTargetLeave(def.target));
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (def.onActivate) def.onActivate();
    });

    dom.hotspots.appendChild(btn);
    hotspotRegistry.push({ el: btn, def });
  }

  function actorHitRect(anchor, wRatio) {
    const h = anchor.height || 300;
    const w = Math.round(h * (wRatio || 0.54));
    return { x: Math.round(anchor.x - w / 2), y: Math.round(anchor.y - h), w, h };
  }

  function rebuildHotspots() {
    if (!dom.hotspots) return;
    dom.hotspots.innerHTML = "";
    hotspotRegistry.length = 0;

    const lay = activeLayout();
    const issue = getEdition();
    if (!issue) return;

    if (state.isMobile) {
      const activeGame = issue.games[state.activeSlot];
      if (isLiveSlot(activeGame)) {
        registerHotspot({
          target: `crt-${state.activeSlot}`,
          worldRect: lay.heroScreen,
          extraClass: "is-crt is-mobile-hero",
          ariaLabel: `Active screen ${activeGame.slot}: ${activeGame.title}. Tap to open game details.`,
          crtHoverMeta: { slot: activeGame.slot, title: activeGame.title },
          onActivate: () => focusCrt(state.activeSlot, true, "click")
        });
      }

      const otherLiveIdx = getMobileOtherLiveIndex();
      const otherGame = issue.games[otherLiveIdx];
      if (isLiveSlot(otherGame) && lay.miniScreens[0]) {
        registerHotspot({
          target: `crt-${otherLiveIdx}`,
          worldRect: lay.miniScreens[0],
          extraClass: "is-crt is-mobile-mini",
          ariaLabel: `Switch hero screen to ${otherGame.slot}: ${otherGame.title}`,
          onActivate: () => selectMobileMiniScreen(otherLiveIdx)
        });
      }
      // Mini-screens 1..3 are reserved "Coming soon" -> ZERO hotspots!
    } else {
      lay.screens.forEach((sRect, idx) => {
        const g = issue.games[idx];
        if (!isLiveSlot(g)) return; // Reserved CRTs 03-05 get ZERO hotspots!
        registerHotspot({
          target: `crt-${idx}`,
          worldRect: sRect,
          extraClass: "is-crt",
          ariaLabel: `CRT ${g.slot}: ${g.title} by ${g.creator}. Click to enter arcade screen.`,
          crtHoverMeta: { slot: g.slot, title: g.title },
          onActivate: () => focusCrt(idx, true, "click")
        });
      });
    }

    if (lay.controls.joystick) {
      registerHotspot({
        target: "joystick",
        worldRect: lay.controls.joystick,
        extraClass: "is-control",
        hoverLabel: "Browse CRTs",
        ariaLabel: "Joystick: open next featured game",
        onActivate: () => focusCrt(stepLiveSlot(state.activeSlot, 1), true, "joystick")
      });
    }

    if (lay.controls.spin) {
      registerHotspot({
        target: "spin",
        worldRect: lay.controls.spin,
        extraClass: "is-control",
        hoverLabel: "Spin pick",
        ariaLabel: "Spin button: pick between featured games",
        onActivate: () => triggerSpinRoulette()
      });
    }

    registerHotspot({
      target: "tv",
      worldRect: lay.tv.hitRect,
      extraClass: "is-station",
      hoverLabel: "Founder TV",
      ariaLabel: "Founder TV: creator notes and stories",
      onActivate: () => focusTv(state.tvChannelIdx, true)
    });

    registerHotspot({
      target: "workbench",
      worldRect: lay.workbench.hitRect,
      extraClass: "is-station",
      hoverLabel: "Craft bench",
      ariaLabel: "Nell's workbench: craft spotlight",
      onActivate: () => focusWorkbench(true, "workbench")
    });

    registerHotspot({
      target: "mali",
      worldRect: lay.cast.mali.hitRect || actorHitRect(lay.cast.mali, 0.56),
      extraClass: "is-cast",
      hoverLabel: "Ask Mali",
      ariaLabel: "Mali: game recommendation",
      onActivate: () => focusMali(true)
    });

    registerHotspot({
      target: "nell",
      worldRect: lay.cast.nell.hitRect || actorHitRect(lay.cast.nell, 0.54),
      extraClass: "is-cast",
      hoverLabel: "Ask Nell",
      ariaLabel: "Nell at the workbench: craft recommendation",
      onActivate: () => focusWorkbench(true, "nell")
    });

    if (state.mastiffLoaded && scene.cast.bulldog) {
      registerHotspot({
        target: "bulldog",
        worldRect: lay.cast.bulldog.hitRect || actorHitRect(lay.cast.bulldog, 0.9),
        extraClass: "is-cast",
        hoverLabel: "Pet Mastiff",
        ariaLabel: "Furnace Mastiff: click to pet",
        onActivate: () => petFurnaceMastiff()
      });
    }

    syncHotspotBounds();
  }

  function syncHotspotBounds() {
    for (const item of hotspotRegistry) {
      const r = worldRectToScreen(item.def.worldRect);
      item.el.style.left = `${r.x.toFixed(1)}px`;
      item.el.style.top = `${r.y.toFixed(1)}px`;
      item.el.style.width = `${Math.max(16, r.w).toFixed(1)}px`;
      item.el.style.height = `${Math.max(16, r.h).toFixed(1)}px`;
    }
  }

  function onTargetHover(target, def) {
    if (state.focusState !== "overview") return;
    state.hoveredTarget = target;
    for (const item of hotspotRegistry) {
      item.el.classList.toggle("is-hovered", item.def.target === target);
    }

    const issue = getEdition();
    if (target.startsWith("crt-")) {
      const idx = Number(target.replace("crt-", ""));
      const g = issue && issue.games[idx];
      if (isLiveSlot(g) && !state.isMobile) {
        state.activeSlot = idx;
        activateStageVideo(g.video, idx);
      }
      hideHoverTag();
      return;
    }

    if (def && def.hoverLabel && !state.isMobile) {
      const sr = worldRectToScreen(def.worldRect);
      dom.hoverTag.textContent = def.hoverLabel;
      dom.hoverTag.style.left = `${clamp(sr.x + sr.w / 2, 72, state.vw - 72).toFixed(1)}px`;
      dom.hoverTag.style.top = `${clamp(sr.y - 8, 34, state.vh - 20).toFixed(1)}px`;
      dom.hoverTag.hidden = false;
    }
  }

  function onTargetLeave(target) {
    if (state.hoveredTarget !== target) return;
    state.hoveredTarget = null;
    for (const item of hotspotRegistry) item.el.classList.remove("is-hovered");
    hideHoverTag();

    if (!state.isMobile && state.focusState === "overview" && state.bulldogHighlightTimer <= 0 && state.returnHighlightTimer <= 0) {
      stopStageVideo();
    }
  }

  function hideHoverTag() {
    if (dom.hoverTag) dom.hoverTag.hidden = true;
  }

  // =========================================================================
  // EDITORIAL PICKS (LIVE GAMES ONLY)
  // =========================================================================
  function pickMaliSlot(issue) {
    for (const idx of issue.maliOrder) {
      if (isLiveSlot(issue.games[idx]) && !isLampLit(issue.edition_id, issue.games[idx].game_id)) return idx;
    }
    return issue.maliOrder[0] ?? 0;
  }

  function pickNellSlot(issue) {
    const maliIdx = pickMaliSlot(issue);
    for (const idx of issue.nellOrder) {
      if (idx !== maliIdx && isLiveSlot(issue.games[idx]) && !isLampLit(issue.edition_id, issue.games[idx].game_id)) return idx;
    }
    for (const idx of issue.nellOrder) {
      if (idx !== maliIdx && isLiveSlot(issue.games[idx])) return idx;
    }
    return issue.nellOrder[0] ?? 1;
  }

  function pickUnexploredLiveSlot(issue, excludeIdx) {
    const live = getLiveIndices(issue);
    for (const idx of live) {
      if (idx !== excludeIdx && !isLampLit(issue.edition_id, issue.games[idx].game_id)) return idx;
    }
    return -1;
  }

  // =========================================================================
  // OVERLAY POSITIONING (MALI BUBBLE, NELL MONITOR + BUBBLE, WHISPER)
  // =========================================================================
  function syncOverlayPositions() {
    const lay = activeLayout();

    if (dom.maliWhisper && !dom.maliWhisper.hidden && state.focusState === "overview") {
      const m = lay.cast.mali;
      const headPt = worldToScreen(m.x, m.y - m.height * 0.78);
      const w = dom.maliWhisper.offsetWidth || 280;
      const h = dom.maliWhisper.offsetHeight || 48;
      if (state.isMobile) {
        dom.maliWhisper.style.left = `${clamp(14, 10, state.vw - w - 10).toFixed(1)}px`;
        dom.maliWhisper.style.top = `${clamp(headPt.y - h - 18, 52, state.vh - h - 16).toFixed(1)}px`;
      } else {
        const s = getBaseScale() * state.cam.zoom;
        dom.maliWhisper.style.left = `${clamp(headPt.x + m.height * 0.2 * s, 20, state.vw - w - 20).toFixed(1)}px`;
        dom.maliWhisper.style.top = `${clamp(headPt.y - h * 0.4, 52, state.vh - h - 20).toFixed(1)}px`;
      }
    }

    if (state.focusState === "mali") {
      const m = lay.cast.mali;
      const boxW = dom.maliBubble.offsetWidth || (state.isMobile ? state.vw - 24 : 400);
      const boxH = dom.maliBubble.offsetHeight || 220;
      if (state.isMobile) {
        const topOfHeadPt = worldToScreen(m.x, m.y - m.height);
        dom.maliBubble.classList.add("tail-bottom");
        const left = clamp((state.vw - boxW) / 2, 12, state.vw - boxW - 12);
        const desiredTop = topOfHeadPt.y - boxH - 26;
        const top = clamp(desiredTop, 52, Math.max(52, topOfHeadPt.y - boxH - 18));
        dom.maliBubble.style.left = `${left.toFixed(1)}px`;
        dom.maliBubble.style.top = `${top.toFixed(1)}px`;
      } else {
        const headPt = worldToScreen(m.x, m.y - m.height * 0.72);
        dom.maliBubble.classList.remove("tail-bottom");
        const s = getBaseScale() * state.cam.zoom;
        dom.maliBubble.style.left = `${clamp(headPt.x + m.height * 0.25 * s + 16, 24, state.vw - boxW - 24).toFixed(1)}px`;
        dom.maliBubble.style.top = `${clamp(headPt.y - 36, 48, state.vh - boxH - 24).toFixed(1)}px`;
      }
      return;
    }

    if (state.focusState === "workbench" && !state.isMobile) {
      const n = lay.cast.nell;
      const nellPt = worldToScreen(n.x, n.y - n.height * 0.62);
      const s = getBaseScale() * state.cam.zoom;
      const nellLeft = nellPt.x - n.height * 0.27 * s;

      const bubbleW = dom.nellBubble.offsetWidth || 335;
      const bubbleH = dom.nellBubble.offsetHeight || 156;
      const monW = dom.wbMonitor.offsetWidth || 540;
      const monH = dom.wbMonitor.offsetHeight || 210;

      const gap = 12;
      const totalH = bubbleH + gap + monH;
      const stackTop = clamp(Math.min(nellPt.y - 120, (state.vh - totalH) / 2), 28, Math.max(28, state.vh - totalH - 20));

      dom.nellBubble.style.left = `${clamp(nellLeft - bubbleW - 18, 22, state.vw - bubbleW - 22).toFixed(1)}px`;
      dom.nellBubble.style.top = `${stackTop.toFixed(1)}px`;
      dom.wbMonitor.style.left = `${clamp(nellLeft - monW - 18, 22, state.vw - monW - 22).toFixed(1)}px`;
      dom.wbMonitor.style.top = `${(stackTop + bubbleH + gap).toFixed(1)}px`;
    }
  }

  // =========================================================================
  // HONEST ASYNC COPY & SHARE HELPERS
  // =========================================================================
  async function copyPlainText(text, successMsg, fallbackHint) {
    if (!text) return { ok: false, method: "none" };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        closeShareFallback();
        sfx.click();
        showToast(successMsg || "Copied", 2200);
        return { ok: true, method: "clipboard" };
      } catch (_err) {}
    }

    let execCopied = false;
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
      execCopied = Boolean(document.execCommand && document.execCommand("copy"));
    } catch (_err) {
      execCopied = false;
    } finally {
      if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
    }

    if (execCopied) {
      closeShareFallback();
      sfx.click();
      showToast(successMsg || "Copied", 2200);
      return { ok: true, method: "exec_command_fallback" };
    }

    state.pendingManualShare = { kind: "plain", successMsg: successMsg || "Copied", text };
    if (dom.shareFallback && dom.shareFallbackInput) {
      const hintEl = dom.shareFallback.querySelector(".v3-share-fallback-hint");
      if (hintEl) hintEl.textContent = fallbackHint || "Press Ctrl+C to copy";
      dom.shareFallbackInput.value = text;
      dom.shareFallback.hidden = false;
      dom.shareFallbackInput.focus();
      dom.shareFallbackInput.select();
      try { dom.shareFallbackInput.setSelectionRange(0, text.length); } catch (_err) {}
    }
    return { ok: false, fallbackOpen: true, method: "manual_fallback" };
  }

  async function triggerShare(surface) {
    const issue = getEdition();
    if (!issue) return { ok: false, method: "none", url: "" };
    const slotIdx = surface === "tv" ? state.tvChannelIdx : state.focusedSlot;
    const game = issue.games[slotIdx];
    if (!isLiveSlot(game)) return { ok: false, method: "none", url: "" };

    const shareSurface = surface || "crt";
    const shareUrl = new URL(`/arcade/share/${issue.edition_id}-${game.slot}.html`, window.location.origin).href;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(shareUrl);
        closeShareFallback();
        sfx.click();
        showToast("Share link copied", 2200);
        if (A()) A().trackShare(issue, game, shareSurface, shareUrl, "clipboard");
        return { ok: true, method: "clipboard", url: shareUrl };
      } catch (_err) {}
    }

    let execCopied = false;
    let ta = null;
    try {
      ta = document.createElement("textarea");
      ta.value = shareUrl;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, shareUrl.length);
      execCopied = Boolean(document.execCommand && document.execCommand("copy"));
    } catch (_err) {
      execCopied = false;
    } finally {
      if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
    }

    if (execCopied) {
      closeShareFallback();
      sfx.click();
      showToast("Share link copied", 2200);
      if (A()) A().trackShare(issue, game, shareSurface, shareUrl, "exec_command_fallback");
      return { ok: true, method: "exec_command_fallback", url: shareUrl };
    }

    state.pendingManualShare = { kind: "share", issue, game, surface: shareSurface, shareUrl };
    if (dom.shareFallback && dom.shareFallbackInput) {
      const hintEl = dom.shareFallback.querySelector(".v3-share-fallback-hint");
      if (hintEl) hintEl.textContent = "Press Ctrl+C to copy";
      dom.shareFallbackInput.value = shareUrl;
      dom.shareFallback.hidden = false;
      dom.shareFallbackInput.focus();
      dom.shareFallbackInput.select();
      try { dom.shareFallbackInput.setSelectionRange(0, shareUrl.length); } catch (_err) {}
    }
    return { ok: false, fallbackOpen: true, method: "manual_fallback", url: shareUrl };
  }

  function closeShareFallback() {
    state.pendingManualShare = null;
    if (dom.shareFallback) dom.shareFallback.hidden = true;
  }

  // =========================================================================
  // FOCUS STATE MACHINE
  // =========================================================================
  let glassCrossfadeTimer = null;
  let tvCrossfadeTimer = null;

  function clearCrossfadeTimers() {
    if (glassCrossfadeTimer) { clearTimeout(glassCrossfadeTimer); glassCrossfadeTimer = null; }
    if (tvCrossfadeTimer) { clearTimeout(tvCrossfadeTimer); tvCrossfadeTimer = null; }
  }

  function hideMaliWhisper() {
    state.maliWhisperTimer = 0;
    state.maliWhisperSlot = -1;
    dom.maliWhisper.classList.remove("is-visible");
    dom.maliWhisper.hidden = true;
    if (state.focusState === "overview") setMaliPose("idle");
  }

  function hideAllFocusViews() {
    clearCrossfadeTimers();
    closeShareFallback();
    dom.crtStage.classList.remove("is-visible");
    dom.crtStage.hidden = true;
    state.glassVisible = false;
    mountVideoInGlass(false);

    dom.tvStage.classList.remove("is-visible");
    dom.tvStage.hidden = true;
    dom.maliBubble.hidden = true;
    dom.wbStage.hidden = true;
  }

  function setFocusState(nextFocus) {
    state.focusState = nextFocus;
    dom.viewport.dataset.focus = nextFocus;
    state.hoveredTarget = null;
    hideHoverTag();
    hideMaliWhisper();
    for (const item of hotspotRegistry) item.el.classList.remove("is-hovered");

    setMaliPose(nextFocus === "mali" ? "talk" : "idle");
    setNellPose(nextFocus === "workbench" ? "talk" : "work");

    if (nextFocus === "mali" || nextFocus === "workbench") {
      const lay = activeLayout();
      const targetActor = nextFocus === "mali" ? lay.cast.mali : lay.cast.nell;
      if (Math.abs(state.ci.x - targetActor.x) < lay.worldW * 0.2) {
        state.ci.targetX = nextFocus === "mali" ? lay.worldW * 0.52 : lay.worldW * 0.45;
        state.ci.walking = true;
      }
    }

    hideAllFocusViews();
  }

  function formatCreditLine(game) {
    const parts = [game.creator, game.platform];
    if (game.engine_verified === true && game.engine) parts.push(game.engine);
    return parts.filter(Boolean).join(" · ");
  }

  function populateCreatorAndDesktopControls(prefix, game) {
    const row = prefix === "tv" ? dom.tvCreatorRow : dom.crtCreatorRow;
    const chip = prefix === "tv" ? dom.tvDiscordChip : dom.crtDiscordChip;
    const handleEl = prefix === "tv" ? dom.tvDiscordHandle : dom.crtDiscordHandle;
    const copyBtn = prefix === "tv" ? dom.tvDiscordCopy : dom.crtDiscordCopy;
    const inviteLink = prefix === "tv" ? dom.tvDiscordInvite : dom.crtDiscordInvite;
    const deskBadge = prefix === "tv" ? dom.tvDesktopBadge : dom.crtDesktopBadge;
    const copyUrlBtn = prefix === "tv" ? dom.tvCopyUrl : dom.crtCopyUrl;

    let hasContact = false;
    if (chip && handleEl && copyBtn) {
      if (game.discord_handle) {
        handleEl.textContent = game.discord_handle;
        copyBtn.dataset.copyValue = game.discord_copy || game.discord_handle.replace(/^@/, "");
        chip.hidden = false;
        copyBtn.hidden = false;
        hasContact = true;
      } else {
        chip.hidden = true;
        copyBtn.hidden = true;
      }
    }

    if (inviteLink) {
      if (game.discord_invite_url) {
        inviteLink.href = game.discord_invite_url;
        inviteLink.textContent = game.discord_invite_label || "Discord";
        inviteLink.hidden = false;
        hasContact = true;
      } else {
        inviteLink.href = "#";
        inviteLink.textContent = "";
        inviteLink.hidden = true;
      }
    }

    if (row) row.hidden = !hasContact;

    if (deskBadge) deskBadge.hidden = !game.desktop_only;
    if (copyUrlBtn) {
      copyUrlBtn.hidden = !game.desktop_only;
      copyUrlBtn.dataset.copyUrl = game.url || "";
    }
  }

  function populateCrtGlass(game) {
    dom.crtPoster.src = game.poster;
    dom.crtTitle.textContent = game.title;
    dom.crtCredit.textContent = formatCreditLine(game);
    dom.crtVerdict.textContent = game.verdict;
    dom.crtPlay.href = game.url;
    dom.crtPlay.classList.toggle("is-cobalt", game.track === "ai");
    populateCreatorAndDesktopControls("crt", game);
  }

  function focusCrt(slotIdx, pushHistory, source, glideDir) {
    const issue = getEdition();
    if (!issue) return;
    const game = issue.games[slotIdx];
    if (!isLiveSlot(game)) {
      if (state.focusState !== "overview") zoomOutToOverview(false);
      syncUrlState(issue.edition_id, null, false);
      return;
    }

    const alreadyInCrt = state.focusState === "crt";
    const resolvedSource = source || (alreadyInCrt ? "glide" : "click");

    if (resolvedSource === "glide" || resolvedSource === "click" || resolvedSource === "joystick") {
      if (A()) A().clearPendingAttributions();
    }

    state.activeSlot = slotIdx;
    state.focusedSlot = slotIdx;

    if (A()) A().trackScreenSelect(issue, game, resolvedSource);

    const lay = activeLayout();
    const baseScale = getBaseScale();

    if (alreadyInCrt) {
      closeShareFallback();
      sfx.click();
      populateCrtGlass(game);
      activateStageVideo(game.video, state.isMobile ? 0 : slotIdx);
      mountVideoInGlass(true);

      if (!state.reducedMotion && glideDir) {
        const cls = glideDir > 0 ? "is-gliding-left" : "is-gliding-right";
        dom.crtGlass.classList.remove("is-gliding-left", "is-gliding-right");
        void dom.crtGlass.offsetWidth;
        dom.crtGlass.classList.add(cls);
      }

      if (!state.isMobile) {
        const screen = lay.screens[slotIdx] || lay.screens[0];
        const bz = screen.bezelRect || padRect(screen, 0.08);
        const zoom = clamp(Math.min((state.vw * 0.84) / (bz.w * baseScale), (state.vh * 0.8) / (bz.h * baseScale)), 2.8, 3.9);
        startCameraTween(bz.x + bz.w / 2, bz.y + bz.h / 2, zoom, { durationMs: 300 });
      } else {
        refreshScreenPosters();
        rebuildHotspots();
      }

      syncUrlState(issue.edition_id, game.slot, Boolean(pushHistory));
      return;
    }

    setFocusState("crt");
    sfx.zoomIn();
    state.targetScanlineAlpha = 0;

    if (state.isMobile) {
      refreshScreenPosters();
      rebuildHotspots();
      const bz = lay.heroScreen.bezelRect || padRect(lay.heroScreen, 0.05);
      startCameraTween(bz.x + bz.w / 2, bz.y + bz.h / 2, 1.55);
      activateStageVideo(game.video, 0);
    } else {
      const screen = lay.screens[slotIdx] || lay.screens[0];
      const bz = screen.bezelRect || padRect(screen, 0.08);
      const zoom = clamp(Math.min((state.vw * 0.84) / (bz.w * baseScale), (state.vh * 0.8) / (bz.h * baseScale)), 2.8, 3.9);
      startCameraTween(bz.x + bz.w / 2, bz.y + bz.h / 2, zoom);
      activateStageVideo(game.video, slotIdx);
    }

    populateCrtGlass(game);
    const revealDelay = state.reducedMotion ? 0 : 190;
    dom.crtStage.hidden = false;
    glassCrossfadeTimer = setTimeout(() => {
      if (state.focusState !== "crt") return;
      mountVideoInGlass(true);
      state.scanlineAlpha = 0;
      state.glassVisible = true;
      dom.crtStage.classList.add("is-visible");
    }, revealDelay);

    syncUrlState(issue.edition_id, game.slot, Boolean(pushHistory));
  }

  function renderTvBeat(beatIdx, emitCompletion) {
    const issue = getEdition();
    const game = issue && issue.games[state.tvChannelIdx];
    if (!isLiveSlot(game)) return;
    const qa = Array.isArray(game.qa) && game.qa.length ? game.qa : [["About this build", game.verdict]];
    const total = qa.length;
    const b = clamp(Number(beatIdx) || 0, 0, total - 1);
    state.tvBeatIdx = b;

    const [q, a] = qa[b];
    dom.tvBeatCounter.textContent = `Q${b + 1} / ${total}`;
    dom.tvBeatQ.textContent = q;
    dom.tvBeatA.textContent = a;
    dom.tvBeatDone.hidden = b < total - 1;
    dom.tvBeatPrev.disabled = b === 0;
    dom.tvBeatNext.disabled = b >= total - 1;

    dom.tvBeatDots.querySelectorAll(".v3-beat-dot").forEach((dot) => {
      dot.classList.toggle("is-active", Number(dot.dataset.beat) === b);
    });

    if (emitCompletion && b >= total - 1 && A()) {
      A().trackTvComplete(issue, game, state.tvChannelIdx + 1);
    }
  }

  function advanceTvBeat(delta) {
    const step = Number.isFinite(delta) ? delta : 1;
    sfx.click();
    renderTvBeat(state.tvBeatIdx + step, true);
    return state.tvBeatIdx;
  }

  function renderTvChannel(channelIdx, withBlink, emitChannelEvent) {
    closeShareFallback();
    const issue = getEdition();
    if (!issue) return;
    const live = getLiveIndices(issue);
    if (!live.length) return;
    const ch = live.includes(channelIdx) ? channelIdx : live[0];
    state.tvChannelIdx = ch;
    const game = issue.games[ch];
    if (!isLiveSlot(game)) return;

    if (withBlink && !state.reducedMotion) {
      dom.tvGlass.classList.add("is-tuning");
      setTimeout(() => dom.tvGlass.classList.remove("is-tuning"), 110);
    }

    dom.tvChBadge.textContent = `CH ${game.slot}`;
    dom.tvPortrait.src = game.devPortrait;
    dom.tvPortrait.alt = `${game.creator} avatar`;
    dom.tvTitle.textContent = game.title;
    dom.tvCreator.textContent = formatCreditLine(game);
    dom.tvPrompt.textContent = game.broadcastPrompt;
    populateCreatorAndDesktopControls("tv", game);
    dom.tvJump.textContent = `Jump to CRT ${game.slot}`;
    dom.tvPlay.href = game.url;
    dom.tvPlay.classList.toggle("is-cobalt", game.track === "ai");

    dom.tvChannels.innerHTML = live
      .map((i) => {
        const g = issue.games[i];
        return `<button type="button" class="v3-ch-btn ${i === ch ? "is-active" : ""}" role="tab" aria-selected="${i === ch ? "true" : "false"}" data-tv-ch="${i}">CH ${escapeHtml(g.slot)}</button>`;
      })
      .join("");

    dom.tvChannels.querySelectorAll("[data-tv-ch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfx.click();
        renderTvChannel(Number(btn.dataset.tvCh), true, true);
      });
    });

    renderTvBeat(0, false);

    if (emitChannelEvent && A()) {
      A().trackTvChannel(issue, game, ch + 1);
    }
  }

  function focusTv(channelIdx, pushHistory, source) {
    const issue = getEdition();
    if (!issue) return;
    setFocusState("tv");
    sfx.zoomIn();
    stopStageVideo();
    state.targetScanlineAlpha = 0.18;

    const lay = activeLayout();
    const sr = lay.tv.screenRect;
    startCameraTween(sr.x + sr.w / 2, sr.y + sr.h / 2, state.isMobile ? 1.9 : 3.85, { allowEdgeSlack: true });

    const targetCh = Number.isInteger(channelIdx) ? channelIdx : state.tvChannelIdx;
    renderTvChannel(targetCh, false, false);
    if (A()) A().trackTvOpen(issue, issue.games[state.tvChannelIdx], source || "tv");

    dom.tvStage.hidden = false;
    tvCrossfadeTimer = setTimeout(() => {
      if (state.focusState !== "tv") return;
      dom.tvStage.classList.add("is-visible");
    }, state.reducedMotion ? 0 : 180);

    syncUrlState(issue.edition_id, null, Boolean(pushHistory));
  }

  function focusMali(pushHistory) {
    const issue = getEdition();
    if (!issue) return;
    setFocusState("mali");
    sfx.zoomIn();
    stopStageVideo();
    state.targetScanlineAlpha = 0.18;

    const lay = activeLayout();
    const baseScale = getBaseScale();
    const m = lay.cast.mali;

    if (state.isMobile) {
      startCameraTween(m.x + lay.worldW * 0.14, m.y - m.height * 1.28, 1.65, { allowEdgeSlack: false });
    } else {
      const zoom = clamp((state.vh * 0.78) / (m.height * baseScale), 2.0, 2.4);
      startCameraTween(m.x + (state.vw * 0.15) / (baseScale * zoom), m.y - m.height * 0.52, zoom, { allowEdgeSlack: false });
    }

    const pickIdx = pickMaliSlot(issue);
    const pickGame = issue.games[pickIdx];
    if (!isLiveSlot(pickGame)) return;
    dom.maliSub.textContent = `${issue.code} · Combat and feel pick`;
    dom.maliText.textContent = pickGame.maliLine;
    dom.maliGoCrt.textContent = `Open CRT ${pickGame.slot}`;
    dom.maliGoCrt.dataset.slot = String(pickIdx);
    dom.maliGoTv.dataset.slot = String(pickIdx);
    dom.maliBubble.hidden = false;
    syncOverlayPositions();

    if (A()) A().trackCharacterOpen("mali", issue, pickGame);
    syncUrlState(issue.edition_id, null, Boolean(pushHistory));
  }

  function focusWorkbench(pushHistory, triggerSource) {
    const issue = getEdition();
    if (!issue) return;
    setFocusState("workbench");
    sfx.zoomIn();
    stopStageVideo();
    state.targetScanlineAlpha = 0.18;

    const lay = activeLayout();
    const baseScale = getBaseScale();
    const n = lay.cast.nell;

    if (state.isMobile) {
      startCameraTween(n.x - lay.worldW * 0.08, n.y - n.height * 0.62, 1.85, { allowEdgeSlack: true });
    } else {
      const zoom = clamp((state.vh * 0.78) / (n.height * baseScale), 2.1, 2.55);
      startCameraTween(n.x - (state.vw * 0.18) / (baseScale * zoom), n.y - n.height * 0.52, zoom, { allowEdgeSlack: false });
    }

    dom.wbCraftTitle.textContent = issue.craftSpotlight.title;
    dom.wbCraftDesc.textContent = issue.craftSpotlight.desc;

    const nellIdx = pickNellSlot(issue);
    const nellGame = issue.games[nellIdx];
    if (isLiveSlot(nellGame)) {
      dom.nellSub.textContent = `${issue.code} · Craft pick`;
      dom.nellText.textContent = nellGame.nellLine;
      dom.nellGoCrt.textContent = `Inspect CRT ${nellGame.slot}`;
      dom.nellGoCrt.dataset.slot = String(nellIdx);
    }

    dom.wbStage.hidden = false;
    syncOverlayPositions();

    const src = triggerSource || "workbench";
    if (A()) {
      if (src === "nell" && isLiveSlot(nellGame)) {
        A().trackCharacterOpen("nell", issue, nellGame);
      }
      A().trackWorkbenchOpen(issue, nellGame || null, src);
    }
    syncUrlState(issue.edition_id, null, Boolean(pushHistory));
  }

  function zoomOutToOverview(pushHistory) {
    if (state.focusState === "overview") return;
    setFocusState("overview");
    if (A()) A().clearPendingAttributions();
    sfx.zoomOut();
    state.targetScanlineAlpha = 0.18;

    const lay = activeLayout();
    startCameraTween(lay.worldW / 2, lay.worldH / 2, 1);

    if (state.isMobile) {
      const g = getEdition() && getEdition().games[state.activeSlot];
      if (isLiveSlot(g)) activateStageVideo(g.video, 0);
    } else if (state.returnHighlightTimer <= 0 && state.bulldogHighlightTimer <= 0) {
      stopStageVideo();
    }

    syncUrlState(getEdition().edition_id, null, Boolean(pushHistory));
  }

  async function selectMobileMiniScreen(gameIdx) {
    const issue = getEdition();
    if (!issue || !isLiveSlot(issue.games[gameIdx])) return;
    state.activeSlot = gameIdx;
    sfx.click();
    await refreshScreenPosters();
    rebuildHotspots();
    activateStageVideo(issue.games[gameIdx].video, 0);
  }

  // =========================================================================
  // GENUINE TAB RETURN CHOREOGRAPHY
  // =========================================================================
  function handleGenuineTabReturn() {
    if (!A()) return false;
    const visitState = A().getVisitState();
    const dep = visitState && visitState.pending_departure;
    if (!dep) return false;

    const issue = getEdition();
    const game = issue && issue.games.find((g) => isLiveSlot(g) && g.game_id === dep.game_id);
    if (!game) return false;

    const consumed = A().consumeGenuineGameReturn(issue, game);
    if (!consumed) return false;

    markLampLit(issue.edition_id, game.game_id);
    if (state.focusState !== "overview") zoomOutToOverview(false);

    state.lampShimmerSlot = game.slot_index;
    state.lampShimmerTimer = 2.4;
    sfx.coinLamp();

    const nextIdx = pickUnexploredLiveSlot(issue, game.slot_index);
    if (nextIdx >= 0) {
      const nextGame = issue.games[nextIdx];
      state.activeSlot = nextIdx;
      state.returnHighlightSlot = nextIdx;
      state.returnHighlightTimer = 4.6;

      if (state.isMobile) {
        refreshScreenPosters();
        rebuildHotspots();
        activateStageVideo(nextGame.video, 0);
      } else {
        activateStageVideo(nextGame.video, nextIdx);
      }

      setMaliPose("talk");
      state.maliWhisperSlot = nextIdx;
      state.maliWhisperTimer = 4.5;
      dom.whisperCopy.textContent = `Good run. CRT ${nextGame.slot} (${nextGame.title}) is worth a shot next.`;
      dom.maliWhisper.hidden = false;
      syncOverlayPositions();
      requestAnimationFrame(() => dom.maliWhisper.classList.add("is-visible"));
    }
    return true;
  }

  // =========================================================================
  // SPIN (LIVE GAMES ONLY), FURNACE MASTIFF PET, CI WALK
  // =========================================================================
  function triggerSpinRoulette() {
    if (state.spinning) return;
    const issue = getEdition();
    const live = getLiveIndices(issue);
    if (!live.length) return;
    state.spinning = true;
    if (state.focusState !== "overview") zoomOutToOverview(false);
    sfx.click();

    const unlaunched = live.filter((i) => !isLampLit(issue.edition_id, issue.games[i].game_id));
    const pool = unlaunched.length > 0 ? unlaunched : live;
    const targetIdx = pool[Math.floor(Math.random() * pool.length)];
    const winner = issue.games[targetIdx];

    if (A()) A().trackSpinUse(issue, winner, unlaunched.length > 0);

    if (state.reducedMotion) {
      state.spinning = false;
      state.spinHighlightSlot = -1;
      state.activeSlot = targetIdx;
      sfx.lock();
      triggerCiCelebrate(1.0);
      focusCrt(targetIdx, true, "spin");
      return;
    }

    const totalSteps = 8;
    const targetPos = live.indexOf(targetIdx);
    const startOffset = ((targetPos - (totalSteps % live.length)) + live.length) % live.length;
    let step = 0;

    function nextStep() {
      const slot = live[(startOffset + step) % live.length];
      state.spinHighlightSlot = slot;
      state.activeSlot = slot;
      sfx.tick(step);
      step += 1;

      if (step <= totalSteps) {
        const u = step / totalSteps;
        const delay = 80 + Math.pow(u, 2) * 165;
        setTimeout(nextStep, Math.round(delay));
      } else {
        state.spinning = false;
        state.spinHighlightSlot = -1;
        sfx.lock();
        triggerCiCelebrate(1.1);
        showToast(`Spin picked CRT ${winner.slot}: ${winner.title}`, 2200);
        setTimeout(() => focusCrt(targetIdx, true, "spin"), 200);
      }
    }

    nextStep();
  }

  function petFurnaceMastiff() {
    if (!state.mastiffLoaded || !scene.cast.bulldog) return;
    state.visual.bulldogPets += 1;
    saveVisualMemory();
    triggerCiCelebrate(1.05);
    sfx.bark();

    const petFrames = scene.mastiffAnimTextures.pet;
    if (petFrames && petFrames.length && !state.reducedMotion) {
      const forward = petFrames.map((_, i) => i);
      const backward = forward.length > 2 ? forward.slice(1, -1).reverse() : [];
      state.mastiffAnim.mode = "pet";
      state.mastiffAnim.petQueue = forward.concat(backward);
      state.mastiffAnim.petCursor = 0;
      state.mastiffAnim.timer = 0;
    }

    spawnMastiffSteam(5, true);

    const issue = getEdition();
    const pickIdx = stepLiveSlot(state.activeSlot, 1);
    const game = issue && issue.games[pickIdx];
    if (isLiveSlot(game)) {
      state.activeSlot = pickIdx;
      state.bulldogHighlightSlot = pickIdx;
      state.bulldogHighlightTimer = 3.2;
      if (state.isMobile) {
        refreshScreenPosters();
        rebuildHotspots();
        activateStageVideo(game.video, 0);
      } else {
        activateStageVideo(game.video, pickIdx);
      }
      showToast(`Furnace Mastiff perked up · Highlighted CRT ${game.slot}: ${game.title}`, 2800);
    }
  }

  function clampFloorPoint(x, y) {
    const f = activeLayout().floor;
    return { x: clamp(x, f.xMin, f.xMax), y: clamp(y, f.yMin, f.yMax) };
  }

  function walkCiTo(worldX, worldY, showRipple) {
    const pt = clampFloorPoint(worldX, worldY);
    state.ci.targetX = pt.x;
    state.ci.targetY = pt.y;
    if (Math.abs(pt.x - state.ci.x) > 4) state.ci.facing = pt.x >= state.ci.x ? 1 : -1;
    state.ci.walking = true;
    if (showRipple) { spawnFloorRipple(pt.x, pt.y); sfx.click(); }
  }

  function triggerCiCelebrate(seconds) {
    state.ci.celebrateTimer = Math.max(state.ci.celebrateTimer, seconds || 1.0);
  }

  // =========================================================================
  // UTM-PRESERVING URL SYNC
  // =========================================================================
  function syncUrlState(editionId, gameSlot, push) {
    try {
      const current = new URL(window.location.href);
      const next = new URL(current.pathname, current.origin);

      for (const key of PRESERVED_PARAMS) {
        const v = current.searchParams.get(key);
        if (v) next.searchParams.set(key, v);
      }

      if (gameSlot) {
        next.searchParams.set("issue", editionId);
        next.searchParams.set("game", gameSlot);
      } else if (current.searchParams.get("issue") === editionId) {
        next.searchParams.set("issue", editionId);
      }

      const nextHref = next.pathname + next.search + current.hash;
      if (push) window.history.pushState({ issue: editionId, game: gameSlot || null }, "", nextHref);
      else window.history.replaceState({ issue: editionId, game: gameSlot || null }, "", nextHref);
    } catch (_err) {}
  }

  function resolveLiveGameFromParam(issue, gameParam) {
    if (!issue || !gameParam) return null;
    const g = issue.games.find(
      (item) =>
        isLiveSlot(item) &&
        (item.slot === gameParam || String(Number(item.slot)) === String(Number(gameParam)) || item.game_id === gameParam)
    );
    return g || null;
  }

  function applyUrlParams() {
    const issue = getEdition();
    if (!issue) return;
    const params = new URLSearchParams(window.location.search || "");
    const issueParam = params.get("issue");
    const gameParam = params.get("game");

    if (issueParam && issueParam !== issue.edition_id) {
      if (state.focusState !== "overview") zoomOutToOverview(false);
      syncUrlState(issue.edition_id, null, false);
      return;
    }

    if (gameParam) {
      const liveGame = resolveLiveGameFromParam(issue, gameParam);
      if (liveGame) {
        focusCrt(liveGame.slot_index, false, "deeplink");
        return;
      }
      // Reserved/invalid game slot returns cleanly to overview
      if (state.focusState !== "overview") zoomOutToOverview(false);
      syncUrlState(issue.edition_id, null, false);
      return;
    }

    if (state.focusState !== "overview") zoomOutToOverview(false);
  }

  // =========================================================================
  // PHYSICAL HARDWARE & MAIN 60FPS TICKER
  // =========================================================================
  function drawPhysicalHardware(time) {
    const lay = activeLayout();
    const issue = getEdition();
    if (!issue) return;
    const sf = lay.worldH / 900;

    if (scene.coinLampGfx) {
      const g = scene.coinLampGfx;
      g.clear();

      const drawLamp = (lampPt, gameObj, gameIdx, radiusBase) => {
        if (!lampPt) return;
        const r = radiusBase * sf;
        g.circle(lampPt.x, lampPt.y, r * 1.48).fill({ color: 0x101318, alpha: 0.95 });
        g.circle(lampPt.x, lampPt.y, r * 1.48).stroke({ width: 1.4 * sf, color: 0x5c6678, alpha: 0.52 });

        if (!isLiveSlot(gameObj)) {
          // Reserved slots: unlit dark indicator
          g.circle(lampPt.x, lampPt.y, r).fill({ color: 0x252b34, alpha: 0.95 });
          return;
        }

        const lit = isLampLit(issue.edition_id, gameObj.game_id);
        const shimmerBoost = state.lampShimmerTimer > 0 && state.lampShimmerSlot === gameIdx ? 0.45 + 0.45 * Math.sin(time * 16) : 0;

        if (lit) {
          const glowAlpha = Math.min(1, 0.34 + shimmerBoost * 0.4);
          g.circle(lampPt.x, lampPt.y, r * (2.6 + shimmerBoost * 1.1)).fill({ color: 0xf5b841, alpha: glowAlpha * 0.42 });
          g.circle(lampPt.x, lampPt.y, r * 1.7).fill({ color: 0xffb338, alpha: glowAlpha * 0.72 });
          g.circle(lampPt.x, lampPt.y, r).fill({ color: 0xffc64b, alpha: 0.98 });
          g.circle(lampPt.x - r * 0.18, lampPt.y - r * 0.22, r * 0.44).fill({ color: 0xfff8dc, alpha: 0.96 });
        } else {
          g.circle(lampPt.x, lampPt.y, r).fill({ color: 0x261d14, alpha: 0.96 });
          g.circle(lampPt.x - r * 0.24, lampPt.y - r * 0.26, r * 0.28).fill({ color: 0x7c7064, alpha: 0.36 });
        }
      };

      if (state.isMobile) {
        drawLamp(lay.heroScreen.lamp, issue.games[state.activeSlot], state.activeSlot, 6.2);
        const otherLiveIdx = getMobileOtherLiveIndex();
        drawLamp(lay.miniScreens[0].lamp, issue.games[otherLiveIdx], otherLiveIdx, 4.2);
        for (let i = 1; i < lay.miniScreens.length; i++) {
          drawLamp(lay.miniScreens[i].lamp, null, -1, 4.2);
        }
      } else {
        lay.screens.forEach((sRect, idx) => drawLamp(sRect.lamp, issue.games[idx], idx, 6.6));
      }
    }

    if (scene.sheenGfx) {
      const g = scene.sheenGfx;
      g.clear();

      if (!state.isMobile) {
        lay.screens.forEach((rect, idx) => {
          if (!isLiveSlot(issue.games[idx])) return;
          const isSpinHit = state.spinning && state.spinHighlightSlot === idx;
          const isReturnHit = state.returnHighlightTimer > 0 && state.returnHighlightSlot === idx;
          const isBulldogHit = state.bulldogHighlightTimer > 0 && state.bulldogHighlightSlot === idx;
          const isHover = state.focusState === "overview" && state.hoveredTarget === `crt-${idx}`;

          if (isSpinHit) {
            g.roundRect(rect.x - 2 * sf, rect.y - 2 * sf, rect.w + 4 * sf, rect.h + 4 * sf, 8 * sf).stroke({ width: 3 * sf, color: 0xffd166, alpha: 0.92 });
          } else if (isReturnHit || isBulldogHit) {
            const breath = 0.45 + 0.4 * Math.sin(time * 4.5);
            g.roundRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 7 * sf).stroke({ width: 2 * sf, color: 0xf5b841, alpha: breath });
          } else if (isHover) {
            g.roundRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 6 * sf).stroke({ width: 1.5 * sf, color: 0xe6f4ff, alpha: 0.46 });
          }
        });

        if (state.focusState === "overview" && state.hoveredTarget) {
          const map = {
            tv: { r: lay.tv.screenRect, col: 0x93f7c7 },
            workbench: { r: lay.workbench.monitorRect, col: 0x4fe6c4 },
            joystick: { r: lay.controls.joystick, col: 0xf7f2e6 },
            spin: { r: lay.controls.spin, col: 0xf5b841 }
          };
          const h = map[state.hoveredTarget];
          if (h && h.r) {
            g.roundRect(h.r.x - 2, h.r.y - 2, h.r.w + 4, h.r.h + 4, 8 * sf).stroke({ width: 1.8 * sf, color: h.col, alpha: 0.62 });
          }
        }
      } else if (state.spinning && state.spinHighlightSlot >= 0) {
        const pulseRect = state.spinHighlightSlot === state.activeSlot ? lay.heroScreen : lay.miniScreens[0];
        if (pulseRect) {
          g.roundRect(pulseRect.x - 2, pulseRect.y - 2, pulseRect.w + 4, pulseRect.h + 4, 8).stroke({ width: 3.2, color: 0xffd166, alpha: 0.9 });
        }
      }
    }
  }

  let elapsed = 0;
  let videoUploadAcc = 0;
  let overviewCanvasAcc = 0;
  let ambientSteamTimer = 3.0;

  function updateTick(ticker) {
    const dt = Math.min(0.05, ticker.deltaMS / 1000);
    elapsed += dt;
    const lay = activeLayout();

    videoUploadAcc += dt;
    if (!state.videoInGlass && videoTexture && !sharedVideo.paused && sharedVideo.readyState >= 2 && sharedVideo.videoWidth > 0 && videoUploadAcc >= 1 / 30) {
      videoUploadAcc = 0;
      videoCtx.drawImage(sharedVideo, 0, 0, videoCanvas.width, videoCanvas.height);
      videoCanvasHasFrame = true;
      videoTexture.source.update();
    }

    overviewCanvasAcc += dt;
    if (!state.isMobile && !state.reducedMotion && state.focusState === "overview" && overviewCanvasAcc >= 1 / 15) {
      overviewCanvasAcc = 0;
      renderIndependentOverviewCanvases(elapsed);
    }

    state.scanlineAlpha += (state.targetScanlineAlpha - state.scanlineAlpha) * Math.min(1, dt * 11);
    if (Math.abs(state.scanlineAlpha - state.targetScanlineAlpha) < 0.002) state.scanlineAlpha = state.targetScanlineAlpha;

    const activeHoverCrtIdx = !state.isMobile && state.focusState === "overview" && state.hoveredTarget && state.hoveredTarget.startsWith("crt-") ? Number(state.hoveredTarget.replace("crt-", "")) : -1;
    const highlightCrtIdx =
      state.focusState === "crt"
        ? state.focusedSlot
        : activeHoverCrtIdx >= 0
        ? activeHoverCrtIdx
        : state.returnHighlightTimer > 0
        ? state.returnHighlightSlot
        : state.bulldogHighlightTimer > 0
        ? state.bulldogHighlightSlot
        : -1;

    for (const slot of scene.screenSlots) {
      if (slot.isReserved) continue;
      const wantVideo = !state.videoInGlass && videoCanvasHasFrame && (state.isMobile ? slot.slotIndex === 0 : slot.slotIndex === state.activeVideoSlot);
      if (slot.videoSprite) {
        if (wantVideo) { slot.videoSprite.visible = true; slot.videoSprite.alpha = Math.min(1, slot.videoSprite.alpha + dt * 6); }
        else if (slot.videoSprite.visible) { slot.videoSprite.alpha = Math.max(0, slot.videoSprite.alpha - dt * 6); if (slot.videoSprite.alpha <= 0.01) slot.videoSprite.visible = false; }
      }
      const wantDim = !state.isMobile && highlightCrtIdx >= 0 && slot.slotIndex !== highlightCrtIdx ? 0.34 : 0;
      slot.dimCurtain.alpha += (wantDim - slot.dimCurtain.alpha) * Math.min(1, dt * 10);
      slot.pulseOverlay.alpha = state.lampShimmerTimer > 0 && state.lampShimmerSlot === slot.slotIndex ? Math.max(0, Math.sin(elapsed * 8) * 0.16 * (state.lampShimmerTimer / 2.4)) : 0;
      slot.scanlines.alpha = state.scanlineAlpha;
      if (!state.reducedMotion && state.scanlineAlpha > 0.01) slot.scanlines.tilePosition.y = (elapsed * 9) % 4;
    }

    if (state.lampShimmerTimer > 0) state.lampShimmerTimer = Math.max(0, state.lampShimmerTimer - dt);
    if (state.returnHighlightTimer > 0) {
      state.returnHighlightTimer = Math.max(0, state.returnHighlightTimer - dt);
      if (state.returnHighlightTimer === 0) {
        state.returnHighlightSlot = -1;
        if (!state.isMobile && state.focusState === "overview" && !state.hoveredTarget) stopStageVideo();
      }
    }
    if (state.maliWhisperTimer > 0) {
      state.maliWhisperTimer = Math.max(0, state.maliWhisperTimer - dt);
      if (state.maliWhisperTimer === 0) hideMaliWhisper();
    }
    if (state.bulldogHighlightTimer > 0) {
      state.bulldogHighlightTimer = Math.max(0, state.bulldogHighlightTimer - dt);
      if (state.bulldogHighlightTimer === 0) {
        state.bulldogHighlightSlot = -1;
        if (!state.isMobile && state.focusState === "overview" && !state.hoveredTarget && state.returnHighlightTimer <= 0) stopStageVideo();
      }
    }

    let keyMoving = false;
    if (state.focusState === "overview") {
      let mx = 0; let my = 0;
      if (state.keysDown["KeyA"] || state.keysDown["ArrowLeft"]) mx -= 1;
      if (state.keysDown["KeyD"] || state.keysDown["ArrowRight"]) mx += 1;
      if (state.keysDown["KeyW"] || state.keysDown["ArrowUp"]) my -= 1;
      if (state.keysDown["KeyS"] || state.keysDown["ArrowDown"]) my += 1;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my) || 1;
        const speed = lay.worldW * (state.isMobile ? 0.38 : 0.22);
        const next = clampFloorPoint(state.ci.x + (mx / len) * speed * dt, state.ci.y + (my / len) * speed * dt);
        state.ci.x = next.x; state.ci.y = next.y; state.ci.targetX = next.x; state.ci.targetY = next.y;
        if (mx !== 0) state.ci.facing = mx > 0 ? 1 : -1;
        state.ci.walking = true;
        keyMoving = true;
      }
    }

    if (!keyMoving && state.ci.walking) {
      const dx = state.ci.targetX - state.ci.x;
      const dy = state.ci.targetY - state.ci.y;
      const dist = Math.hypot(dx, dy);
      const speed = lay.worldW * (state.isMobile ? 0.36 : 0.21);
      if (dist <= speed * dt + 2) { state.ci.x = state.ci.targetX; state.ci.y = state.ci.targetY; state.ci.walking = false; }
      else { state.ci.x += (dx / dist) * speed * dt; state.ci.y += (dy / dist) * speed * dt; if (Math.abs(dx) > 2) state.ci.facing = dx >= 0 ? 1 : -1; }
    }

    if (scene.cast.ci) {
      const ciActor = scene.cast.ci;
      ciActor.container.x = state.ci.x;
      ciActor.container.y = state.ci.y;
      ciActor.container.zIndex = Math.round(state.ci.y);

      const wantCiAlpha =
        (state.focusState === "mali" && Math.abs(state.ci.x - lay.cast.mali.x) < lay.worldW * 0.25) ||
        (state.focusState === "workbench" && Math.abs(state.ci.x - lay.cast.nell.x) < lay.worldW * 0.25)
          ? 0.15
          : 1;
      state.ci.alpha += (wantCiAlpha - state.ci.alpha) * Math.min(1, dt * 8);
      ciActor.container.alpha = state.ci.alpha;

      if (state.ci.celebrateTimer > 0) { state.ci.celebrateTimer = Math.max(0, state.ci.celebrateTimer - dt); state.ci.anim = "celebrate"; }
      else if (state.ci.walking) state.ci.anim = "walk";
      else state.ci.anim = "idle";

      const frames = scene.ciAnimTextures[state.ci.anim] || scene.ciAnimTextures.idle;
      if (frames && frames.length) {
        state.ci.animTimer += dt * (state.ci.anim === "walk" ? 8.5 : 2.2);
        ciActor.sprite.texture = frames[state.reducedMotion ? 0 : Math.floor(state.ci.animTimer) % frames.length];
      }
      const bounce = state.reducedMotion ? 0 : state.ci.anim === "celebrate" ? -Math.abs(Math.sin(elapsed * 11)) * (lay.worldH * 0.012) : state.ci.anim === "walk" ? -Math.abs(Math.sin(elapsed * 12)) * (lay.worldH * 0.004) : Math.sin(elapsed * 2.5) * (lay.worldH * 0.0018);
      ciActor.sprite.y = bounce;
      ciActor.sprite.scale.set(ciActor.baseScale * state.ci.facing, ciActor.baseScale);
    }

    // Mali & Nell subtle presence
    for (const key of ["mali", "nell"]) {
      const actor = scene.cast[key];
      if (!actor) continue;
      const isHovered = state.focusState === "overview" && (state.hoveredTarget === key || (key === "nell" && state.hoveredTarget === "workbench"));
      const isTalking = (key === "mali" && (state.focusState === "mali" || state.maliWhisperTimer > 0)) || (key === "nell" && state.focusState === "workbench");
      actor.hoverRing.alpha += ((isHovered ? 0.85 : 0) - actor.hoverRing.alpha) * Math.min(1, dt * 10);
      const signX = actor.flipX ? -1 : 1;
      if (!state.reducedMotion) {
        if (isTalking) {
          const talkPulse = 1 + Math.sin(elapsed * 5.0) * 0.011;
          actor.sprite.scale.set(actor.baseScale * talkPulse * signX, actor.baseScale * (2 - talkPulse));
          actor.sprite.rotation = Math.sin(elapsed * 2.5) * 0.015;
        } else {
          const breathe = 1 + Math.sin(elapsed * 2.1 + actor.bobPhase) * 0.007;
          actor.sprite.scale.set(actor.baseScale * signX, actor.baseScale * breathe);
          actor.sprite.rotation = 0;
        }
      } else {
        actor.sprite.scale.set(actor.baseScale * signX, actor.baseScale);
        actor.sprite.rotation = 0;
      }
    }

    // Genuine Furnace Mastiff animation — STRICTLY UNIFORM SCALE, ZERO STRETCH, PLANTED PAWS!
    if (scene.cast.bulldog && state.mastiffLoaded) {
      const dog = scene.cast.bulldog;
      const isHovered = state.focusState === "overview" && state.hoveredTarget === "bulldog";
      dog.hoverRing.alpha += ((isHovered ? 0.85 : 0) - dog.hoverRing.alpha) * Math.min(1, dt * 10);
      const signX = dog.flipX ? -1 : 1;
      dog.sprite.scale.set(dog.baseScale * signX, dog.baseScale);
      dog.sprite.rotation = 0;
      dog.container.x = dog.baseX;
      dog.container.y = dog.baseY;

      const idleFrames = scene.mastiffAnimTextures.idle;
      const petFrames = scene.mastiffAnimTextures.pet;
      if (state.reducedMotion) {
        if (idleFrames.length) dog.sprite.texture = idleFrames[0];
      } else if (state.mastiffAnim.mode === "pet" && petFrames.length && state.mastiffAnim.petQueue.length) {
        state.mastiffAnim.timer += dt * 12;
        const idxInQueue = Math.floor(state.mastiffAnim.timer);
        if (idxInQueue >= state.mastiffAnim.petQueue.length) {
          state.mastiffAnim.mode = "idle";
          state.mastiffAnim.timer = 0;
          if (idleFrames.length) dog.sprite.texture = idleFrames[0];
        } else {
          const frameIdx = state.mastiffAnim.petQueue[idxInQueue];
          dog.sprite.texture = petFrames[frameIdx] || idleFrames[0];
        }
      } else if (idleFrames.length) {
        state.mastiffAnim.timer += dt * 8;
        dog.sprite.texture = idleFrames[Math.floor(state.mastiffAnim.timer) % idleFrames.length];
      }
    }

    if (!state.reducedMotion) {
      for (const m of scene.dustMotes) {
        m.gfx.x = m.baseX + Math.sin(elapsed * m.speed + m.phase) * m.ampX;
        m.gfx.y = m.baseY + Math.cos(elapsed * m.speed * 0.8 + m.phase) * m.ampY;
      }
      ambientSteamTimer -= dt;
      if (ambientSteamTimer <= 0 && scene.cast.bulldog && state.mastiffLoaded) {
        ambientSteamTimer = 3.0 + Math.random() * 2.4;
        spawnMastiffSteam(1, false);
      }
    }

    for (let i = scene.steamPuffs.length - 1; i >= 0; i--) {
      const p = scene.steamPuffs[i];
      p.life += dt;
      if (p.life >= p.maxLife) { p.gfx.destroy(); scene.steamPuffs.splice(i, 1); continue; }
      const u = p.life / p.maxLife;
      p.gfx.x += p.vx * dt; p.gfx.y += p.vy * dt; p.gfx.scale.set(p.startScale + u * 1.1); p.gfx.alpha = (1 - u) * 0.72;
    }

    for (let i = scene.floorRipples.length - 1; i >= 0; i--) {
      const r = scene.floorRipples[i];
      r.life += dt;
      if (r.life >= r.maxLife) { r.gfx.destroy(); scene.floorRipples.splice(i, 1); continue; }
      const u = r.life / r.maxLife;
      const sf = lay.worldH / 900;
      r.gfx.clear();
      r.gfx.ellipse(0, 0, (12 + u * 38) * sf, (5 + u * 14) * sf).stroke({ width: 2.2 * sf, color: 0xf5b841, alpha: (1 - u) * 0.82 });
    }

    if (state.cam.durationMs <= 0) {
      state.cam.x = state.cam.toX; state.cam.y = state.cam.toY; state.cam.zoom = state.cam.toZoom;
    } else if (state.cam.elapsedMs < state.cam.durationMs) {
      state.cam.elapsedMs = Math.min(state.cam.durationMs, state.cam.elapsedMs + ticker.deltaMS);
      const u = state.cam.elapsedMs / state.cam.durationMs;
      const cubic = 1 - Math.pow(1 - u, 3);
      const settle = u > 0.7 ? Math.sin(((u - 0.7) / 0.3) * Math.PI) * 0.008 : 0;
      state.cam.x = state.cam.fromX + (state.cam.toX - state.cam.fromX) * cubic;
      state.cam.y = state.cam.fromY + (state.cam.toY - state.cam.fromY) * cubic;
      state.cam.zoom = state.cam.fromZoom + (state.cam.toZoom - state.cam.fromZoom) * (cubic + settle);
    }

    const wantParallax = state.reducedMotion || state.isMobile || state.focusState !== "overview" ? 0 : 6;
    state.parallaxX += (-state.pointerNormX * wantParallax - state.parallaxX) * Math.min(1, dt * 8);
    state.parallaxY += (-state.pointerNormY * (wantParallax * 0.6) - state.parallaxY) * Math.min(1, dt * 8);

    if (world) {
      const totalScale = getBaseScale() * state.cam.zoom;
      world.pivot.set(state.cam.x, state.cam.y);
      world.position.set(state.vw / 2 + state.parallaxX, state.vh / 2 + state.parallaxY);
      world.scale.set(totalScale, totalScale);
    }

    if (state.focusState === "overview") syncHotspotBounds();
    syncOverlayPositions();
    drawPhysicalHardware(elapsed);
  }

  // =========================================================================
  // EVENT BINDINGS
  // =========================================================================
  function syncSfxButton() {
    if (!dom.sfxToggle) return;
    dom.sfxToggle.setAttribute("aria-pressed", state.visual.sfxEnabled ? "true" : "false");
    if (dom.sfxLabel) dom.sfxLabel.textContent = state.visual.sfxEnabled ? "SFX on" : "SFX";
  }

  function handleGameOutboundLaunch(issue, gameObj, source) {
    if (!issue || !isLiveSlot(gameObj)) return;
    markLampLit(issue.edition_id, gameObj.game_id);
    if (A()) A().trackOutboundLaunch(issue, gameObj, source);
    triggerCiCelebrate(1.2);
    sfx.launch();
  }

  function bindEvents() {
    dom.stage.addEventListener("pointermove", (ev) => {
      const rect = dom.stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      state.pointerNormX = ((ev.clientX - rect.left) / rect.width - 0.5) * 2;
      state.pointerNormY = ((ev.clientY - rect.top) / rect.height - 0.5) * 2;
    });

    dom.pixiHost.addEventListener("pointerdown", (ev) => {
      if (state.focusState !== "overview") { zoomOutToOverview(true); return; }
      const rect = dom.stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const wPt = screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top);
      walkCiTo(wPt.x, wPt.y, true);
    });

    dom.crtStage.addEventListener("click", (ev) => { if (ev.target === dom.crtStage) zoomOutToOverview(true); });
    dom.tvStage.addEventListener("click", (ev) => { if (ev.target === dom.tvStage) zoomOutToOverview(true); });

    // Touch swipe inside focused CRT glass (strictly across live slots only)
    dom.crtGlass.addEventListener("touchstart", (ev) => {
      if (!ev.touches || !ev.touches.length) return;
      state.swipeStartX = ev.touches[0].clientX;
      state.swipeStartY = ev.touches[0].clientY;
    }, { passive: true });
    dom.crtGlass.addEventListener("touchend", (ev) => {
      if (state.swipeStartX == null || !ev.changedTouches || !ev.changedTouches.length) return;
      const dx = ev.changedTouches[0].clientX - state.swipeStartX;
      const dy = ev.changedTouches[0].clientY - state.swipeStartY;
      state.swipeStartX = null;
      state.swipeStartY = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4 && state.focusState === "crt") {
        const dir = dx < 0 ? 1 : -1;
        focusCrt(stepLiveSlot(state.focusedSlot, dir), true, "glide", dir);
      }
    }, { passive: true });

    dom.sfxToggle.addEventListener("click", () => {
      state.visual.sfxEnabled = !state.visual.sfxEnabled;
      saveVisualMemory();
      syncSfxButton();
      if (state.visual.sfxEnabled) { ensureAudio(); sfx.click(); showToast("Workshop SFX enabled", 1800); }
      else showToast("Workshop SFX muted", 1800);
    });

    dom.maliWhisper.addEventListener("click", () => {
      const idx = state.maliWhisperSlot;
      const issue = getEdition();
      const game = issue && issue.games[idx];
      hideMaliWhisper();
      if (idx >= 0 && isLiveSlot(game)) {
        if (A()) A().trackRecommendationClick("mali", issue, game, "crt");
        focusCrt(idx, true, "mali_whisper");
      }
    });

    if (dom.shareFallbackClose) {
      dom.shareFallbackClose.addEventListener("click", () => closeShareFallback());
    }
    if (dom.shareFallbackInput) {
      dom.shareFallbackInput.addEventListener("copy", () => {
        const pending = state.pendingManualShare;
        if (!pending) return;
        state.pendingManualShare = null;
        sfx.click();
        if (pending.kind === "share") {
          showToast("Share link copied", 2200);
          if (A()) A().trackShare(pending.issue, pending.game, pending.surface, pending.shareUrl, "manual_copy_fallback");
        } else {
          showToast(pending.successMsg || "Copied", 2200);
        }
        closeShareFallback();
      });
    }
    document.addEventListener("pointerdown", (ev) => {
      if (!dom.shareFallback || dom.shareFallback.hidden) return;
      const t = ev.target;
      if (dom.shareFallback.contains(t)) return;
      if (dom.crtShare && dom.crtShare.contains(t)) return;
      if (dom.tvShare && dom.tvShare.contains(t)) return;
      if (dom.crtCopyUrl && dom.crtCopyUrl.contains(t)) return;
      if (dom.tvCopyUrl && dom.tvCopyUrl.contains(t)) return;
      if (dom.crtDiscordCopy && dom.crtDiscordCopy.contains(t)) return;
      if (dom.tvDiscordCopy && dom.tvDiscordCopy.contains(t)) return;
      closeShareFallback();
    });

    // 1. CRT Glass controls
    dom.crtExit.addEventListener("click", () => zoomOutToOverview(true));
    dom.crtShare.addEventListener("click", () => triggerShare("crt"));
    dom.crtPrev.addEventListener("click", () => focusCrt(stepLiveSlot(state.focusedSlot, -1), true, "glide", -1));
    dom.crtNext.addEventListener("click", () => focusCrt(stepLiveSlot(state.focusedSlot, 1), true, "glide", 1));
    dom.crtPlay.addEventListener("click", () => {
      const issue = getEdition();
      handleGameOutboundLaunch(issue, issue && issue.games[state.focusedSlot], "crt");
    });
    if (dom.crtDiscordCopy) {
      dom.crtDiscordCopy.addEventListener("click", () => {
        copyPlainText(dom.crtDiscordCopy.dataset.copyValue || "", "Discord handle copied", "Press Ctrl+C to copy Discord handle");
      });
    }
    if (dom.crtCopyUrl) {
      dom.crtCopyUrl.addEventListener("click", () => {
        copyPlainText(dom.crtCopyUrl.dataset.copyUrl || "", "Game link copied", "Press Ctrl+C to copy game link");
      });
    }

    // 2. Founder TV controls
    dom.tvExit.addEventListener("click", () => zoomOutToOverview(true));
    dom.tvShare.addEventListener("click", () => triggerShare("tv"));
    dom.tvJump.addEventListener("click", () => focusCrt(state.tvChannelIdx, true, "tv_jump"));
    dom.tvPlay.addEventListener("click", () => {
      const issue = getEdition();
      handleGameOutboundLaunch(issue, issue && issue.games[state.tvChannelIdx], "tv");
    });
    if (dom.tvDiscordCopy) {
      dom.tvDiscordCopy.addEventListener("click", () => {
        copyPlainText(dom.tvDiscordCopy.dataset.copyValue || "", "Discord handle copied", "Press Ctrl+C to copy Discord handle");
      });
    }
    if (dom.tvCopyUrl) {
      dom.tvCopyUrl.addEventListener("click", () => {
        copyPlainText(dom.tvCopyUrl.dataset.copyUrl || "", "Game link copied", "Press Ctrl+C to copy game link");
      });
    }
    dom.tvBeatPrev.addEventListener("click", () => advanceTvBeat(-1));
    dom.tvBeatNext.addEventListener("click", () => advanceTvBeat(1));
    dom.tvBeatDots.querySelectorAll(".v3-beat-dot").forEach((dot) => {
      dot.addEventListener("click", () => { sfx.click(); renderTvBeat(Number(dot.dataset.beat), true); });
    });

    // 3. Mali Comic Bubble controls
    dom.maliExit.addEventListener("click", () => zoomOutToOverview(true));
    dom.maliGoCrt.addEventListener("click", () => {
      const issue = getEdition();
      const idx = Number(dom.maliGoCrt.dataset.slot) || 0;
      if (A() && isLiveSlot(issue.games[idx])) A().trackRecommendationClick("mali", issue, issue.games[idx], "crt");
      focusCrt(idx, true, "mali");
    });
    dom.maliGoTv.addEventListener("click", () => {
      const issue = getEdition();
      const idx = Number(dom.maliGoTv.dataset.slot) || 0;
      if (A() && isLiveSlot(issue.games[idx])) A().trackRecommendationClick("mali", issue, issue.games[idx], "tv");
      focusTv(idx, true, "mali");
    });

    // 4. Nell Workbench controls
    dom.wbExit.addEventListener("click", () => zoomOutToOverview(true));
    dom.nellGoCrt.addEventListener("click", () => {
      const issue = getEdition();
      const idx = Number(dom.nellGoCrt.dataset.slot) || 1;
      if (A() && isLiveSlot(issue.games[idx])) A().trackRecommendationClick("nell", issue, issue.games[idx], "crt");
      focusCrt(idx, true, "nell");
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        if (A()) A().markTabHiddenOrBlurred();
      } else if (document.visibilityState === "visible") {
        handleGenuineTabReturn();
      }
    });
    window.addEventListener("blur", () => {
      Object.keys(state.keysDown).forEach((k) => delete state.keysDown[k]);
      if (A()) A().markTabHiddenOrBlurred();
    });
    window.addEventListener("focus", () => {
      handleGenuineTabReturn();
    });

    window.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        if (dom.shareFallback && !dom.shareFallback.hidden) {
          ev.preventDefault();
          closeShareFallback();
          return;
        }
        if (state.focusState !== "overview") { ev.preventDefault(); zoomOutToOverview(true); }
        return;
      }

      const tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea") return;

      if ((ev.key === "r" || ev.key === "R") && !ev.ctrlKey && !ev.metaKey) { ev.preventDefault(); triggerSpinRoulette(); return; }

      if (state.focusState === "crt") {
        if (ev.key === "ArrowLeft") { ev.preventDefault(); focusCrt(stepLiveSlot(state.focusedSlot, -1), true, "glide", -1); return; }
        if (ev.key === "ArrowRight") { ev.preventDefault(); focusCrt(stepLiveSlot(state.focusedSlot, 1), true, "glide", 1); return; }
      }
      if (state.focusState === "tv") {
        if (ev.key === "ArrowLeft") { ev.preventDefault(); sfx.click(); renderTvChannel(stepLiveSlot(state.tvChannelIdx, -1), true, true); return; }
        if (ev.key === "ArrowRight") { ev.preventDefault(); sfx.click(); renderTvChannel(stepLiveSlot(state.tvChannelIdx, 1), true, true); return; }
      }
      if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(ev.code)) {
        if (state.focusState === "overview") { ev.preventDefault(); state.keysDown[ev.code] = true; }
      }
    });

    window.addEventListener("keyup", (ev) => { if (state.keysDown[ev.code]) delete state.keysDown[ev.code]; });
    window.addEventListener("popstate", () => applyUrlParams());
    reducedMotionQuery.addEventListener("change", (ev) => { state.reducedMotion = ev.matches; });

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(async () => {
        state.vw = dom.stage.clientWidth || window.innerWidth;
        state.vh = dom.stage.clientHeight || window.innerHeight;
        const nextMobile = window.innerWidth <= MOBILE_BREAKPOINT;
        if (app) app.renderer.resize(state.vw, state.vh);
        if (nextMobile !== state.isMobile) {
          state.isMobile = nextMobile;
          dom.viewport.dataset.mode = nextMobile ? "mobile" : "desktop";
          setFocusState("overview");
          if (app) {
            await buildScene();
            scheduleDeferredMobileVideo();
          }
        } else {
          syncHotspotBounds();
          syncOverlayPositions();
        }
      }, 120);
    });
  }

  // =========================================================================
  // DIAGNOSTICS & BOOTSTRAP
  // =========================================================================
  function getGlassMetrics() {
    const visible = Boolean(state.glassVisible && !dom.crtStage.hidden);
    const rect = dom.crtBezel ? dom.crtBezel.getBoundingClientRect() : { width: 0, height: 0 };
    const vw = window.innerWidth || state.vw || 1;
    return {
      visible,
      widthPx: Math.round(rect.width),
      heightPx: Math.round(rect.height),
      widthPctViewport: Number(((rect.width / vw) * 100).toFixed(1)),
      scanlineAlpha: Number(state.scanlineAlpha.toFixed(3)),
      videoWidth: sharedVideo.videoWidth || 0,
      videoHeight: sharedVideo.videoHeight || 0,
      videoInGlass: Boolean(state.videoInGlass && sharedVideo.parentNode === dom.crtVideoMount)
    };
  }

  function getCoinLamps() {
    const issue = getEdition();
    return issue ? issue.games.map((g) => (isLiveSlot(g) ? isLampLit(issue.edition_id, g.game_id) : false)) : [false, false, false, false, false];
  }

  async function init() {
    readTokenPalette();
    state.vw = dom.stage.clientWidth || window.innerWidth;
    state.vh = dom.stage.clientHeight || window.innerHeight;
    dom.viewport.dataset.theme = "d";
    dom.viewport.dataset.mode = state.isMobile ? "mobile" : "desktop";
    dom.viewport.dataset.focus = "overview";
    syncSfxButton();
    bindEvents();

    const [, layoutResp] = await Promise.all([
      loadEdition(),
      fetch(`${ASSETS_BASE}/layout.json`, { cache: "no-cache" }).catch(() => null)
    ]);

    if (layoutResp && layoutResp.ok) {
      state.rawLayout = await layoutResp.json();
      state.layout = normalizeLayout(state.rawLayout);
    }

    const startEdition = getEdition();
    dom.viewport.dataset.issue = startEdition.edition_id;

    const issueParam = initialParams.get("issue");
    const gameParam = initialParams.get("game");
    const validIssue = !issueParam || issueParam === startEdition.edition_id;
    const arrivalGame = validIssue && gameParam ? resolveLiveGameFromParam(startEdition, gameParam) : null;

    if (A()) {
      A().initSession({
        edition: startEdition,
        arrivalGame,
        theme: "d"
      });
    }

    app = new PIXI.Application();
    await app.init({
      width: state.vw,
      height: state.vh,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      preference: "webgl"
    });

    dom.pixiHost.innerHTML = "";
    dom.pixiHost.appendChild(app.canvas);

    scene.scanlineTexture = createScanlineTexture();
    videoTexture = PIXI.Texture.from(videoCanvas);
    tvStandbyTexture = PIXI.Texture.from(tvStandbyCanvas);
    wbDiagTexture = PIXI.Texture.from(wbDiagCanvas);

    await buildScene();
    app.ticker.add(updateTick);
    state.pixiReady = true;

    window.__CHUBBY_BOYS_ARCADE__ = {
      isReady: () => state.pixiReady,
      getMode: () => (state.isMobile ? "mobile" : "desktop"),
      getTheme: () => state.theme,
      getEdition: () => (getEdition() ? getEdition().edition_id : null),
      getLiveSlots: () => getLiveIndices(getEdition()),
      getFocusState: () => state.focusState,
      getFocusedSlot: () => state.focusedSlot,
      getTvChannel: () => state.tvChannelIdx,
      getTvBeat: () => state.tvBeatIdx,
      getGlassMetrics,
      getCoinLamps,
      getActiveVideoCount: () => document.querySelectorAll("video").length,
      getAnalyticsMode: () => (A() ? A().getAnalyticsMode() : "local"),
      getAnalyticsSummary: () => (A() ? A().getSummary() : null),
      getMastiffStatus: () => ({
        loaded: state.mastiffLoaded,
        mode: state.mastiffAnim.mode,
        scaleX: scene.cast.bulldog ? Number(scene.cast.bulldog.sprite.scale.x.toFixed(4)) : 0,
        scaleY: scene.cast.bulldog ? Number(scene.cast.bulldog.sprite.scale.y.toFixed(4)) : 0,
        idleCount: scene.mastiffAnimTextures.idle.length,
        petCount: scene.mastiffAnimTextures.pet.length
      }),
      focusCrt: (idx) => focusCrt(idx, true, "api"),
      focusTv: (ch) => focusTv(ch, true),
      advanceTvBeat: (delta) => advanceTvBeat(delta),
      focusMali: () => focusMali(true),
      focusWorkbench: (src) => focusWorkbench(true, src || "workbench"),
      zoomOut: () => zoomOutToOverview(true),
      triggerSpin: () => triggerSpinRoulette(),
      petMastiff: () => petFurnaceMastiff(),
      triggerShare: (surface) => triggerShare(surface || "crt"),
      closeShareFallback
    };

    if (arrivalGame) {
      focusCrt(arrivalGame.slot_index, false, "deeplink");
    } else {
      if ((issueParam && issueParam !== startEdition.edition_id) || (gameParam && !arrivalGame)) {
        syncUrlState(startEdition.edition_id, null, false);
      }
      scheduleDeferredMobileVideo();
    }
  }

  init().catch((err) => {
    console.error("[Chubby Boys Arcade] Init failed:", err);
  });
})();
