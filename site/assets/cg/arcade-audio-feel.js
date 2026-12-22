/* Chubby Boys Arcade V2 — Procedural Web Audio, Character Voice Blips,
 * Physical Control Feedback, SPIN Roulette & Tab-Return Choreography
 *
 * Exposes window.ArcadeAudioFeel per docs/integration-contract.md.
 * - Muted by default ("Sound off"), persisted in localStorage
 * - Autoplay-safe lazy AudioContext unlock on first user gesture
 * - Zero external audio files, zero literal CSS colour strings
 * - Safe no-op fallback when Web Audio or localStorage is blocked/unavailable
 */

(function (root) {
  "use strict";

  const DEFAULT_STORAGE_KEY = "chubby_boys_arcade_v2_audio";
  const DEFAULT_LAMP_STORAGE_KEY = "chubby_boys_arcade_v2_lamps";
  const AMBIENT_TARGET_GAIN = 0.012;
  const VOICE_GLOBAL_COOLDOWN_MS = 140;
  const VOICE_SPEAKER_COOLDOWN_MS = 280;
  const VOICE_TICK_MIN_INTERVAL_MS = 64;
  const SPIN_TOTAL_STEPS = 8;
  const LAMP_SHIMMER_MS = 2400;

  const state = {
    initialized: false,
    storageKey: DEFAULT_STORAGE_KEY,
    lampStorageKey: DEFAULT_LAMP_STORAGE_KEY,
    onSfxChange: null,
    sfxEnabled: false,
    ambientWanted: false,
    ambientActive: false,
    hasUserGesture: false,
    litLamps: Object.create(null),
    lastVoiceGlobalMs: -Infinity,
    lastVoiceBySpeaker: {
      mali: -Infinity,
      nell: -Infinity,
      ci: -Infinity
    },
    lastVoiceTickMs: -Infinity,
    voiceTickStep: {
      mali: 0,
      nell: 0,
      ci: 0
    },
    deckTimers: Object.create(null),
    lampTimers: Object.create(null),
    activeSpin: null,
    listenersBound: false
  };

  let audioCtx = null;
  let masterGain = null;
  let masterCompressor = null;
  let noiseBuffer = null;
  let ambientNodes = null;
  let ambientStopTimer = null;

  // =========================================================================
  // TIME & ENVIRONMENT HELPERS
  // =========================================================================
  function nowMs() {
    if (typeof performance !== "undefined" && typeof performance.now === "function") {
      return performance.now();
    }
    return Date.now();
  }

  function hasWindow() {
    return typeof window !== "undefined";
  }

  function hasDocument() {
    return typeof document !== "undefined";
  }

  function isDocHidden() {
    return Boolean(hasDocument() && document.hidden);
  }

  function isLiveGame(gameObj) {
    return Boolean(
      gameObj &&
        typeof gameObj === "object" &&
        !gameObj.is_reserved &&
        gameObj.status !== "reserved" &&
        gameObj.game_id &&
        gameObj.url
    );
  }

  function defaultPhysIndexOf(gameObj, fallbackIdx) {
    if (gameObj && Number.isInteger(gameObj.cabinet_position) && gameObj.cabinet_position >= 1 && gameObj.cabinet_position <= 5) {
      return gameObj.cabinet_position - 1;
    }
    if (gameObj && Number.isInteger(gameObj.slot_index) && gameObj.slot_index >= 0 && gameObj.slot_index <= 4) {
      return gameObj.slot_index;
    }
    return Number.isInteger(fallbackIdx) ? fallbackIdx : 0;
  }

  function formatSlotNumber(gameObj, physIdx) {
    if (gameObj && gameObj.slot) {
      return String(gameObj.slot).padStart(2, "0");
    }
    return String((Number.isInteger(physIdx) ? physIdx : defaultPhysIndexOf(gameObj, 0)) + 1).padStart(2, "0");
  }

  // =========================================================================
  // PERSISTENCE (LOCALSTORAGE SAFE)
  // =========================================================================
  function safeStorageGet(key) {
    if (!hasWindow() || !window.localStorage) return null;
    try {
      return window.localStorage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    if (!hasWindow() || !window.localStorage) return false;
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function normalizeLampsMap(rawMap) {
    const out = Object.create(null);
    if (!rawMap || typeof rawMap !== "object") return out;
    const keys = Object.keys(rawMap);
    for (let i = 0; i < keys.length; i += 1) {
      const edId = keys[i];
      const list = rawMap[edId];
      if (Array.isArray(list)) {
        const clean = [];
        for (let j = 0; j < list.length; j += 1) {
          const id = list[j];
          if (typeof id === "string" && id && clean.indexOf(id) === -1) {
            clean.push(id);
          }
        }
        out[edId] = clean;
      }
    }
    return out;
  }

  function loadPersistedState() {
    state.sfxEnabled = false;
    state.litLamps = Object.create(null);

    const rawAudio = safeStorageGet(state.storageKey);
    if (rawAudio) {
      try {
        const parsed = JSON.parse(rawAudio);
        if (parsed && typeof parsed === "object") {
          if (typeof parsed.sfxEnabled === "boolean") {
            state.sfxEnabled = parsed.sfxEnabled;
          }
          if (state.storageKey === state.lampStorageKey && parsed.litLamps) {
            state.litLamps = normalizeLampsMap(parsed.litLamps);
          }
        }
      } catch (_err) {
        // Ignore malformed storage data
      }
    }

    if (state.storageKey !== state.lampStorageKey) {
      const rawLamps = safeStorageGet(state.lampStorageKey);
      if (rawLamps) {
        try {
          const parsedLamps = JSON.parse(rawLamps);
          if (parsedLamps && typeof parsedLamps === "object") {
            const source = parsedLamps.litLamps && typeof parsedLamps.litLamps === "object"
              ? parsedLamps.litLamps
              : parsedLamps;
            state.litLamps = normalizeLampsMap(source);
          }
        } catch (_err) {
          // Ignore malformed storage data
        }
      }
    }
  }

  function saveAudioPrefs() {
    if (state.storageKey === state.lampStorageKey) {
      safeStorageSet(
        state.storageKey,
        JSON.stringify({
          sfxEnabled: state.sfxEnabled,
          litLamps: state.litLamps
        })
      );
      return;
    }
    safeStorageSet(
      state.storageKey,
      JSON.stringify({
        sfxEnabled: state.sfxEnabled
      })
    );
  }

  function saveLampMemory() {
    if (state.storageKey === state.lampStorageKey) {
      saveAudioPrefs();
      return;
    }
    safeStorageSet(
      state.lampStorageKey,
      JSON.stringify({
        litLamps: state.litLamps
      })
    );
  }

  // =========================================================================
  // AUTOPLAY-SAFE PROCEDURAL WEB AUDIO ENGINE
  // =========================================================================
  function getAudioContextCtor() {
    if (!hasWindow()) return null;
    return window.AudioContext || window.webkitAudioContext || null;
  }

  function ensureAudioGraph() {
    if (!state.sfxEnabled) return null;
    const Ctx = getAudioContextCtor();
    if (!Ctx) return null;

    if (audioCtx && audioCtx.state === "closed") {
      audioCtx = null;
      masterGain = null;
      masterCompressor = null;
      noiseBuffer = null;
      ambientNodes = null;
    }

    if (!audioCtx) {
      try {
        audioCtx = new Ctx();
      } catch (_err) {
        audioCtx = null;
        return null;
      }

      try {
        masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(1.0, audioCtx.currentTime);

        if (typeof audioCtx.createDynamicsCompressor === "function") {
          masterCompressor = audioCtx.createDynamicsCompressor();
          masterCompressor.threshold.setValueAtTime(-10, audioCtx.currentTime);
          masterCompressor.knee.setValueAtTime(14, audioCtx.currentTime);
          masterCompressor.ratio.setValueAtTime(6, audioCtx.currentTime);
          masterCompressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
          masterCompressor.release.setValueAtTime(0.12, audioCtx.currentTime);
          masterGain.connect(masterCompressor);
          masterCompressor.connect(audioCtx.destination);
        } else {
          masterGain.connect(audioCtx.destination);
        }
      } catch (_err) {
        masterGain = null;
        masterCompressor = null;
      }
    }

    if (audioCtx && audioCtx.state === "suspended") {
      try {
        const res = audioCtx.resume();
        if (res && typeof res.catch === "function") {
          res.catch(function () {});
        }
      } catch (_err) {
        // Blocked until user gesture
      }
    }

    return audioCtx;
  }

  function getOutputNode(ctx) {
    return masterGain || ctx.destination;
  }

  function getNoiseBuffer(ctx) {
    if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
      return noiseBuffer;
    }
    try {
      const length = Math.max(1, Math.floor(ctx.sampleRate * 1.0));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      noiseBuffer = buffer;
      return noiseBuffer;
    } catch (_err) {
      return null;
    }
  }

  function playTone(freq, duration, type, peak, delaySec, endFreq, filterFreq) {
    const ctx = ensureAudioGraph();
    if (!ctx) return false;
    try {
      const now = ctx.currentTime + (delaySec || 0);
      const dur = Math.max(0.015, duration || 0.06);
      const gainPeak = Math.max(0.0005, peak || 0.055);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(Math.max(20, freq), now);
      if (typeof endFreq === "number" && endFreq > 0 && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      }

      const attack = Math.min(0.01, dur * 0.25);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      let filter = null;
      if (typeof filterFreq === "number" && filterFreq > 0 && typeof ctx.createBiquadFilter === "function") {
        filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(filterFreq, now);
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }

      gain.connect(getOutputNode(ctx));
      osc.onended = function () {
        try { osc.disconnect(); } catch (_err) {}
        if (filter) { try { filter.disconnect(); } catch (_err) {} }
        try { gain.disconnect(); } catch (_err) {}
      };
      osc.start(now);
      osc.stop(now + dur + 0.025);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function playNoiseBurst(opts) {
    const ctx = ensureAudioGraph();
    if (!ctx) return false;
    const buffer = getNoiseBuffer(ctx);
    if (!buffer) return false;

    try {
      const delaySec = (opts && opts.delaySec) || 0;
      const duration = Math.max(0.012, (opts && opts.duration) || 0.095);
      const peak = Math.max(0.0005, (opts && opts.peak) || 0.045);
      const attack = Math.min((opts && opts.attack) || 0.008, duration * 0.35);
      const filterType = (opts && opts.filterType) || "bandpass";
      const freqStart = (opts && opts.freqStart) || 1850;
      const freqEnd = (opts && opts.freqEnd) || freqStart;
      const q = (opts && opts.q) || 1.2;

      const now = ctx.currentTime + delaySec;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
      if (freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      filter.Q.setValueAtTime(q, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(getOutputNode(ctx));

      // Randomize start offset inside 1s noise buffer so repeated triggers feel organic
      const offset = Math.random() * Math.max(0.05, buffer.duration - duration - 0.05);
      src.onended = function () {
        try { src.disconnect(); } catch (_err) {}
        try { filter.disconnect(); } catch (_err) {}
        try { gain.disconnect(); } catch (_err) {}
      };
      src.start(now, offset);
      src.stop(now + duration + 0.02);
      return true;
    } catch (_err) {
      return false;
    }
  }

  // =========================================================================
  // AMBIENT WORKSHOP CRT HUM (~0.012, SOUND ON + TAB VISIBLE ONLY)
  // =========================================================================
  function teardownAmbientNodes() {
    if (!ambientNodes) return;
    const nodes = ambientNodes;
    ambientNodes = null;
    state.ambientActive = false;
    try { nodes.osc1.stop(); } catch (_err) {}
    try { nodes.osc2.stop(); } catch (_err) {}
    try { nodes.osc3.stop(); } catch (_err) {}
    try { nodes.osc1.disconnect(); } catch (_err) {}
    try { nodes.osc2.disconnect(); } catch (_err) {}
    try { nodes.osc3.disconnect(); } catch (_err) {}
    try { nodes.g1.disconnect(); } catch (_err) {}
    try { nodes.g2.disconnect(); } catch (_err) {}
    try { nodes.g3.disconnect(); } catch (_err) {}
    try { nodes.filter.disconnect(); } catch (_err) {}
    try { nodes.outGain.disconnect(); } catch (_err) {}
  }

  function startOrFadeInAmbient() {
    if (!state.sfxEnabled || !state.ambientWanted || isDocHidden()) return;
    const ctx = ensureAudioGraph();
    if (!ctx) return;

    if (ambientStopTimer) {
      clearTimeout(ambientStopTimer);
      ambientStopTimer = null;
    }

    try {
      const now = ctx.currentTime;
      if (!ambientNodes) {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const osc3 = ctx.createOscillator();
        const g1 = ctx.createGain();
        const g2 = ctx.createGain();
        const g3 = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        const outGain = ctx.createGain();

        osc1.type = "sine";
        osc1.frequency.setValueAtTime(58, now);
        g1.gain.setValueAtTime(0.68, now);

        osc2.type = "sine";
        osc2.frequency.setValueAtTime(116, now);
        g2.gain.setValueAtTime(0.24, now);

        osc3.type = "triangle";
        osc3.frequency.setValueAtTime(174, now);
        g3.gain.setValueAtTime(0.08, now);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(220, now);
        filter.Q.setValueAtTime(0.7, now);

        outGain.gain.setValueAtTime(0.0001, now);

        osc1.connect(g1);
        osc2.connect(g2);
        osc3.connect(g3);
        g1.connect(filter);
        g2.connect(filter);
        g3.connect(filter);
        filter.connect(outGain);
        outGain.connect(getOutputNode(ctx));

        osc1.start(now);
        osc2.start(now);
        osc3.start(now);

        ambientNodes = { osc1, osc2, osc3, g1, g2, g3, filter, outGain };
      }

      const g = ambientNodes.outGain.gain;
      if (typeof g.cancelScheduledValues === "function") g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value || 0.0001), now);
      g.linearRampToValueAtTime(AMBIENT_TARGET_GAIN, now + 0.65);
      state.ambientActive = true;
    } catch (_err) {
      teardownAmbientNodes();
    }
  }

  function fadeOutAmbient(immediate) {
    if (ambientStopTimer) {
      clearTimeout(ambientStopTimer);
      ambientStopTimer = null;
    }
    if (!ambientNodes || !audioCtx) {
      state.ambientActive = false;
      return;
    }
    try {
      const now = audioCtx.currentTime;
      const g = ambientNodes.outGain.gain;
      if (typeof g.cancelScheduledValues === "function") g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value || 0.0001), now);
      const fadeSec = immediate ? 0.05 : 0.18;
      g.linearRampToValueAtTime(0.0001, now + fadeSec);
      state.ambientActive = false;
      ambientStopTimer = setTimeout(function () {
        ambientStopTimer = null;
        if (!state.sfxEnabled || !state.ambientWanted || isDocHidden()) {
          teardownAmbientNodes();
        }
      }, Math.round((fadeSec + 0.08) * 1000));
    } catch (_err) {
      teardownAmbientNodes();
    }
  }

  function syncAmbient() {
    if (state.sfxEnabled && state.ambientWanted && !isDocHidden()) {
      startOrFadeInAmbient();
    } else {
      fadeOutAmbient(false);
    }
  }

  function setAmbient(on) {
    state.ambientWanted = Boolean(on);
    syncAmbient();
    return state.ambientActive;
  }

  // =========================================================================
  // GLOBAL GESTURE UNLOCK & VISIBILITY LIFECYCLE
  // =========================================================================
  function onFirstUserGesture() {
    state.hasUserGesture = true;
    if (state.sfxEnabled) {
      ensureAudioGraph();
      syncAmbient();
    }
  }

  function suspendAudioContext() {
    if (!audioCtx || audioCtx.state !== "running" || typeof audioCtx.suspend !== "function") return;
    try {
      const p = audioCtx.suspend();
      if (p && typeof p.catch === "function") p.catch(function () {});
    } catch (_err) {}
  }

  function bindGlobalLifecycleOnce() {
    if (state.listenersBound || !hasDocument() || !hasWindow()) return;
    state.listenersBound = true;

    const gestureOpts = { capture: true, passive: true };
    const handleGesture = function () {
      onFirstUserGesture();
    };

    window.addEventListener("pointerdown", handleGesture, gestureOpts);
    window.addEventListener("keydown", handleGesture, gestureOpts);
    window.addEventListener("touchstart", handleGesture, gestureOpts);

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        teardownAmbientNodes();
        if (ambientStopTimer) {
          clearTimeout(ambientStopTimer);
          ambientStopTimer = null;
        }
        suspendAudioContext();
      } else {
        if (state.sfxEnabled) {
          ensureAudioGraph();
          syncAmbient();
        }
      }
    });

    window.addEventListener("pagehide", function () {
      teardownAmbientNodes();
      if (ambientStopTimer) {
        clearTimeout(ambientStopTimer);
        ambientStopTimer = null;
      }
      suspendAudioContext();
    });
  }

  // =========================================================================
  // PROCEDURAL SFX SUITE
  // =========================================================================
  const sfx = {
    // Crisp arcade microswitch click
    click() {
      playTone(540, 0.048, "triangle", 0.058, 0, 480);
      playTone(1180, 0.014, "sine", 0.024, 0, 920);
      playNoiseBurst({
        delaySec: 0,
        duration: 0.01,
        peak: 0.012,
        attack: 0.002,
        filterType: "bandpass",
        freqStart: 2800,
        q: 1.8
      });
    },

    // Restored V1 warm zoom-in cue
    zoomIn() {
      playTone(290, 0.085, "triangle", 0.05, 0, 325);
      playTone(440, 0.11, "triangle", 0.055, 0.05, 455);
    },

    // Restored V1 warm zoom-out cue
    zoomOut() {
      playTone(420, 0.07, "triangle", 0.045, 0, 385);
      playTone(260, 0.09, "triangle", 0.045, 0.05, 240);
    },

    // Smooth horizontal rail servo glide across illustrated steel divider
    pan() {
      playTone(315, 0.075, "triangle", 0.036, 0, 425, 1600);
      playTone(425, 0.085, "sine", 0.032, 0.055, 380, 1400);
      playNoiseBurst({
        delaySec: 0.008,
        duration: 0.135,
        peak: 0.016,
        attack: 0.024,
        filterType: "bandpass",
        freqStart: 620,
        freqEnd: 820,
        q: 2.3
      });
    },

    // Double-detent arcade joystick microswitch snap
    joystick() {
      playTone(760, 0.018, "triangle", 0.046, 0, 560);
      playNoiseBurst({
        delaySec: 0,
        duration: 0.014,
        peak: 0.026,
        attack: 0.002,
        filterType: "highpass",
        freqStart: 2400,
        q: 1.0
      });
      playTone(510, 0.024, "square", 0.03, 0.016, 430, 1800);
    },

    // Restored V1 SPIN roulette step tick with crisp mechanical peg transient
    tick(step) {
      const idx = Math.abs(Number(step) || 0);
      playTone(300 + (idx % 5) * 68, 0.042, "square", 0.04, 0, null, 2400);
      playTone(1450, 0.011, "sine", 0.014, 0, 1120);
    },

    // Restored V1 celebratory roulette lock triad
    lock() {
      playTone(523.25, 0.09, "triangle", 0.072, 0);
      playTone(659.25, 0.09, "triangle", 0.072, 0.07);
      playTone(783.99, 0.165, "triangle", 0.082, 0.14);
      playTone(1567.98, 0.12, "sine", 0.016, 0.145);
    },

    // Restored V1 amber Coin Lamp illumination chime + brass relay snap
    coinLamp() {
      playTone(880, 0.013, "sine", 0.018, 0, 740);
      playTone(659.25, 0.08, "triangle", 0.068, 0.004);
      playTone(987.77, 0.15, "triangle", 0.078, 0.068);
      playTone(1975.53, 0.115, "sine", 0.02, 0.074);
    },

    // Upgraded Furnace Mastiff mechanical dual-tone bark + brass body + subtle steam puff hiss
    bark() {
      const ctx = ensureAudioGraph();
      if (!ctx) return;

      try {
        const now = ctx.currentTime;
        const offsets = [0, 0.14];
        for (let idx = 0; idx < offsets.length; idx += 1) {
          const offset = offsets[idx];
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();

          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(idx === 0 ? 295 : 345, now + offset);
          osc.frequency.exponentialRampToValueAtTime(145, now + offset + 0.09);

          filter.type = "lowpass";
          filter.frequency.setValueAtTime(idx === 0 ? 1180 : 1320, now + offset);
          filter.Q.setValueAtTime(2.0, now + offset);

          gain.gain.setValueAtTime(0.001, now + offset);
          gain.gain.linearRampToValueAtTime(0.072, now + offset + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.1);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(getOutputNode(ctx));
          osc.onended = function () {
            try { osc.disconnect(); } catch (_err) {}
            try { filter.disconnect(); } catch (_err) {}
            try { gain.disconnect(); } catch (_err) {}
          };
          osc.start(now + offset);
          osc.stop(now + offset + 0.11);

          // Warm furnace-chest brass resonance underneath each bark pulse
          playTone(idx === 0 ? 148 : 168, 0.065, "triangle", 0.036, offset, 92, 680);
        }

        // Pressurized steam puff hiss from dorsal brass chimneys
        playNoiseBurst({
          delaySec: 0.165,
          duration: 0.28,
          peak: 0.044,
          attack: 0.018,
          filterType: "bandpass",
          freqStart: 2550,
          freqEnd: 1280,
          q: 1.65
        });
      } catch (_err) {
        // Safe fallback
      }
    },

    // Restored V1 game launch fanfare
    launch() {
      playTone(440, 0.08, "triangle", 0.078, 0);
      playTone(587.33, 0.08, "triangle", 0.078, 0.06);
      playTone(880, 0.185, "triangle", 0.088, 0.12);
      playTone(1318.51, 0.14, "sine", 0.02, 0.13);
    },

    // Wooden Founder TV rotary knob mechanical click + 95ms band-passed CRT static burst
    tvTune() {
      // Rotary detent click
      playTone(920, 0.022, "triangle", 0.048, 0, 420);
      playTone(1640, 0.01, "sine", 0.022, 0.002, 1100);
      // Exact 95ms band-passed CRT static burst
      playNoiseBurst({
        delaySec: 0.014,
        duration: 0.095,
        peak: 0.052,
        attack: 0.006,
        filterType: "bandpass",
        freqStart: 1850,
        freqEnd: 1580,
        q: 1.1
      });
      // Subtle warm tube settle harmonic
      playTone(3080, 0.075, "sine", 0.008, 0.018, 2860);
    },

    // Cooldown-gated character conversational cadence blips ("mali" | "nell" | "ci")
    voiceChirp(who) {
      if (!state.sfxEnabled) return false;
      const speakerRaw = String(who || "mali").toLowerCase();
      const speaker = speakerRaw === "nell" || speakerRaw === "ci" ? speakerRaw : "mali";
      const t = nowMs();

      if (t - state.lastVoiceGlobalMs < VOICE_GLOBAL_COOLDOWN_MS) return false;
      if (t - (state.lastVoiceBySpeaker[speaker] || 0) < VOICE_SPEAKER_COOLDOWN_MS) return false;

      const ctx = ensureAudioGraph();
      if (!ctx) return false;

      state.lastVoiceGlobalMs = t;
      state.lastVoiceBySpeaker[speaker] = t;
      state.lastVoiceTickMs = t;

      const jitter = 0.96 + Math.random() * 0.08;

      if (speaker === "mali") {
        // Warm mid-alto conversational cadence
        playTone(328 * jitter, 0.048, "triangle", 0.042, 0, 344 * jitter, 1550);
        playTone(388 * jitter, 0.054, "triangle", 0.044, 0.056, 372 * jitter, 1550);
        playTone(352 * jitter, 0.06, "sine", 0.04, 0.118, 366 * jitter, 1550);
        return true;
      }

      if (speaker === "nell") {
        // Crisp bright workshop cadence
        playTone(524 * jitter, 0.038, "triangle", 0.035, 0, 560 * jitter, 2800);
        playTone(622 * jitter, 0.044, "triangle", 0.036, 0.048, 608 * jitter, 2800);
        playTone(588 * jitter, 0.048, "sine", 0.032, 0.1, 636 * jitter, 2800);
        return true;
      }

      // "ci": playful synth arpeggio boops
      const notes = [587.33, 739.99, 880, 1174.66];
      for (let i = 0; i < notes.length; i += 1) {
        const f = notes[i] * jitter;
        playTone(f, 0.042, i % 2 === 0 ? "sine" : "triangle", 0.034, i * 0.044, f * 1.03, 3200);
      }
      return true;
    },

    // Synchronized progressive-dialogue syllable blip ("mali" | "nell" | "ci"), guarded >= 64ms
    voiceTick(who) {
      if (!state.sfxEnabled) return false;
      const speakerRaw = String(who || "mali").toLowerCase();
      const speaker = speakerRaw === "nell" || speakerRaw === "ci" ? speakerRaw : "mali";
      const t = nowMs();

      if (t - state.lastVoiceTickMs < VOICE_TICK_MIN_INTERVAL_MS) return false;

      const ctx = ensureAudioGraph();
      if (!ctx) return false;

      state.lastVoiceTickMs = t;
      const stepIdx = state.voiceTickStep[speaker] || 0;
      state.voiceTickStep[speaker] = (stepIdx + 1) % 5;

      const contour = [1.0, 1.045, 0.985, 1.07, 1.015][stepIdx];
      const jitter = 0.955 + Math.random() * 0.09;

      if (speaker === "mali") {
        // Punchy mid-warm tone with subtle chest warmth
        const base = 345 * contour * jitter;
        playTone(base, 0.036, "triangle", 0.036, 0, base * 1.06, 1350);
        playTone(base * 0.5, 0.024, "sine", 0.014, 0, base * 0.52, 700);
        return true;
      }

      if (speaker === "nell") {
        // Crisp inventive wooden tap + tiny workshop spark chirp
        const base = 565 * contour * jitter;
        playTone(base, 0.026, "triangle", 0.03, 0, base * 0.8, 2200);
        playTone(base * 2.0, 0.018, "sine", 0.012, 0.002, base * 2.06, 3600);
        playNoiseBurst({
          delaySec: 0,
          duration: 0.012,
          peak: 0.014,
          attack: 0.002,
          filterType: "bandpass",
          freqStart: 3100,
          q: 2.6
        });
        return true;
      }

      // "ci": playful clean retro-synth bleep cycling a bright pentatonic motif
      const ciScale = [659.25, 739.99, 880.0, 987.77, 1174.66];
      const ciBase = ciScale[stepIdx] * (0.97 + Math.random() * 0.06);
      playTone(ciBase, 0.03, "sine", 0.028, 0, ciBase * 1.08, 3200);
      playTone(ciBase * 1.5, 0.018, "triangle", 0.009, 0.003, ciBase * 1.54, 3400);
      return true;
    }
  };

  // =========================================================================
  // PHYSICAL CONTROL FEEDBACK (#v2-hit-prev / stick / spin / next)
  // =========================================================================
  function getDeckElement(controlName, opts) {
    if (opts && opts.el && opts.el.classList) return opts.el;
    if (!hasDocument()) return null;
    const map = {
      prev: "v2-hit-prev",
      stick: "v2-hit-stick",
      spin: "v2-hit-spin",
      next: "v2-hit-next"
    };
    const id = map[controlName];
    return id ? document.getElementById(id) : null;
  }

  function clearDeckTimer(controlName) {
    if (state.deckTimers[controlName]) {
      clearTimeout(state.deckTimers[controlName]);
      state.deckTimers[controlName] = null;
    }
  }

  function triggerDeckFeedback(controlName, opts) {
    const key = String(controlName || "").toLowerCase();
    const options = opts || {};
    const el = getDeckElement(key, options);

    if (options.playSfx === true) {
      if (key === "stick") sfx.joystick();
      else sfx.click();
    }

    if (!el || !el.classList) return false;
    clearDeckTimer(key);

    if (key === "spin" && typeof options.spinning === "boolean") {
      el.classList.toggle("is-spinning", options.spinning);
      el.classList.toggle("is-pressed", options.spinning);
      return true;
    }

    if (key === "stick") {
      const isLeft = options.direction < 0 || options.dir === "left";
      const tiltClass = isLeft ? "is-tilted-left" : "is-tilted-right";
      el.classList.remove("is-tilted-left", "is-tilted-right", "is-pressed");
      void el.offsetWidth;
      el.classList.add(tiltClass, "is-pressed");
      const dur = Number(options.durationMs) > 0 ? Number(options.durationMs) : 220;
      state.deckTimers[key] = setTimeout(function () {
        state.deckTimers[key] = null;
        el.classList.remove("is-tilted-left", "is-tilted-right", "is-pressed");
      }, dur);
      return true;
    }

    el.classList.remove("is-pressed");
    void el.offsetWidth;
    el.classList.add("is-pressed");
    const dur = Number(options.durationMs) > 0 ? Number(options.durationMs) : 185;
    state.deckTimers[key] = setTimeout(function () {
      state.deckTimers[key] = null;
      el.classList.remove("is-pressed");
    }, dur);
    return true;
  }

  // =========================================================================
  // RECOVERED V1 8-STEP DECELERATING SPIN ROULETTE (LIVE SLOTS ONLY)
  // =========================================================================
  function buildLaunchedSet(launchedIds, editionId) {
    const set = new Set();
    if (launchedIds instanceof Set) {
      launchedIds.forEach(function (id) {
        if (id) set.add(id);
      });
      return set;
    }
    if (Array.isArray(launchedIds)) {
      for (let i = 0; i < launchedIds.length; i += 1) {
        if (launchedIds[i]) set.add(launchedIds[i]);
      }
      return set;
    }
    if (editionId) {
      const lit = getLitGameIds(editionId);
      for (let i = 0; i < lit.length; i += 1) {
        set.add(lit[i]);
      }
    }
    return set;
  }

  function runSpinRoulette(options) {
    const opts = options || {};
    const noopHandle = { cancel: function () {} };

    // Ignore re-entrant spin while already spinning
    if (state.activeSpin) {
      return state.activeSpin.handle;
    }

    const rawGames = Array.isArray(opts.liveGames) ? opts.liveGames : [];
    const live = rawGames.filter(isLiveGame);
    if (!live.length) {
      return noopHandle;
    }

    const physFn = typeof opts.physIndexOf === "function"
      ? opts.physIndexOf
      : defaultPhysIndexOf;

    const launchedSet = buildLaunchedSet(opts.launchedIds, opts.editionId);
    const unlaunched = live.filter(function (g) {
      return !launchedSet.has(g.game_id);
    });
    const preferredUnlaunched = unlaunched.length > 0;
    const pool = preferredUnlaunched ? unlaunched : live;

    const winner = pool[Math.floor(Math.random() * pool.length)];
    const winnerLiveIdx = live.indexOf(winner);
    const winnerPhysIdx = physFn(winner, winnerLiveIdx);

    const reducedMotion = Boolean(opts.reducedMotion);
    const onStep = typeof opts.onStep === "function" ? opts.onStep : null;
    const onComplete = typeof opts.onComplete === "function" ? opts.onComplete : null;

    if (reducedMotion) {
      triggerDeckFeedback("spin", { durationMs: 180 });
      sfx.lock();
      if (onComplete) {
        onComplete({
          winner: winner,
          liveIdx: winnerLiveIdx,
          physIdx: winnerPhysIdx,
          preferredUnlaunched: preferredUnlaunched,
          reducedMotion: true
        });
      }
      return noopHandle;
    }

    let cancelled = false;
    let timerId = null;

    const handle = {
      cancel: function () {
        if (cancelled) return;
        cancelled = true;
        if (timerId) {
          clearTimeout(timerId);
          timerId = null;
        }
        if (state.activeSpin && state.activeSpin.handle === handle) {
          state.activeSpin = null;
        }
        triggerDeckFeedback("spin", { spinning: false });
      }
    };

    state.activeSpin = { handle: handle };
    triggerDeckFeedback("spin", { spinning: true });
    sfx.click();

    const totalSteps = Number(opts.totalSteps) > 0 ? Math.floor(Number(opts.totalSteps)) : SPIN_TOTAL_STEPS;
    const startOffset = ((winnerLiveIdx - (totalSteps % live.length)) + live.length) % live.length;
    let step = 0;

    function nextStep() {
      if (cancelled) return;

      const liveIdx = (startOffset + step) % live.length;
      const game = live[liveIdx];
      const physIdx = physFn(game, liveIdx);

      sfx.tick(step);
      if (onStep) {
        onStep({
          game: game,
          liveIdx: liveIdx,
          physIdx: physIdx,
          step: step,
          totalSteps: totalSteps
        });
      }

      step += 1;

      if (step <= totalSteps) {
        const u = step / totalSteps;
        const delayMs = Math.round(80 + Math.pow(u, 2) * 165);
        timerId = setTimeout(nextStep, delayMs);
      } else {
        timerId = null;
        if (state.activeSpin && state.activeSpin.handle === handle) {
          state.activeSpin = null;
        }
        triggerDeckFeedback("spin", { spinning: false });
        sfx.lock();
        if (onComplete) {
          onComplete({
            winner: winner,
            liveIdx: winnerLiveIdx,
            physIdx: winnerPhysIdx,
            preferredUnlaunched: preferredUnlaunched,
            reducedMotion: false
          });
        }
      }
    }

    nextStep();
    return handle;
  }

  // =========================================================================
  // RECOVERED V1 COIN LAMP MEMORY & GENUINE TAB-RETURN CHOREOGRAPHY
  // =========================================================================
  function isLampLit(editionId, gameId) {
    if (!editionId || !gameId) return false;
    const list = state.litLamps[editionId];
    return Boolean(Array.isArray(list) && list.indexOf(gameId) !== -1);
  }

  function markLampLit(editionId, gameId) {
    if (!editionId || !gameId) return false;
    if (!Array.isArray(state.litLamps[editionId])) {
      state.litLamps[editionId] = [];
    }
    if (state.litLamps[editionId].indexOf(gameId) === -1) {
      state.litLamps[editionId].push(gameId);
      saveLampMemory();
      return true;
    }
    return false;
  }

  function getLitGameIds(editionId) {
    if (!editionId) return [];
    const list = state.litLamps[editionId];
    return Array.isArray(list) ? list.slice() : [];
  }

  function triggerLampShimmer(physIdx, durationMs) {
    if (!hasDocument() || !Number.isInteger(physIdx) || physIdx < 0) return false;
    const lampEl = document.getElementById("v2-lamp-" + physIdx);
    if (!lampEl || !lampEl.classList) return false;

    if (state.lampTimers[physIdx]) {
      clearTimeout(state.lampTimers[physIdx]);
      state.lampTimers[physIdx] = null;
    }

    lampEl.classList.add("is-lit");
    lampEl.classList.remove("is-shimmer");
    void lampEl.offsetWidth;
    lampEl.classList.add("is-shimmer");

    const dur = Number(durationMs) > 0 ? Number(durationMs) : LAMP_SHIMMER_MS;
    state.lampTimers[physIdx] = setTimeout(function () {
      state.lampTimers[physIdx] = null;
      lampEl.classList.remove("is-shimmer");
    }, dur);
    return true;
  }

  function pickNextUnplayedGame(editionId, liveGames, excludeGameId) {
    const live = Array.isArray(liveGames) ? liveGames.filter(isLiveGame) : [];
    if (!live.length) return null;

    // First preference: an unlit live game other than the one just played
    for (let i = 0; i < live.length; i += 1) {
      const g = live[i];
      if (g.game_id !== excludeGameId && !isLampLit(editionId, g.game_id)) {
        return g;
      }
    }

    // Second preference: any other live game
    for (let i = 0; i < live.length; i += 1) {
      const g = live[i];
      if (g.game_id !== excludeGameId) {
        return g;
      }
    }

    return null;
  }

  function handleGenuineTabReturn(arg1, arg2, arg3) {
    let opts;
    if (
      arg1 &&
      typeof arg1 === "object" &&
      ("analytics" in arg1 || "edition" in arg1 || "onReturn" in arg1 || "liveGames" in arg1)
    ) {
      opts = arg1;
    } else {
      const cbObj = typeof arg3 === "function" ? { onReturn: arg3 } : (arg3 && typeof arg3 === "object" ? arg3 : {});
      opts = {
        analytics: arg1,
        edition: arg2,
        liveGames: cbObj.liveGames,
        findGameById: cbObj.findGameById,
        physIndexOf: cbObj.physIndexOf,
        onReturn: cbObj.onReturn,
        onZoomOut: cbObj.onZoomOut,
        onLampLit: cbObj.onLampLit,
        onHighlight: cbObj.onHighlight,
        onWhisper: cbObj.onWhisper
      };
    }

    const analytics = opts.analytics || (hasWindow() ? (window.ArcadeAnalytics || window.ArcadeAnalyticsV32) : null);
    const edition = opts.edition;
    if (!analytics || !edition) return null;

    const visitState = typeof analytics.getVisitState === "function" ? analytics.getVisitState() : null;
    const dep = visitState && visitState.pending_departure;
    if (!dep || !dep.game_id) return null;

    const live = Array.isArray(opts.liveGames)
      ? opts.liveGames.filter(isLiveGame)
      : (Array.isArray(edition.games) ? edition.games.filter(isLiveGame) : []);

    let returnedGame = null;
    if (typeof opts.findGameById === "function") {
      returnedGame = opts.findGameById(dep.game_id);
    }
    if (!returnedGame) {
      for (let i = 0; i < live.length; i += 1) {
        if (live[i].game_id === dep.game_id) {
          returnedGame = live[i];
          break;
        }
      }
    }
    if (!isLiveGame(returnedGame)) return null;

    const consumed = typeof analytics.consumeGenuineGameReturn === "function"
      ? analytics.consumeGenuineGameReturn(edition, returnedGame)
      : null;
    if (!consumed) return null;

    const editionId = edition.edition_id || edition.slug || "issue-01";
    const physFn = typeof opts.physIndexOf === "function" ? opts.physIndexOf : defaultPhysIndexOf;

    markLampLit(editionId, returnedGame.game_id);
    const returnedLiveIdx = live.indexOf(returnedGame);
    const returnedPhysIdx = physFn(returnedGame, returnedLiveIdx >= 0 ? returnedLiveIdx : 0);

    triggerLampShimmer(returnedPhysIdx, LAMP_SHIMMER_MS);
    sfx.coinLamp();

    const nextGame = pickNextUnplayedGame(editionId, live, returnedGame.game_id);
    const nextLiveIdx = nextGame ? live.indexOf(nextGame) : -1;
    const nextPhysIdx = nextGame ? physFn(nextGame, nextLiveIdx >= 0 ? nextLiveIdx : 0) : -1;
    const nextSlot = nextGame ? formatSlotNumber(nextGame, nextPhysIdx) : null;

    const whisperText = nextGame
      ? "Good run. CRT " + nextSlot + " (" + nextGame.title + ") is worth a shot next."
      : "Good run on " + returnedGame.title + ". Want to tune Founder TV for the creator story?";

    if (state.sfxEnabled) {
      setTimeout(function () {
        sfx.voiceChirp("mali");
      }, 220);
    }

    const payload = {
      editionId: editionId,
      departure: consumed,
      returnedGame: returnedGame,
      returnedPhysIdx: returnedPhysIdx,
      returnedSlot: formatSlotNumber(returnedGame, returnedPhysIdx),
      nextGame: nextGame,
      nextUnplayedGame: nextGame,
      nextPhysIdx: nextPhysIdx,
      nextSlot: nextSlot,
      whisperText: whisperText
    };

    if (typeof opts.onZoomOut === "function") opts.onZoomOut(payload);
    if (typeof opts.onLampLit === "function") opts.onLampLit(returnedGame, returnedPhysIdx, payload);
    if (typeof opts.onHighlight === "function" && nextGame) opts.onHighlight(nextGame, nextPhysIdx, payload);
    if (typeof opts.onWhisper === "function") opts.onWhisper(whisperText, nextGame, nextPhysIdx, payload);
    if (typeof opts.onReturn === "function") opts.onReturn(payload);

    return payload;
  }

  // =========================================================================
  // PUBLIC API
  // =========================================================================
  function init(options) {
    const opts = options || {};
    if (typeof opts.storageKey === "string" && opts.storageKey) {
      state.storageKey = opts.storageKey;
    }
    if (typeof opts.lampStorageKey === "string" && opts.lampStorageKey) {
      state.lampStorageKey = opts.lampStorageKey;
    }
    state.onSfxChange = typeof opts.onSfxChange === "function" ? opts.onSfxChange : null;

    loadPersistedState();
    bindGlobalLifecycleOnce();
    state.initialized = true;

    if (state.onSfxChange) {
      state.onSfxChange(state.sfxEnabled);
    }

    return {
      sfxEnabled: state.sfxEnabled,
      litLamps: state.litLamps
    };
  }

  function isSfxEnabled() {
    return Boolean(state.sfxEnabled);
  }

  function setSfxEnabled(bool) {
    const next = Boolean(bool);
    state.sfxEnabled = next;
    saveAudioPrefs();

    if (next) {
      ensureAudioGraph();
      syncAmbient();
    } else {
      fadeOutAmbient(false);
    }

    if (state.onSfxChange) {
      state.onSfxChange(state.sfxEnabled);
    }
    return state.sfxEnabled;
  }

  function toggleSfx() {
    return setSfxEnabled(!state.sfxEnabled);
  }

  function getAudioState() {
    return {
      initialized: state.initialized,
      sfxEnabled: state.sfxEnabled,
      ambientWanted: state.ambientWanted,
      ambientActive: state.ambientActive,
      contextState: audioCtx ? audioCtx.state : "uninitialized",
      spinning: Boolean(state.activeSpin)
    };
  }

  const api = {
    init: init,
    isSfxEnabled: isSfxEnabled,
    setSfxEnabled: setSfxEnabled,
    toggleSfx: toggleSfx,
    setAmbient: setAmbient,
    sfx: sfx,
    triggerDeckFeedback: triggerDeckFeedback,
    runSpinRoulette: runSpinRoulette,
    isSpinning: function () { return Boolean(state.activeSpin); },
    isLampLit: isLampLit,
    markLampLit: markLampLit,
    getLitGameIds: getLitGameIds,
    triggerLampShimmer: triggerLampShimmer,
    pickNextUnplayedGame: pickNextUnplayedGame,
    handleGenuineTabReturn: handleGenuineTabReturn,
    getAudioState: getAudioState
  };

  if (root && typeof root === "object") {
    root.ArcadeAudioFeel = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
