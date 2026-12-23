'use strict';

// Restrained Illustrated Environmental Life for Chubby Boys Studios Pop-Up Book (Site-Integrated Build).
// Architectural rigidity lock:
// - Zero continuous oscillation, breathing, rotation, or MeshPlane vertex deformation on Wartburg Castle,
//   Thai golden wat temples, or Alsace church steeple / clock tower / cottages.
// - Independent living details only: tower flag, distant gliding birds, wind-drifting illustrated paper
//   leaves, staggered warm window lights, rotating clock hands, rising chimney smoke, masked winter snow,
//   and Mali's impulse-triggered boxing-ring rope tremor & impact burst.
(function (global) {
  const PI = Math.PI;
  const sin = Math.sin;
  const cos = Math.cos;
  const clamp = (v, l = 0, h = 1) => Math.min(h, Math.max(l, v));

  function makeLeafTexture(PIXI) {
    const c = document.createElement('canvas');
    c.width = 24;
    c.height = 14;
    const ctx = c.getContext('2d');
    ctx.translate(12, 7);
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.quadraticCurveTo(-2, -6, 10, 0);
    ctx.quadraticCurveTo(-2, 6, -10, 0);
    ctx.closePath();
    ctx.fillStyle = '#c48c39';
    ctx.fill();
    ctx.strokeStyle = '#754624';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(7, 0);
    ctx.stroke();
    return PIXI.Texture.from(c);
  }

  function createEnvSystem({ PIXI, stage, skyLayer, worldLayer, fgLayer, envTex, cuts, reduced = false, isConstrained = false }) {
    const { Container, Sprite, Graphics, MeshPlane } = PIXI;

    // 1. Shared Coherent Wind System (base breeze + rolling directional gusts for flag, leaves, smoke, snow)
    let gustAmp = 0;
    let gustTarget = 0;
    let gustTimer = 18 + Math.random() * 14;
    let ringShake = 0;
    let ringShakeT = 0;
    let winterWarmBoost = 0;

    function triggerGust(strength = 1.0) {
      if (reduced) return;
      gustTarget = Math.max(gustTarget, clamp(strength, 0.3, 1.3));
    }

    function windAt(t, x = 836) {
      if (reduced) return 0;
      const wave = sin(t * 0.72 - x * 0.0028) * 0.35 + sin(t * 1.55 - x * 0.0052) * 0.14;
      const gustWave = gustAmp * (0.75 + 0.25 * sin(t * 3.6 - x * 0.004));
      return clamp(0.28 + wave * 0.38 + gustWave, 0, 1.4);
    }

    // 2. Wartburg Castle Tower Flag (animated vertex-waving MeshPlane anchored to golden mast at (867, 88))
    // Syncs cleanly with Wartburg castle's rigid pointer parallax (hillParX, hillParY).
    const flagMesh = new MeshPlane({ texture: envTex.flag, verticesX: 7, verticesY: 3 });
    worldLayer.addChild(flagMesh);
    const flagBuf = flagMesh.geometry.getBuffer('aPosition');
    const flagBase = new Float32Array(flagBuf.data);
    const flagCols = 7, flagRows = 3;
    const flagX0 = 867, flagY0 = 88;
    const swayOut = [0, 0];

    // 3. Distant Illustrated Paper Birds (bounded pool of 4, slow glide over Wartburg sky)
    const birdLayer = new Container();
    skyLayer.addChild(birdLayer);
    const birdCount = isConstrained ? 2 : 4;
    const birds = Array.from({ length: birdCount }, (_, i) => {
      const sp = new Sprite(envTex.bird_up);
      sp.anchor.set(0.5);
      const scale = 0.44 + (i % 3) * 0.11;
      sp.scale.set(scale);
      sp.alpha = 0.72;
      birdLayer.addChild(sp);
      return {
        sp,
        x: 560 + i * 240,
        y: 102 + (i % 3) * 34,
        baseY: 102 + (i % 3) * 34,
        speed: 14 + i * 3.5,
        phase: i * 1.9,
        flapSpeed: 3.4 + (i % 2) * 0.8,
        scale,
      };
    });

    // 4. Bounded Illustrated Drifting Foliage Leaves (independent living foliage with ZERO castle distortion)
    const leafLayer = new Container();
    worldLayer.addChild(leafLayer);
    const leafTex = makeLeafTexture(PIXI);
    const leafCount = isConstrained ? 4 : 6;
    const leafTints = [0xb16c35, 0xc48c39, 0x8ea352, 0xa95136, 0x9aa84f, 0xc48c39];
    const leaves = Array.from({ length: leafCount }, (_, i) => {
      const sp = new Sprite(leafTex);
      sp.anchor.set(0.5);
      sp.tint = leafTints[i % leafTints.length];
      const sc = 0.52 + (i % 3) * 0.16;
      sp.scale.set(sc);
      leafLayer.addChild(sp);
      return {
        sp,
        // Keep leaves over hillside foliage & forest canopy (left/right slopes), never cluttering castle face
        x0: i < 3 ? 520 + i * 70 : 1010 + (i - 3) * 85,
        y0: i < 3 ? 355 + i * 48 : 340 + (i - 3) * 52,
        life: (i * 0.27) % 1,
        speed: 0.085 + (i % 4) * 0.018,
        phase: i * 1.65,
        baseScale: sc,
      };
    });

    // 5. Warm Staggered Window Lights — Wartburg Castle + Winter Village (pooled sprites, ZERO Graphics.clear())
    const glowLayer = new Container();
    worldLayer.addChild(glowLayer);

    const wartburgWinCoords = [
      [840, 224, 0.34], [875, 212, 0.30], [906, 232, 0.32], [808, 260, 0.28], [932, 266, 0.28],
    ];
    const wartburgGlows = wartburgWinCoords.map(([wx, wy, s], i) => {
      const sp = new Sprite(envTex.window_glow);
      sp.anchor.set(0.5);
      sp.position.set(wx, wy);
      sp.scale.set(s);
      sp.blendMode = 'add';
      sp.alpha = 0.22;
      glowLayer.addChild(sp);
      return { sp, ox: wx, oy: wy, phase: i * 1.37, baseScale: s };
    });

    const winterWinCoords = [
      [1451, 582, 0.42], [1388, 656, 0.48], [1426, 627, 0.44], [1212, 674, 0.46],
      [1544, 688, 0.45], [1506, 694, 0.44], [1358, 661, 0.42],
    ];
    const winterGlows = winterWinCoords.map(([wx, wy, s], i) => {
      const sp = new Sprite(envTex.window_glow);
      sp.anchor.set(0.5);
      sp.position.set(wx, wy);
      sp.scale.set(s);
      sp.blendMode = 'add';
      sp.alpha = 0.32;
      glowLayer.addChild(sp);
      return { sp, ox: wx, oy: wy, phase: i * 1.13 + 0.7, baseScale: s };
    });

    // 6. Functioning Winter Village Clock Hands at (1450, 582) — pre-drawn ONCE, rotated via .rotation!
    const clockContainer = new Container();
    clockContainer.position.set(1450, 582);
    worldLayer.addChild(clockContainer);
    const clockHour = new Graphics().moveTo(0, 1).lineTo(0, -8).stroke({ width: 2.0, color: 0x3f2419, cap: 'round' });
    const clockMin = new Graphics().moveTo(0, 1).lineTo(0, -12.5).stroke({ width: 1.5, color: 0x4f3126, cap: 'round' });
    const clockPin = new Graphics().circle(0, 0, 1.8).fill(0x3f2419);
    clockContainer.addChild(clockHour, clockMin, clockPin);

    // 7. Winter Village Mask (confines snow & chimney smoke strictly to winter village silhouette!)
    const winterMaskLayer = new Container();
    worldLayer.addChild(winterMaskLayer);
    const winterMask = new Graphics();
    winterMask.poly([
      1070, 560, 1145, 488, 1270, 442, 1385, 422, 1465, 412, 1560, 430, 1672, 460,
      1672, 818, 1350, 822, 1082, 804,
    ]).fill(0xffffff);
    worldLayer.addChild(winterMask);
    winterMaskLayer.mask = winterMask;

    // 8. Delicate Rising Chimney Smoke (bounded pool of 8 sprites from 2 winter chimneys)
    const chimneys = [[1368, 594], [1496, 616]];
    const smokeCount = isConstrained ? 4 : 8;
    const smokes = Array.from({ length: smokeCount }, (_, i) => {
      const sp = new Sprite(envTex.chimney_smoke);
      sp.anchor.set(0.5, 0.92);
      const ch = chimneys[i % chimneys.length];
      winterMaskLayer.addChild(sp);
      return {
        sp,
        ox: ch[0],
        oy: ch[1],
        life: i / smokeCount,
        speed: 0.14 + (i % 3) * 0.025,
        phase: i * 1.7,
        baseScale: 0.24 + (i % 2) * 0.06,
      };
    });

    // 9. Sparse Illustrated Paper Snow (bounded pool of 24 sprites strictly inside winter village)
    const snowCount = isConstrained ? 12 : 24;
    const flakes = Array.from({ length: snowCount }, (_, i) => {
      const sp = new Sprite(envTex.snowflake);
      sp.anchor.set(0.5);
      const s = 0.34 + (i % 4) * 0.14;
      sp.scale.set(s);
      winterMaskLayer.addChild(sp);
      return {
        sp,
        u: (i * 0.6180339) % 1,
        v: (i * 0.381966 + 0.13) % 1,
        speed: 0.068 + (i % 5) * 0.014,
        phase: i * 1.4,
        baseScale: s,
      };
    });

    // 10. Bounded Illustrated Paper Impact Burst Pool (triggered on Mali's Muay Thai roundhouse kick!)
    const burstLayer = new Container();
    fgLayer.addChild(burstLayer);
    const bursts = Array.from({ length: 4 }, () => {
      const sp = new Sprite(envTex.impact_burst);
      sp.anchor.set(0.35, 0.5);
      sp.visible = false;
      burstLayer.addChild(sp);
      return { sp, active: false, t: 0, dur: 0.34, x: 0, y: 0, rot: 0, maxScale: 1 };
    });

    function spawnMaliImpact() {
      if (reduced) return;
      ringShake = 1.0;
      ringShakeT = 0;

      const b = bursts.find(p => !p.active) || bursts[0];
      b.active = true;
      b.t = 0;
      b.dur = 0.34;
      b.x = 418;
      b.y = 556;
      b.rot = -0.14;
      b.maxScale = 0.92;
      b.sp.visible = true;
      b.sp.position.set(b.x, b.y);
      b.sp.rotation = b.rot;
      b.sp.alpha = 0.95;
      b.sp.scale.set(0.25);
    }

    function triggerWinterWarmth() {
      winterWarmBoost = 1.0;
    }

    // 11. Architectural Rigidity Lock — ZERO continuous vertex wobble on ANY building!
    // - 'hill' (Wartburg Castle & stone fortifications): strictly [0, 0] always.
    // - 'village' (Alsace church steeple, clock tower, cottages): strictly [0, 0] always.
    // - 'thai' (golden wat temples & boxing ring): strictly [0, 0] at rest; ONLY damped elastic
    //   inner ring-rope tremor inside [132..504, 596..722] during Mali's kick impact.
    function computeSway(layerName, wx, wy, t, foldFactor) {
      swayOut[0] = 0;
      swayOut[1] = 0;
      if (reduced || foldFactor < 0.85) return swayOut;
      if (layerName === 'thai' && ringShake > 0.005) {
        if (wy >= 596 && wy <= 722 && wx >= 132 && wx <= 504) {
          const midX = 1 - Math.abs((wx - 318) / 186);
          const midY = 1 - Math.abs((wy - 659) / 63);
          const ropeMask = clamp(midX) * clamp(midY);
          const vib = sin(ringShakeT * 44) * ringShake * 5.2 * ropeMask;
          swayOut[0] = vib * 0.3;
          swayOut[1] = vib;
        }
      }
      return swayOut;
    }

    function hasActiveMeshEffect(layerName) {
      return layerName === 'thai' && ringShake > 0.005;
    }

    function update(t, dt, {
      foldHill = 1,
      foldVillage = 1,
      heat = [0, 0, 0, 0],
      camX = 0,
      camY = 0,
      hillParX = 0,
      hillParY = 0,
      thaiParX = 0,
      thaiParY = 0,
      villageParX = 0,
      villageParY = 0,
    }) {
      // Update wind gusts
      if (!reduced) {
        gustTimer -= dt;
        if (gustTimer <= 0) {
          gustTimer = 24 + Math.random() * 22;
          gustTarget = 0.65 + Math.random() * 0.45;
        }
        if (gustTarget > 0) {
          gustAmp += (gustTarget - gustAmp) * Math.min(1, dt * 2.2);
          if (gustAmp > gustTarget * 0.9) gustTarget = 0;
        } else {
          gustAmp = Math.max(0, gustAmp - dt * 0.48);
        }
      }

      // Decay Mali ring rope tremor
      if (ringShake > 0) {
        ringShakeT += dt;
        ringShake = Math.max(0, ringShake * Math.exp(-dt * 4.8) - 0.002);
      }

      // Decay winter warm click boost
      if (winterWarmBoost > 0) {
        winterWarmBoost = Math.max(0, winterWarmBoost - dt * 0.65);
      }

      // Update Wartburg Tower Flag MeshPlane (synced to rigid castle parallax hillParX/hillParY!)
      flagMesh.visible = foldHill > 0.02;
      if (flagMesh.visible) {
        const w = reduced ? 0 : windAt(t, 875);
        const pts = flagBuf.data;
        const speed = 5.4 + w * 4.2;
        const amp = reduced ? 0 : (1.6 + w * 2.8) * clamp((foldHill - 0.5) / 0.5);
        const theta = (1 - foldHill) * 1.48;
        const cH = cos(theta), sH = sin(theta);
        for (let j = 0, k = 0; j < flagRows; j++) {
          for (let i = 0; i < flagCols; i++) {
            const u = i / (flagCols - 1);
            const wx = flagX0 + flagBase[k] + (reduced ? 0 : u * w * 1.8);
            const wy = flagY0 + flagBase[k + 1] + (reduced ? 0 : u * u * amp * sin(t * speed - u * 4.4 + j * 0.35));
            const d = 820 - wy;
            const q = 1860 / (1860 + d * sH);
            pts[k] = 836 + (wx - 836) * q + hillParX;
            pts[k + 1] = 820 - d * cH * q + hillParY;
            k += 2;
          }
        }
        flagBuf.update();
      }

      // Update Distant Paper Birds
      const hillFade = clamp((foldHill - 0.88) / 0.12);
      const villageFade = clamp((foldVillage - 0.88) / 0.12);
      birdLayer.visible = hillFade > 0.01;
      birdLayer.alpha = hillFade;
      if (birdLayer.visible && !reduced) {
        for (const b of birds) {
          b.x += b.speed * dt;
          if (b.x > 1680) b.x = 430;
          b.sp.x = b.x + camX * 3.0;
          b.sp.y = b.baseY + sin(t * 0.9 + b.phase) * 7 + camY * 1.6;
          const cycle = (t * 0.55 + b.phase) % 1;
          const flapping = cycle < 0.58;
          const up = !flapping || sin(t * b.flapSpeed * PI + b.phase) > 0;
          b.sp.texture = up ? envTex.bird_up : envTex.bird_down;
        }
      }

      // Update Independent Wind-Drifting Foliage Leaves
      leafLayer.visible = hillFade > 0.01 && !reduced;
      leafLayer.alpha = hillFade * 0.82;
      if (leafLayer.visible) {
        const wLeaf = windAt(t, 820);
        for (const lf of leaves) {
          lf.life = (lf.life + (lf.speed + wLeaf * 0.03) * dt) % 1;
          const l = lf.life;
          lf.sp.x = lf.x0 + hillParX + l * (68 + wLeaf * 42) + sin(l * 7.5 + lf.phase) * 14;
          lf.sp.y = lf.y0 + hillParY + l * 82 + cos(l * 5.2 + lf.phase) * 8;
          lf.sp.rotation = sin(t * 2.4 + lf.phase) * 0.75 + l * 2.1;
          lf.sp.alpha = sin(l * PI) * 0.78;
        }
      }

      // Update Warm Staggered Window Glows (locked cleanly to Wartburg & Winter parallax planes)
      glowLayer.visible = hillFade > 0.01;
      if (glowLayer.visible) {
        const wHeat = heat[0];
        for (const g of wartburgGlows) {
          const flick = reduced ? 0 : sin(t * 1.4 + g.phase) * 0.055 + sin(t * 2.9 + g.phase) * 0.025;
          g.sp.position.set(g.ox + hillParX, g.oy + hillParY);
          g.sp.alpha = clamp(0.18 + flick + wHeat * 0.24, 0.08, 0.62) * hillFade;
          g.sp.scale.set(g.baseScale * (1 + wHeat * 0.16));
        }
        const vHeat = clamp(heat[3] + winterWarmBoost);
        for (const g of winterGlows) {
          g.sp.visible = villageFade > 0.01;
          if (!g.sp.visible) continue;
          const flick = reduced ? 0 : sin(t * 1.65 + g.phase) * 0.07 + sin(t * 3.3 + g.phase * 1.7) * 0.03;
          g.sp.position.set(g.ox + villageParX, g.oy + villageParY);
          g.sp.alpha = clamp(0.28 + flick + vHeat * 0.42, 0.12, 0.85) * villageFade;
          g.sp.scale.set(g.baseScale * (1 + vHeat * 0.28));
        }
      }

      // Update Clock Tower Hands (locked to village parallax plane)
      clockContainer.visible = villageFade > 0.01;
      clockContainer.alpha = villageFade;
      if (clockContainer.visible) {
        clockContainer.position.set(1450 + villageParX, 582 + villageParY);
        clockMin.rotation = PI * 0.22 + (reduced ? 0 : t * 0.14);
        clockHour.rotation = PI * 0.85 + (reduced ? 0 : t * 0.012);
      }

      // Update Winter Chimney Smoke & Masked Snowflakes (locked to village parallax plane)
      winterMaskLayer.visible = villageFade > 0.01;
      winterMaskLayer.alpha = villageFade;
      if (winterMaskLayer.visible) {
        winterMask.position.set(villageParX, villageParY);
        const w = windAt(t, 1420);
        const vHeat = clamp(heat[3] + winterWarmBoost);
        for (const sm of smokes) {
          if (!reduced) {
            sm.life = (sm.life + sm.speed * dt) % 1;
          }
          const l = sm.life;
          sm.sp.x = sm.ox + villageParX + l * (16 + w * 26) + sin(l * 5.2 + sm.phase) * 5;
          sm.sp.y = sm.oy + villageParY - l * 74;
          sm.sp.scale.set(sm.baseScale * (0.65 + l * 0.85));
          sm.sp.alpha = sin(l * PI) * (0.42 + vHeat * 0.18);
        }
        for (const fl of flakes) {
          if (!reduced) {
            fl.v = (fl.v + fl.speed * dt) % 1;
            fl.u = (fl.u + (0.012 + w * 0.032) * dt) % 1;
          }
          fl.sp.x = 1095 + villageParX + fl.u * 555 + sin(fl.v * 6.0 + fl.phase) * 14;
          fl.sp.y = 432 + villageParY + fl.v * 372;
          fl.sp.alpha = sin(fl.v * PI) * (0.52 + vHeat * 0.36);
        }
      }

      // Update Mali Kick Paper Impact Burst Pool
      for (const b of bursts) {
        if (!b.active) continue;
        b.t += dt;
        const p = b.t / b.dur;
        if (p >= 1) {
          b.active = false;
          b.sp.visible = false;
        } else {
          const easeOut = 1 - Math.pow(1 - p, 3);
          b.sp.scale.set(0.25 + easeOut * b.maxScale);
          b.sp.x = b.x + thaiParX + easeOut * 18;
          b.sp.y = b.y + thaiParY;
          b.sp.alpha = p < 0.22 ? p / 0.22 : 1 - (p - 0.22) / 0.78;
        }
      }
    }

    return {
      update,
      computeSway,
      hasActiveMeshEffect,
      windAt,
      triggerGust,
      spawnMaliImpact,
      triggerWinterWarmth,
      getDebugState: () => ({
        gustAmp: Number(gustAmp.toFixed(2)),
        ringShake: Number(ringShake.toFixed(2)),
        birds: birdCount,
        leaves: leafCount,
        flakes: snowCount,
        smokes: smokeCount,
        architecturalSway: 0,
      }),
    };
  }

  global.createEnvSystem = createEnvSystem;
})(window);
