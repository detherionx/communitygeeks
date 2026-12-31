'use strict';

// Chubby Boys Studios — Collector's-Edition Book-Fold & Living Ink-Painter Show
// Strictly lazy-loaded ONLY on bookmark hover/pull/click with a hard 4s timeout and clean retry.
// - Stage 1 (foldShut 0 -> 0.5): Only the cutout open book folds (sky stays 100% still and untouched);
//   the live open book is hidden so no double-book ever renders. The opaque right half turns 0->180 deg
//   over the center spine onto the left half, swapping cleanly at 90 deg edge-on to its petrol-teal leather cover.
// - Stage 2 (foldShut 0.5 -> 1.0): At foldShut=0.5, the single opaque closed-book cutout replaces the folded
//   side-view book and tips up from that thin side view around its bottom hinge to face the viewer as one opaque
//   object while the book-free desk light & inkwell fade in strictly behind and beside it.
// - Unfolding plays the exact same two-stage motion in reverse.
// - Quill dip, baroque flourishes, "Inner worlds, brought to life.", and "CHUBBY BOYS STUDIOS" remain intact.
(function (global) {
  const W = 1672;
  const H = 941;
  const PI = Math.PI;
  const LOAD_TIMEOUT_MS = 4000;
  const SHARED_BASE = (typeof global !== 'undefined' && global.__STUDIO_SHARED_BASE__) || '/shared/';

  const clamp = (v, l = 0, h = 1) => Math.min(h, Math.max(l, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => {
    const c = clamp(t);
    return c * c * (3 - 2 * c);
  };
  const easeOutCubic = t => 1 - Math.pow(1 - clamp(t), 3);
  const easeInOutCubic = t => {
    const c = clamp(t);
    return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
  };

  function evalCubic(p0, p1, p2, p3, t) {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;
    return [
      uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
      uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
    ];
  }

  function loadImgWithSignal(url, signal) {
    return fetch(url, signal ? { signal } : undefined)
      .then(r => {
        if (!r.ok) throw new Error(url + ' failed: ' + r.status);
        return r.blob();
      })
      .then(blob => new Promise((resolve, reject) => {
        if (signal && signal.aborted) {
          reject(new Error('Aborted loading ' + url));
          return;
        }
        const objUrl = URL.createObjectURL(blob);
        const im = new Image();
        let settled = false;
        function cleanup() {
          im.onload = null;
          im.onerror = null;
          URL.revokeObjectURL(objUrl);
          if (signal) signal.removeEventListener('abort', onAbort);
        }
        function onAbort() {
          if (settled) return;
          settled = true;
          cleanup();
          try { im.src = ''; } catch {}
          reject(new Error('Timed out loading ' + url));
        }
        if (signal) signal.addEventListener('abort', onAbort, { once: true });
        im.decoding = 'async';
        im.onload = () => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve(im);
        };
        im.onerror = () => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(new Error('Failed to decode ' + url));
        };
        im.src = objUrl;
      }));
  }

  function fetchJsonWithSignal(url, signal) {
    return fetch(url, signal ? { signal } : undefined).then(r => {
      if (!r.ok) throw new Error(url + ' failed: ' + r.status);
      return r.json();
    });
  }

  // Self-contained procedural Web Audio cues gated strictly by bookAudio.enabled
  function createFoldAudio(bookAudio) {
    let ctx = null;
    let master = null;
    let noiseBuf = null;
    let lastScratchAt = 0;

    function ensure() {
      if (!bookAudio || !bookAudio.enabled || document.hidden) return false;
      if (!ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return false;
        try {
          ctx = new AC();
          master = ctx.createGain();
          master.gain.value = 0.26;
          master.connect(ctx.destination);
          const len = Math.floor(ctx.sampleRate * 0.9);
          noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
          const d = noiseBuf.getChannelData(0);
          let b0 = 0, b1 = 0;
          for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            b0 = 0.98 * b0 + w * 0.04;
            b1 = 0.91 * b1 + w * 0.08;
            d[i] = clamp((b0 + b1 + w * 0.22) * 1.15, -1, 1);
          }
        } catch {
          ctx = null;
          return false;
        }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx.state === 'running';
    }

    function burst({ dur = 0.16, f0 = 1400, f1 = 700, q = 1.4, gain = 0.2, delay = 0, type = 'bandpass' }) {
      if (!ensure() || !noiseBuf) return;
      const t0 = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = type;
      flt.frequency.setValueAtTime(f0, t0);
      if (f1 !== f0) flt.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t0 + dur);
      flt.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.025, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(master);
      src.onended = () => { try { src.disconnect(); flt.disconnect(); g.disconnect(); } catch {} };
      src.start(t0, Math.random() * 0.4, dur + 0.02);
    }

    function tone({ type = 'sine', f0 = 120, f1 = 58, dur = 0.18, gain = 0.22, delay = 0 }) {
      if (!ensure()) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, t0);
      if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(36, f1), t0 + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.014, dur * 0.18));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch {} };
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    return {
      playBookCloseThud() {
        tone({ type: 'sine', f0: 96, f1: 48, dur: 0.22, gain: 0.30 });
        tone({ type: 'triangle', f0: 145, f1: 66, dur: 0.14, gain: 0.14 });
        burst({ dur: 0.16, f0: 420, f1: 160, q: 0.9, gain: 0.22, type: 'lowpass' });
      },
      playBookOpenSwell() {
        burst({ dur: 0.36, f0: 680, f1: 1850, q: 1.1, gain: 0.20 });
        burst({ dur: 0.24, f0: 1500, f1: 900, q: 1.4, gain: 0.12, delay: 0.14 });
        tone({ type: 'sine', f0: 120, f1: 180, dur: 0.16, gain: 0.06, delay: 0.05 });
      },
      playInkDip() {
        tone({ type: 'sine', f0: 1680, f1: 1520, dur: 0.08, gain: 0.07 });
        tone({ type: 'sine', f0: 2420, f1: 2290, dur: 0.06, gain: 0.04, delay: 0.015 });
        burst({ dur: 0.08, f0: 900, f1: 420, q: 2.2, gain: 0.06, delay: 0.04 });
      },
      playQuillScratch(speed = 1) {
        const now = performance.now();
        if (now - lastScratchAt < 68) return;
        lastScratchAt = now;
        const amp = clamp(0.03 + speed * 0.045, 0.025, 0.09);
        burst({ dur: 0.065, f0: 2600 + Math.random() * 600, f1: 1600, q: 2.8, gain: amp });
      },
      suspend() {
        if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
      },
    };
  }

  function createFoldShow({
    PIXI,
    stageEl,
    parent,
    bleedLeftTex,
    bleedRightTex,
    bleedTopTex,
    bookAudio,
    reduced,
    isConstrained,
    getAssetTier,
    onUnfolded,
    onFoldAborted,
  }) {
    const { Container, Graphics, Sprite, Texture, ImageSource, MeshPlane } = PIXI;
    const foldAudio = createFoldAudio(bookAudio);

    // State machine: open | intro_closed | folding_scenery | folding_cover | painting | closed_idle | unfolding_cover | unfolding_scenery
    let phase = 'open';
    let sceneryOpening = 1;
    let foldShut = 0; // 0 = flat open spread cutouts, 0.5 = closed thin side-view, 1.0 = closed book tipped upright
    let inkT = 0;
    let closeThudPlayed = false;
    let dipCuePlayed = false;
    let colophonSparksSpawned = false;
    let settleBounceT = 0;
    let restingTime = 0;

    // Lazy-loading & timeout safety state
    let assetsLoaded = false;
    let assetsPromise = null;
    let handLoaded = false;
    let handPromise = null;
    let activeAbort = null;
    let loadGen = 0;
    let pendingFold = null; // null | { gen, startOpening }
    let meta = null;
    let imgs = null;
    let curBleedLeft = bleedLeftTex || null;
    let curBleedRight = bleedRightTex || null;
    let curBleedTop = bleedTopTex || null;

    // Scene graph root mounted on app.stage (above scene, below story)
    const root = new Container();
    root.visible = false;
    parent.addChild(root);

    // Full-viewport backdrop matching base.webp's deep twilight sky/desk
    const backdrop = new Graphics();
    root.addChild(backdrop);

    // World container in 1672x941 coordinates
    const world = new Container();
    world.pivot.set(W / 2, H / 2);
    root.addChild(world);

    // Sub-layers inside world (strict z-order: unmoving sky -> book-free desk/inkwell -> shadow -> opaque book -> ink FX -> hand)
    const skyLayer = new Container();
    const deskBgLayer = new Container();
    const openFoldLayer = new Container();
    const closedBookGroup = new Container();
    const inkFxLayer = new Container();
    const handLayer = new Container();
    world.addChild(skyLayer, deskBgLayer, openFoldLayer, closedBookGroup, inkFxLayer, handLayer);

    // Layer elements built once assets load
    let bleedTopSp = null;
    let bleedLSp = null;
    let bleedRSp = null;
    let openSkySp = null;
    let closedDeskBgSp = null;
    let closedBookShadow = null;
    let shadowPad = 42;

    let openBookLeftSp = null;
    let openBookRightMesh = null;
    let openBookRightFrontTex = null;
    let openBookRightBackTex = null;

    let closedBookMesh = null;
    let inkMesh = null;

    // Live 2x high-DPI calligraphy canvas overlaid on plaqueRect
    let inkCanvas = null;
    let inkCtx = null;
    let inkSource = null;
    let refLine1Canvas = null;
    let refLine2Canvas = null;
    let line1Info = null;
    let line2Info = null;
    let lastInkDrawT = -1;
    let lastColophonAlpha = -1;

    // Inkwell ripple + ambient dust motes + living golden ink sparks/birds
    const inkwellRipple = new Graphics();
    const sparksG = new Graphics();
    const motesG = new Graphics();
    const bookmarkGlowG = new Graphics();
    inkFxLayer.addChild(bookmarkGlowG, inkwellRipple, motesG, sparksG);

    const sparks = [];
    const motes = [];
    for (let i = 0; i < (isConstrained ? 10 : 18); i++) {
      motes.push({
        x: 60 + Math.random() * 760,
        y: 30 + Math.random() * 680,
        r: 1.2 + Math.random() * 2.1,
        vx: 7 + Math.random() * 10,
        vy: 3 + Math.random() * 6,
        ph: Math.random() * PI * 2,
      });
    }

    // Artist's hand + goose-feather quill + dynamic lift-responsive cast shadow
    let handShadowSp = null;
    let handSp = null;
    let prevHandX = 1520;
    let prevHandY = 760;
    const handScaleBase = 0.86;

    // Accessible HTML storybook controls shown quietly in closed_idle (NO pill buttons!)
    const controlsEl = document.createElement('div');
    controlsEl.id = 'fold-closed-controls';
    controlsEl.className = 'studio-fold-controls';
    controlsEl.hidden = true;
    controlsEl.innerHTML =
      '<button type="button" id="fold-open-btn" class="studio-fold-open-btn">Open the book</button>' +
      '<span class="studio-fold-sep" aria-hidden="true">·</span>' +
      '<button type="button" id="fold-replay-btn" class="studio-fold-replay-btn">Dip quill again</button>';
    stageEl.appendChild(controlsEl);

    const openBtnEl = controlsEl.querySelector('#fold-open-btn');
    const replayBtnEl = controlsEl.querySelector('#fold-replay-btn');
    openBtnEl.addEventListener('click', e => {
      e.stopPropagation();
      startUnfold();
    });
    replayBtnEl.addEventListener('click', e => {
      e.stopPropagation();
      replayInk();
    });

    function makeFeatheredEdgeTex(im, targetW, targetH, fxRatio, fyRatio) {
      const bw = im.naturalWidth || targetW;
      const bh = im.naturalHeight || targetH;
      const can = document.createElement('canvas');
      can.width = bw;
      can.height = bh;
      const c = can.getContext('2d');
      c.drawImage(im, 0, 0);

      const fx = Math.round(bw * fxRatio);
      const fy = Math.round(bh * fyRatio);
      c.save();
      c.globalCompositeOperation = 'destination-out';

      if (fx > 0) {
        const gL = c.createLinearGradient(0, 0, fx, 0);
        gL.addColorStop(0, 'rgba(0,0,0,1)');
        gL.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = gL;
        c.fillRect(0, 0, fx, bh);

        const gR = c.createLinearGradient(bw - fx, 0, bw, 0);
        gR.addColorStop(0, 'rgba(0,0,0,0)');
        gR.addColorStop(1, 'rgba(0,0,0,1)');
        c.fillStyle = gR;
        c.fillRect(bw - fx, 0, fx, bh);
      }
      if (fy > 0) {
        const gT = c.createLinearGradient(0, 0, 0, fy);
        gT.addColorStop(0, 'rgba(0,0,0,1)');
        gT.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = gT;
        c.fillRect(0, 0, bw, fy);

        const gB = c.createLinearGradient(0, bh - fy, 0, bh);
        gB.addColorStop(0, 'rgba(0,0,0,0)');
        gB.addColorStop(1, 'rgba(0,0,0,1)');
        c.fillStyle = gB;
        c.fillRect(0, bh - fy, bw, fy);
      }

      c.restore();
      return new Texture({ source: new ImageSource({ resource: can, resolution: bw / targetW }) });
    }

    function makeFeatheredOpenSkyTex(im) {
      // Match book.js makeFeatheredBaseTex() so bleedL/bleedR/bleedTop join seamlessly with 0% brightness jump!
      const bw = im.naturalWidth || W;
      const bh = im.naturalHeight || H;
      const can = document.createElement('canvas');
      can.width = bw;
      can.height = bh;
      const c = can.getContext('2d');
      c.drawImage(im, 0, 0);

      const fw = Math.max(8, Math.round(30 * (bw / W)));
      const botF = Math.max(8, Math.round(18 * (bh / H)));
      c.save();
      c.globalCompositeOperation = 'destination-out';
      const gL = c.createLinearGradient(0, 0, fw, 0);
      gL.addColorStop(0, 'rgba(0,0,0,1)');
      gL.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gL;
      c.fillRect(0, 0, fw, bh);

      const gR = c.createLinearGradient(bw - fw, 0, bw, 0);
      gR.addColorStop(0, 'rgba(0,0,0,0)');
      gR.addColorStop(1, 'rgba(0,0,0,1)');
      c.fillStyle = gR;
      c.fillRect(bw - fw, 0, fw, bh);

      const gB = c.createLinearGradient(0, bh - botF, 0, bh);
      gB.addColorStop(0, 'rgba(0,0,0,0)');
      gB.addColorStop(1, 'rgba(0,0,0,1)');
      c.fillStyle = gB;
      c.fillRect(0, bh - botF, bw, botF);
      c.restore();

      return new Texture({ source: new ImageSource({ resource: can, resolution: bw / W }) });
    }

    function prepareCalligraphyCanvases() {
      const [px0, py0, px1, py1] = meta.plaqueRect;
      const pw = px1 - px0;
      const ph = py1 - py0;
      const dpr = 2;

      inkCanvas = document.createElement('canvas');
      inkCanvas.width = Math.round(pw * dpr);
      inkCanvas.height = Math.round(ph * dpr);
      inkCtx = inkCanvas.getContext('2d');

      function makeLineRef(text, baseFontPx, baselineY) {
        const can = document.createElement('canvas');
        can.width = inkCanvas.width;
        can.height = inkCanvas.height;
        const c = can.getContext('2d');
        c.scale(dpr, dpr);
        let fSize = baseFontPx;
        c.font = `italic 600 ${fSize}px Book, Georgia, serif`;
        const maxW = pw * 0.86;
        let tw = c.measureText(text).width;
        if (tw > maxW) {
          fSize = Math.floor(fSize * (maxW / tw));
          c.font = `italic 600 ${fSize}px Book, Georgia, serif`;
          tw = c.measureText(text).width;
        }
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        c.fillStyle = '#1b1410';
        c.shadowColor = 'rgba(34, 22, 14, 0.18)';
        c.shadowBlur = 1.2;
        c.fillText(text, pw / 2, baselineY);
        c.shadowBlur = 0;

        const idata = c.getImageData(0, 0, can.width, can.height).data;
        let minX = can.width, maxX = 0, minY = can.height, maxY = 0;
        for (let y = 0; y < can.height; y++) {
          for (let x = 0; x < can.width; x++) {
            if (idata[(y * can.width + x) * 4 + 3] > 28) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        return {
          canvas: can,
          text,
          fontSize: fSize,
          x0: minX / dpr,
          x1: maxX / dpr,
          y0: minY / dpr,
          y1: maxY / dpr,
          baselineY,
        };
      }

      line1Info = makeLineRef('Inner worlds,', 41, ph * 0.34);
      line2Info = makeLineRef('brought to life.', 39, ph * 0.48);
      refLine1Canvas = line1Info.canvas;
      refLine2Canvas = line2Info.canvas;

      inkSource = new ImageSource({ resource: inkCanvas, resolution: dpr });
      inkMesh = new MeshPlane({
        texture: new Texture({ source: inkSource }),
        verticesX: 8,
        verticesY: 8,
      });
      closedBookGroup.addChild(inkMesh);
    }

    function makeSilhouetteShadowTex(cutoutImg, targetW, targetH) {
      const pad = shadowPad;
      const cw = Math.round(targetW + pad * 2);
      const ch = Math.round(targetH + pad * 2);
      // Build soft silhouette strictly from closed-book cutout alpha (ZERO dark rectangular box!)
      const maskCan = document.createElement('canvas');
      maskCan.width = cw;
      maskCan.height = ch;
      const mc = maskCan.getContext('2d');
      mc.drawImage(cutoutImg, pad, pad, targetW, targetH);
      mc.globalCompositeOperation = 'source-in';
      mc.fillStyle = 'rgba(4, 14, 22, 0.56)';
      mc.fillRect(0, 0, cw, ch);

      const outCan = document.createElement('canvas');
      outCan.width = cw;
      outCan.height = ch;
      const oc = outCan.getContext('2d');
      oc.save();
      if (typeof oc.filter === 'string') {
        oc.filter = 'blur(16px)';
        oc.drawImage(maskCan, 0, 0);
      } else {
        // Fallback soft multi-offset stamp when Canvas filter is unavailable
        oc.globalAlpha = 0.22;
        for (let oy = -8; oy <= 8; oy += 4) {
          for (let ox = -8; ox <= 8; ox += 4) {
            oc.drawImage(maskCan, ox, oy);
          }
        }
      }
      oc.restore();
      return new Texture({ source: new ImageSource({ resource: outCan }) });
    }

    function syncSkyBleeds() {
      if (curBleedLeft) {
        if (!bleedLSp) {
          bleedLSp = new Sprite(curBleedLeft);
          bleedLSp.position.set(-1400, 0);
          bleedLSp.width = 1432;
          bleedLSp.height = H;
          const idx = openSkySp ? skyLayer.getChildIndex(openSkySp) : 0;
          skyLayer.addChildAt(bleedLSp, idx);
        } else {
          bleedLSp.texture = curBleedLeft;
        }
      }
      if (curBleedRight) {
        if (!bleedRSp) {
          bleedRSp = new Sprite(curBleedRight);
          bleedRSp.position.set(W - 32, 0);
          bleedRSp.width = 1432;
          bleedRSp.height = H;
          const idx = openSkySp ? skyLayer.getChildIndex(openSkySp) : 0;
          skyLayer.addChildAt(bleedRSp, idx);
        } else {
          bleedRSp.texture = curBleedRight;
        }
      }
      if (curBleedTop) {
        if (!bleedTopSp) {
          bleedTopSp = new Sprite(curBleedTop);
          bleedTopSp.position.set(-1400, -720);
          bleedTopSp.width = W + 2800;
          bleedTopSp.height = 900;
          skyLayer.addChild(bleedTopSp);
        } else {
          bleedTopSp.texture = curBleedTop;
        }
      }
    }

    function setBleedTextures(leftTex, rightTex, topTex) {
      if (leftTex) curBleedLeft = leftTex;
      if (rightTex) curBleedRight = rightTex;
      if (topTex) curBleedTop = topTex;
      if (openSkySp) syncSkyBleeds();
    }

    function attachHandSprites() {
      if (handSp || !imgs || !imgs.hand || !meta) return;
      const handRes = imgs.hand.naturalWidth / meta.nib.w;
      const handTex = new Texture({ source: new ImageSource({ resource: imgs.hand, resolution: handRes }) });
      const ax = meta.nib.x / meta.nib.w;
      const ay = meta.nib.y / meta.nib.h;

      handShadowSp = new Sprite(handTex);
      handShadowSp.anchor.set(ax, ay);
      handShadowSp.tint = 0x061018;
      handShadowSp.alpha = 0;

      handSp = new Sprite(handTex);
      handSp.anchor.set(ax, ay);
      handSp.alpha = 0;

      handLayer.addChild(handShadowSp, handSp);
    }

    function buildFoldScene() {
      if (openSkySp || !imgs || !meta) return;

      // 1. Unmoving sky layer (100% pixel-identical to spread's sky + ultra-wide & top bleed strips)
      openSkySp = new Sprite(makeFeatheredOpenSkyTex(imgs.openSky));
      openSkySp.position.set(0, 0);
      skyLayer.addChild(openSkySp);
      syncSkyBleeds();

      // 2. Book-free desk light + glass inkwell background (strictly ZERO book pixels!)
      closedDeskBgSp = new Sprite(makeFeatheredEdgeTex(imgs.closedDeskBg, W, H, 0.055, 0.075));
      closedDeskBgSp.position.set(0, 0);
      closedDeskBgSp.alpha = 0;

      const [cx0, cy0, cx1, cy1] = meta.closedCutoutRect;
      closedBookShadow = new MeshPlane({
        texture: makeSilhouetteShadowTex(imgs.closedCutout, cx1 - cx0, cy1 - cy0),
        verticesX: 10,
        verticesY: 10,
      });
      closedBookShadow.visible = false;
      closedBookShadow.alpha = 0;

      deskBgLayer.addChild(closedDeskBgSp, closedBookShadow);

      // 3. Phase 1: Cutout Open Book halves (ZERO sky pixels, 100% opaque!)
      const openW = 836;
      const openH = meta.openBookH;
      const leftTex = new Texture({
        source: new ImageSource({ resource: imgs.openLeft, resolution: imgs.openLeft.naturalWidth / openW }),
      });
      openBookRightFrontTex = new Texture({
        source: new ImageSource({ resource: imgs.openRight, resolution: imgs.openRight.naturalWidth / openW }),
      });
      openBookRightBackTex = new Texture({
        source: new ImageSource({ resource: imgs.openRightBack, resolution: imgs.openRightBack.naturalWidth / openW }),
      });

      openBookLeftSp = new Sprite(leftTex);
      openBookLeftSp.position.set(0, meta.openBookTopY);

      openBookRightMesh = new MeshPlane({
        texture: openBookRightFrontTex,
        verticesX: 10,
        verticesY: 4,
      });

      openFoldLayer.addChild(openBookLeftSp, openBookRightMesh);

      // 4. Phase 2: Single opaque closed-book cutout MeshPlane hinged at bottom edge closedHingeY!
      const cw = cx1 - cx0;
      const closedCutTex = new Texture({
        source: new ImageSource({
          resource: imgs.closedCutout,
          resolution: imgs.closedCutout.naturalWidth / cw,
        }),
      });
      closedBookMesh = new MeshPlane({
        texture: closedCutTex,
        verticesX: 10,
        verticesY: 10,
      });
      closedBookGroup.addChild(closedBookMesh);

      prepareCalligraphyCanvases();

      // 5. Artist's right hand + goose-feather quill anchored at exact steel nib tip (attached lazily when hand loads)
      if (imgs.hand) {
        attachHandSprites();
      }

      // Paint the Chubby Boys Studios logo onto the closed cover immediately so it is already visible as the book closes!
      renderInkCanvas(0);
    }

    // Pose Phase 1: Opaque right half turning 0 -> 180 deg around center spine onto opaque left half
    function poseOpenBookFold(p1) {
      if (!openBookLeftSp || !openBookRightMesh || !meta) return;
      const [cx0, , cx1] = meta.closedCutoutRect;
      const closedW = cx1 - cx0;
      const openH = meta.openBookH;
      const openTopY = meta.openBookTopY;
      const targetScaleX = closedW / 836;

      const curScaleX = mix(1.0, targetScaleX, p1);
      const leftX = mix(0, cx0, p1);
      // Align open book bottom leather rim (~926) cleanly onto closedHingeY (~863) by p1=1
      const liftY = mix(0, meta.closedHingeY - 924, p1);
      const topY = openTopY + liftY;
      const spineX = leftX + 836 * curScaleX;

      openBookLeftSp.position.set(leftX, topY);
      openBookLeftSp.scale.set(curScaleX, 1);

      const theta = p1 * PI; // 0 -> PI (180 deg full turn onto left half)
      const wantBack = theta > PI * 0.5;
      const targetTex = wantBack ? openBookRightBackTex : openBookRightFrontTex;
      if (openBookRightMesh.texture !== targetTex) {
        openBookRightMesh.texture = targetTex;
      }

      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const cols = 10;
      const rows = 4;
      const buf = openBookRightMesh.geometry.getBuffer('aPosition');
      const pts = buf.data;
      const pivotY = topY + openH * 0.85;

      for (let j = 0, k = 0; j < rows; j++) {
        const v = j / (rows - 1);
        const origY = topY + v * openH;
        for (let i = 0; i < cols; i++) {
          const u = i / (cols - 1); // 0 = spine, 1 = outer right edge
          const d = u * 836 * curScaleX;
          const q = 1900 / (1900 + d * s * 0.72);
          const archLift = -s * Math.sin(u * PI * 0.82) * 44;
          pts[k++] = spineX + d * c * q;
          pts[k++] = pivotY + (origY - pivotY) * q + archLift;
        }
      }
      buf.update();
    }

    // Pose Phase 2: Bottom-hinged 3D perspective tip-up of ANY world-rect MeshPlane around meta.closedHingeY
    function poseBottomHingeRect(mesh, cols, rows, rectX0, rectY0, rectW, rectH, phi) {
      if (!mesh || !meta) return;
      const [cx0, , cx1] = meta.closedCutoutRect;
      const midX = (cx0 + cx1) * 0.5;
      const hingeY = meta.closedHingeY;
      const cosPhi = Math.cos(phi);
      const sinPhi = Math.sin(phi);
      const buf = mesh.geometry.getBuffer('aPosition');
      const pts = buf.data;

      for (let j = 0, k = 0; j < rows; j++) {
        const v = j / (rows - 1);
        const origY = rectY0 + v * rectH;
        const dy = hingeY - origY; // positive upward above bottom lip
        const z = Math.max(0, dy) * sinPhi;
        const q = 1480 / (1480 + z * 1.12);
        const vy = hingeY - dy * cosPhi * q;
        for (let i = 0; i < cols; i++) {
          const u = i / (cols - 1);
          const origX = rectX0 + u * rectW;
          pts[k++] = midX + (origX - midX) * q;
          pts[k++] = vy;
        }
      }
      buf.update();
    }

    function poseClosedBookTip(phi) {
      if (!meta) return;
      const [cx0, cy0, cx1, cy1] = meta.closedCutoutRect;
      const hingeY = meta.closedHingeY;
      if (closedBookShadow) {
        poseBottomHingeRect(
          closedBookShadow,
          10,
          10,
          cx0 - shadowPad + 10,
          cy0 - shadowPad + 14,
          (cx1 - cx0) + shadowPad * 2,
          (cy1 - cy0) + shadowPad * 2,
          phi
        );
      }
      poseBottomHingeRect(closedBookMesh, 10, 10, cx0, cy0, cx1 - cx0, cy1 - cy0, phi);
      const [px0, py0, px1, py1] = meta.plaqueRect;
      poseBottomHingeRect(inkMesh, 8, 8, px0, py0, px1 - px0, py1 - py0, phi);
    }

    function ensureHandAsset(timeoutMs = LOAD_TIMEOUT_MS) {
      if (handLoaded) return Promise.resolve(true);
      if (handPromise) return handPromise;
      const suffix = getAssetTier() === 'full' ? '' : '-half';
      const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const signal = ac ? ac.signal : null;
      let timerId = null;
      const foldBase = SHARED_BASE + 'studio-fold/';
      const loadP = loadImgWithSignal(`${foldBase}painter-hand-quill${suffix}.webp`, signal);
      const timeoutP = new Promise((_, reject) => {
        timerId = setTimeout(() => {
          if (ac) { try { ac.abort(); } catch {} }
          reject(new Error('Fold hand asset timed out after ' + timeoutMs + 'ms'));
        }, timeoutMs);
      });
      handPromise = Promise.race([loadP, timeoutP])
        .then(hand => {
          if (timerId) clearTimeout(timerId);
          if (!imgs) imgs = {};
          imgs.hand = hand;
          handLoaded = true;
          if (assetsLoaded) attachHandSprites();
          return true;
        })
        .catch(err => {
          if (timerId) clearTimeout(timerId);
          handPromise = null;
          console.warn('Fold hand asset unavailable:', err && err.message ? err.message : err);
          return false;
        });
      return handPromise;
    }

    // Strict lazy-loading with hard timeout and clean retry on failure; omits painter-hand-quill when includeHand=false
    function preload(timeoutMs = LOAD_TIMEOUT_MS, opts = {}) {
      const includeHand = !opts || opts.includeHand !== false;
      if (assetsLoaded) {
        return includeHand ? ensureHandAsset(timeoutMs).then(() => true) : Promise.resolve(true);
      }
      if (assetsPromise) {
        return includeHand
          ? assetsPromise.then(ok => (ok ? ensureHandAsset(timeoutMs).then(() => true) : false))
          : assetsPromise;
      }

      const suffix = getAssetTier() === 'full' ? '' : '-half';
      const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
      activeAbort = ac;
      const signal = ac ? ac.signal : null;
      let timerId = null;

      const foldBase = SHARED_BASE + 'studio-fold/';
      const loadCore = Promise.all([
        fetchJsonWithSignal(foldBase + 'fold-meta.json', signal),
        loadImgWithSignal(`${foldBase}open-sky${suffix}.webp`, signal),
        loadImgWithSignal(`${foldBase}open-book-left${suffix}.webp`, signal),
        loadImgWithSignal(`${foldBase}open-book-right${suffix}.webp`, signal),
        loadImgWithSignal(`${foldBase}open-book-right-back${suffix}.webp`, signal),
        loadImgWithSignal(`${foldBase}closed-book-cutout${suffix}.webp`, signal),
        loadImgWithSignal(`${foldBase}closed-desk-bg${suffix}.webp`, signal),
        loadImgWithSignal(`${foldBase}chubby-boys-logo${suffix}.webp`, signal),
        document.fonts ? document.fonts.load('italic 600 42px Book').catch(() => {}) : Promise.resolve(),
      ]);

      const timeoutP = new Promise((_, reject) => {
        timerId = setTimeout(() => {
          if (ac) {
            try { ac.abort(); } catch {}
          }
          reject(new Error('Fold assets timed out after ' + timeoutMs + 'ms'));
        }, timeoutMs);
      });

      assetsPromise = Promise.race([loadCore, timeoutP])
        .then(([m, openSky, openLeft, openRight, openRightBack, closedCutout, closedDeskBg, logo]) => {
          if (timerId) clearTimeout(timerId);
          activeAbort = null;
          meta = m;
          const prevHand = imgs && imgs.hand ? imgs.hand : null;
          imgs = { openSky, openLeft, openRight, openRightBack, closedCutout, closedDeskBg, hand: prevHand, logo };
          assetsLoaded = true;
          buildFoldScene();
          return true;
        })
        .catch(err => {
          if (timerId) clearTimeout(timerId);
          activeAbort = null;
          assetsPromise = null; // Allow clean retry on the very next click!
          console.warn('Fold assets unavailable:', err && err.message ? err.message : err);
          return false;
        });

      if (includeHand) {
        const handP = ensureHandAsset(timeoutMs);
        return assetsPromise.then(ok => (ok ? handP.then(() => true) : false));
      }
      return assetsPromise;
    }

    function clearInkSurface() {
      lastInkDrawT = -1;
      lastColophonAlpha = -1;
      if (inkCtx && inkCanvas) {
        inkCtx.setTransform(1, 0, 0, 1, 0, 0);
        inkCtx.clearRect(0, 0, inkCanvas.width, inkCanvas.height);
        if (inkSource) inkSource.update();
      }
    }

    function resetToOpenClean() {
      phase = 'open';
      pendingFold = null;
      sceneryOpening = 1;
      foldShut = 0;
      inkT = 0;
      closeThudPlayed = false;
      dipCuePlayed = false;
      colophonSparksSpawned = false;
      settleBounceT = 0;
      restingTime = 0;
      sparks.length = 0;
      clearInkSurface();
      root.visible = false;
      controlsEl.hidden = true;
      controlsEl.style.opacity = '0';
    }

    function beginFoldNow(startOpening) {
      closeThudPlayed = false;
      dipCuePlayed = false;
      colophonSparksSpawned = false;
      settleBounceT = 0;
      restingTime = 0;
      inkT = 0;
      sparks.length = 0;
      clearInkSurface();

      if (bookAudio) bookAudio.playPaperRustle(0.9);
      if (reduced) {
        sceneryOpening = 0;
        foldShut = 1;
        inkT = 1;
        phase = 'closed_idle';
        renderInkCanvas(1);
        poseClosedBookTip(0);
      } else {
        renderInkCanvas(0);
        sceneryOpening = clamp(startOpening, 0, 1);
        if (sceneryOpening <= 0.005) {
          sceneryOpening = 0;
          foldShut = 0;
          phase = 'folding_cover';
        } else {
          phase = 'folding_scenery';
        }
      }
    }

    // Start directly in the closed collector's-book pose for the first-visit opening intro (no controls, no quill)
    function startClosed() {
      if (!assetsLoaded) return false;
      buildFoldScene();
      pendingFold = null;
      phase = 'intro_closed';
      sceneryOpening = 0;
      foldShut = 1;
      inkT = 1;
      settleBounceT = 1;
      restingTime = 0;
      closeThudPlayed = true;
      dipCuePlayed = true;
      colophonSparksSpawned = true;
      sparks.length = 0;
      renderInkCanvas(1);
      poseClosedBookTip(0);
      controlsEl.hidden = true;
      controlsEl.style.opacity = '0';
      root.visible = true;
      return true;
    }

    // Start fold ONLY once assets are ready; on failure or 4s timeout, leave book open & usable and retry next click!
    function startFold(startOpening = 1) {
      if (phase !== 'open' && phase !== 'unfolding_scenery' && phase !== 'unfolding_cover') return;
      const clampedStart = clamp(Number.isFinite(startOpening) ? startOpening : 1, 0, 1);

      if (assetsLoaded) {
        if (!handLoaded) ensureHandAsset(LOAD_TIMEOUT_MS);
        pendingFold = null;
        beginFoldNow(clampedStart);
        return;
      }

      const myGen = ++loadGen;
      pendingFold = { gen: myGen, startOpening: clampedStart };
      preload(LOAD_TIMEOUT_MS, { includeHand: true }).then(ok => {
        if (!pendingFold || pendingFold.gen !== myGen) return;
        const fromOpening = pendingFold.startOpening;
        pendingFold = null;
        if (ok && assetsLoaded) {
          beginFoldNow(fromOpening);
        } else {
          // Clean recovery: leave open book completely usable and spring back if pulled!
          phase = 'open';
          sceneryOpening = 1;
          foldShut = 0;
          root.visible = false;
          controlsEl.hidden = true;
          if (onFoldAborted) onFoldAborted();
        }
      });
    }

    function startUnfold(opts = {}) {
      // Cancel any in-flight pending load
      if (pendingFold) {
        loadGen++;
        pendingFold = null;
        if (onFoldAborted) onFoldAborted();
      }
      if (phase === 'open' || phase === 'unfolding_cover' || phase === 'unfolding_scenery') return;
      controlsEl.hidden = true;
      controlsEl.style.opacity = '0';
      if (!opts || !opts.silent) foldAudio.playBookOpenSwell();

      if (reduced) {
        resetToOpenClean();
        if (onUnfolded) onUnfolded();
        return;
      }
      if (phase === 'folding_scenery') {
        phase = 'unfolding_scenery';
        return;
      }
      phase = 'unfolding_cover';
    }

    function skipToOpen() {
      if (pendingFold) {
        loadGen++;
        pendingFold = null;
      }
      resetToOpenClean();
      if (onUnfolded) onUnfolded();
    }

    function cancelOrUnfold() {
      if (pendingFold) {
        loadGen++;
        pendingFold = null;
        if (activeAbort) {
          try { activeAbort.abort(); } catch {}
          activeAbort = null;
          assetsPromise = null;
        }
        if (onFoldAborted) onFoldAborted();
      }
      if (phase !== 'open') {
        startUnfold();
      }
    }

    function replayInk() {
      if (!assetsLoaded) return;
      dipCuePlayed = false;
      colophonSparksSpawned = false;
      inkT = 0;
      sparks.length = 0;
      clearInkSurface();
      controlsEl.hidden = true;
      controlsEl.style.opacity = '0';
      phase = reduced ? 'closed_idle' : 'painting';
      renderInkCanvas(reduced ? 1 : 0);
    }

    // Draw variable-width calligraphic Bezier flourish on inkCtx (plaque 1x coords)
    function drawFlourishSegment(c, pts, progress, color, maxW) {
      if (progress <= 0) return;
      const steps = Math.max(4, Math.round(48 * progress));
      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      let prev = evalCubic(pts[0], pts[1], pts[2], pts[3], 0);
      for (let i = 1; i <= steps; i++) {
        const u = (i / steps) * progress;
        const cur = evalCubic(pts[0], pts[1], pts[2], pts[3], u);
        const w = 0.75 + Math.sin(u * PI) * maxW;
        c.strokeStyle = color;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(prev[0], prev[1]);
        c.lineTo(cur[0], cur[1]);
        c.stroke();
        prev = cur;
      }
      c.restore();
    }

    function getFlourishPaths() {
      const [px0, py0, px1, py1] = meta.plaqueRect;
      const pw = px1 - px0;
      const ph = py1 - py0;
      return {
        pw,
        ph,
        topA: [[pw * 0.20, ph * 0.16], [pw * 0.34, ph * 0.08], [pw * 0.44, ph * 0.20], [pw * 0.50, ph * 0.13]],
        topB: [[pw * 0.50, ph * 0.13], [pw * 0.56, ph * 0.20], [pw * 0.66, ph * 0.08], [pw * 0.80, ph * 0.16]],
        bot: [[pw * 0.22, ph * 0.56], [pw * 0.39, ph * 0.61], [pw * 0.62, ph * 0.53], [pw * 0.78, ph * 0.58]],
      };
    }

    function spawnLivingSparks() {
      if (colophonSparksSpawned || !meta) return;
      colophonSparksSpawned = true;
      sparks.length = 0;
      const [px0, py0, px1, py1] = meta.plaqueRect;
      const pw = px1 - px0;
      const ph = py1 - py0;
      for (let i = 0; i < 16; i++) {
        sparks.push({
          kind: i < 2 ? 'bird' : 'mote',
          x: px0 + pw * (0.26 + Math.random() * 0.52),
          y: py0 + ph * (0.58 + Math.random() * 0.14),
          vx: (Math.random() - 0.5) * 32 + (i < 2 ? (i === 0 ? -24 : 26) : 0),
          vy: -28 - Math.random() * 38,
          age: 0,
          life: i < 2 ? 2.4 : (1.1 + Math.random() * 0.9),
          r: 1.8 + Math.random() * 2.4,
          ph: Math.random() * PI * 2,
        });
      }
    }

    function renderInkCanvas(tNorm) {
      if (!inkCtx || !meta) return;
      const t = clamp(tNorm);
      const colophonAlpha = clamp((t - 0.85) / 0.10);
      if (lastInkDrawT >= 0 && Math.abs(t - lastInkDrawT) < 0.0008 && Math.abs(colophonAlpha - lastColophonAlpha) < 0.005) return;
      lastInkDrawT = t;
      lastColophonAlpha = colophonAlpha;

      const dpr = 2;
      const { pw, ph, topA, topB, bot } = getFlourishPaths();
      const c = inkCtx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, inkCanvas.width, inkCanvas.height);
      c.scale(dpr, dpr);

      // Official Chubby Boys Studios emblem printed permanently on the closed bookplate (visible immediately as cover closes!)
      if (imgs && imgs.logo && imgs.logo.naturalWidth > 0) {
        const logoW = pw * 0.80;
        const logoH = logoW * (imgs.logo.naturalHeight / imgs.logo.naturalWidth);
        const lx = (pw - logoW) * 0.5;
        const ly = ph * 0.65;
        c.save();
        c.globalAlpha = 0.96;
        c.shadowColor = 'rgba(42, 26, 14, 0.16)';
        c.shadowBlur = 2;
        c.shadowOffsetY = 1;
        c.imageSmoothingEnabled = true;
        c.imageSmoothingQuality = 'high';
        c.drawImage(imgs.logo, lx, ly, logoW, logoH);
        c.restore();
      }

      const topProg = clamp((t - 0.17) / 0.13);
      if (topProg > 0) {
        drawFlourishSegment(c, topA, clamp(topProg * 2), '#4e331c', 2.4);
        if (topProg > 0.5) {
          drawFlourishSegment(c, topB, clamp((topProg - 0.5) * 2), '#4e331c', 2.4);
        }
        if (topProg > 0.48) {
          const da = clamp((topProg - 0.48) / 0.18);
          c.save();
          c.globalAlpha = da * 0.85;
          c.fillStyle = '#a8742b';
          const cx = pw * 0.5, cy = ph * 0.095;
          c.beginPath();
          c.moveTo(cx, cy - 4.5);
          c.lineTo(cx + 4, cy);
          c.lineTo(cx, cy + 4.5);
          c.lineTo(cx - 4, cy);
          c.closePath();
          c.fill();
          c.restore();
        }
      }

      const l1Prog = clamp((t - 0.32) / 0.24);
      if (l1Prog > 0 && refLine1Canvas) {
        const edgeX = mix(line1Info.x0 - 4, line1Info.x1 + 10, l1Prog);
        c.save();
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(edgeX + 5, 0);
        c.lineTo(edgeX - 7, ph);
        c.lineTo(0, ph);
        c.closePath();
        c.clip();
        c.drawImage(refLine1Canvas, 0, 0, pw, ph);
        c.restore();

        if (l1Prog < 0.99) {
          const sheenAlpha = 0.28 * (1 - Math.abs(l1Prog - 0.5) * 0.4);
          c.save();
          c.fillStyle = `rgba(255, 240, 206, ${sheenAlpha.toFixed(3)})`;
          c.beginPath();
          c.arc(edgeX - 4, line1Info.baselineY - 9, 4.5, 0, PI * 2);
          c.fill();
          c.restore();
        }
      }

      const l2Prog = clamp((t - 0.60) / 0.23);
      if (l2Prog > 0 && refLine2Canvas) {
        const edgeX = mix(line2Info.x0 - 4, line2Info.x1 + 10, l2Prog);
        c.save();
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(edgeX + 5, 0);
        c.lineTo(edgeX - 7, ph);
        c.lineTo(0, ph);
        c.closePath();
        c.clip();
        c.drawImage(refLine2Canvas, 0, 0, pw, ph);
        c.restore();

        if (l2Prog < 0.99) {
          c.save();
          c.fillStyle = 'rgba(255, 240, 206, 0.28)';
          c.beginPath();
          c.arc(edgeX - 4, line2Info.baselineY - 9, 4.5, 0, PI * 2);
          c.fill();
          c.restore();
        }
      }

      const botProg = clamp((t - 0.84) / 0.09);
      if (botProg > 0) {
        drawFlourishSegment(c, bot, botProg, '#8a321e', 2.8);
      }

      inkSource.update();
    }

    function evaluateHandPose(tNorm) {
      const [px0, py0] = meta.plaqueRect;
      const [ix, iy] = meta.inkwellDip;
      const { topA, topB, bot } = getFlourishPaths();

      const enterPos = [1740, 880];
      const exitPos = [1760, 920];
      const topStart = [px0 + topA[0][0], py0 + topA[0][1]];
      const l1Start = [px0 + line1Info.x0, py0 + line1Info.baselineY - 8];
      const l1End = [px0 + line1Info.x1, py0 + line1Info.baselineY - 8];
      const l2Start = [px0 + line2Info.x0, py0 + line2Info.baselineY - 8];
      const l2End = [px0 + line2Info.x1, py0 + line2Info.baselineY - 8];
      const botStart = [px0 + bot[0][0], py0 + bot[0][1]];
      const botEnd = [px0 + bot[3][0], py0 + bot[3][1]];

      if (tNorm < 0.09) {
        const u = easeInOutCubic(tNorm / 0.09);
        return { x: mix(enterPos[0], ix, u), y: mix(enterPos[1], iy - 16, u), lift: mix(1.0, 0.45, u), alpha: ease(tNorm / 0.045), writing: false };
      }
      if (tNorm < 0.14) {
        const u = (tNorm - 0.09) / 0.05;
        const dipCurve = Math.sin(u * PI);
        return { x: ix, y: iy - 16 + dipCurve * 19, lift: 0.45 - dipCurve * 0.45, alpha: 1, writing: false };
      }
      if (tNorm < 0.17) {
        const u = easeInOutCubic((tNorm - 0.14) / 0.03);
        return { x: mix(ix, topStart[0], u), y: mix(iy - 16, topStart[1], u) - Math.sin(u * PI) * 46, lift: 0.1 + Math.sin(u * PI) * 0.72, alpha: 1, writing: false };
      }
      if (tNorm < 0.30) {
        const u = (tNorm - 0.17) / 0.13;
        const pt = u < 0.5
          ? evalCubic(topA[0], topA[1], topA[2], topA[3], u * 2)
          : evalCubic(topB[0], topB[1], topB[2], topB[3], (u - 0.5) * 2);
        return { x: px0 + pt[0], y: py0 + pt[1], lift: 0, alpha: 1, writing: true };
      }
      if (tNorm < 0.32) {
        const u = easeInOutCubic((tNorm - 0.30) / 0.02);
        const prevPt = [px0 + topB[3][0], py0 + topB[3][1]];
        return { x: mix(prevPt[0], l1Start[0], u), y: mix(prevPt[1], l1Start[1], u) - Math.sin(u * PI) * 22, lift: Math.sin(u * PI) * 0.65, alpha: 1, writing: false };
      }
      if (tNorm < 0.56) {
        const u = (tNorm - 0.32) / 0.24;
        const nx = mix(line1Info.x0, line1Info.x1, u);
        const strokeBob = Math.sin(u * PI * 21) * 9.5 + Math.cos(u * PI * 9.5) * 4.5;
        return { x: px0 + nx, y: py0 + line1Info.baselineY - 10 + strokeBob, lift: 0, alpha: 1, writing: true };
      }
      if (tNorm < 0.60) {
        const u = easeInOutCubic((tNorm - 0.56) / 0.04);
        return { x: mix(l1End[0], l2Start[0], u), y: mix(l1End[1], l2Start[1], u) - Math.sin(u * PI) * 28, lift: Math.sin(u * PI) * 0.78, alpha: 1, writing: false };
      }
      if (tNorm < 0.83) {
        const u = (tNorm - 0.60) / 0.23;
        const nx = mix(line2Info.x0, line2Info.x1, u);
        const strokeBob = Math.sin(u * PI * 24) * 10.5 + Math.cos(u * PI * 11) * 4.5;
        return { x: px0 + nx, y: py0 + line2Info.baselineY - 10 + strokeBob, lift: 0, alpha: 1, writing: true };
      }
      if (tNorm < 0.84) {
        const u = easeInOutCubic((tNorm - 0.83) / 0.01);
        return { x: mix(l2End[0], botStart[0], u), y: mix(l2End[1], botStart[1], u) - Math.sin(u * PI) * 18, lift: Math.sin(u * PI) * 0.55, alpha: 1, writing: false };
      }
      if (tNorm < 0.93) {
        const u = easeInOutCubic((tNorm - 0.84) / 0.09);
        const pt = evalCubic(bot[0], bot[1], bot[2], bot[3], u);
        return { x: px0 + pt[0], y: py0 + pt[1], lift: 0, alpha: 1, writing: true };
      }
      const u = easeInOutCubic((tNorm - 0.93) / 0.07);
      return {
        x: mix(botEnd[0], exitPos[0], u),
        y: mix(botEnd[1], exitPos[1], u) - Math.sin(u * PI * 0.5) * 18,
        lift: mix(0.1, 1.0, u),
        alpha: 1 - ease((u - 0.45) / 0.55),
        writing: false,
      };
    }

    function updateBackdrop(viewW, viewH) {
      backdrop.clear();
      backdrop.rect(0, 0, viewW, viewH).fill(0x0d3b54);
    }

    function syncControlsOverlay(viewW, viewH, safeTop, portrait) {
      const show = phase === 'closed_idle' && assetsLoaded;
      controlsEl.hidden = !show;
      if (!show) {
        controlsEl.style.opacity = '0';
        return;
      }
      const [cx0, , cx1] = meta.closedCutoutRect;
      const bxMid = (cx0 + cx1) * 0.5;
      const byBot = meta.closedHingeY + (portrait ? 116 : 48);
      const p = world.toGlobal({ x: bxMid, y: byBot });
      const clampedY = clamp(p.y, safeTop + 60, viewH - 34);
      controlsEl.style.left = `${p.x.toFixed(1)}px`;
      controlsEl.style.top = `${clampedY.toFixed(1)}px`;
      controlsEl.classList.toggle('is-portrait', portrait);
      controlsEl.style.opacity = String(reduced ? 1 : clamp(restingTime / 0.18));
    }

    function hidesOpenScene() {
      return assetsLoaded && (
        phase === 'intro_closed' ||
        phase === 'folding_cover' ||
        phase === 'painting' ||
        phase === 'closed_idle' ||
        phase === 'unfolding_cover'
      );
    }

    function update(dt, time, viewW, viewH, safeTop, portrait, openTransform) {
      if (phase === 'open') {
        root.visible = false;
        controlsEl.hidden = true;
        return;
      }

      // Advance state machine cleanly
      if (phase === 'intro_closed') {
        settleBounceT = 1;
        restingTime += dt;
      } else if (phase === 'folding_scenery') {
        sceneryOpening = Math.max(0, sceneryOpening - dt * 1.85);
        if (sceneryOpening <= 0) {
          sceneryOpening = 0;
          buildFoldScene();
          phase = 'folding_cover';
          foldShut = 0;
        }
      } else if (phase === 'folding_cover') {
        foldShut = Math.min(1, foldShut + dt / 0.84);
        if (foldShut >= 0.94 && !closeThudPlayed) {
          closeThudPlayed = true;
          foldAudio.playBookCloseThud();
        }
        if (foldShut >= 1) {
          foldShut = 1;
          settleBounceT = 0;
          phase = reduced ? 'closed_idle' : 'painting';
          if (reduced) {
            inkT = 1;
            renderInkCanvas(1);
          }
        }
      } else if (phase === 'painting') {
        settleBounceT = Math.min(1, settleBounceT + dt * 4.5);
        inkT = Math.min(1, inkT + dt / 3.55);
        if (inkT >= 0.85 && !colophonSparksSpawned) {
          spawnLivingSparks();
        }
        if (inkT >= 1) {
          inkT = 1;
          restingTime = 0;
          phase = 'closed_idle';
        }
      } else if (phase === 'closed_idle') {
        settleBounceT = 1;
        restingTime += dt;
      } else if (phase === 'unfolding_cover') {
        foldShut = Math.max(0, foldShut - dt / 1.02);
        if (foldShut <= 0) {
          foldShut = 0;
          phase = 'unfolding_scenery';
          if (bookAudio) bookAudio.playPaperRustle(0.65);
        }
      } else if (phase === 'unfolding_scenery') {
        sceneryOpening = Math.min(1, sceneryOpening + dt / 0.72);
        if (sceneryOpening >= 1) {
          resetToOpenClean();
          if (onUnfolded) onUnfolded();
          return;
        }
      }

      const showFoldStage = hidesOpenScene();
      root.visible = showFoldStage;
      if (!showFoldStage) {
        controlsEl.hidden = true;
        return;
      }

      updateBackdrop(viewW, viewH);
      if (bleedTopSp) bleedTopSp.visible = portrait;

      // Camera transform:
      // - On desktop during Phase 1 (foldShut 0..0.50), world matches open-book transform 1:1 so the sky NEVER moves!
      // - During Phase 2 (0.50..1.00) on desktop, ease tiny extra-parallax zoom back to clean 1:1 closed-book fit.
      // - On portrait phone, smoothly pull back from the zoomed-in open spread into the clean centered closed book!
      const availH = Math.max(220, viewH - safeTop);
      const openScale = openTransform.scale;
      const openPivotX = openTransform.pivotX;
      const openPivotY = openTransform.pivotY;
      const openPosX = openTransform.posX;
      const openPosY = openTransform.posY;

      const closedScale = portrait
        ? Math.min(viewW / 940, availH / 920)
        : Math.min(viewW / W, availH / H);
      const closedPivotX = portrait ? 875 : W / 2;
      const closedPivotY = portrait ? 488 : H / 2;
      const closedPosX = viewW / 2;
      const closedPosY = safeTop + availH / 2;

      const camT = portrait
        ? easeInOutCubic(foldShut)
        : easeInOutCubic(clamp((foldShut - 0.50) / 0.50));
      const bounceMul = (phase === 'painting' && settleBounceT < 1 && !reduced)
        ? (1 + Math.sin(settleBounceT * PI) * 0.010)
        : 1;

      world.pivot.set(mix(openPivotX, closedPivotX, camT), mix(openPivotY, closedPivotY, camT));
      world.position.set(mix(openPosX, closedPosX, camT), mix(openPosY, closedPosY, camT));
      world.scale.set(mix(openScale, closedScale, camT) * bounceMul);

      // Strict, non-overlapping opaque two-stage 3D fold (ZERO double books, ZERO see-through books!)
      // Eased to slow the tip and cover turn while passing rapidly through the thin edge-on strip at foldShut=0.50.
      if (foldShut < 0.50) {
        const v = clamp(foldShut / 0.50); // 1 = closed on left (right off thin strip), 0 = flat open
        const p1 = Math.pow(v, 1.85);
        openFoldLayer.visible = true;
        openFoldLayer.alpha = 1;
        poseOpenBookFold(p1);

        closedBookGroup.visible = false;
        if (closedDeskBgSp) closedDeskBgSp.alpha = 0;
        if (closedBookShadow) {
          closedBookShadow.visible = false;
          closedBookShadow.alpha = 0;
        }
        handLayer.visible = false;
        inkFxLayer.visible = false;
      } else {
        const u = clamp((foldShut - 0.50) / 0.50); // 1 = upright closed book, 0 = thin edge-on strip
        const phi = Math.pow(1 - u, 2.2) * 1.40; // Slow graceful tip start, rapid pass through 80 deg edge-on strip!

        openFoldLayer.visible = false;
        closedBookGroup.visible = true;
        closedBookGroup.alpha = 1; // ALWAYS 100% opaque!

        // Desk light & glass inkwell fade in/out cleanly ONLY behind and beside the tipping closed book!
        const deskAlpha = ease(u / 0.85);
        if (closedDeskBgSp) closedDeskBgSp.alpha = deskAlpha;
        if (closedBookShadow) {
          closedBookShadow.visible = deskAlpha > 0.01;
          closedBookShadow.alpha = deskAlpha * 0.82;
        }

        poseClosedBookTip(phi);
        if (inkMesh) {
          inkMesh.visible = true;
        }
      }

      // Live ink-painter calligraphy & artist's hand choreography
      if (phase === 'painting' || phase === 'closed_idle' || phase === 'intro_closed') {
        renderInkCanvas(inkT);
        inkFxLayer.visible = true;

        motesG.clear();
        for (const m of motes) {
          if (!reduced) {
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            if (m.x > 840 || m.y > 760) {
              m.x = 40 + Math.random() * 260;
              m.y = 20 + Math.random() * 220;
            }
          }
          const a = 0.18 + 0.18 * Math.sin(time * 1.9 + m.ph);
          motesG.circle(m.x, m.y, m.r).fill({ color: 0xffebbc, alpha: a });
        }

        bookmarkGlowG.clear();
        if (phase === 'closed_idle' && meta.bookmarkPos) {
          const [bx, by] = meta.bookmarkPos;
          const pulse = reduced ? 0.28 : (0.18 + 0.14 * Math.sin(time * 2.6));
          bookmarkGlowG.circle(bx, by, 30).fill({ color: 0xffd782, alpha: pulse * 0.45 });
        }

        inkwellRipple.clear();
        if (phase === 'painting' && inkT >= 0.095 && inkT <= 0.19) {
          const ru = clamp((inkT - 0.095) / 0.095);
          const [ix, iy] = meta.inkwellDip;
          if (!dipCuePlayed && inkT >= 0.105) {
            dipCuePlayed = true;
            foldAudio.playInkDip();
          }
          inkwellRipple
            .ellipse(ix, iy, 6 + ru * 28, 3 + ru * 14)
            .stroke({ color: 0xf7dca4, width: 1.8, alpha: (1 - ru) * 0.72 });
        }

        sparksG.clear();
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          if (!reduced) {
            s.age += dt;
            s.x += (s.vx + Math.sin(time * 5 + s.ph) * 14) * dt;
            s.y += s.vy * dt;
            s.vy *= 0.985;
          }
          const prog = s.age / s.life;
          if (prog >= 1) {
            sparks.splice(i, 1);
            continue;
          }
          const alpha = Math.sin(clamp(prog) * PI) * 0.85;
          if (s.kind === 'bird') {
            const wing = Math.sin(time * 13 + s.ph) * 6;
            sparksG
              .moveTo(s.x - 10, s.y + wing)
              .quadraticCurveTo(s.x - 4, s.y - 5, s.x, s.y)
              .quadraticCurveTo(s.x + 4, s.y - 5, s.x + 10, s.y + wing)
              .stroke({ color: 0x2a1d14, width: 2.1, alpha });
          } else {
            sparksG.circle(s.x, s.y, s.r * (1 - prog * 0.4)).fill({ color: 0xf3c874, alpha });
          }
        }

        if (phase === 'painting' && handSp && handShadowSp && !reduced) {
          const pose = evaluateHandPose(inkT);
          const vx = (pose.x - prevHandX) / Math.max(0.008, dt);
          prevHandX = pose.x;
          prevHandY = pose.y;

          if (pose.writing) {
            foldAudio.playQuillScratch(Math.abs(vx) / 360);
          }

          handLayer.visible = pose.alpha > 0.01;
          handSp.alpha = pose.alpha;
          handSp.position.set(pose.x, pose.y);
          const sc = handScaleBase * (1 + pose.lift * 0.055);
          handSp.scale.set(sc);
          const flexRot = clamp(vx * 0.00014, -0.075, 0.075) + Math.sin(time * 5.2) * 0.012 * pose.lift;
          handSp.rotation = flexRot;

          handShadowSp.alpha = pose.alpha * (0.34 - pose.lift * 0.14);
          handShadowSp.position.set(pose.x + 6 + pose.lift * 28, pose.y + 8 + pose.lift * 34);
          handShadowSp.scale.set(sc * (1 + pose.lift * 0.03));
          handShadowSp.rotation = flexRot;
        } else {
          handLayer.visible = false;
        }
      } else {
        handLayer.visible = false;
        inkFxLayer.visible = false;
      }

      syncControlsOverlay(viewW, viewH, safeTop, portrait);
    }

    function handleClick() {
      // Never swallow clicks when open (or while a click-triggered preload is still pending!)
      if (phase === 'open') return false;
      if (phase === 'closed_idle' || phase === 'painting') {
        startUnfold();
        return true;
      }
      return true;
    }

    return {
      preload,
      setBleedTextures,
      startClosed,
      startFold,
      startUnfold,
      skipToOpen,
      cancelOrUnfold,
      replayInk,
      update,
      handleClick,
      isActive: () => phase !== 'open',
      isActiveOrLoading: () => phase !== 'open' || Boolean(pendingFold),
      hidesOpenScene,
      getSceneryOpening: () => sceneryOpening,
      suspendAudio: () => foldAudio.suspend(),
      getState: () => ({
        phase,
        loading: Boolean(pendingFold),
        foldShut: Number(foldShut.toFixed(3)),
        inkT: Number(inkT.toFixed(3)),
        sceneryOpening: Number(sceneryOpening.toFixed(3)),
        assetsLoaded,
        handLoaded,
        hidesOpenScene: hidesOpenScene(),
        tagline: 'Inner worlds, brought to life.',
      }),
    };
  }

  global.createFoldShow = createFoldShow;
})(window);
