'use strict';

// Tactile Web Audio synthesizer for Chubby Boys Studios pop-up book.
// Zero network transfer; muted until explicitly enabled by user gesture (M key or paper sound seal).
// Suspends cleanly on document.hidden / pagehide and disconnects every transient node onended.
(function (global) {
  function createBookAudio() {
    let ctx = null;
    let master = null;
    let noiseBuf = null;
    let enabled = false;
    let lastHoverAt = 0;
    let lastRustleAt = 0;

    function ensureContext() {
      if (ctx) return true;
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return false;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.28;
        master.connect(ctx.destination);

        // Single reusable 1.2s soft pink-ish paper noise buffer
        const len = Math.floor(ctx.sampleRate * 1.2);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + w * 0.029;
          b1 = 0.985 * b1 + w * 0.032;
          b2 = 0.950 * b2 + w * 0.048;
          data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.14) * 1.1));
        }
        return true;
      } catch {
        ctx = null;
        return false;
      }
    }

    function ready() {
      return enabled && ctx && ctx.state === 'running' && !document.hidden;
    }

    function setEnabled(next) {
      enabled = !!next;
      if (enabled) {
        if (!ensureContext()) {
          enabled = false;
          return false;
        }
        if (ctx.state === 'suspended' && !document.hidden) {
          ctx.resume().catch(() => {});
        }
      } else if (ctx && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
      return enabled;
    }

    function toggle() {
      const next = setEnabled(!enabled);
      if (next) {
        // Gentle confirmation cardstock tap
        setTimeout(() => playHoverTick(true), 20);
      }
      return next;
    }

    function suspend() {
      if (ctx && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    }

    function resume() {
      if (enabled && ctx && ctx.state === 'suspended' && !document.hidden) {
        ctx.resume().catch(() => {});
      }
    }

    function playNoiseBurst({ duration = 0.18, freq = 1400, freqEnd = 900, q = 1.6, gain = 0.25, delay = 0, filterType = 'bandpass' }) {
      if (!ready() || !noiseBuf) return;
      const t0 = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.setValueAtTime(freq, t0);
      if (freqEnd !== freq) {
        flt.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), t0 + duration);
      }
      flt.Q.value = q;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.03, duration * 0.28));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

      src.connect(flt);
      flt.connect(g);
      g.connect(master);
      src.onended = () => {
        try { src.disconnect(); flt.disconnect(); g.disconnect(); } catch {}
      };
      const offset = Math.random() * 0.6;
      src.start(t0, offset, duration + 0.02);
    }

    function playTone({ type = 'triangle', freq = 220, freqEnd = 120, duration = 0.15, gain = 0.16, delay = 0 }) {
      if (!ready()) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
      }
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.014, duration * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

      osc.connect(g);
      g.connect(master);
      osc.onended = () => {
        try { osc.disconnect(); g.disconnect(); } catch {}
      };
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    }

    function playHoverTick(force = false) {
      if (!ready()) return;
      const now = performance.now();
      if (!force && now - lastHoverAt < 90) return;
      lastHoverAt = now;
      playNoiseBurst({ duration: 0.045, freq: 2400, freqEnd: 1500, q: 2.2, gain: 0.11 });
      playTone({ type: 'triangle', freq: 520, freqEnd: 340, duration: 0.035, gain: 0.045 });
    }

    function playPaperRustle(intensity = 0.6) {
      if (!ready()) return;
      const now = performance.now();
      if (now - lastRustleAt < 120) return;
      lastRustleAt = now;
      const amp = Math.max(0.15, Math.min(1, intensity));
      playNoiseBurst({ duration: 0.24, freq: 1100, freqEnd: 1750, q: 1.2, gain: 0.18 * amp });
      playNoiseBurst({ duration: 0.16, freq: 2200, freqEnd: 950, q: 1.8, gain: 0.10 * amp, delay: 0.05 });
    }

    function playPageTurn() {
      if (!ready()) return;
      playNoiseBurst({ duration: 0.34, freq: 850, freqEnd: 2100, q: 1.1, gain: 0.24 });
      playNoiseBurst({ duration: 0.22, freq: 1850, freqEnd: 650, q: 1.5, gain: 0.16, delay: 0.14 });
      playTone({ type: 'sine', freq: 140, freqEnd: 78, duration: 0.11, gain: 0.08, delay: 0.22 });
    }

    function playNellStep() {
      if (!ready()) return;
      playNoiseBurst({ duration: 0.09, freq: 1400, freqEnd: 800, q: 1.4, gain: 0.15, delay: 0.04 });
      playTone({ type: 'triangle', freq: 185, freqEnd: 92, duration: 0.07, gain: 0.11, delay: 0.14 });
      playTone({ type: 'triangle', freq: 165, freqEnd: 82, duration: 0.08, gain: 0.12, delay: 0.30 });
    }

    function playMaliKick() {
      if (!ready()) return;
      // Jab-cross cloth snaps
      playNoiseBurst({ duration: 0.055, freq: 2200, freqEnd: 1100, q: 1.6, gain: 0.13, delay: 0.04 });
      playNoiseBurst({ duration: 0.065, freq: 1900, freqEnd: 900, q: 1.5, gain: 0.16, delay: 0.15 });
      // Roundhouse whoosh + crisp impact thud + ring-rope hum
      playNoiseBurst({ duration: 0.12, freq: 1600, freqEnd: 580, q: 1.2, gain: 0.20, delay: 0.27 });
      playTone({ type: 'sine', freq: 155, freqEnd: 48, duration: 0.14, gain: 0.26, delay: 0.33 });
      playTone({ type: 'triangle', freq: 112, freqEnd: 96, duration: 0.28, gain: 0.07, delay: 0.34 });
    }

    function playCiBlastoff() {
      if (!ready()) return;
      // Paper salute click + playful rocket whistle & paper exhaust whoosh
      playTone({ type: 'triangle', freq: 440, freqEnd: 680, duration: 0.09, gain: 0.07, delay: 0.03 });
      playTone({ type: 'sine', freq: 290, freqEnd: 860, duration: 0.42, gain: 0.11, delay: 0.16 });
      playNoiseBurst({ duration: 0.46, freq: 620, freqEnd: 2400, q: 0.9, gain: 0.24, delay: 0.14 });
    }

    function playWinterChime() {
      if (!ready()) return;
      playTone({ type: 'sine', freq: 659.25, freqEnd: 659.25, duration: 0.55, gain: 0.09, delay: 0.02 });
      playTone({ type: 'sine', freq: 987.77, freqEnd: 987.77, duration: 0.48, gain: 0.06, delay: 0.12 });
    }

    function getState() {
      return {
        enabled,
        state: ctx ? ctx.state : 'uninitialized',
        ctxCreated: !!ctx,
      };
    }

    return {
      toggle,
      setEnabled,
      suspend,
      resume,
      playHoverTick,
      playPaperRustle,
      playPageTurn,
      playNellStep,
      playMaliKick,
      playCiBlastoff,
      playWinterChime,
      getState,
      get enabled() { return enabled; },
    };
  }

  global.createBookAudio = createBookAudio;
})(window);
