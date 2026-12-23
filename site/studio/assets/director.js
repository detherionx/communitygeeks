'use strict';

// Coordinated Character Animation Director for Chubby Boys Studios Pop-Up Book.
// Drives genuine redrawn sprite sequences for Nell, Mali, and CI + Rocket Plume with:
// - Staggered organic timers (blink 3-8s, idle variation 5-12s, personality 15-35s, shared moments 40-90s)
// - <100ms responsive hover reactions (true head turns, Mali smirk/beckon, CI wave)
// - 0ms click interrupts playing signature character actions into chapter transitions
// - Zero robotic sync, zero static pivot wobble, full prefers-reduced-motion respect.
(function (global) {
  function randRange(a, b) {
    return a + Math.random() * (b - a);
  }

  function createCharacterDirector({ reduced = false, callbacks = {} } = {}) {
    // Shared choreography state
    const shared = {
      nextAt: randRange(22, 30), // First organic shared moment inside 50s idle capture
      active: null,
      timer: 0,
      lastKind: '',
      count: 0,
    };

    // Per-character state machines
    const nell = {
      state: 'idle',
      frame: 'idle_road_a',
      stepIdx: 0,
      stepTimer: 0,
      seq: null,
      blinkIn: randRange(3.2, 6.2),
      varyIn: randRange(5.5, 9.8),
      persIn: randRange(13, 21),
      hovered: false,
      hoverPhase: 0,
      dx: 0,
      dy: 0,
      scale: 1,
      rot: 0,
      clickDone: false,
    };

    const mali = {
      state: 'idle',
      frame: 'idle_guard_a',
      stepIdx: 0,
      stepTimer: 0,
      seq: null,
      blinkIn: randRange(3.8, 7.2),
      varyIn: randRange(5.0, 9.0),
      persIn: randRange(17, 26),
      hovered: false,
      hoverPhase: 0,
      rhythmT: 0,
      dx: 0,
      dy: 0,
      scale: 1,
      rot: 0,
      impactFired: false,
      clickDone: false,
    };

    const ci = {
      state: 'idle',
      frame: 'idle_cruise',
      plumeFrame: 'plume_canon',
      stepIdx: 0,
      stepTimer: 0,
      seq: null,
      varyIn: randRange(5.2, 10.2),
      persIn: randRange(15, 24),
      hovered: false,
      hoverPhase: 0,
      flightT: 0,
      plumeT: 0,
      dx: 0,
      dy: 0,
      scale: 1,
      rot: 0,
      hiccupJitter: 0,
      blastBoost: 0,
      clickDone: false,
    };

    let elapsed = 0;

    function startSeq(ch, state, seq) {
      ch.state = state;
      ch.seq = seq;
      ch.stepIdx = 0;
      ch.stepTimer = 0;
      if (seq && seq.length) ch.frame = seq[0].f;
    }

    function advanceSeq(ch, dt, onDone) {
      if (!ch.seq || !ch.seq.length) {
        if (onDone) onDone();
        return;
      }
      ch.stepTimer += dt;
      while (ch.seq && ch.stepIdx < ch.seq.length) {
        const cur = ch.seq[ch.stepIdx];
        if (cur.onEnter && !cur._entered) {
          cur._entered = true;
          cur.onEnter();
        }
        if (ch.stepTimer < cur.d) {
          ch.frame = cur.f;
          return;
        }
        ch.stepTimer -= cur.d;
        ch.stepIdx++;
      }
      ch.seq = null;
      if (onDone) onDone();
    }

    function triggerSharedMoment(forcedKind = null) {
      if (reduced) return;
      // Only run when nobody is actively executing a click transition
      if (nell.state === 'click' || mali.state === 'click' || ci.state === 'click') return;

      const kinds = ['ci_flyby', 'mali_sparring', 'world_gust'];
      let kind = forcedKind;
      if (!kind) {
        const pool = kinds.filter(k => k !== shared.lastKind);
        kind = pool[Math.floor(Math.random() * pool.length)];
      }
      shared.lastKind = kind;
      shared.active = kind;
      shared.timer = 0;
      shared.count++;
      shared.nextAt = elapsed + randRange(42, 74);

      if (kind === 'ci_flyby') {
        if (!ci.hovered) {
          startSeq(ci, 'shared', [
            { f: 'idle_lean', d: 0.45 },
            { f: 'idle_glance_down', d: 1.55 },
            { f: 'idle_cruise', d: 0.45 },
          ]);
        }
        if (!nell.hovered) {
          startSeq(nell, 'shared', [
            { f: 'idle_road_a', d: 0.35 },
            { f: 'idle_wind_look', d: 1.75 },
            { f: 'idle_road_b', d: 0.40 },
          ]);
        }
      } else if (kind === 'mali_sparring') {
        if (!mali.hovered) {
          startSeq(mali, 'shared', [
            { f: 'pers_shin_check', d: 0.55 },
            { f: 'pers_feint', d: 0.45 },
            { f: 'idle_guard_a', d: 0.35 },
          ]);
        }
        if (!ci.hovered) {
          startSeq(ci, 'shared', [
            { f: 'idle_cruise', d: 0.25 },
            { f: 'idle_glance_down', d: 1.45 },
            { f: 'idle_lean', d: 0.40 },
          ]);
        }
      } else if (kind === 'world_gust') {
        if (callbacks.onGust) callbacks.onGust(1.0);
        if (!nell.hovered) {
          startSeq(nell, 'shared', [
            { f: 'idle_wind_look', d: 1.5 },
            { f: 'idle_road_b', d: 0.45 },
          ]);
        }
        if (!mali.hovered) {
          startSeq(mali, 'shared', [
            { f: 'idle_guard_adjust', d: 0.85 },
            { f: 'idle_guard_a', d: 0.45 },
          ]);
        }
      }
    }

    function setHover(focusId) {
      // Hovering Wartburg / Nell (0), CI / Foundry (1), Mali / Bangkok (2)
      const hNell = focusId === 0;
      const hCi = focusId === 1;
      const hMali = focusId === 2;

      if (hNell !== nell.hovered) {
        nell.hovered = hNell;
        if (nell.state !== 'click') {
          if (hNell) {
            nell.hoverPhase = 0;
            startSeq(nell, 'hover_in', [
              { f: 'hover_turn_mid', d: reduced ? 0.01 : 0.085 },
              { f: 'hover_invite', d: 0.35 },
            ]);
            if (callbacks.onHoverSound) callbacks.onHoverSound(0);
          } else {
            startSeq(nell, 'hover_out', [
              { f: 'hover_turn_mid', d: reduced ? 0.01 : 0.095 },
              { f: 'idle_road_a', d: 0.12 },
            ]);
          }
        }
      }

      if (hMali !== mali.hovered) {
        mali.hovered = hMali;
        if (mali.state !== 'click') {
          if (hMali) {
            mali.hoverPhase = 0;
            startSeq(mali, 'hover_in', [
              { f: 'hover_knee_rise', d: reduced ? 0.01 : 0.095 },
              { f: 'hover_knee_peak', d: 0.36 },
            ]);
            if (callbacks.onHoverSound) callbacks.onHoverSound(2);
          } else {
            startSeq(mali, 'hover_out', [
              { f: 'hover_knee_settle', d: reduced ? 0.01 : 0.105 },
              { f: 'idle_guard_a', d: 0.12 },
            ]);
          }
        }
      }

      if (hCi !== ci.hovered) {
        ci.hovered = hCi;
        if (ci.state !== 'click') {
          if (hCi) {
            ci.hoverPhase = 0;
            ci.state = 'hover';
            ci.seq = null;
            ci.frame = 'hover_wave_a';
            if (callbacks.onHoverSound) callbacks.onHoverSound(1);
          } else {
            ci.state = 'idle';
            ci.seq = null;
            ci.frame = 'idle_cruise';
          }
        }
      }
    }

    // Immediate 0ms interrupt for chapter click!
    function triggerClick(chapterId) {
      if (chapterId === 0) {
        nell.clickDone = false;
        if (callbacks.onNellStep) callbacks.onNellStep();
        startSeq(nell, 'click', [
          { f: 'hover_invite_smile', d: 0.085 },
          { f: 'click_turn_away', d: 0.125 },
          { f: 'click_step_push', d: 0.155 },
          { f: 'click_step_plant', d: 0.38 },
        ]);
      } else if (chapterId === 1) {
        ci.clickDone = false;
        ci.blastBoost = 0;
        if (callbacks.onCiBlastoff) callbacks.onCiBlastoff();
        startSeq(ci, 'click', [
          { f: 'click_salute', d: 0.145 },
          { f: 'click_blastoff', d: 0.65 },
        ]);
      } else if (chapterId === 2) {
        mali.clickDone = false;
        mali.impactFired = false;
        if (callbacks.onMaliKickSound) callbacks.onMaliKickSound();
        startSeq(mali, 'click', [
          { f: 'click_jab', d: 0.09 },
          { f: 'click_cross', d: 0.105 },
          { f: 'click_kick_chamber', d: 0.09 },
          {
            f: 'click_kick_impact',
            d: 0.21,
            onEnter: () => {
              if (!mali.impactFired) {
                mali.impactFired = true;
                if (callbacks.onMaliImpact) callbacks.onMaliImpact();
              }
            },
          },
          { f: 'click_recover', d: 0.22 },
        ]);
      } else if (chapterId === 3) {
        if (callbacks.onWinterClick) callbacks.onWinterClick();
      }
    }

    function resetFromChapter() {
      // Cleanly return all characters to settled resting idle states when returning home
      for (const ch of [nell, mali, ci]) {
        ch.state = 'idle';
        ch.seq = null;
        ch.stepIdx = 0;
        ch.stepTimer = 0;
        ch.dx = 0;
        ch.dy = 0;
        ch.scale = 1;
        ch.rot = 0;
      }
      nell.frame = 'idle_road_a';
      mali.frame = 'idle_guard_a';
      ci.frame = 'idle_cruise';
      ci.plumeFrame = 'plume_canon';
      ci.blastBoost = 0;
      ci.hiccupJitter = 0;
    }

    function updateNell(dt, windVal) {
      if (nell.state === 'click') {
        advanceSeq(nell, dt, () => { nell.clickDone = true; });
        // Purposeful grounded step up Wartburg road during click_step_push / click_step_plant
        const targetDx = nell.frame === 'click_step_plant' ? 16 : nell.frame === 'click_step_push' ? 8 : 0;
        const targetDy = nell.frame === 'click_step_plant' ? -9 : nell.frame === 'click_step_push' ? -4 : 0;
        const targetScale = nell.frame === 'click_step_plant' ? 0.965 : 1;
        nell.dx += (targetDx - nell.dx) * Math.min(1, dt * 12);
        nell.dy += (targetDy - nell.dy) * Math.min(1, dt * 12);
        nell.scale += (targetScale - nell.scale) * Math.min(1, dt * 10);
        nell.rot = 0;
        return;
      }

      // Gently settle offsets back to exact locked anchor
      nell.dx += (0 - nell.dx) * Math.min(1, dt * 10);
      nell.dy += (0 - nell.dy) * Math.min(1, dt * 10);
      const targetS = nell.hovered ? 1.022 : 1.0;
      nell.scale += (targetS - nell.scale) * Math.min(1, dt * 10);
      nell.rot = 0; // NO artificial static pivot wobble!

      if (nell.state === 'hover_in') {
        advanceSeq(nell, dt, () => {
          nell.state = nell.hovered ? 'hover' : 'idle';
        });
        return;
      }
      if (nell.state === 'hover_out') {
        advanceSeq(nell, dt, () => {
          nell.state = 'idle';
          nell.frame = 'idle_road_a';
        });
        return;
      }
      if (nell.state === 'hover') {
        if (!nell.hovered) {
          nell.state = 'idle';
          nell.frame = 'idle_road_a';
          return;
        }
        nell.hoverPhase += dt;
        // Subtle warm smile breath on hover
        nell.frame = Math.sin(nell.hoverPhase * 1.9) > 0.35 ? 'hover_invite_smile' : 'hover_invite';
        return;
      }

      if (reduced) {
        nell.frame = 'idle_road_a';
        return;
      }

      if (nell.state === 'shared' || nell.state === 'personality' || nell.state === 'blink') {
        advanceSeq(nell, dt, () => {
          nell.state = 'idle';
          nell.frame = 'idle_road_a';
        });
        return;
      }

      // Idle timers
      nell.blinkIn -= dt;
      nell.varyIn -= dt;
      nell.persIn -= dt;

      if (nell.persIn <= 0) {
        nell.persIn = randRange(16, 33);
        const pick = Math.floor(Math.random() * 3);
        if (pick === 0) {
          // Wrench check
          startSeq(nell, 'personality', [
            { f: 'idle_road_b', d: 0.22 },
            { f: 'pers_wrench', d: 1.55 },
            { f: 'idle_road_a', d: 0.30 },
          ]);
        } else if (pick === 1) {
          // Adjust hand wraps
          startSeq(nell, 'personality', [
            { f: 'pers_wraps', d: 1.65 },
            { f: 'idle_road_b', d: 0.32 },
          ]);
        } else {
          // Impatient glance over shoulder toward visitor
          startSeq(nell, 'personality', [
            { f: 'hover_turn_mid', d: 0.14 },
            { f: 'pers_impatient_glance', d: 1.25 },
            { f: 'hover_turn_mid', d: 0.14 },
            { f: 'idle_road_a', d: 0.22 },
          ]);
        }
        return;
      }

      if (nell.blinkIn <= 0) {
        nell.blinkIn = randRange(3.1, 7.4);
        startSeq(nell, 'blink', [
          { f: 'idle_blink', d: 0.135 },
          { f: 'idle_road_a', d: 0.12 },
        ]);
        return;
      }

      if (nell.varyIn <= 0) {
        nell.varyIn = randRange(5.2, 11.2);
        if (windVal > 0.55 || Math.random() < 0.34) {
          startSeq(nell, 'personality', [
            { f: 'idle_wind_look', d: 1.35 },
            { f: 'idle_road_b', d: 0.55 },
          ]);
        } else {
          nell.frame = nell.frame === 'idle_road_a' ? 'idle_road_b' : 'idle_road_a';
        }
      }
    }

    function updateMali(dt) {
      mali.rhythmT += dt;
      if (mali.state === 'click') {
        advanceSeq(mali, dt, () => { mali.clickDone = true; });
        const shift = mali.frame === 'click_kick_impact' ? 14 : mali.frame === 'click_cross' ? 8 : mali.frame === 'click_jab' ? 4 : 0;
        mali.dx += (shift - mali.dx) * Math.min(1, dt * 22);
        mali.dy = 0;
        mali.scale = 1.02;
        mali.rot = 0;
        return;
      }

      mali.dx += (0 - mali.dx) * Math.min(1, dt * 12);
      mali.dy = 0;
      const targetS = mali.hovered ? 1.025 : 1.0;
      mali.scale += (targetS - mali.scale) * Math.min(1, dt * 10);
      mali.rot = 0; // Authentic redrawn Muay Thai frames instead of foot-pivot wobble!

      if (mali.state === 'hover_in') {
        advanceSeq(mali, dt, () => {
          mali.state = mali.hovered ? 'hover' : 'idle';
        });
        return;
      }
      if (mali.state === 'hover_out') {
        advanceSeq(mali, dt, () => {
          mali.state = 'idle';
          mali.frame = 'idle_guard_a';
        });
        return;
      }
      if (mali.state === 'hover') {
        if (!mali.hovered) {
          mali.state = 'idle';
          mali.frame = 'idle_guard_a';
          return;
        }
        mali.hoverPhase += dt;
        // Poised authentic Muay Thai high-knee balance breath
        mali.frame = Math.sin(mali.hoverPhase * 2.6) > 0.25 ? 'hover_knee_hold' : 'hover_knee_peak';
        return;
      }

      if (reduced) {
        mali.frame = 'idle_guard_a';
        return;
      }

      if (mali.state === 'shared' || mali.state === 'personality' || mali.state === 'blink') {
        advanceSeq(mali, dt, () => {
          mali.state = 'idle';
          mali.frame = 'idle_guard_a';
        });
        return;
      }

      mali.blinkIn -= dt;
      mali.varyIn -= dt;
      mali.persIn -= dt;

      if (mali.persIn <= 0) {
        mali.persIn = randRange(16, 34);
        const pick = Math.floor(Math.random() * 3);
        if (pick === 0) {
          // Glove tap ready
          startSeq(mali, 'personality', [
            { f: 'pers_glove_tap', d: 0.42 },
            { f: 'idle_rhythm_b', d: 0.24 },
            { f: 'pers_glove_tap', d: 0.38 },
            { f: 'idle_guard_a', d: 0.25 },
          ]);
        } else if (pick === 1) {
          // Defensive Muay Thai shin check
          startSeq(mali, 'personality', [
            { f: 'idle_rhythm_b', d: 0.16 },
            { f: 'pers_shin_check', d: 0.68 },
            { f: 'idle_guard_a', d: 0.28 },
          ]);
        } else {
          // Sharp shoulder feint + guard reset
          startSeq(mali, 'personality', [
            { f: 'pers_feint', d: 0.38 },
            { f: 'idle_rhythm_b', d: 0.22 },
            { f: 'idle_guard_adjust', d: 0.55 },
            { f: 'idle_guard_a', d: 0.22 },
          ]);
        }
        return;
      }

      if (mali.blinkIn <= 0) {
        mali.blinkIn = randRange(3.4, 7.8);
        startSeq(mali, 'blink', [
          { f: 'idle_blink', d: 0.13 },
          { f: 'idle_guard_a', d: 0.12 },
        ]);
        return;
      }

      if (mali.varyIn <= 0) {
        mali.varyIn = randRange(5.0, 10.5);
        startSeq(mali, 'personality', [
          { f: 'idle_guard_adjust', d: 0.72 },
          { f: 'idle_rhythm_b', d: 0.35 },
          { f: 'idle_guard_a', d: 0.25 },
        ]);
        return;
      }

      // Authentic subtle Muay Thai nak muay rhythm bounce (1.35s cadence, frame swap between M0 and M1)
      const beat = Math.sin(mali.rhythmT * 4.6);
      mali.frame = beat > 0.35 ? 'idle_rhythm_b' : 'idle_guard_a';
    }

    function updateCi(dt, zoom) {
      ci.flightT += dt;
      ci.plumeT += dt;

      if (ci.state === 'click') {
        advanceSeq(ci, dt, () => { ci.clickDone = true; });
        if (ci.frame === 'click_blastoff') {
          ci.blastBoost = Math.min(1, ci.blastBoost + dt * 2.4);
          ci.plumeFrame = 'plume_blast_burst';
        } else {
          ci.plumeFrame = 'plume_billow_a';
        }
        const z = Math.max(zoom, ci.blastBoost * 0.45);
        ci.dx = z * 780;
        ci.dy = -z * 370;
        ci.rot = ci.frame === 'click_salute' ? -0.04 : -0.18 - z * 0.24;
        ci.scale = 1 + ci.blastBoost * 0.04;
        return;
      }

      // Gentle curved flight path (never rigid, stabilizes on hover)
      const hoverDamp = ci.hovered ? 0.32 : 1.0;
      const baseDx = reduced ? 0 : Math.sin(ci.flightT * 0.68) * 14 * hoverDamp + (ci.hovered ? 12 : 0);
      const baseDy = reduced ? 0 : Math.sin(ci.flightT * 1.24) * 9 * hoverDamp + Math.cos(ci.flightT * 0.48) * 4 * hoverDamp - (ci.hovered ? 10 : 0);
      const hiccupY = ci.hiccupJitter > 0 ? Math.sin(ci.flightT * 38) * 4.5 * ci.hiccupJitter : 0;

      ci.dx += (baseDx - ci.dx) * Math.min(1, dt * 6);
      ci.dy += (baseDy + hiccupY - ci.dy) * Math.min(1, dt * 8);
      const targetRot = reduced ? 0 : (Math.cos(ci.flightT * 0.68) * 0.032 * hoverDamp - (ci.hovered ? 0.035 : 0));
      ci.rot += (targetRot - ci.rot) * Math.min(1, dt * 7);
      ci.scale += ((ci.hovered ? 1.03 : 1.0) - ci.scale) * Math.min(1, dt * 9);
      ci.hiccupJitter = Math.max(0, ci.hiccupJitter - dt * 1.4);

      // Animated illustrated paper exhaust plume (stepped at ~6fps for hand-inked charm)
      if (!reduced) {
        if (ci.frame === 'pers_hiccup_concern') {
          ci.plumeFrame = 'plume_hiccup_puff';
          ci.hiccupJitter = 1.0;
        } else {
          const pIdx = Math.floor(ci.plumeT * 5.2) % 3;
          ci.plumeFrame = pIdx === 0 ? 'plume_canon' : pIdx === 1 ? 'plume_billow_a' : 'plume_billow_b';
        }
      } else {
        ci.plumeFrame = 'plume_canon';
      }

      if (ci.state === 'hover') {
        if (!ci.hovered) {
          ci.state = 'idle';
          ci.frame = 'idle_cruise';
          return;
        }
        ci.hoverPhase += dt;
        // Enthusiastic 2-beat wave!
        ci.frame = Math.floor(ci.hoverPhase * 4.4) % 2 === 0 ? 'hover_wave_a' : 'hover_wave_b';
        return;
      }

      if (reduced) {
        ci.frame = 'idle_cruise';
        return;
      }

      if (ci.state === 'shared' || ci.state === 'personality') {
        advanceSeq(ci, dt, () => {
          ci.state = 'idle';
          ci.frame = 'idle_cruise';
        });
        return;
      }

      ci.varyIn -= dt;
      ci.persIn -= dt;

      if (ci.persIn <= 0) {
        ci.persIn = randRange(16, 34);
        if (Math.random() < 0.52) {
          // Rocket engine hiccup -> taps rocket hull -> triumphant cruise recovery!
          startSeq(ci, 'personality', [
            { f: 'pers_hiccup_concern', d: 0.72 },
            { f: 'pers_tap_rocket', d: 0.65 },
            { f: 'idle_lean', d: 0.42 },
          ]);
        } else {
          // Adjusts signature white visor glasses
          startSeq(ci, 'personality', [
            { f: 'pers_glasses', d: 1.05 },
            { f: 'idle_cruise', d: 0.35 },
          ]);
        }
        return;
      }

      if (ci.varyIn <= 0) {
        ci.varyIn = randRange(5.4, 11.4);
        const r = Math.random();
        if (r < 0.45) {
          startSeq(ci, 'personality', [
            { f: 'idle_glance_down', d: 1.4 },
            { f: 'idle_cruise', d: 0.35 },
          ]);
        } else if (r < 0.8) {
          startSeq(ci, 'personality', [
            { f: 'idle_lean', d: 1.25 },
            { f: 'idle_cruise', d: 0.35 },
          ]);
        } else {
          ci.frame = 'idle_cruise';
        }
      }
    }

    function update(dt, { focusId = -1, fold = 1, zoom = 0, windVal = 0.25 } = {}) {
      elapsed += dt;
      setHover(fold > 0.94 ? focusId : -1);

      if (!reduced && fold > 0.96 && elapsed >= shared.nextAt) {
        triggerSharedMoment();
      }
      if (shared.active) {
        shared.timer += dt;
        if (shared.timer > 2.8) shared.active = null;
      }

      updateNell(dt, windVal);
      updateMali(dt);
      updateCi(dt, zoom);

      return {
        nell: { frame: nell.frame, dx: nell.dx, dy: nell.dy, scale: nell.scale, rot: nell.rot, state: nell.state },
        mali: { frame: mali.frame, dx: mali.dx, dy: mali.dy, scale: mali.scale, rot: mali.rot, state: mali.state },
        ci: { frame: ci.frame, plumeFrame: ci.plumeFrame, dx: ci.dx, dy: ci.dy, scale: ci.scale, rot: ci.rot, state: ci.state },
        shared: { active: shared.active, count: shared.count },
      };
    }

    return {
      update,
      triggerClick,
      triggerSharedMoment,
      resetFromChapter,
      getDebugState: () => ({
        nell: { state: nell.state, frame: nell.frame },
        mali: { state: mali.state, frame: mali.frame },
        ci: { state: ci.state, frame: ci.frame, plume: ci.plumeFrame },
        shared: { active: shared.active, count: shared.count, lastKind: shared.lastKind },
      }),
    };
  }

  global.createCharacterDirector = createCharacterDirector;
})(window);
