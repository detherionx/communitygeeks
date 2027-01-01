'use strict';

// Chubby Boys Studios — Interactive PixiJS 8 Pop-Up Book
// Grounded Wartburg Castle, seamless twilight bleed, hanging cut-paper logo & ink subtitle,
// closed-book opening intro, shareable /studio/<slug>/ chapters, and accessible controls.

const ASSET_BASE = (typeof window !== 'undefined' && window.__STUDIO_ASSET_BASE__) || '/studio/assets/';
const SHARED_BASE = (typeof window !== 'undefined' && window.__STUDIO_SHARED_BASE__) || '/studio/assets/';
const CG_VARIANT = (document.body && document.body.dataset && document.body.dataset.cgVariant) || 'b';
const UI_FONT = '"Atkinson Hyperlegible Next", system-ui, sans-serif';

const CHAPTERS = [
  {
    id: 0,
    slug: 'war-of-songs',
    aliases: ['the-war-of-songs'],
    title: 'The War of Songs',
    shortNext: 'The War of Songs',
    titleLines: 'The War\nof Songs',
    region: 'THURINGIA',
    mediaKey: 'wartburg',
    posterDesktop: ASSET_BASE + 'assets/media/wartburg-poster.webp',
    posterMobile: ASSET_BASE + 'assets/media/wartburg-poster-mob.webp',
    kind: 'Playable build',
    openBookPlayRibbon: true,
    defaultView: 'watch',
    views: null,
    blurb: 'Nell knows Muay Thai. The men\nguarding Wartburg Castle have swords.\nFace a water dragon, a singing contest\nand a very fat hen in medieval Thuringia.',
    castKey: 'nell',
    hasAudio: true,
    playUrl: 'https://detherion.itch.io/the-war-of-songs',
    playLabel: 'Play on itch.io ↗',
    playAria: 'Play The War of Songs on itch.io (free Windows download, opens in a new tab)',
    statusText: 'In development · Free Windows build',
    secondaryUrl: 'https://www.youtube.com/watch?v=BwMlSKTWgk0',
    secondaryLabel: 'Watch trailer on YouTube ↗',
    secondaryExternal: true,
    videoGateLabel: 'Watch trailer',
  },
  {
    id: 1,
    slug: 'astroturfed',
    aliases: [],
    title: 'Astroturfed',
    shortNext: 'Astroturfed',
    titleLines: 'Astroturfed',
    region: 'THE FOUNDRY',
    mediaKey: null,
    mediaUrlDesktop: SHARED_BASE + 'media/astroturfed-assembly-hd.mp4',
    mediaUrlMobile: SHARED_BASE + 'media/astroturfed-assembly-mob.mp4',
    posterDesktop: SHARED_BASE + 'media/astroturfed-assembly-poster.webp',
    posterMobile: SHARED_BASE + 'media/astroturfed-assembly-poster-800.webp',
    kind: 'Co-op brawler',
    openBookPlayRibbon: false,
    defaultView: 'watch',
    views: [
      { id: 'watch', label: 'Watch' },
      { id: 'characters', label: 'Characters' },
      { id: 'room-check', label: 'Room check' },
    ],
    castGame: 'astroturfed',
    sliderBefore: SHARED_BASE + 'media/astroturfed-roomcheck-grey.webp',
    sliderAfter: SHARED_BASE + 'media/astroturfed-roomcheck-painted.webp',
    sliderBeforeMob: SHARED_BASE + 'media/astroturfed-roomcheck-grey-800.webp',
    sliderAfterMob: SHARED_BASE + 'media/astroturfed-roomcheck-painted-800.webp',
    blurb: 'A small astronaut on a giant\nfactory floor. Guide CI past the\nsentries to face the Warden.',
    castKey: 'ci',
    hasAudio: true,
    playUrl: null,
    playLabel: null,
    playAria: null,
    statusText: 'Flagship title · In production',
    secondaryUrl: '/research/blockout-to-paint-godot-spatial-contract/',
    secondaryLabel: 'How the world is built →',
    secondaryExternal: false,
    videoGateLabel: 'Watch preview',
  },
  {
    id: 2,
    slug: 'soi-8',
    aliases: ['soi-8-world-brawl', 'eighth-street', 'eighth-street-world-brawl'],
    title: 'Eighth Street: World Brawl',
    shortNext: 'Eighth Street',
    titleLines: 'Eighth Street\nWorld Brawl',
    region: 'BANGKOK',
    mediaKey: 'soi8',
    posterDesktop: ASSET_BASE + 'assets/media/soi8-poster.webp',
    posterMobile: ASSET_BASE + 'assets/media/soi8-poster-mob.webp',
    kind: 'Playable demo',
    openBookPlayRibbon: true,
    defaultView: 'watch',
    views: [
      { id: 'watch', label: 'Watch' },
      { id: 'fighters', label: 'Fighters' },
    ],
    castGame: 'soi8',
    blurb: 'Mali takes on Bangkok’s backstreet\nbrawlers in tight neon alleys.\nOne clean push kick buys room.',
    castKey: 'mali',
    hasAudio: false,
    playUrl: 'https://www.spawn.co/@detherion/soi-8-world-brawl',
    playLabel: 'Play Eighth Street ↗',
    playAria: 'Play Eighth Street: World Brawl in browser on Spawn (opens in a new tab)',
    statusText: 'Playable in browser on Spawn',
    secondaryUrl: null,
    secondaryLabel: null,
    secondaryExternal: false,
    videoGateLabel: 'Watch preview',
  },
  {
    id: 3,
    slug: 'noel',
    aliases: ['noel-fight-for-christmas'],
    title: 'Noël: The Fight for Christmas',
    shortNext: 'Noël',
    titleLines: 'Noël\nThe Fight for Christmas',
    region: 'ALSACE',
    mediaKey: 'noel',
    posterDesktop: ASSET_BASE + 'assets/media/noel-poster.webp',
    posterMobile: ASSET_BASE + 'assets/media/noel-poster-mob.webp',
    kind: 'Winter game jam',
    openBookPlayRibbon: false,
    defaultView: 'watch',
    views: null,
    blurb: 'Victor walks the lantern-lit snow\nof Hunawihr with an oak staff,\nsearching the vines for Lash.',
    castKey: 'snow',
    hasAudio: false,
    playUrl: null,
    playLabel: null,
    playAria: null,
    statusText: 'Game jam submission · In development',
    secondaryUrl: null,
    secondaryLabel: null,
    secondaryExternal: false,
    videoGateLabel: 'Watch preview',
  },
];

// Merge canonical metadata bootstrapped from _build/games.json when served via pages_studio.py
if (typeof window !== 'undefined' && window.__STUDIO_GAMES__ && typeof window.__STUDIO_GAMES__ === 'object') {
  for (const ch of CHAPTERS) {
    const g = window.__STUDIO_GAMES__[ch.slug];
    if (!g) continue;
    if (g.title) ch.title = g.title;
    if (g.status) ch.statusText = g.status;
    if (g.blurb) ch.blurb = g.blurb;
    if (Object.prototype.hasOwnProperty.call(g, 'playUrl')) ch.playUrl = g.playUrl;
    if (Object.prototype.hasOwnProperty.call(g, 'playLabel')) ch.playLabel = g.playLabel;
    if (Object.prototype.hasOwnProperty.call(g, 'playAria')) ch.playAria = g.playAria;
    if (Object.prototype.hasOwnProperty.call(g, 'secondaryUrl')) ch.secondaryUrl = g.secondaryUrl;
    if (Object.prototype.hasOwnProperty.call(g, 'secondaryLabel')) ch.secondaryLabel = g.secondaryLabel;
    if (Object.prototype.hasOwnProperty.call(g, 'secondaryExternal')) ch.secondaryExternal = Boolean(g.secondaryExternal);
    if (Object.prototype.hasOwnProperty.call(g, 'openBookPlayRibbon')) ch.openBookPlayRibbon = Boolean(g.openBookPlayRibbon);
    if (Object.prototype.hasOwnProperty.call(g, 'hasAudio')) ch.hasAudio = Boolean(g.hasAudio);
    if (g.videoGateLabel) ch.videoGateLabel = g.videoGateLabel;
  }
}

const BADGE_ANCHORS = [
  { id: 0, x: 970, y: 742, par: 'hill' },
  { id: 1, x: 345, y: 314, par: 'sky' },
  { id: 2, x: 336, y: 786, par: 'fg' },
  { id: 3, x: 1352, y: 778, par: 'fg' },
];

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function detectBaseMount() {
  const m = /^\/(studio-[ab]|studio)(?:\/|$)/i.exec(location.pathname || '/');
  return m ? `/${m[1]}/` : '/';
}
const BASE_MOUNT = detectBaseMount();

function slugToChapterIndex(slug) {
  if (!slug) return -1;
  const clean = String(slug).trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return -1;
  for (let i = 0; i < CHAPTERS.length; i++) {
    if (CHAPTERS[i].slug === clean || CHAPTERS[i].aliases.includes(clean)) return i;
  }
  return -1;
}

function readChapterIndexFromLocation() {
  const path = location.pathname || '/';
  if (path.toLowerCase().startsWith(BASE_MOUNT.toLowerCase())) {
    const rest = path.slice(BASE_MOUNT.length).replace(/^\/+|\/+$/g, '');
    if (rest && rest !== 'index.html') {
      const idx = slugToChapterIndex(rest.split('/')[0]);
      if (idx >= 0) return idx;
    }
  }
  const q = new URLSearchParams(location.search).get('chapter');
  if (q) return slugToChapterIndex(q);
  return -1;
}

const { Application, Container, Graphics, Sprite, Texture, ImageSource, Rectangle, MeshPlane, Text } = PIXI;
const W = 1672, H = 941, PI = Math.PI;
const clamp = (v, l = 0, h = 1) => Math.min(h, Math.max(l, v));
const sin = Math.sin, cos = Math.cos;
const ease = t => ((t = clamp(t)), t * t * (3 - 2 * t));
const mix = (a, b, t) => a + (b - a) * t;

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const netConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
const saveData = Boolean((netConn && netConn.saveData) || params.get('save_data') === '1');
const manualVideoOnly = reduced || saveData;

const stageEl = document.getElementById('studio-stage') || document.body;

function nextFrame() {
  return new Promise(r => requestAnimationFrame(() => r()));
}

function measureStage() {
  const w = Math.max(320, Math.round(stageEl.clientWidth || innerWidth));
  const h = Math.max(240, Math.round(stageEl.clientHeight || innerHeight));
  return { w, h };
}

function detectTier() {
  const forced = params.get('perf_tier');
  if (forced === 'full' || forced === 'mobile' || forced === 'constrained') return forced;
  const lowMem = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
  const lowCpu = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  const tinyScreen = Math.min(innerWidth, innerHeight) <= 380;
  if (saveData || (tinyScreen && (lowMem || lowCpu))) return 'constrained';
  const coarse = matchMedia('(pointer: coarse)').matches;
  const isPort = innerWidth / Math.max(1, innerHeight) < 1.04;
  if (isPort || innerWidth <= 900 || coarse) return 'mobile';
  return 'full';
}

const perfTier = detectTier();
const assetScale = perfTier === 'full' ? 1 : 0.5;
const isConstrained = perfTier === 'constrained';
// Keep crisp full-res plates on standard phones (well under Safari GPU cap) and half-size only on constrained/Data-Saver devices
const plateScale = isConstrained ? 0.5 : 1;
const mediaSuffix = perfTier === 'full' ? '-hd.mp4' : '-mob.mp4';

const app = new Application();
const add = (parent, c, x = 0, y = 0) => { parent.addChild(c); c.position.set(x, y); return c; };
const box = (p, x = 0, y = 0) => add(p, new Container(), x, y);
const sprite = (p, tx, x = 0, y = 0) => add(p, new Sprite(tx), x, y);

const ink = 0x182f3a, red = 0x9e301c, ivory = 0xffe6b6;

function type(p, value, x, y, size, color = ink, italic = false, spacing = 0) {
  const textRes = perfTier === 'full' ? 1.5 : Math.min(2, devicePixelRatio || 1.5);
  const t = add(p, new Text({
    text: value,
    style: {
      fontFamily: italic ? 'Book' : UI_FONT,
      fontStyle: italic ? 'italic' : 'normal',
      fontWeight: italic ? 'normal' : '650',
      fontSize: size,
      fill: color,
      letterSpacing: spacing,
      align: 'center',
      lineHeight: Math.round(size * 1.24),
      padding: 9,
    },
    resolution: textRes,
  }), x, y);
  t.anchor.set(0.5);
  return t;
}

const img = {};
const tex = {};
const atlases = {};
let gpuTextureBytes = 0;

async function loadImage(url) {
  const im = new Image();
  im.decoding = 'async';
  im.src = url;
  await im.decode();
  return im;
}

function assetUrl(rel) {
  if (!rel) return ASSET_BASE;
  if (/^https?:\/\//.test(rel) || rel.startsWith('/')) return rel;
  return ASSET_BASE + rel;
}

function plateUrl(name) {
  return assetUrl(plateScale < 1 ? `assets/plates/${name}-half.webp` : `assets/plates/${name}.webp`);
}

async function loadGridAtlas(name) {
  const meta = await fetch(assetUrl(`assets/atlases/${name}-atlas.json`)).then(r => {
    if (!r.ok) throw new Error(`Atlas JSON ${name} failed: ${r.status}`);
    return r.json();
  });
  const url = assetUrl(assetScale < 1 ? meta.imageHalf : meta.image);
  const im = await loadImage(url);
  const source = new ImageSource({ resource: im, resolution: assetScale });
  gpuTextureBytes += im.naturalWidth * im.naturalHeight * 4;
  const frames = {};
  for (const f of meta.frames) {
    frames[f.name] = new Texture({ source, frame: new Rectangle(f.x, f.y, f.w, f.h) });
  }
  atlases[name] = { meta, source, frames };
  return atlases[name];
}

async function loadEnvAtlas() {
  const meta = await fetch(assetUrl('assets/atlases/env-atlas.json')).then(r => {
    if (!r.ok) throw new Error(`Env atlas JSON failed: ${r.status}`);
    return r.json();
  });
  const url = assetUrl(assetScale < 1 ? meta.imageHalf : meta.image);
  const im = await loadImage(url);
  const source = new ImageSource({ resource: im, resolution: assetScale });
  gpuTextureBytes += im.naturalWidth * im.naturalHeight * 4;
  const frames = {};
  for (const [k, r] of Object.entries(meta.frames)) {
    frames[k] = new Texture({ source, frame: new Rectangle(r.x, r.y, r.w, r.h) });
  }
  atlases.env = { meta, source, frames };
  return frames;
}

// Build seamless edge-matched atmospheric bleed strips by sampling ONLY tiny 12px edge strips (fast, zero main-thread spike)
function makeSkyBleedTextures(baseImg) {
  const bw = baseImg.naturalWidth;
  const bh = baseImg.naturalHeight;
  const sampleW = Math.max(4, Math.round(12 * plateScale));
  const outW = 64;

  function buildStrip(isLeft) {
    const sx = isLeft ? 2 : Math.max(0, bw - sampleW - 2);
    const stripCan = document.createElement('canvas');
    stripCan.width = sampleW;
    stripCan.height = bh;
    const sctx = stripCan.getContext('2d', { willReadFrequently: true });
    sctx.drawImage(baseImg, sx, 0, sampleW, bh, 0, 0, sampleW, bh);
    const data = sctx.getImageData(0, 0, sampleW, bh).data;

    const can = document.createElement('canvas');
    can.width = outW;
    can.height = bh;
    const ctx = can.getContext('2d');
    const imgOut = ctx.createImageData(outW, bh);
    const out = imgOut.data;
    const safeSkyRow = Math.min(bh - 1, Math.round((760 / H) * bh));
    const safeDeskRow = Math.min(bh - 1, Math.round((932 / H) * bh));

    function rowAvg(y) {
      let r = 0, g = 0, b = 0;
      const base = y * sampleW * 4;
      for (let x = 0; x < sampleW; x++) {
        r += data[base + x * 4];
        g += data[base + x * 4 + 1];
        b += data[base + x * 4 + 2];
      }
      return [r / sampleW, g / sampleW, b / sampleW];
    }

    const skyBottomRGB = rowAvg(safeSkyRow);
    const deskRGB = rowAvg(safeDeskRow);

    for (let y = 0; y < bh; y++) {
      let rgb;
      if (y <= safeSkyRow) {
        rgb = rowAvg(y);
      } else {
        const t = clamp((y - safeSkyRow) / Math.max(1, bh - 1 - safeSkyRow));
        rgb = [
          mix(skyBottomRGB[0], deskRGB[0], ease(t)),
          mix(skyBottomRGB[1], deskRGB[1], ease(t)),
          mix(skyBottomRGB[2], deskRGB[2], ease(t)),
        ];
      }
      for (let x = 0; x < outW; x++) {
        const dist = isLeft ? (outW - 1 - x) / (outW - 1) : x / (outW - 1);
        const shade = 1 - dist * 0.12;
        const idx = (y * outW + x) * 4;
        out[idx] = Math.round(rgb[0] * shade);
        out[idx + 1] = Math.round(rgb[1] * shade);
        out[idx + 2] = Math.round(rgb[2] * shade);
        out[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgOut, 0, 0);

    if (isLeft) {
      const grad = ctx.createLinearGradient(outW, 0, 0, bh * 0.34);
      grad.addColorStop(0, 'rgba(255, 224, 178, 0.20)');
      grad.addColorStop(0.55, 'rgba(255, 218, 168, 0.07)');
      grad.addColorStop(1, 'rgba(255, 218, 168, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, outW, bh * 0.42);
    }

    // Light bottom edge feather for tall viewports
    const botF = Math.max(8, Math.round(16 * plateScale));
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const gBot = ctx.createLinearGradient(0, bh - botF, 0, bh);
    gBot.addColorStop(0, 'rgba(0,0,0,0)');
    gBot.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = gBot;
    ctx.fillRect(0, bh - botF, outW, botF);
    ctx.restore();

    const source = new ImageSource({ resource: can, resolution: plateScale });
    gpuTextureBytes += outW * bh * 4;
    return new Texture({ source });
  }

  function buildPortraitSkyVeil() {
    // Unified twilight veil placed above bleedL, bleedR, and base.webp on portrait so top sky melts seamlessly with 0 alpha-overlap seam
    const can = document.createElement('canvas');
    can.width = 64;
    can.height = 512;
    const ctx = can.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    // Sprite spans world y=-720..+180 (height 900), so world y=0 sits at 0.80; keep alpha=1 past y=0 then fade smoothly to y=+180
    grad.addColorStop(0, 'rgba(13, 62, 87, 1)');
    grad.addColorStop(0.805, 'rgba(13, 62, 87, 1)');
    grad.addColorStop(0.875, 'rgba(13, 62, 87, 0.56)');
    grad.addColorStop(0.945, 'rgba(13, 62, 87, 0.16)');
    grad.addColorStop(1, 'rgba(13, 62, 87, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 512);
    const source = new ImageSource({ resource: can });
    gpuTextureBytes += 64 * 512 * 4;
    return new Texture({ source });
  }

  tex.bleedLeft = buildStrip(true);
  tex.bleedRight = buildStrip(false);
  tex.portraitSkyVeil = buildPortraitSkyVeil();
}

// Smoothly feather outer sky & book edges in base.webp so wide screens never show hard side cuts
function makeFeatheredBaseTex(baseImg) {
  const bw = baseImg.naturalWidth;
  const bh = baseImg.naturalHeight;
  const can = document.createElement('canvas');
  can.width = bw;
  can.height = bh;
  const ctx = can.getContext('2d');
  ctx.drawImage(baseImg, 0, 0);

  const featherW = Math.max(12, Math.round(36 * plateScale));
  const cornerW = Math.max(10, Math.round(28 * plateScale));
  const botFeatherH = Math.max(8, Math.round(14 * plateScale));
  const skyEndY = Math.round((768 / H) * bh);

  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';

  const gL = ctx.createLinearGradient(0, 0, featherW, 0);
  gL.addColorStop(0, 'rgba(0,0,0,1)');
  gL.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gL;
  ctx.fillRect(0, 0, featherW, skyEndY);

  const gR = ctx.createLinearGradient(bw - featherW, 0, bw, 0);
  gR.addColorStop(0, 'rgba(0,0,0,0)');
  gR.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = gR;
  ctx.fillRect(bw - featherW, 0, featherW, skyEndY);

  const gLb = ctx.createLinearGradient(0, 0, cornerW, 0);
  gLb.addColorStop(0, 'rgba(0,0,0,1)');
  gLb.addColorStop(0.55, 'rgba(0,0,0,0.42)');
  gLb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gLb;
  ctx.fillRect(0, skyEndY, cornerW, bh - skyEndY);

  const gRb = ctx.createLinearGradient(bw - cornerW, 0, bw, 0);
  gRb.addColorStop(0, 'rgba(0,0,0,0)');
  gRb.addColorStop(0.45, 'rgba(0,0,0,0.42)');
  gRb.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = gRb;
  ctx.fillRect(bw - cornerW, skyEndY, cornerW, bh - skyEndY);

  const gB = ctx.createLinearGradient(0, bh - botFeatherH, 0, bh);
  gB.addColorStop(0, 'rgba(0,0,0,0)');
  gB.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = gB;
  ctx.fillRect(0, bh - botFeatherH, bw, botFeatherH);
  ctx.restore();

  const source = new ImageSource({ resource: can, resolution: plateScale });
  gpuTextureBytes += bw * bh * 4;
  return (tex.base = new Texture({ source }));
}

function patch(name, srcKey, x, y, w, h, holes = [], featherEdges = { left: false, right: false }) {
  const pw = Math.max(1, Math.round(w * plateScale));
  const ph = Math.max(1, Math.round(h * plateScale));
  const canvas = document.createElement('canvas');
  canvas.width = pw;
  canvas.height = ph;
  const c = canvas.getContext('2d');
  c.scale(plateScale, plateScale);
  c.translate(-x, -y);
  c.clip(new Path2D(cuts[name]));
  c.drawImage(img[srcKey], 0, 0, W, H);
  c.globalCompositeOperation = 'destination-out';
  for (const path of holes) c.fill(new Path2D(path));

  if (featherEdges.left || featherEdges.right) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'destination-out';
    const fw = Math.max(8, Math.round(30 * plateScale));
    if (featherEdges.left) {
      const g = c.createLinearGradient(0, 0, fw, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.96)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, fw, ph);
    }
    if (featherEdges.right) {
      const g = c.createLinearGradient(pw - fw, 0, pw, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.45, 'rgba(0,0,0,0.34)');
      g.addColorStop(1, 'rgba(0,0,0,0.96)');
      c.fillStyle = g;
      c.fillRect(pw - fw, 0, fw, ph);
    }
  }

  const source = new ImageSource({ resource: canvas, resolution: plateScale });
  gpuTextureBytes += pw * ph * 4;
  return (tex[name] = new Texture({ source }));
}

function makePlateTex(name, imageObj) {
  const source = new ImageSource({ resource: imageObj, resolution: plateScale });
  gpuTextureBytes += imageObj.naturalWidth * imageObj.naturalHeight * 4;
  return (tex[name] = new Texture({ source }));
}

async function buildPlates() {
  makeSkyBleedTextures(img.base);
  await nextFrame();
  makeFeatheredBaseTex(img.base);
  if (img.leaf) makePlateTex('leaf', img.leaf);
  if (img.pocket) makePlateTex('pocket', img.pocket);
  await nextFrame();

  cuts.edge = 'M0 780 L253 826 Q440 782 565 806 Q731 821 790 881 Q835 823 1030 805 L1108 789 Q1190 801 1345 811 Q1540 809 1672 789 L1672 941 L0 941Z';
  patch('edge', 'woods', 0, 780, 1672, 161, [], { left: true, right: true });
  await nextFrame();
  patch('landscape', 'woods', 0, 70, W, 815, [cuts.siam, cuts.snow], { left: true, right: true });
  await nextFrame();
  patch('siam', 'woods', 0, 350, 655, 488, [], { left: true, right: false });
  patch('snow', 'woods', 1030, 408, 642, 424, [], { left: false, right: true });

  delete img.woods;
  delete img.base;
  delete img.leaf;
  delete img.pocket;
}

let lazyPlateLoading = {};
async function ensureChapterPlate(wantPortrait) {
  const key = wantPortrait ? 'pocket' : 'leaf';
  if (tex[key]) return tex[key];
  if (!lazyPlateLoading[key]) {
    lazyPlateLoading[key] = loadImage(plateUrl(key)).then(im => {
      makePlateTex(key, im);
      return tex[key];
    });
  }
  return lazyPlateLoading[key];
}

// 3D paper-hinge MeshPlane — strictly rigid once open unless an explicit impulse effect (e.g. Mali's kick on ropes) is active!
function hinge(parent, texture, x, y, base, columns = 3, rows = 22, swayLayer = null) {
  const m = add(parent, new MeshPlane({ texture, verticesX: columns, verticesY: rows }));
  const buf = m.geometry.getBuffer('aPosition');
  const points = buf.data;
  let prevFold = -1;
  let prevWasImpulse = false;
  let prevSwayT = -999;

  function pose(a, t = 0, envSys = null) {
    const hasImpulse = !!(swayLayer && envSys && !reduced && a > 0.85 && envSys.hasActiveMeshEffect && envSys.hasActiveMeshEffect(swayLayer));
    if (!hasImpulse && !prevWasImpulse && prevFold === a) return;
    if (hasImpulse && prevFold === a && Math.abs(t - prevSwayT) < 0.014) return;
    prevFold = a;
    prevWasImpulse = hasImpulse;
    prevSwayT = t;
    m.visible = a > 0.002;
    if (!m.visible) return;
    const theta = (1 - a) * 1.48;
    const c = cos(theta), s = sin(theta);
    const tw = texture.width, th = texture.height;
    for (let j = 0, k = 0; j < rows; j++) {
      const pyBase = y + th * j / (rows - 1);
      for (let i = 0; i < columns; i++) {
        let px = x + tw * i / (columns - 1);
        let py = pyBase;
        if (hasImpulse) {
          const sw = envSys.computeSway(swayLayer, px, py, t, a);
          px += sw[0];
          py += sw[1];
        }
        const d = base - py;
        const q = 1860 / (1860 + d * s);
        points[k++] = 836 + (px - 836) * q;
        points[k++] = base - d * c * q;
      }
    }
    buf.update();
  }
  pose(1);
  return { m, pose };
}

function makeCharacterStandee(parent, atlasObj, initialFrame) {
  const { meta, frames } = atlasObj;
  const holder = box(parent, meta.worldAnchor.x, meta.worldAnchor.y);
  const sp = new Sprite(frames[initialFrame]);
  sp.anchor.set(meta.anchor.x / meta.cellW, meta.anchor.y / meta.cellH);
  holder.addChild(sp);

  let currentFrame = initialFrame;
  function setPose(frameName, fold, dx = 0, dy = 0, scale = 1, rot = 0) {
    if (frameName !== currentFrame && frames[frameName]) {
      sp.texture = frames[frameName];
      currentFrame = frameName;
    }
    holder.visible = fold > 0.02;
    if (!holder.visible) return;
    const theta = (1 - fold) * 1.48;
    const c = Math.max(0.01, cos(theta));
    holder.position.set(meta.worldAnchor.x + dx, meta.worldAnchor.y + dy);
    holder.scale.set(scale, scale * c);
    holder.rotation = rot;
    holder.alpha = clamp(fold * 4.5, 0, 1);
  }
  return { holder, sp, setPose };
}

function makeShadow(p, x, y, w, h) {
  return add(p, new Graphics().ellipse(0, 0, w, h).fill({ color: 0x301914, alpha: 0.30 }), x, y);
}

function buildSoundSeal(parent) {
  const g = box(parent, 1586, 886);
  const disc = new Graphics()
    .circle(0, 0, 21)
    .fill({ color: 0xffe6b6, alpha: 0.90 })
    .stroke({ color: 0x93542b, width: 2.2 })
    .circle(0, 0, 17)
    .stroke({ color: 0xb88039, width: 1.0, alpha: 0.7 });
  const horn = new Graphics()
    .poly([-9, -4, -4, -4, 2, -9, 2, 9, -4, 4, -9, 4])
    .fill(ink);
  const waves = new Graphics()
    .arc(3, 0, 6.5, -0.7, 0.7).stroke({ color: ink, width: 1.9, cap: 'round' })
    .arc(3, 0, 10.5, -0.75, 0.75).stroke({ color: ink, width: 1.7, cap: 'round' });
  const slash = new Graphics()
    .moveTo(-10, -10).lineTo(10, 10).stroke({ color: red, width: 2.3, cap: 'round' });
  g.addChild(disc, horn, waves, slash);
  function sync(on, hovered) {
    waves.visible = on;
    slash.visible = !on;
    g.scale.set(hovered ? 1.09 : 1.0);
    g.alpha = hovered ? 1.0 : 0.86;
  }
  sync(false, false);
  return { g, sync };
}

const bookAudio = createBookAudio();
let envSys = null;
let director = null;
let lastCastleParX = 0;
let lastCastleParY = 0;

function makeSpread(parent) {
  const stage = box(parent);

  // Seamless full-bleed sky & desk extensions left and right of the 1672x941 base painting
  const bleedL = sprite(stage, tex.bleedLeft, -1400, 0);
  bleedL.width = 1432;
  bleedL.height = H;
  const bleedR = sprite(stage, tex.bleedRight, W - 32, 0);
  bleedR.width = 1432;
  bleedR.height = H;

  sprite(stage, tex.base);

  // Unified portrait top-sky twilight veil (sits above bleedL/bleedR/base and strictly below skyLayer/hill/CI/hanging logo)
  const portraitSkyVeilSp = tex.portraitSkyVeil ? sprite(stage, tex.portraitSkyVeil, -1400, -720) : null;
  if (portraitSkyVeilSp) {
    portraitSkyVeilSp.width = W + 2800;
    portraitSkyVeilSp.height = 900;
    portraitSkyVeilSp.visible = false;
  }

  const skyLayer = box(stage);
  const envF = atlases.env.frames;
  const sun = sprite(skyLayer, envF.sun, 1040, 129);
  const cloud = sprite(skyLayer, envF.cloud, 912, 168);
  const east = sprite(skyLayer, envF.east, 1128, 149);

  // Rigid paper architectural panels (preserve initial 3D pop-up hinge, zero continuous wobble!)
  const hill = hinge(stage, tex.landscape, 0, 70, 820, 4, isConstrained ? 10 : 12, null);
  const thai = hinge(stage, tex.siam, 0, 350, 806, isConstrained ? 8 : 12, isConstrained ? 10 : 12, 'thai');
  const village = hinge(stage, tex.snow, 1030, 408, 803, 4, isConstrained ? 10 : 10, null);
  const trim = sprite(stage, tex.edge, 0, 780);

  const worldEnvLayer = box(stage);
  const ground = box(stage);
  const s1 = makeShadow(ground, 795, 824, 82, 11);
  s1.rotation = -0.14;
  const s2 = makeShadow(ground, 336, 757, 88, 9);

  const nellStand = makeCharacterStandee(stage, atlases.nell, 'idle_road_a');
  const maliStand = makeCharacterStandee(stage, atlases.mali, 'idle_guard_a');

  const flight = box(stage, 354, 181);
  const plumeMeta = atlases.plume.meta;
  const trail = new Sprite(atlases.plume.frames.plume_canon);
  trail.anchor.set(plumeMeta.anchor.x / plumeMeta.cellW, plumeMeta.anchor.y / plumeMeta.cellH);
  trail.position.set(-182, 68);
  flight.addChild(trail);

  const ciMeta = atlases.ci.meta;
  const ciSp = new Sprite(atlases.ci.frames.idle_cruise);
  ciSp.anchor.set(ciMeta.anchor.x / ciMeta.cellW, ciMeta.anchor.y / ciMeta.cellH);
  flight.addChild(ciSp);
  let lastCiFrame = 'idle_cruise';
  let lastPlumeFrame = 'plume_canon';

  const fgEnvLayer = box(stage);

  envSys = createEnvSystem({
    PIXI,
    stage,
    skyLayer,
    worldLayer: worldEnvLayer,
    fgLayer: fgEnvLayer,
    envTex: envF,
    cuts,
    reduced,
    isConstrained,
  });

  director = createCharacterDirector({
    reduced,
    callbacks: {
      onGust: strength => envSys.triggerGust(strength),
      onHoverSound: () => bookAudio.playHoverTick(),
      onNellStep: () => bookAudio.playNellStep(),
      onCiBlastoff: () => bookAudio.playCiBlastoff(),
      onMaliKickSound: () => bookAudio.playMaliKick(),
      onMaliImpact: () => envSys.spawnMaliImpact(),
      onWinterClick: () => {
        envSys.triggerWinterWarmth();
        bookAudio.playWinterChime();
      },
    },
  });

  const bookmarkHint = add(stage, new Graphics()
    .poly([-28, -4, 28, -4, 28, 12, 0, 22, -28, 12])
    .fill({ color: 0xb8351e, alpha: 0.34 })
    .stroke({ color: 0xffe6b6, width: 1.5, alpha: 0.7 }), 918, 902);
  bookmarkHint.visible = false;

  const soundSeal = buildSoundSeal(stage);

  // Hanging paper-cutout Chubby Boys Studios logo on two strings + Nano Banana hand-inked subtitle in open sky (desktop/landscape)
  const hangingDesk = box(stage);
  const hangingStrings = add(hangingDesk, new Graphics());
  const hangingLogoSp = tex.hangingLogo ? add(hangingDesk, new Sprite(tex.hangingLogo)) : null;
  const hangingSubSp = tex.hangingSubtitle ? add(hangingDesk, new Sprite(tex.hangingSubtitle)) : null;
  const hLogoW = 224;
  const hLogoH = hangingLogoSp ? Math.round(hLogoW * (hangingLogoSp.texture.height / hangingLogoSp.texture.width)) : 113;
  if (hangingLogoSp) {
    hangingLogoSp.anchor.set(0.5);
    hangingLogoSp.width = hLogoW;
    hangingLogoSp.height = hLogoH;
    hangingLogoSp.position.set(0, 0);
  }
  if (hangingSubSp) {
    hangingSubSp.anchor.set(0.5);
    const subW = 254;
    const subH = Math.round(subW * (hangingSubSp.texture.height / hangingSubSp.texture.width));
    hangingSubSp.width = subW;
    hangingSubSp.height = subH;
    hangingSubSp.position.set(0, hLogoH * 0.5 + subH * 0.5 + 1);
  }
  // Draw two fine warm-cream twine strings from sky top directly into the brass eyelets (0.288, 0.058) and (0.774, 0.152)
  if (hangingLogoSp) {
    const lx0 = -hLogoW * 0.5 + hLogoW * 0.288;
    const ly0 = -hLogoH * 0.5 + hLogoH * 0.058;
    const rx0 = -hLogoW * 0.5 + hLogoW * 0.774;
    const ry0 = -hLogoH * 0.5 + hLogoH * 0.152;
    hangingStrings
      .moveTo(lx0, -240).lineTo(lx0, ly0)
      .moveTo(rx0, -240).lineTo(rx0, ry0)
      .stroke({ color: 0xf4e3be, width: 1.5, alpha: 0.68 });
  }
  hangingDesk.position.set(1544, 68);

  // Permanent open-book notched parchment title banners for all 4 worlds (uniform style/size, zero "In development" / "3D prototype" labels).
  // Playable worlds (The War of Songs & Soi 8) carry the crimson-red "▶ Play now" swallowtail ribbon directly beneath their title banner.
  const worldBadges = box(stage);
  const openBookBadgeItems = BADGE_ANCHORS.map(cfg => {
    const ch = CHAPTERS[cfg.id];
    const hasPlayRibbon = Boolean(ch.openBookPlayRibbon);
    const holder = box(worldBadges, cfg.x, cfg.y);
    const shadowG = add(holder, new Graphics());
    const bgG = add(holder, new Graphics());
    const txt = type(holder, ch.title, 0, -2, 24, ink, true);

    const halfW = Math.ceil(txt.width * 0.5) + 22;
    const halfH = 20;
    const notch = 10;

    const polyPts = [
      -halfW - notch, -halfH,
      -halfW, 0,
      -halfW - notch, halfH,
      halfW + notch, halfH,
      halfW, 0,
      halfW + notch, -halfH,
    ];

    shadowG
      .poly(polyPts.map((v, idx) => (idx % 2 === 1 ? v + 4 : v)))
      .fill({ color: 0x18100c, alpha: 0.28 });

    bgG
      .poly(polyPts)
      .fill(0xffe7b6)
      .stroke({ color: 0x93542b, width: 2 });

    // Attach crimson-red "Play now" swallowtail ribbon directly to Soi 8's title banner with a warm gold/yellow glow halo
    let playGlowG = null;
    if (hasPlayRibbon) {
      const ribY = 33;
      const ribTxt = type(holder, 'Play now', 8, ribY - 1, 18, 0xfff6dc, false, 0.5);
      const rHalfW = Math.ceil(ribTxt.width * 0.5) + 20;
      const rHalfH = 15;
      const rNotch = 10;
      const rTail = 4;
      const rPts = [
        -rHalfW - rNotch, ribY - rHalfH,
        -rHalfW - rTail, ribY,
        -rHalfW - rNotch, ribY + rHalfH,
        rHalfW + rNotch, ribY + rHalfH,
        rHalfW + rTail, ribY,
        rHalfW + rNotch, ribY - rHalfH,
      ];
      const makeGlowPoly = pad => [
        -rHalfW - rNotch - pad, ribY - rHalfH - pad * 0.85,
        -rHalfW - rTail - pad * 0.6, ribY,
        -rHalfW - rNotch - pad, ribY + rHalfH + pad * 0.85,
        rHalfW + rNotch + pad, ribY + rHalfH + pad * 0.85,
        rHalfW + rTail + pad * 0.6, ribY,
        rHalfW + rNotch + pad, ribY - rHalfH - pad * 0.85,
      ];
      playGlowG = new Graphics()
        .poly(makeGlowPoly(19)).fill({ color: 0xffa800, alpha: 0.30 })
        .poly(makeGlowPoly(12)).fill({ color: 0xffc414, alpha: 0.48 })
        .poly(makeGlowPoly(6)).fill({ color: 0xffe45e, alpha: 0.78 });
      const ribShadow = new Graphics()
        .poly(rPts.map((v, idx) => (idx % 2 === 1 ? v + 3 : v)))
        .fill({ color: 0x18100c, alpha: 0.28 });
      const ribBg = new Graphics()
        .poly(rPts)
        .fill(0xb82716)
        .stroke({ color: 0xffe97d, width: 2.8 });
      ribBg
        .moveTo(-rHalfW - 2, ribY - rHalfH + 3.5).lineTo(rHalfW + 2, ribY - rHalfH + 3.5)
        .moveTo(-rHalfW - 2, ribY + rHalfH - 3.5).lineTo(rHalfW + 2, ribY + rHalfH - 3.5)
        .stroke({ color: 0xfff099, width: 1.5, alpha: 0.96 });
      ribBg
        .poly([
          -rHalfW + 6, ribY - 5,
          -rHalfW + 6, ribY + 5,
          -rHalfW + 15, ribY,
        ])
        .fill(0xfff099);
      // Place gold halo directly behind ribBg (above ribShadow) so the warm yellow-gold glow pops cleanly
      holder.addChildAt(ribShadow, 1);
      holder.addChildAt(playGlowG, 2);
      holder.addChildAt(ribBg, 3);
      holder.setChildIndex(ribTxt, holder.children.length - 1);
    }

    return { cfg, ch, holder, hasPlayRibbon, playGlowG, lift: 0 };
  });

  // Bookmark-only tooltip ("Fold the book" when hovering red ribbon; NO hover-only game titles!)
  const label = box(stage);
  const tag = add(label, new Graphics());
  const name = type(label, '', 0, -2, 26, ink, true);

  const heat = [0, 0, 0, 0];
  let lastSpot = -2;
  let wasOpen = opening >= 0.99;

  function update(t, fold, dt, h, spot, x, y, zoom, logoDrop = 1) {
    if (!reduced) {
      if (fold >= 0.995 && !wasOpen) {
        wasOpen = true;
        bookAudio.playPaperRustle(0.45);
      } else if (fold < 0.92) {
        wasOpen = false;
      }
    }

    const f = clamp(ease(fold / 0.72), 0, 1);
    const a = clamp(ease((fold - 0.18) / 0.58), 0, 1);
    const b = clamp(ease((fold - 0.29) / 0.52), 0, 1);
    const hero = clamp(ease((fold - 0.40) / 0.60), 0, 1);
    const fighter = clamp(ease((fold - 0.49) / 0.50), 0, 1);

    for (let i = 0; i < 4; i++) {
      heat[i] += ((h === i ? 1 : 0) - heat[i]) * Math.min(1, dt * 9);
    }

    const parWeight = (reduced || portrait) ? 0 : (1 - ease(zoom / 0.35)) * f;
    const skyParX = x * 2.5 * parWeight;
    const skyParY = y * 1.4 * parWeight;
    const hillParX = x * 5.0 * parWeight;
    const hillParY = y * 2.0 * parWeight;
    const fgParX = x * 7.0 * parWeight;
    const fgParY = y * 2.8 * parWeight;
    lastCastleParX = hillParX;
    lastCastleParY = hillParY;

    if (portraitSkyVeilSp) {
      portraitSkyVeilSp.visible = portrait;
    }

    skyLayer.alpha = f;
    skyLayer.x = skyParX;
    skyLayer.y = 120 * (1 - f) + skyParY;
    const wSky = envSys.windAt(t, 1020);
    cloud.x = 912 + (reduced ? 0 : sin(t * 0.17) * 16 + wSky * 5);
    east.x = 1128 + (reduced ? 0 : sin(t * 0.21 + 1.1) * 12 + wSky * 4);
    sun.y = 129 + 19 * (1 - f) - heat[0] * 7;

    hill.pose(f, t, envSys);
    hill.m.position.set(hillParX, hillParY);

    thai.pose(a, t, envSys);
    thai.m.position.set(fgParX, fgParY);

    village.pose(b, t, envSys);
    village.m.position.set(fgParX, fgParY);

    trim.alpha = b;
    trim.position.set(fgParX * 0.65, 780 + fgParY * 0.4);

    const dir = director.update(dt, {
      focusId: mode ? -1 : h,
      fold,
      zoom: chosen === 1 ? zoom : 0,
      windVal: envSys.windAt(t, 780),
    });

    nellStand.setPose(dir.nell.frame, hero, dir.nell.dx + hillParX, dir.nell.dy + hillParY, dir.nell.scale, dir.nell.rot);
    maliStand.setPose(dir.mali.frame, fighter, dir.mali.dx + fgParX, dir.mali.dy + fgParY, dir.mali.scale, dir.mali.rot);

    ground.alpha = hero;
    s1.position.set(795 + hillParX + dir.nell.dx * 0.85, 824 + hillParY + dir.nell.dy * 0.7);
    s1.scale.set(dir.nell.scale);
    s2.alpha = fighter;
    s2.position.set(336 + fgParX + dir.mali.dx * 0.75, 757 + fgParY);
    s2.scale.set(dir.mali.frame === 'click_kick_impact' ? 0.78 : dir.mali.scale, 1);

    if (dir.ci.frame !== lastCiFrame && atlases.ci.frames[dir.ci.frame]) {
      ciSp.texture = atlases.ci.frames[dir.ci.frame];
      lastCiFrame = dir.ci.frame;
    }
    if (dir.ci.plumeFrame !== lastPlumeFrame && atlases.plume.frames[dir.ci.plumeFrame]) {
      trail.texture = atlases.plume.frames[dir.ci.plumeFrame];
      lastPlumeFrame = dir.ci.plumeFrame;
    }
    const ciExitFade = (chosen === 1 && mode) ? (1 - ease((zoom - 0.12) / 0.32)) : 1;
    flight.alpha = a * ciExitFade;
    flight.x = 354 - 530 * (1 - a) + dir.ci.dx + x * 9.5 * parWeight;
    flight.y = 181 + 110 * (1 - a) + dir.ci.dy + y * 4.5 * parWeight;
    flight.rotation = dir.ci.rot;
    flight.scale.set(dir.ci.scale);
    const isBlast = dir.ci.plumeFrame === 'plume_blast_burst';
    trail.scale.set(isBlast ? 1.24 + sin(t * 24) * 0.08 : 1.0);
    trail.alpha = isBlast ? 0.98 : (0.92 + 0.06 * sin(t * 5.2));

    envSys.update(t, dt, {
      foldHill: f,
      foldVillage: b,
      heat,
      camX: x * parWeight,
      camY: y * parWeight,
      hillParX,
      hillParY,
      thaiParX: fgParX,
      thaiParY: fgParY,
      villageParX: fgParX,
      villageParY: fgParY,
    });

    const foldActive = Boolean(foldShow && foldShow.isActive());
    const badgeAlpha = foldActive ? 0 : (ease((fold - 0.80) / 0.18) * (1 - ease((zoom - 0.05) / 0.22)));
    worldBadges.visible = badgeAlpha > 0.01 && !mode;
    worldBadges.alpha = badgeAlpha;

    // Hanging paper-cutout logo + Nano Banana ink subtitle (desktop & landscape): drops in LAST after worlds rise, drifts gently with sky, fades into chapter
    const hangDrop = ease(logoDrop);
    const hangAlpha = foldActive || portrait ? 0 : (hangDrop * (1 - ease((zoom - 0.04) / 0.22)));
    hangingDesk.visible = hangAlpha > 0.01 && !mode && !portrait;
    hangingDesk.alpha = hangAlpha;
    if (hangingDesk.visible) {
      const swayX = reduced ? 0 : (sin(t * 0.62) * 3.5 + wSky * 2.2);
      const swayRot = reduced ? 0 : (sin(t * 0.54 + 0.4) * 0.011 + wSky * 0.004);
      const dropY = (1 - hangDrop) * -170;
      hangingDesk.position.set(1544 + skyParX * 1.2 + swayX, 68 + skyParY + dropY);
      hangingDesk.rotation = swayRot;
      if (hangingSubSp) {
        // On short landscape phone viewports (e.g. 844x390), show ONLY the hanging logo
        hangingSubSp.visible = viewH > 460;
      }
    }

    if (worldBadges.visible) {
      for (const item of openBookBadgeItems) {
        let px = 0, py = 0;
        if (item.cfg.par === 'hill') { px = hillParX; py = hillParY; }
        else if (item.cfg.par === 'fg') { px = fgParX; py = fgParY; }
        else { px = x * 6.5 * parWeight; py = y * 3.0 * parWeight; }
        const active = spot === item.cfg.id || spot === 100 + item.cfg.id || keyFocus === item.cfg.id;
        item.lift += ((active ? 1 : 0) - item.lift) * Math.min(1, dt * 12);
        const liftDy = reduced ? (active ? -4 : 0) : -6 * item.lift;
        const sc = 1 + (reduced ? (active ? 0.03 : 0) : 0.05 * item.lift);
        item.holder.position.set(item.cfg.x + px, item.cfg.y + py + liftDy);
        item.holder.scale.set(sc);
        if (item.playGlowG) {
          const pulse = reduced ? 0.85 : (0.68 + 0.32 * sin(t * 3.0));
          item.playGlowG.alpha = clamp(pulse * (active ? 1.25 : 1.0), 0, 1);
          // Sync real accessible direct Play link cleanly over the crimson-gold "Play now" ribbon
          syncOpenPlayRibbonLink(item.cfg.id, item.holder, badgeAlpha);
        }
      }
    } else {
      hideAllOpenPlayRibbonLinks();
    }

    bookmarkHint.visible = !foldActive && fold > 0.96 && !mode && (spot === 4 || (pull && pull.ribbon));
    if (bookmarkHint.visible) {
      bookmarkHint.y = 902 + (reduced ? 0 : sin(t * 6) * 2.5);
    }

    soundSeal.g.visible = !foldActive && !portrait && fold > 0.95 && !mode && zoom < 0.05;
    soundSeal.sync(bookAudio.enabled, spot === 5);

    if (spot !== lastSpot) {
      lastSpot = spot;
      if (spot === 4) {
        name.text = 'Fold the book';
        const w = name.width * 0.5 + 26;
        tag.clear()
          .poly([-w - 10, -22, -w, 0, -w - 10, 22, w + 10, 22, w, 0, w + 10, -22])
          .fill(0xffe7b6)
          .stroke({ color: 0x93542b, width: 2 });
        label.position.set(932, 822);
      }
    }
    label.visible = !foldActive && spot === 4 && fold > 0.98 && zoom === 0 && !mode;
  }

  function getBadgesState() {
    return openBookBadgeItems.map(item => ({
      id: item.cfg.id,
      slug: item.ch.slug,
      title: item.ch.title,
      hasPlayRibbon: item.hasPlayRibbon,
      visible: worldBadges.visible && worldBadges.alpha > 0.5,
      worldX: Math.round(item.holder.position.x),
      worldY: Math.round(item.holder.position.y),
    }));
  }

  return { stage, update, getBadgesState };
}

// Global interaction & book state
let hoverNell = false, chosen = 0, focus = -1, keyFocus = -1, pull = null;
let pointerX = 0, pointerY = 0, cameraX = 0, cameraY = 0, pan = 0;
let viewW = 1280, viewH = 720, bookScale = 1, portrait = false, maxPan = 0;
let opening = reduced ? 1 : 0, goal = 1, progress = 0, mode = 0, replay = false, time = 0;
let logoDropT = reduced ? 1 : 0;
let introActive = false, introSkipRequested = false, introRestTimer = null, waveBReady = false;
let lastPointerTouch = false;
let clickLead = 0, clickLeadMax = 0;

function isTouchPrimary() {
  return lastPointerTouch || Boolean(window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches);
}
let contextLost = false;
let isPausedOffscreen = false;
let resizeCount = 0;
let lastResizedW = 0, lastResizedH = 0;
let spread, story, scene, book, hangingMob, touchArrows, mobileSoundSeal, foldShow;

const clickLeadDur = [0.42, 0.24, 0.54, 0.18];

// Direct accessible links synced over the painted crimson-gold open-book "Play now" swallowtail ribbons
const openPlayLinks = new Map();
for (const ch of CHAPTERS) {
  if (!ch.openBookPlayRibbon || !ch.playUrl) continue;
  const el = document.createElement('a');
  el.id = `open-book-play-${ch.slug}`;
  el.className = 'studio-open-play-hit';
  el.dataset.slug = ch.slug;
  el.href = ch.playUrl;
  el.target = '_blank';
  el.rel = 'noopener';
  el.textContent = `Play ${ch.title} now`;
  el.setAttribute('aria-label', ch.playAria || `Play ${ch.title} (opens in a new tab)`);
  el.hidden = true;
  stageEl.appendChild(el);
  openPlayLinks.set(ch.id, el);
}

function hideOpenPlayRibbonLink(id) {
  const el = openPlayLinks.get(id);
  if (el && !el.hidden) {
    el.hidden = true;
    el.inert = true;
    el.dataset.box = '';
  }
}

function hideAllOpenPlayRibbonLinks() {
  for (const id of openPlayLinks.keys()) {
    hideOpenPlayRibbonLink(id);
  }
}

function syncOpenPlayRibbonLink(id, badgeHolder, alphaVal) {
  const el = openPlayLinks.get(id);
  if (!el) return;
  if (!badgeHolder || alphaVal < 0.5 || mode || (foldShow && foldShow.isActive())) {
    hideOpenPlayRibbonLink(id);
    return;
  }
  const pTL = badgeHolder.toGlobal({ x: -78, y: 15 });
  const pBR = badgeHolder.toGlobal({ x: 78, y: 51 });
  const w = Math.max(44, pBR.x - pTL.x);
  const h = Math.max(32, pBR.y - pTL.y);
  // Hide if swiped off-screen on mobile portrait
  if (pBR.x < 4 || pTL.x > viewW - 4 || pBR.y < 4 || pTL.y > viewH - 4) {
    hideOpenPlayRibbonLink(id);
    return;
  }
  el.hidden = false;
  el.inert = false;
  const k = `${pTL.x.toFixed(1)},${pTL.y.toFixed(1)},${w.toFixed(1)},${h.toFixed(1)}`;
  if (k !== el.dataset.box) {
    el.dataset.box = k;
    el.style.left = pTL.x + 'px';
    el.style.top = pTL.y + 'px';
    el.style.width = w + 'px';
    el.style.height = h + 'px';
  }
}

// Single reused zero-leak HTML5 <video> + WebP poster + manual gate (for reduced-motion / Data Saver)
const videoPosterEl = document.createElement('img');
videoPosterEl.id = 'chapter-video-poster';
videoPosterEl.className = 'studio-video-poster';
videoPosterEl.alt = '';
videoPosterEl.decoding = 'async';
videoPosterEl.hidden = true;
stageEl.appendChild(videoPosterEl);

const video = document.createElement('video');
video.id = 'chapter-video';
video.playsInline = true;
video.preload = 'none';
video.muted = true;
video.loop = true;
video.setAttribute('aria-label', 'Studio gameplay preview');
video.hidden = true;
video.addEventListener('click', () => {
  if (mode && video.hasAttribute('src')) toggleVideo();
});
stageEl.appendChild(video);

const videoGateEl = document.createElement('div');
videoGateEl.id = 'chapter-video-gate';
videoGateEl.className = 'studio-video-gate';
videoGateEl.hidden = true;
videoGateEl.innerHTML =
  '<button type="button" id="chapter-video-gate-btn" class="studio-video-gate-btn">' +
    '<span class="studio-play-cta-tri" aria-hidden="true"></span><span id="chapter-video-gate-label">Watch preview</span>' +
  '</button>';
stageEl.appendChild(videoGateEl);
const videoGateBtnEl = videoGateEl.querySelector('#chapter-video-gate-btn');
const videoGateLabelEl = videoGateEl.querySelector('#chapter-video-gate-label');
videoGateBtnEl.addEventListener('click', () => {
  const ch = CHAPTERS[chosen];
  if (ch) loadChapterVideoIfNeeded(ch, true);
});

// Real accessible HTML video controls replacing canvas-only buttons
const videoCtrlEl = document.createElement('div');
videoCtrlEl.id = 'chapter-video-controls';
videoCtrlEl.className = 'studio-video-controls';
videoCtrlEl.hidden = true;
videoCtrlEl.innerHTML =
  '<button type="button" id="chapter-vid-toggle" class="studio-vid-btn" aria-label="Pause video" aria-pressed="false">Pause</button>' +
  '<span id="chapter-vid-time" class="studio-vid-time">0:00 / 0:00</span>' +
  '<input type="range" id="chapter-vid-seek" class="studio-vid-seek" min="0" max="1000" value="0" aria-label="Seek video timeline">' +
  '<button type="button" id="chapter-vid-sound" class="studio-vid-sound" aria-label="Unmute video" aria-pressed="false">Sound off</button>';
stageEl.appendChild(videoCtrlEl);
const vidToggleBtn = videoCtrlEl.querySelector('#chapter-vid-toggle');
const vidTimeEl = videoCtrlEl.querySelector('#chapter-vid-time');
const vidSeekEl = videoCtrlEl.querySelector('#chapter-vid-seek');
const vidSoundBtn = videoCtrlEl.querySelector('#chapter-vid-sound');

vidToggleBtn.addEventListener('click', () => {
  const ch = CHAPTERS[chosen];
  if (!video.hasAttribute('src') && ch) {
    loadChapterVideoIfNeeded(ch, true);
  } else {
    toggleVideo();
  }
});
vidSeekEl.addEventListener('input', () => {
  if (video.duration && Number.isFinite(video.duration)) {
    video.currentTime = (Number(vidSeekEl.value) / 1000) * video.duration;
  }
});
vidSoundBtn.addEventListener('click', () => {
  video.muted = !video.muted;
});

// Accessible HTML Top-Left "‹ All worlds" & Top-Right Named "Next ›" Storybook Navigation Buttons (>=44x44px, NO pills)
const backBtnEl = document.createElement('button');
backBtnEl.id = 'chapter-back-btn';
backBtnEl.type = 'button';
backBtnEl.className = 'studio-nav-btn is-back';
backBtnEl.hidden = true;
backBtnEl.textContent = '‹ All worlds';
backBtnEl.setAttribute('aria-label', 'Return to all worlds');
backBtnEl.addEventListener('click', () => returnHome());
stageEl.appendChild(backBtnEl);

const nextBtnEl = document.createElement('button');
nextBtnEl.id = 'chapter-next-btn';
nextBtnEl.type = 'button';
nextBtnEl.className = 'studio-nav-btn is-next';
nextBtnEl.hidden = true;
nextBtnEl.textContent = 'Next ›';
nextBtnEl.addEventListener('click', () => {
  if (mode) play((chosen + 1) % CHAPTERS.length);
});
stageEl.appendChild(nextBtnEl);

// Accessible HTML Play CTA, Status Line & Secondary Link (unobstructed, NEVER covering center of video)
const actionBar = document.createElement('div');
actionBar.id = 'chapter-actions';
actionBar.className = 'studio-chapter-actions';
actionBar.hidden = true;
actionBar.innerHTML =
  '<a class="studio-play-cta" id="chapter-play-btn" target="_blank" rel="noopener" hidden>' +
    '<span class="studio-play-cta-tri" aria-hidden="true"></span><span id="chapter-play-btn-label">Play Eighth Street ↗</span>' +
  '</a>' +
  '<span class="studio-status-line" id="chapter-status-line"></span>' +
  '<a class="studio-secondary-link" id="chapter-secondary-link" href="#" hidden></a>';
stageEl.appendChild(actionBar);

const chapterPlayBtnEl = actionBar.querySelector('#chapter-play-btn');
const chapterPlayLabelEl = actionBar.querySelector('#chapter-play-btn-label');
const statusLineEl = actionBar.querySelector('#chapter-status-line');
const secondaryLinkEl = actionBar.querySelector('#chapter-secondary-link');

// =========================================================================
// RIGHT-PAGE GAME-SCALE INTERACTIVE CHARACTER SHOWCASES (STRICT LAZY-LOAD)
// =========================================================================
const CAST_GAMES = {
  soi8: {
    floorUrl: SHARED_BASE + 'cast-stage/soi8-floor.webp',
    floorY: 472,
    pxPerMetre: 148,
    entries: [
      { id: 'mali', tabLabel: 'Mali', name: 'Mali', role: 'Playable', actors: [{ id: 'mali', builtin: 'mali' }] },
      { id: 'diya', tabLabel: 'Diya', name: 'Diya', role: 'Playable', actors: [{ id: 'diya', manifestUrl: SHARED_BASE + 'cast-stage/soi8/diya.json' }] },
      { id: 'boon', tabLabel: 'Boon', name: 'Boon', role: 'Playable', actors: [{ id: 'boon', manifestUrl: SHARED_BASE + 'cast-stage/soi8/boon.json' }] },
      { id: 'lash', tabLabel: 'Lash', name: 'Lash', role: 'Rival', actors: [{ id: 'lash', manifestUrl: SHARED_BASE + 'cast-stage/soi8/lash.json' }] },
      { id: 'bull', tabLabel: 'Bull', name: 'Bull', role: 'Rival', actors: [{ id: 'bull', manifestUrl: SHARED_BASE + 'cast-stage/soi8/bull.json' }] },
      { id: 'orchid', tabLabel: 'Madame Orchid', name: 'Madame Orchid', role: 'Boss', actors: [{ id: 'orchid', manifestUrl: SHARED_BASE + 'cast-stage/soi8/orchid.json' }] },
    ],
  },
  astroturfed: {
    floorUrl: SHARED_BASE + 'cast-stage/astroturfed-steam-room.webp',
    floorY: 486,
    pxPerMetre: 136,
    entries: [
      {
        id: 'ci-warden',
        tabLabel: 'CI & Warden',
        name: 'CI & The Warden',
        role: 'Hero & Boss',
        floorUrl: SHARED_BASE + 'cast-stage/astroturfed-warden-arena.webp',
        floorY: 484,
        pxPerMetre: 38,
        keepPairOnPhone: true,
        actors: [
          { id: 'ci', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/ci.json', xDesk: 350, xMob: 320 },
          { id: 'warden', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/warden.json', xDesk: 625, xMob: 635 },
        ],
      },
      {
        id: 'baron-bulldog',
        tabLabel: 'Baron & Bulldog',
        name: 'Pressure Baron & Clockwork Bulldog',
        role: 'Bosses',
        pxPerMetre: 124,
        keepPairOnPhone: true,
        actors: [
          { id: 'ci', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/ci.json', xDesk: 195, deskOnly: true },
          { id: 'bulldog', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/bulldog.json', xDesk: 525, xMob: 345 },
          { id: 'baron', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/baron.json', xDesk: 750, xMob: 655 },
        ],
      },
      {
        id: 'attacker',
        tabLabel: 'Attacker',
        name: 'Attacker',
        role: 'Enemy',
        actors: [
          { id: 'ci', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/ci.json', xDesk: 280, deskOnly: true },
          { id: 'attacker', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/attacker.json', xDesk: 645, xMob: 490 },
        ],
      },
      {
        id: 'swallowtail',
        tabLabel: 'Swallowtail',
        name: 'Swallowtail',
        role: 'Enemy',
        actors: [
          { id: 'ci', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/ci.json', xDesk: 280, deskOnly: true },
          { id: 'swallowtail', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/swallowtail.json', xDesk: 645, xMob: 490 },
        ],
      },
      {
        id: 'sentry',
        tabLabel: 'Swivel Sentry',
        name: 'Swivel Sentry',
        role: 'Enemy',
        actors: [
          { id: 'ci', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/ci.json', xDesk: 280, deskOnly: true },
          { id: 'sentry', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/sentry.json', xDesk: 645, xMob: 490 },
        ],
      },
      {
        id: 'mechanic',
        tabLabel: 'Hangar Mechanic',
        name: 'Hangar Mechanic',
        role: 'Enemy',
        actors: [
          { id: 'ci', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/ci.json', xDesk: 280, deskOnly: true },
          { id: 'mechanic', manifestUrl: SHARED_BASE + 'cast-stage/astroturfed/mechanic.json', xDesk: 650, xMob: 490, flipX: true },
        ],
      },
    ],
  },
};

const castFloorCache = {};
const castFloorPromises = {};
const castActorCache = {};
const castActorPromises = {};

function getBuiltinMaliActorData() {
  const m = atlases.mali;
  const frameMap = {};
  for (const f of m.meta.frames) frameMap[f.name] = f;
  return {
    id: 'mali',
    name: 'Mali',
    role: 'Playable',
    heightM: 1.82,
    cellW: m.meta.cellW,
    cellH: m.meta.cellH,
    anchorX: m.meta.anchor.x,
    anchorY: m.meta.anchor.y,
    standPx: 332,
    imgScale: assetScale,
    imageEl: m.source.resource,
    frameMap,
    idle: ['idle_guard_a', 'idle_rhythm_b'],
    moves: [
      { name: 'Jab', frames: ['click_jab', 'click_jab', 'click_recover'], stepMs: 110 },
      { name: 'Cross', frames: ['click_jab', 'click_cross', 'click_cross', 'click_recover'], stepMs: 110 },
      { name: 'High Knee', frames: ['hover_knee_rise', 'hover_knee_peak', 'hover_knee_hold', 'hover_knee_settle'], stepMs: 120 },
      { name: 'Roundhouse', frames: ['click_kick_chamber', 'click_kick_impact', 'click_kick_impact', 'click_recover'], stepMs: 115 },
    ],
  };
}

function ensureCastFloor(floorUrl) {
  if (!floorUrl) return Promise.resolve(null);
  if (castFloorCache[floorUrl]) return Promise.resolve(castFloorCache[floorUrl]);
  if (!castFloorPromises[floorUrl]) {
    castFloorPromises[floorUrl] = loadImage(floorUrl).then(im => {
      castFloorCache[floorUrl] = im;
      return im;
    });
  }
  return castFloorPromises[floorUrl];
}

function ensureCastActor(actorSpec) {
  if (actorSpec.builtin === 'mali') {
    if (!castActorCache.mali) castActorCache.mali = getBuiltinMaliActorData();
    return Promise.resolve(castActorCache.mali);
  }
  const key = actorSpec.id;
  if (castActorCache[key]) return Promise.resolve(castActorCache[key]);
  if (!castActorPromises[key]) {
    castActorPromises[key] = fetch(actorSpec.manifestUrl)
      .then(r => {
        if (!r.ok) throw new Error(`Cast manifest ${key} failed: ${r.status}`);
        return r.json();
      })
      .then(async meta => {
        const imgUrl = String(meta.image || '').replace(/^\/shared\//, SHARED_BASE);
        const im = await loadImage(imgUrl);
        const frameMap = {};
        for (const f of meta.frames) frameMap[f.name] = f;
        castActorCache[key] = {
          ...meta,
          imgScale: 1,
          imageEl: im,
          frameMap,
        };
        return castActorCache[key];
      });
  }
  return castActorPromises[key];
}

// Per-chapter active view + cast stage state
const chapterViews = {
  astroturfed: 'watch',
  'soi-8': 'watch',
};

const castSelection = {
  soi8: 'mali',
  astroturfed: 'ci-warden',
};

const castStageState = {
  gameKey: null,
  entryId: null,
  actorAnim: {}, // actorId -> { moveIdx, activeMove, elapsed, idleElapsed }
  lastMoveLabel: '',
  moveCount: 0,
  dirty: true,
};

const castStageEl = document.createElement('div');
castStageEl.id = 'chapter-cast-stage';
castStageEl.className = 'studio-cast-stage';
castStageEl.hidden = true;
castStageEl.tabIndex = 0;
castStageEl.setAttribute('role', 'region');
castStageEl.setAttribute('aria-label', 'Interactive character showcase');
castStageEl.innerHTML =
  '<canvas id="cast-stage-canvas" class="studio-cast-canvas" width="980" height="551"></canvas>' +
  '<div class="studio-cast-readout" id="cast-stage-readout">' +
    '<div class="studio-cast-head">' +
      '<span class="studio-cast-name" id="cast-stage-name"></span>' +
      '<span class="studio-cast-role" id="cast-stage-role"></span>' +
    '</div>' +
    '<span class="studio-cast-move" id="cast-stage-move"></span>' +
  '</div>' +
  '<a class="studio-cast-play" id="cast-stage-play" target="_blank" rel="noopener" hidden>' +
    '<span class="studio-cast-play-tri" aria-hidden="true"></span><span>Play Eighth Street ↗</span>' +
  '</a>' +
  '<button type="button" class="studio-cast-arrow is-prev" id="cast-stage-prev" aria-label="Previous character">‹</button>' +
  '<button type="button" class="studio-cast-arrow is-next" id="cast-stage-next" aria-label="Next character">›</button>';
stageEl.appendChild(castStageEl);

const castCanvasEl = castStageEl.querySelector('#cast-stage-canvas');
const castCtx = castCanvasEl.getContext('2d');
const castNameEl = castStageEl.querySelector('#cast-stage-name');
const castRoleEl = castStageEl.querySelector('#cast-stage-role');
const castMoveEl = castStageEl.querySelector('#cast-stage-move');
const castPlayEl = castStageEl.querySelector('#cast-stage-play');
const castPrevBtn = castStageEl.querySelector('#cast-stage-prev');
const castNextBtn = castStageEl.querySelector('#cast-stage-next');

// Bottom-row cast roster tabs & plain-text view switcher (NO pill tags)
const castRosterEl = document.createElement('div');
castRosterEl.id = 'chapter-cast-roster';
castRosterEl.className = 'studio-cast-roster';
castRosterEl.setAttribute('role', 'group');
castRosterEl.setAttribute('aria-label', 'Choose a character');
castRosterEl.hidden = true;
stageEl.appendChild(castRosterEl);

const viewBarEl = document.createElement('div');
viewBarEl.id = 'chapter-view-bar';
viewBarEl.className = 'studio-view-bar';
viewBarEl.setAttribute('role', 'group');
viewBarEl.setAttribute('aria-label', 'Chapter views');
viewBarEl.hidden = true;
stageEl.appendChild(viewBarEl);

function getActiveView(ch) {
  if (!ch || !ch.views) return 'watch';
  return chapterViews[ch.slug] || ch.defaultView || 'watch';
}

function getCastEntry(gameKey, entryId) {
  const g = CAST_GAMES[gameKey];
  if (!g) return null;
  return g.entries.find(e => e.id === entryId) || g.entries[0];
}

function rebuildCastRosterBar(gameKey) {
  const g = CAST_GAMES[gameKey];
  if (!g) return;
  const activeId = castSelection[gameKey] || g.entries[0].id;
  castRosterEl.innerHTML = g.entries.map((entry, idx) =>
    (idx > 0 ? '<span class="studio-ink-sep" aria-hidden="true">·</span>' : '') +
    `<button type="button" class="studio-cast-tab" data-cast-id="${entry.id}" aria-pressed="${entry.id === activeId ? 'true' : 'false'}">${entry.tabLabel}</button>`
  ).join('');
  castRosterEl.querySelectorAll('.studio-cast-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      selectCastMember(gameKey, btn.dataset.castId, false);
    });
  });
}

function rebuildViewBar(ch) {
  if (!ch || !ch.views) {
    viewBarEl.innerHTML = '';
    return;
  }
  const activeV = getActiveView(ch);
  viewBarEl.innerHTML = ch.views.map((v, idx) =>
    (idx > 0 ? '<span class="studio-ink-sep" aria-hidden="true">·</span>' : '') +
    `<button type="button" class="studio-view-tab" data-view="${v.id}" aria-pressed="${v.id === activeV ? 'true' : 'false'}">${v.label}</button>`
  ).join('');
  viewBarEl.querySelectorAll('.studio-view-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      setChapterView(ch.slug, btn.dataset.view);
    });
  });
}

function entryAllVisibleStill(entry) {
  if (!entry) return false;
  if (entry.isStill) return true;
  const visibleActors = entry.actors.filter(a => !(portrait && a.deskOnly));
  if (!visibleActors.length) return true;
  const loaded = visibleActors.map(a => castActorCache[a.id]);
  if (loaded.some(d => !d)) return false;
  return loaded.every(d => !d.moves || !d.moves.length);
}

function syncCastReadout(entry, moveLabel) {
  castNameEl.textContent = entry.name;
  castRoleEl.textContent = entry.role;
  if (entryAllVisibleStill(entry)) {
    castMoveEl.textContent = 'Character study';
  } else if (moveLabel) {
    castMoveEl.textContent = moveLabel;
  } else {
    castMoveEl.textContent = isTouchPrimary() ? 'Tap for moves' : 'Click for moves';
  }
}

function selectCastMember(gameKey, entryId, triggerIntro = false) {
  const g = CAST_GAMES[gameKey];
  if (!g) return;
  const entry = getCastEntry(gameKey, entryId);
  castSelection[gameKey] = entry.id;
  castStageState.gameKey = gameKey;
  castStageState.entryId = entry.id;
  castStageState.lastMoveLabel = entry.isStill ? 'Character study' : '';
  castStageState.dirty = true;

  castStageState.actorAnim = {};
  for (const a of entry.actors) {
    castStageState.actorAnim[a.id] = { moveIdx: -1, activeMove: null, elapsed: 0, idleElapsed: 0 };
  }

  castRosterEl.querySelectorAll('.studio-cast-tab').forEach(btn => {
    const on = btn.dataset.castId === entry.id;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on && typeof btn.scrollIntoView === 'function') {
      try { btn.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch {}
    }
  });
  syncCastReadout(entry, entryAllVisibleStill(entry) ? 'Character study' : '');

  const floorUrl = entry.floorUrl || g.floorUrl;
  ensureCastFloor(floorUrl).then(() => { castStageState.dirty = true; }).catch(err => console.error(err));
  const actorsToLoad = entry.actors.filter(a => !(portrait && a.deskOnly));
  Promise.all(actorsToLoad.map(a => ensureCastActor(a)))
    .then(() => {
      castStageState.dirty = true;
      if (castStageState.gameKey === gameKey && castStageState.entryId === entry.id) {
        if (entryAllVisibleStill(entry)) {
          castStageState.lastMoveLabel = 'Character study';
          syncCastReadout(entry, 'Character study');
        } else if (triggerIntro) {
          triggerCastMove(null);
        }
      }
    })
    .catch(err => console.error(err));
}

function stepCastMember(delta) {
  const ch = CHAPTERS[chosen];
  if (!ch || !ch.castGame) return;
  const g = CAST_GAMES[ch.castGame];
  const curId = castSelection[ch.castGame] || g.entries[0].id;
  const curIdx = Math.max(0, g.entries.findIndex(e => e.id === curId));
  const nextEntry = g.entries[(curIdx + delta + g.entries.length) % g.entries.length];
  selectCastMember(ch.castGame, nextEntry.id, false);
}

function triggerCastMove(normX = null, _retried = false) {
  const ch = CHAPTERS[chosen];
  if (!ch || !ch.castGame) return null;
  const gameKey = ch.castGame;
  const entry = getCastEntry(gameKey, castSelection[gameKey]);
  if (!entry) return null;
  if (entry.isStill) {
    syncCastReadout(entry, 'Still');
    return 'Still';
  }

  // Pick which actor plays the move:
  // - Single actor -> that actor
  // - 3 actors (CI, Clockwork Bulldog, Pressure Baron on desktop): left (<0.34) -> CI, middle (0.34..0.64) -> Bulldog, right -> Baron (falls back to Bulldog if static)
  // - 2 actors: Baron & Bulldog on phone (<0.50 -> Bulldog, >=0.50 -> Baron/fallback), CI & Warden (<0.44 -> CI, >=0.44 -> Warden), Enemy + CI (<0.36 -> CI, >=0.36 -> Enemy/fallback)
  const visibleActors = entry.actors.filter(a => !(portrait && a.deskOnly));
  let targetSpec = visibleActors[visibleActors.length - 1];
  if (visibleActors.length === 3) {
    if (typeof normX === 'number') {
      targetSpec = normX < 0.34 ? visibleActors[0] : (normX < 0.64 ? visibleActors[1] : visibleActors[2]);
    } else {
      targetSpec = visibleActors[1];
    }
  } else if (visibleActors.length === 2) {
    if (typeof normX === 'number') {
      const splitX = entry.id === 'baron-bulldog' ? 0.50 : (entry.id === 'ci-warden' ? 0.44 : 0.36);
      targetSpec = normX < splitX ? visibleActors[0] : visibleActors[1];
    } else {
      targetSpec = entry.id === 'baron-bulldog' ? visibleActors[0] : visibleActors[1];
    }
  }

  let actorData = castActorCache[targetSpec.id];
  if (!actorData) {
    if (!_retried) {
      ensureCastActor(targetSpec).then(() => triggerCastMove(normX, true)).catch(() => {});
    }
    return null;
  }

  // If the picked actor is a calm single-pose master (moves: []), fall back to a visible actor on stage that DOES have moves
  if (!actorData.moves || !actorData.moves.length) {
    const fallbackSpec =
      visibleActors.find(a => a.id !== targetSpec.id && a.id !== 'ci' && castActorCache[a.id]?.moves?.length) ||
      visibleActors.find(a => a.id !== targetSpec.id && castActorCache[a.id]?.moves?.length);
    if (fallbackSpec) {
      targetSpec = fallbackSpec;
      actorData = castActorCache[fallbackSpec.id];
    } else {
      castStageState.lastMoveLabel = 'Still';
      syncCastReadout(entry, 'Still');
      return 'Still';
    }
  }

  const st = castStageState.actorAnim[targetSpec.id] || (castStageState.actorAnim[targetSpec.id] = { moveIdx: -1, activeMove: null, elapsed: 0, idleElapsed: 0 });
  st.moveIdx = (st.moveIdx + 1) % actorData.moves.length;
  const mv = actorData.moves[st.moveIdx];
  st.activeMove = mv;
  st.elapsed = 0;
  const moveLabel = visibleActors.length > 1 ? `${actorData.name} · ${mv.name}` : mv.name;
  castStageState.lastMoveLabel = moveLabel;
  castStageState.moveCount++;
  castStageState.dirty = true;
  syncCastReadout(entry, moveLabel);
  if (gameKey === 'soi8') bookAudio.playMaliKick();
  else bookAudio.playHoverTick();
  return moveLabel;
}

// Pointer tap & horizontal swipe on cast stage (swipe left/right to change character, tap for moves)
let castPointer = null;
castStageEl.addEventListener('pointerdown', e => {
  if (e.target.closest('.studio-cast-arrow, .studio-cast-play')) return;
  castPointer = { id: e.pointerId, x: e.clientX, y: e.clientY, swiped: false };
});
castStageEl.addEventListener('pointermove', e => {
  if (!castPointer || castPointer.id !== e.pointerId || castPointer.swiped) return;
  const dx = e.clientX - castPointer.x;
  const dy = e.clientY - castPointer.y;
  if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy) * 1.2) {
    castPointer.swiped = true;
    stepCastMember(dx < 0 ? 1 : -1);
  }
});
castStageEl.addEventListener('pointerup', e => {
  if (!castPointer || castPointer.id !== e.pointerId) return;
  const wasSwiped = castPointer.swiped;
  castPointer = null;
  if (!wasSwiped && !e.target.closest('.studio-cast-arrow, .studio-cast-play')) {
    const r = castStageEl.getBoundingClientRect();
    const nx = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
    triggerCastMove(nx);
  }
});
castStageEl.addEventListener('pointercancel', () => { castPointer = null; });
castStageEl.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') { e.preventDefault(); stepCastMember(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); stepCastMember(-1); }
  else if (e.key === 'Enter' || e.code === 'Space') { e.preventDefault(); triggerCastMove(null); }
});

castPrevBtn.addEventListener('click', e => { e.stopPropagation(); stepCastMember(-1); });
castNextBtn.addEventListener('click', e => { e.stopPropagation(); stepCastMember(1); });

function drawCastStage(dt) {
  const ch = CHAPTERS[chosen];
  if (!ch || !ch.castGame) return;
  const gameKey = ch.castGame;
  const g = CAST_GAMES[gameKey];
  const entry = getCastEntry(gameKey, castSelection[gameKey]);
  if (!entry) return;

  // Resize internal canvas cleanly for sharp DPR rendering
  const rect = castStageEl.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.max(320, Math.round(rect.width * dpr));
  const chPx = Math.max(180, Math.round(rect.height * dpr));
  if (castCanvasEl.width !== cw || castCanvasEl.height !== chPx) {
    castCanvasEl.width = cw;
    castCanvasEl.height = chPx;
  }

  const ctx = castCtx;
  ctx.save();
  ctx.scale(cw / 980, chPx / 551);

  // Draw game floor backdrop (entry-specific floor overrides game default)
  const floorUrl = entry.floorUrl || g.floorUrl;
  const floorIm = castFloorCache[floorUrl];
  if (floorIm) {
    ctx.drawImage(floorIm, 0, 0, 980, 551);
    // Subtle top/bottom vignette so sprites & minimal readout stay crisp
    const vig = ctx.createLinearGradient(0, 0, 0, 551);
    vig.addColorStop(0, 'rgba(8, 14, 20, 0.24)');
    vig.addColorStop(0.22, 'rgba(8, 14, 20, 0.0)');
    vig.addColorStop(0.84, 'rgba(8, 14, 20, 0.05)');
    vig.addColorStop(1, 'rgba(8, 14, 20, 0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, 980, 551);
  } else {
    ctx.fillStyle = '#101b22';
    ctx.fillRect(0, 0, 980, 551);
  }

  const pxPerM = entry.pxPerMetre || g.pxPerMetre;
  const floorY = entry.floorY || g.floorY;
  const visibleActors = entry.actors.filter(a => !(portrait && a.deskOnly));

  for (const spec of visibleActors) {
    const data = castActorCache[spec.id];
    const st = castStageState.actorAnim[spec.id] || (castStageState.actorAnim[spec.id] = { moveIdx: -1, activeMove: null, elapsed: 0, idleElapsed: 0 });
    if (!reduced) st.idleElapsed += dt;

    let frameName = null;
    if (data) {
      if (st.activeMove) {
        st.elapsed += dt;
        const stepSec = (st.activeMove.stepMs || 110) / 1000;
        const idx = Math.floor(st.elapsed / stepSec);
        if (idx >= st.activeMove.frames.length) {
          st.activeMove = null;
          st.elapsed = 0;
        } else {
          frameName = st.activeMove.frames[idx];
        }
      }
      if (!frameName) {
        const idleArr = data.idle || [data.frames[0].name];
        const idleIdx = reduced ? 0 : (Math.floor(st.idleElapsed * 3.0) % idleArr.length);
        frameName = idleArr[idleIdx];
      }
    }

    // Compute X position on stage
    let posX = 490;
    if (visibleActors.length > 1) {
      posX = portrait ? (spec.xMob ?? 490) : (spec.xDesk ?? 490);
    } else if (gameKey === 'soi8' && spec.id === 'lash') {
      // Give Lash generous forward whip runway to the right so Long Whip never clips!
      posX = portrait ? 380 : 390;
    }

    if (!data) continue;
    const fr = data.frameMap[frameName] || Object.values(data.frameMap)[0];
    if (!fr || !data.imageEl) continue;

    const targetStandPx = data.heightM * pxPerM;
    const drawScale = targetStandPx / Math.max(1, data.standPx);

    // Subtle grounded contact shadow beneath character feet
    const shadowRx = clamp(targetStandPx * 0.24, 20, 145);
    const shadowRy = clamp(shadowRx * 0.20, 5, 22);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(posX, floorY + 2, shadowRx, shadowRy, 0, 0, PI * 2);
    ctx.fillStyle = 'rgba(6, 10, 14, 0.44)';
    ctx.fill();
    ctx.restore();

    const sMul = data.imgScale || 1;
    const sx = fr.x * sMul;
    const sy = fr.y * sMul;
    const sw = fr.w * sMul;
    const sh = fr.h * sMul;
    const dw = data.cellW * drawScale;
    const dh = data.cellH * drawScale;
    const ax = data.anchorX * drawScale;
    const ay = data.anchorY * drawScale;

    ctx.save();
    ctx.translate(posX, floorY);
    if (spec.flipX) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(data.imageEl, sx, sy, sw, sh, -ax, -ay, dw, dh);
    ctx.restore();
  }

  ctx.restore();
}

// Astroturfed aligned characterless Room Check slider
let astroturfedSplit = 50;
let astroturfedImgsLoaded = false;

function chapterVideoUrl(ch) {
  if (!ch) return null;
  if (ch.mediaUrlDesktop || ch.mediaUrlMobile) {
    return perfTier === 'full' ? (ch.mediaUrlDesktop || ch.mediaUrlMobile) : (ch.mediaUrlMobile || ch.mediaUrlDesktop);
  }
  return ch.mediaKey ? assetUrl(`assets/media/${ch.mediaKey}${mediaSuffix}`) : null;
}

function chapterPosterUrl(ch) {
  if (!ch) return null;
  return perfTier === 'full' ? (ch.posterDesktop || ch.posterMobile || null) : (ch.posterMobile || ch.posterDesktop || null);
}

const sliderEl = document.createElement('div');
sliderEl.id = 'chapter-slider';
sliderEl.className = 'studio-slider';
sliderEl.hidden = true;
sliderEl.innerHTML =
  '<div class="studio-slider-after"><img id="slider-img-after" alt="Painted Steam Room (Robot Assembly Giant Hall) from Astroturfed" decoding="async"></div>' +
  '<div class="studio-slider-before"><img id="slider-img-before" alt="3D grey blockout of the Steam Room (Robot Assembly Giant Hall) from Astroturfed" decoding="async"></div>' +
  '<span class="studio-slider-caption is-left">3D grey blockout</span>' +
  '<span class="studio-slider-caption is-right">Painted room</span>' +
  '<div class="studio-slider-divider" aria-hidden="true"></div>' +
  '<div class="studio-slider-handle" aria-hidden="true">◀▶</div>' +
  '<input type="range" id="chapter-slider-range" class="studio-slider-range" min="4" max="96" value="50" aria-label="Drag between 3D grey blockout and painted room">';
stageEl.appendChild(sliderEl);

const sliderAfterImg = sliderEl.querySelector('#slider-img-after');
const sliderBeforeImg = sliderEl.querySelector('#slider-img-before');
const sliderRangeEl = sliderEl.querySelector('#chapter-slider-range');

const sliderBarEl = document.createElement('div');
sliderBarEl.id = 'chapter-slider-bar';
sliderBarEl.className = 'studio-slider-bar';
sliderBarEl.hidden = true;
sliderBarEl.innerHTML =
  '<button type="button" class="studio-slider-preset" data-split="85" aria-pressed="false">3D blockout</button>' +
  '<span class="studio-ink-sep" aria-hidden="true">·</span>' +
  '<button type="button" class="studio-slider-preset" data-split="50" aria-pressed="true">Split 50/50</button>' +
  '<span class="studio-ink-sep" aria-hidden="true">·</span>' +
  '<button type="button" class="studio-slider-preset" data-split="15" aria-pressed="false">Painted room</button>';
stageEl.appendChild(sliderBarEl);
const sliderPresetEls = Array.from(sliderBarEl.querySelectorAll('.studio-slider-preset'));

function setAstroturfedSplit(pct) {
  const val = clamp(Math.round(Number(pct) || 50), 4, 96);
  astroturfedSplit = val;
  sliderEl.style.setProperty('--split', `${val}%`);
  sliderRangeEl.value = String(val);
  for (const btn of sliderPresetEls) {
    const target = Number(btn.dataset.split);
    btn.setAttribute('aria-pressed', Math.abs(val - target) <= 8 ? 'true' : 'false');
  }
}

function ensureAstroturfedSliderImages(ch) {
  if (astroturfedImgsLoaded) return;
  astroturfedImgsLoaded = true;
  const useMob = perfTier !== 'full';
  sliderBeforeImg.src = useMob ? ch.sliderBeforeMob : ch.sliderBefore;
  sliderAfterImg.src = useMob ? ch.sliderAfterMob : ch.sliderAfter;
}

let videoGated = false;

function loadChapterVideoIfNeeded(ch, userInitiated = false) {
  const vUrl = chapterVideoUrl(ch);
  if (!vUrl) return;
  const pUrl = chapterPosterUrl(ch);
  if (pUrl) {
    video.poster = pUrl;
    if (videoPosterEl.getAttribute('src') !== pUrl) videoPosterEl.src = pUrl;
  }
  // Under prefers-reduced-motion or Save-Data, NEVER auto-download or autoplay video until user clicks Watch preview!
  if (manualVideoOnly && !userInitiated) {
    unload();
    videoGated = true;
    return;
  }
  videoGated = false;
  const wantedName = vUrl.split('/').pop();
  if (activeMediaName === wantedName && video.hasAttribute('src')) {
    video.play().catch(() => {});
    return;
  }
  unload();
  videoGated = false;
  const key = request;
  video.muted = true;
  video.loop = true;
  video.controls = false;
  video.preload = 'metadata';
  video.onloadeddata = () => {
    if (request !== key || frameReady) return;
    frameReady = true;
  };
  video.onerror = () => {
    if (request === key) failed = true;
  };
  activeMediaName = wantedName;
  video.src = vUrl;
  video.play().catch(() => {});
}

function setChapterView(slug, nextView) {
  const ch = CHAPTERS.find(c => c.slug === slug);
  if (!ch || !ch.views) return;
  const valid = ch.views.some(v => v.id === nextView) ? nextView : ch.defaultView;
  chapterViews[ch.slug] = valid;
  viewBarEl.querySelectorAll('.studio-view-tab').forEach(btn => {
    btn.setAttribute('aria-pressed', btn.dataset.view === valid ? 'true' : 'false');
  });

  if (valid === 'watch') {
    if (mode && CHAPTERS[chosen].slug === ch.slug) {
      loadChapterVideoIfNeeded(ch);
    }
  } else {
    video.pause();
  }

  if (valid === 'room-check') {
    ensureAstroturfedSliderImages(ch);
    setAstroturfedSplit(astroturfedSplit);
  }

  if ((valid === 'characters' || valid === 'fighters') && ch.castGame) {
    rebuildCastRosterBar(ch.castGame);
    selectCastMember(ch.castGame, castSelection[ch.castGame], false);
    // Avoid duplicating Play Soi 8 button (left page / actionBar already displays the primary Play CTA cleanly!)
    castPlayEl.hidden = true;
    castPlayEl.removeAttribute('href');
  }
}

sliderRangeEl.addEventListener('input', () => {
  setAstroturfedSplit(sliderRangeEl.value);
});

for (const btn of sliderPresetEls) {
  btn.addEventListener('click', () => {
    setAstroturfedSplit(Number(btn.dataset.split));
  });
}

function hideInteractiveOverlays() {
  backBtnEl.hidden = true;
  backBtnEl.style.opacity = '0';
  nextBtnEl.hidden = true;
  nextBtnEl.style.opacity = '0';
  videoPosterEl.hidden = true;
  videoPosterEl.style.opacity = '0';
  videoGateEl.hidden = true;
  videoGateEl.style.opacity = '0';
  videoCtrlEl.hidden = true;
  videoCtrlEl.style.opacity = '0';
  castStageEl.hidden = true;
  castStageEl.style.opacity = '0';
  castRosterEl.hidden = true;
  castRosterEl.style.opacity = '0';
  viewBarEl.hidden = true;
  viewBarEl.style.opacity = '0';
  sliderEl.hidden = true;
  sliderEl.style.opacity = '0';
  sliderBarEl.hidden = true;
  sliderBarEl.style.opacity = '0';
}

let frameReady = false, failed = false, request = 0;
let activeMediaName = '';
const film = { x: 591, y: 180, w: 980, h: 551 };

function chapterCastTexture(castKey) {
  if (castKey === 'nell') return atlases.nell.frames.hover_invite;
  if (castKey === 'ci') return atlases.ci.frames.hover_wave_a;
  if (castKey === 'mali') return atlases.mali.frames.idle_guard_a;
  return tex.snow;
}

function syncChapterActionsContent(ch) {
  statusLineEl.textContent = ch.statusText || '';

  const nextCh = CHAPTERS[(ch.id + 1) % CHAPTERS.length];
  nextBtnEl.textContent = `${nextCh.shortNext} ›`;
  nextBtnEl.setAttribute('aria-label', `Next chapter: ${nextCh.title}`);

  if (videoGateLabelEl) {
    videoGateLabelEl.textContent = ch.videoGateLabel || 'Watch preview';
  }

  if (ch.playUrl) {
    chapterPlayBtnEl.href = ch.playUrl;
    chapterPlayLabelEl.textContent = ch.playLabel || 'Play demo ↗';
    chapterPlayBtnEl.setAttribute('aria-label', ch.playAria || `Play ${ch.title} (opens in a new tab)`);
    chapterPlayBtnEl.hidden = false;
    castPlayEl.hidden = true;
    castPlayEl.removeAttribute('href');
  } else {
    chapterPlayBtnEl.hidden = true;
    chapterPlayBtnEl.removeAttribute('href');
    castPlayEl.hidden = true;
    castPlayEl.removeAttribute('href');
  }

  if (ch.secondaryUrl) {
    secondaryLinkEl.href = ch.secondaryUrl;
    secondaryLinkEl.textContent = ch.secondaryLabel || 'Learn more →';
    if (ch.secondaryExternal) {
      secondaryLinkEl.target = '_blank';
      secondaryLinkEl.rel = 'noopener';
    } else {
      secondaryLinkEl.removeAttribute('target');
      secondaryLinkEl.removeAttribute('rel');
    }
    secondaryLinkEl.hidden = false;
  } else {
    secondaryLinkEl.hidden = true;
    secondaryLinkEl.removeAttribute('href');
    secondaryLinkEl.removeAttribute('target');
    secondaryLinkEl.removeAttribute('rel');
  }
}

function buildChapter(parent) {
  const c = box(parent);
  let landscapePage = null;
  let smallPage = null;

  function ensureLeafHinge() {
    if (!landscapePage && tex.leaf) {
      landscapePage = hinge(c, tex.leaf, 0, 0, H, 4, 28);
      c.setChildIndex(landscapePage.m, 0);
    }
  }

  function ensurePocketHinge() {
    if (!smallPage && tex.pocket) {
      const group = box(c, 539, -499);
      c.setChildIndex(group, landscapePage ? 1 : 0);
      group.scale.set(1090 / tex.pocket.width, 1938 / tex.pocket.height);
      smallPage = { group, leaf: hinge(group, tex.pocket, 0, 0, tex.pocket.height, 4, 24) };
    }
  }

  ensureLeafHinge();
  ensurePocketHinge();

  const printing = box(c);
  const left = box(printing);
  const figure = add(left, new Sprite());
  figure.anchor.set(0.5);
  const chap = type(left, '', 287, 152, 22, red, false, 4);
  const title = type(left, '', 287, 534, 58, ink, true);
  const copy = type(left, '', 287, 666, 24);

  const right = box(printing);
  const heading = type(right, '', 1081, 111, 29, red, false, 4);
  add(right, new Graphics()
    .rect(582, 171, 998, 569).fill(0x714623)
    .rect(585, 174, 992, 563).fill(0xf5c371)
    .rect(588, 177, 986, 557).fill(0x142b35));
  const status = type(right, '', 1081, 458, 30, ivory, true);

  const ctrlBox = box(right);
  const playIcon = add(ctrlBox, new Graphics().poly([0, -14, 0, 14, 24, 0]).fill(ink));
  const pauseIcon = add(ctrlBox, new Graphics().rect(0, -14, 8, 28).rect(14, -14, 8, 28).fill(ink));
  const scrubTrack = add(ctrlBox, new Graphics().rect(0, 0, 389, 5).fill(0xe2be87));
  const scrubFill = add(ctrlBox, new Graphics().rect(0, 0, 389, 5).fill(red));
  const scrubKnob = add(ctrlBox, new Graphics().circle(0, 0, 8.5).fill(red));

  const sound = type(right, '', 1478, 778, 25);
  const stamp = type(right, '', 832, 778, 23);
  const portraitText = type(right, '', 1084, 24, 38, ink, true);
  const errorText = 'Could not load this reel. Choose another chapter.';

  const mobileCast = add(printing, new Sprite());
  mobileCast.anchor.set(0.5);
  const mobileCopy = type(printing, '', 1084, 950, 36);

  let lastStampStr = '';
  let lastSoundStr = '';
  let lastStatusStr = '';
  let lastPlayState = null;

  // Hide legacy canvas-drawn video buttons so semantic HTML #chapter-video-controls is the single crisp accessible control bar
  ctrlBox.visible = false;
  sound.visible = false;
  stamp.visible = false;

  function format() {
    const ch = CHAPTERS[chosen];
    const hasRightCast = Boolean(ch.castGame);
    const activeV = getActiveView(ch);

    rebuildViewBar(ch);
    if (hasRightCast) {
      rebuildCastRosterBar(ch.castGame);
      if (activeV === 'characters' || activeV === 'fighters') {
        selectCastMember(ch.castGame, castSelection[ch.castGame], false);
      }
    }

    // Balance ALL four chapters with cohesive left-page editorial art (eliminating empty gaps on Astroturfed & Soi 8!)
    const hasDualAction = Boolean(ch.playUrl && ch.secondaryUrl);
    figure.visible = true;
    const castTex = chapterCastTexture(ch.castKey);
    figure.texture = castTex;
    const maxFigH = hasDualAction ? 185 : (ch.playUrl ? 200 : 250);
    const s = Math.min(265 / castTex.width, maxFigH / castTex.height);
    figure.scale.set(s);
    figure.position.set(287, hasDualAction ? 266 : (ch.playUrl ? 290 : 326));
    chap.position.set(287, 150);
    title.position.set(287, hasDualAction ? 434 : (ch.playUrl ? 474 : 532));
    copy.style.fontSize = hasDualAction ? 22 : 24;
    copy.style.lineHeight = hasDualAction ? 28 : 30;
    copy.position.set(287, hasDualAction ? 556 : (ch.playUrl ? 588 : 656));

    chap.text = 'CHAPTER  ' + ['I', 'II', 'III', 'IV'][chosen];
    title.text = ch.titleLines;
    title.scale.set(1);
    title.scale.set(Math.min(1, 418 / title.width));
    copy.text = ch.blurb;
    syncChapterActionsContent(ch);
    layout();

    const showVideo = activeV === 'watch' && Boolean(chapterVideoUrl(ch));
    lastStatusStr = showVideo && !videoGated ? '' : '';
    status.text = lastStatusStr;
    lastStampStr = '';
    lastSoundStr = '';
    lastPlayState = null;
  }

  function layout() {
    const ch = CHAPTERS[chosen];
    ensureChapterPlate(portrait).then(() => {
      if (portrait) ensurePocketHinge();
      else ensureLeafHinge();
    });
    if (smallPage) smallPage.group.visible = portrait;
    if (landscapePage) landscapePage.m.visible = !portrait && c.visible;

    heading.text = ch.region;
    heading.style.fontSize = portrait ? 34 : 29;
    heading.position.set(portrait ? 1084 : 1081, portrait ? 114 : 111);

    portraitText.visible = mobileCopy.visible = portrait;
    // Show character emblem cleanly on ALL four chapters in portrait mode too
    mobileCast.visible = portrait;
    portraitText.text = ch.title;
    portraitText.style.fontSize = 58;
    portraitText.scale.set(1);
    portraitText.scale.set(Math.min(1, 920 / portraitText.width));
    mobileCopy.text = ch.blurb;
    mobileCopy.scale.set(1);
    mobileCopy.scale.set(Math.min(1, 920 / mobileCopy.width));

    const hasDualAction = Boolean(ch.playUrl && ch.secondaryUrl);
    const castTex = chapterCastTexture(ch.castKey);
    mobileCast.texture = castTex;
    mobileCast.position.set(1084, -224);
    mobileCast.scale.set(Math.min(295 / castTex.width, 200 / castTex.height));
    portraitText.y = -48;
    mobileCopy.style.fontSize = hasDualAction ? 25 : 28;
    mobileCopy.style.lineHeight = hasDualAction ? 30 : 32;
    mobileCopy.position.set(1084, hasDualAction ? 928 : (ch.views ? 970 : 960));

    left.visible = !portrait;

    video.dataset.box = '';
    videoPosterEl.dataset.box = '';
    videoGateEl.dataset.box = '';
    videoCtrlEl.dataset.box = '';
    backBtnEl.dataset.box = '';
    nextBtnEl.dataset.box = '';
    actionBar.dataset.box = '';
    castStageEl.dataset.box = '';
    castRosterEl.dataset.box = '';
    viewBarEl.dataset.box = '';
    sliderEl.dataset.box = '';
    sliderBarEl.dataset.box = '';
  }

  function syncFilmOverlay(el, alphaVal) {
    const p = right.toGlobal({ x: film.x, y: film.y });
    const size = c.scale.x;
    const vw = film.w * size;
    const vh = film.h * size;
    // Expose current right-page frame width & scale to CSS for collision-proof responsive bars
    stageEl.style.setProperty('--frame-w', `${Math.round(vw)}px`);
    stageEl.style.setProperty('--page-scale', size.toFixed(4));
    const boxKey = `${p.x.toFixed(1)},${p.y.toFixed(1)},${vw.toFixed(1)},${vh.toFixed(1)},${portrait ? 1 : 0}`;
    if (boxKey !== el.dataset.box) {
      el.dataset.box = boxKey;
      el.style.left = p.x + 'px';
      el.style.top = p.y + 'px';
      el.style.width = vw + 'px';
      el.style.height = vh + 'px';
      el.classList.toggle('is-portrait', portrait);
    }
    el.style.opacity = String(alphaVal);
  }

  function syncVideoRect(alphaVal) {
    syncFilmOverlay(video, alphaVal);
  }

  function syncTopNavRects(alphaVal) {
    const bx = portrait ? 586 : 68;
    const by = portrait ? -388 : 74;
    const pBack = printing.toGlobal({ x: bx, y: by });
    const bKey = `${pBack.x.toFixed(1)},${pBack.y.toFixed(1)},${portrait ? 1 : 0}`;
    if (bKey !== backBtnEl.dataset.box) {
      backBtnEl.dataset.box = bKey;
      backBtnEl.style.left = pBack.x + 'px';
      backBtnEl.style.top = pBack.y + 'px';
      backBtnEl.classList.toggle('is-portrait', portrait);
    }
    backBtnEl.style.opacity = String(alphaVal);

    const nx = portrait ? 1582 : 1580;
    const ny = portrait ? -388 : 74;
    const pNext = printing.toGlobal({ x: nx, y: ny });
    const nKey = `${pNext.x.toFixed(1)},${pNext.y.toFixed(1)},${portrait ? 1 : 0}`;
    if (nKey !== nextBtnEl.dataset.box) {
      nextBtnEl.dataset.box = nKey;
      nextBtnEl.style.left = pNext.x + 'px';
      nextBtnEl.style.top = pNext.y + 'px';
      nextBtnEl.classList.toggle('is-portrait', portrait);
    }
    nextBtnEl.style.opacity = String(alphaVal);
  }

  function syncActionBarRect(alphaVal, minTopPx = 0) {
    const ch = CHAPTERS[chosen];
    const hasDualAction = Boolean(ch && ch.playUrl && ch.secondaryUrl);
    const anchorX = portrait ? 1084 : 287;
    const anchorY = portrait
      ? (hasDualAction ? 1152 : (ch && ch.playUrl ? 1175 : 1190))
      : (hasDualAction ? (viewH <= 480 ? 726 : 742) : (ch && ch.playUrl ? (viewH <= 480 ? 730 : 754) : 782));
    const maxW = portrait ? 900 : 410;
    const p = printing.toGlobal({ x: anchorX, y: anchorY });
    const s = c.scale.x;
    const wPx = Math.max(180, maxW * s);
    let topPx = p.y;
    const halfH = (actionBar.offsetHeight || 40) * 0.5;
    if (portrait) {
      // Keep cleanly below mobileCopy AND above the bottom gold book rim (world y <= 1298)
      const rimBottom = printing.toGlobal({ x: 1084, y: 1298 }).y;
      const maxTopPx = Math.min(viewH - halfH - 8, rimBottom - halfH);
      if (minTopPx > 0) topPx = Math.max(topPx, minTopPx + halfH);
      topPx = Math.min(topPx, maxTopPx);
    } else {
      // Keep cleanly above the left page's bottom gold border even at compact landscape heights (844x390)
      const leafRimBot = printing.toGlobal({ x: 287, y: 814 }).y;
      topPx = Math.min(topPx, Math.min(viewH - halfH - 6, leafRimBot - halfH));
    }
    const boxKey = `${p.x.toFixed(1)},${topPx.toFixed(1)},${wPx.toFixed(1)},${portrait ? 1 : 0}`;
    if (boxKey !== actionBar.dataset.box) {
      actionBar.dataset.box = boxKey;
      actionBar.style.left = p.x + 'px';
      actionBar.style.top = topPx + 'px';
      actionBar.style.width = wPx + 'px';
      actionBar.classList.toggle('is-portrait', portrait);
    }
    actionBar.style.opacity = String(alphaVal);
  }

  function syncBottomBarRect(el, yWorld, alphaVal, minTopPx = 0) {
    const p = right.toGlobal({ x: portrait ? 1084 : 1081, y: yWorld });
    let topPx = p.y;
    if (minTopPx > 0) {
      const halfH = el.classList.contains('is-portrait') && el === castRosterEl ? 0 : (el.offsetHeight || 32) * 0.5;
      topPx = Math.max(topPx, minTopPx + halfH);
    }
    const barKey = `${p.x.toFixed(1)},${topPx.toFixed(1)},${portrait ? 1 : 0}`;
    if (barKey !== el.dataset.box) {
      el.dataset.box = barKey;
      el.style.left = p.x + 'px';
      el.style.top = topPx + 'px';
      el.classList.toggle('is-portrait', portrait);
    }
    el.style.opacity = String(alphaVal);
  }

  function update(n, dt = 0.016) {
    c.visible = n > 0.12;
    if (!c.visible) {
      video.hidden = true;
      video.style.opacity = '0';
      actionBar.hidden = true;
      actionBar.style.opacity = '0';
      hideInteractiveOverlays();
      return;
    }
    const r = ease((n - 0.12) / 0.88);
    if (landscapePage) landscapePage.pose(portrait ? 0 : r);
    if (portrait && smallPage) smallPage.leaf.pose(r);
    c.alpha = ease((n - 0.12) / 0.25);
    printing.alpha = ease((n - 0.65) / 0.35);
    printing.y = (1 - r) * 70;

    if (n < 0.65) {
      video.hidden = true;
      video.style.opacity = '0';
      actionBar.hidden = true;
      actionBar.style.opacity = '0';
      hideInteractiveOverlays();
      return;
    }

    const ch = CHAPTERS[chosen];
    const activeV = getActiveView(ch);
    const showCast = Boolean(ch.castGame) && (activeV === 'characters' || activeV === 'fighters');
    const showSlider = activeV === 'room-check';
    const showVideo = activeV === 'watch' && Boolean(chapterVideoUrl(ch));
    const stageRect = stageEl.getBoundingClientRect();

    // Update --frame-w and --page-scale continuously so all bars stay strictly within right page width
    const frameOrigin = right.toGlobal({ x: film.x, y: film.y });
    const frameW = film.w * c.scale.x;
    stageEl.style.setProperty('--frame-w', `${Math.round(frameW)}px`);
    stageEl.style.setProperty('--page-scale', c.scale.x.toFixed(4));

    if (mode) {
      backBtnEl.hidden = false;
      nextBtnEl.hidden = false;
      actionBar.hidden = false;
      syncTopNavRects(printing.alpha);
    } else {
      backBtnEl.hidden = true;
      nextBtnEl.hidden = true;
      actionBar.hidden = true;
      actionBar.style.opacity = '0';
    }

    let primaryBarBottomLocal = 0;

    // Right-page game-scale interactive Character Showcase
    if (mode && showCast) {
      castStageEl.hidden = false;
      castRosterEl.hidden = false;
      syncFilmOverlay(castStageEl, printing.alpha);
      const csRect = castStageEl.getBoundingClientRect();
      const stageBotLocal = csRect.bottom - stageRect.top;
      syncBottomBarRect(castRosterEl, portrait ? 744 : 770, printing.alpha, stageBotLocal + 1);
      // Detect horizontal overflow on narrow screens (e.g. 844x390 / 360x640) so leftmost tab is NEVER cut off!
      const isScroll = castRosterEl.scrollWidth > castRosterEl.clientWidth + 2;
      castRosterEl.classList.toggle('is-scrollable', isScroll);
      const rRect = castRosterEl.getBoundingClientRect();
      primaryBarBottomLocal = rRect.bottom - stageRect.top;
      drawCastStage(dt);
    } else {
      castStageEl.hidden = true;
      castStageEl.style.opacity = '0';
      castRosterEl.hidden = true;
      castRosterEl.style.opacity = '0';
    }

    // Astroturfed aligned characterless Room Check slider
    if (mode && showSlider) {
      sliderEl.hidden = false;
      sliderBarEl.hidden = false;
      syncFilmOverlay(sliderEl, printing.alpha);
      syncBottomBarRect(sliderBarEl, portrait ? 786 : 762, printing.alpha);
      const sRect = sliderBarEl.getBoundingClientRect();
      primaryBarBottomLocal = sRect.bottom - stageRect.top;
    } else {
      sliderEl.hidden = true;
      sliderEl.style.opacity = '0';
      sliderBarEl.hidden = true;
      sliderBarEl.style.opacity = '0';
    }

    // Watch view: poster + video + reduced-motion/Save-Data gate + real semantic HTML video controls
    if (mode && showVideo) {
      const hasPoster = Boolean(chapterPosterUrl(ch));
      if (hasPoster) {
        videoPosterEl.hidden = false;
        syncFilmOverlay(videoPosterEl, frameReady ? 0 : printing.alpha);
      } else {
        videoPosterEl.hidden = true;
      }

      if (videoGated) {
        videoGateEl.hidden = false;
        syncFilmOverlay(videoGateEl, printing.alpha);
        video.hidden = true;
        status.text = '';
      } else {
        videoGateEl.hidden = true;
        videoGateEl.style.opacity = '0';
        if (frameReady) {
          video.hidden = false;
          syncVideoRect(printing.alpha);
          if (lastStatusStr !== '') {
            lastStatusStr = '';
            status.text = '';
          }
        } else {
          video.hidden = true;
          const wanted = failed ? errorText : (hasPoster ? '' : 'Loading preview…');
          if (lastStatusStr !== wanted) {
            lastStatusStr = wanted;
            status.text = wanted;
          }
        }
      }

      videoCtrlEl.hidden = false;
      syncBottomBarRect(videoCtrlEl, portrait ? 784 : 764, printing.alpha);
      const vcRect = videoCtrlEl.getBoundingClientRect();
      primaryBarBottomLocal = vcRect.bottom - stageRect.top;

      const isPaused = videoGated || video.paused;
      if (isPaused !== lastPlayState) {
        lastPlayState = isPaused;
        vidToggleBtn.textContent = isPaused ? 'Play' : 'Pause';
        vidToggleBtn.setAttribute('aria-label', isPaused ? 'Play video' : 'Pause video');
        vidToggleBtn.setAttribute('aria-pressed', isPaused ? 'false' : 'true');
      }

      const ticks = video.currentTime || 0;
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const stampStr = `${formatClock(ticks)} / ${formatClock(duration)}`;
      if (stampStr !== lastStampStr) {
        lastStampStr = stampStr;
        vidTimeEl.textContent = stampStr;
      }
      if (document.activeElement !== vidSeekEl) {
        const ratio = duration > 0 ? clamp(ticks / duration) : 0;
        vidSeekEl.value = String(Math.round(ratio * 1000));
        vidSeekEl.setAttribute('aria-valuetext', stampStr);
      }

      vidSoundBtn.hidden = !ch.hasAudio;
      if (ch.hasAudio) {
        const soundStr = video.muted ? 'Sound off' : 'Sound on';
        if (soundStr !== lastSoundStr) {
          lastSoundStr = soundStr;
          vidSoundBtn.textContent = soundStr;
          vidSoundBtn.setAttribute('aria-label', video.muted ? 'Unmute video' : 'Mute video');
          vidSoundBtn.setAttribute('aria-pressed', video.muted ? 'false' : 'true');
        }
      }
    } else {
      video.hidden = true;
      videoPosterEl.hidden = true;
      videoPosterEl.style.opacity = '0';
      videoGateEl.hidden = true;
      videoGateEl.style.opacity = '0';
      videoCtrlEl.hidden = true;
      videoCtrlEl.style.opacity = '0';
      if (lastStatusStr !== '') {
        lastStatusStr = '';
        status.text = '';
      }
    }

    // Bottom-row plain-text view tabs positioned STRICTLY below castRoster/videoCtrl/sliderBar
    let viewBarBottomLocal = primaryBarBottomLocal;
    if (mode && ch.views) {
      viewBarEl.hidden = false;
      const viewY = portrait ? 854 : 822;
      const vGap = portrait ? 1 : ((!portrait && viewH <= 460) ? 3 : 7);
      syncBottomBarRect(viewBarEl, viewY, printing.alpha, primaryBarBottomLocal > 0 ? primaryBarBottomLocal + vGap : 0);
      const vbRect = viewBarEl.getBoundingClientRect();
      viewBarBottomLocal = vbRect.bottom - stageRect.top;
      // On portrait, dynamically place Pixi mobileCopy cleanly below viewBarEl with clear margin above Play CTA & gold rim
      if (portrait) {
        const vbWorld = printing.toLocal({ x: viewW / 2, y: viewBarBottomLocal + 4 });
        mobileCopy.position.set(1084, Math.max(ch.playUrl ? 954 : 990, vbWorld.y + 38));
      }
    } else {
      viewBarEl.hidden = true;
      viewBarEl.style.opacity = '0';
    }

    // Position left-page actionBar (or portrait footer actionBar strictly below mobileCopy and above bottom gold rim!)
    if (mode) {
      let minActTop = 0;
      if (portrait) {
        const hasDualAction = Boolean(ch && ch.playUrl && ch.secondaryUrl);
        const copyGlobal = printing.toGlobal({ x: 1084, y: mobileCopy.y + (hasDualAction ? 66 : 50) });
        minActTop = Math.max(viewBarBottomLocal + 8, copyGlobal.y + 10);
      }
      syncActionBarRect(printing.alpha, minActTop);
    }
  }

  return { c, update, format, layout };
}

function syncFocusChrome() {
  const inChapter = Boolean(mode);
  if (document.body) {
    document.body.classList.toggle('cg-focus-active', inChapter);
  }
  // Prevent retracted global header from trapping keyboard Tab stops while inside a chapter!
  const hdr = document.querySelector('.cg-hdr');
  if (hdr) {
    hdr.inert = inChapter;
    hdr.setAttribute('aria-hidden', inChapter ? 'true' : 'false');
  }
  const foot = document.querySelector('.cg-foot');
  if (foot) {
    foot.inert = inChapter;
    foot.setAttribute('aria-hidden', inChapter ? 'true' : 'false');
  }
  if (app && app.canvas) {
    const folded = Boolean(foldShow && foldShow.isActive());
    app.canvas.tabIndex = (inChapter || folded) ? -1 : 0;
  }
  if (inChapter) hideAllOpenPlayRibbonLinks();
}

function toggleVideo() {
  if (video.paused) video.play().catch(() => {});
  else video.pause();
}

function unload() {
  request++;
  video.pause();
  video.hidden = true;
  video.style.opacity = '0';
  video.dataset.box = '';
  frameReady = false;
  failed = false;
  video.onloadeddata = video.onerror = null;
  if (video.hasAttribute('src')) {
    video.removeAttribute('src');
    video.load();
  }
  activeMediaName = '';
}

function play(i, opts = {}) {
  const pushHistory = opts.pushHistory !== false;
  const skipLead = Boolean(opts.skipLead || opts.instant);
  const fromSpread = !mode;
  unload();
  chosen = clamp(i | 0, 0, CHAPTERS.length - 1);
  const ch = CHAPTERS[chosen];
  mode = 1;
  syncFocusChrome();
  goal = 1;
  replay = false;
  focus = -1;
  keyFocus = -1;

  if (opts.instant) {
    opening = 1;
    progress = 1;
    clickLead = 0;
    clickLeadMax = 0;
  } else if (fromSpread && !reduced && !skipLead) {
    clickLeadMax = clickLeadDur[chosen] || 0.2;
    clickLead = clickLeadMax;
    if (director) director.triggerClick(chosen);
  } else {
    clickLead = 0;
    clickLeadMax = 0;
    bookAudio.playPageTurn();
  }

  if (pushHistory && typeof history !== 'undefined' && typeof history.pushState === 'function') {
    const targetUrl = BASE_MOUNT + ch.slug + '/';
    if (location.pathname !== targetUrl) {
      try { history.pushState({ chapter: ch.slug }, '', targetUrl); } catch {}
    }
  }

  // Reset to each chapter's approved default view on open (Soi 8 -> Watch; Astroturfed -> Characters)
  if (ch.views) {
    chapterViews[ch.slug] = ch.defaultView;
  }
  story.format();

  const activeV = getActiveView(ch);
  if (activeV === 'watch') {
    loadChapterVideoIfNeeded(ch);
  }
  document.title = ch.title + ' · Chubby Boys Studios';
}

function returnHome(opts = {}) {
  const pushHistory = opts.pushHistory !== false;
  if (!mode) return;
  mode = 0;
  syncFocusChrome();
  clickLead = 0;
  clickLeadMax = 0;
  video.pause();
  video.hidden = true;
  actionBar.hidden = true;
  hideInteractiveOverlays();
  focus = -1;
  keyFocus = -1;
  bookAudio.playPageTurn();
  if (director) director.resetFromChapter();
  document.title = 'Chubby Boys Studios · Communitygeeks';
  if (pushHistory && typeof history !== 'undefined' && typeof history.pushState === 'function') {
    if (location.pathname !== BASE_MOUNT) {
      try { history.pushState({ chapter: null }, '', BASE_MOUNT); } catch {}
    }
  }
}

function getVariantBSafeTop() {
  return CG_VARIANT === 'b' ? 52 : 0;
}

function computeOverviewBookScale(w, h, isPort) {
  const safeTop = getVariantBSafeTop();
  const availH = Math.max(200, h - safeTop);
  return isPort
    ? Math.min(availH * 0.67 / H, w * 2.55 / W)
    : Math.min(w / W, availH / H);
}

function viewport() {
  if (document.body && document.body.classList.contains('cg-menu-open')) return;
  const dims = measureStage();
  viewW = dims.w;
  viewH = dims.h;
  const was = portrait;
  portrait = viewW / Math.max(1, viewH) < 1.04;

  if (viewW !== lastResizedW || viewH !== lastResizedH) {
    app.renderer.resize(viewW, viewH);
    lastResizedW = viewW;
    lastResizedH = viewH;
    resizeCount++;
  }

  bookScale = computeOverviewBookScale(viewW, viewH, portrait);
  maxPan = Math.max(0, (W - viewW / bookScale) / 2);
  pan = clamp(pan, -maxPan, maxPan);

  if (story) {
    story.c.pivot.set(portrait ? 1084 : 836, 470.5);
    story.c.position.set(viewW / 2, viewH / 2);
    story.c.scale.set(Math.min(viewW / (portrait ? 1090 : W), viewH / (portrait ? 1938 : H)));
    video.dataset.box = '';
    videoPosterEl.dataset.box = '';
    videoGateEl.dataset.box = '';
    videoCtrlEl.dataset.box = '';
    backBtnEl.dataset.box = '';
    nextBtnEl.dataset.box = '';
    actionBar.dataset.box = '';
    castStageEl.dataset.box = '';
    castRosterEl.dataset.box = '';
    viewBarEl.dataset.box = '';
    sliderEl.dataset.box = '';
    sliderBarEl.dataset.box = '';
    if (was !== portrait && mode) story.layout();
  }

  const safeTop = getVariantBSafeTop();
  const availH = Math.max(200, viewH - safeTop);
  if (hangingMob) {
    const mobScale = clamp(Math.min(viewW / 410, availH / 760), 0.68, 0.96);
    hangingMob.scale.set(mobScale);
    hangingMob.position.set(viewW / 2, safeTop + Math.max(36, availH * 0.068));
  }
  if (touchArrows) {
    touchArrows.position.set(viewW / 2, safeTop + availH * 0.945);
    touchArrows.scale.set(Math.min(1, viewW / 460));
  }
  if (mobileSoundSeal) {
    mobileSoundSeal.g.position.set(viewW - 34, viewH - 34);
    mobileSoundSeal.g.scale.set(0.86);
  }
}

function canvasPoint(e) {
  const r = app.canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function locate(e) {
  return book.toLocal(canvasPoint(e));
}

function hit(x, y) {
  if (y > H || y < 0 || x < 0 || x > W) return -1;
  if (Math.hypot(x - 1586, y - 886) <= 30) return 5;
  if (y > 837 && x > 831 && x < 1005) return 4;
  // Direct "Play now" crimson-gold ribbons under playable world title banners (The War of Songs & Soi 8)
  for (const cfg of BADGE_ANCHORS) {
    const ch = CHAPTERS[cfg.id];
    if (ch && ch.openBookPlayRibbon && ch.playUrl) {
      if (x >= cfg.x - 80 && x <= cfg.x + 80 && y >= cfg.y + 12 && y <= cfg.y + 54) {
        return 100 + cfg.id;
      }
    }
  }
  if (y < 360 && x < 496 && y > 20) return 1;
  if (x < 573 && y >= 361 && y < 824) return 2;
  if ((x > 1065 && y > 480 && y < 821) || (x > 1414 && y > 421 && y < 801)) return 3;
  if (y < 845 && ((x >= 486 && x <= 1648 && y > 185 && y < 517) || (x >= 562 && x <= 1084 && y > 371) || (y > 55 && x > 760 && x < 954))) return 0;
  return -1;
}

function pageAction(e) {
  const { x, y } = story.c.toLocal(canvasPoint(e));
  const ch = CHAPTERS[chosen];
  const activeV = getActiveView(ch);
  const hasVideo = activeV === 'watch' && Boolean(chapterVideoUrl(ch));
  if (!hasVideo) return '';
  if (x >= film.x && x <= film.x + film.w && y >= film.y && y <= film.y + film.h) return 'toggle';
  return '';
}

function skipIntroNow() {
  introSkipRequested = true;
  if (introRestTimer) {
    clearTimeout(introRestTimer);
    introRestTimer = null;
  }
  if (!introActive && !(foldShow && foldShow.isActive())) return;
  introActive = false;
  try { sessionStorage.setItem('cg_studio_intro_seen', '1'); } catch {}
  if (!waveBReady) return;
  if (foldShow && foldShow.isActive()) {
    foldShow.skipToOpen();
  }
  opening = 1;
  goal = 1;
  replay = false;
  logoDropT = 1;
  syncFocusChrome();
}

function activate(e) {
  if (introActive) {
    skipIntroNow();
    return;
  }
  if (mode) {
    const cmd = pageAction(e);
    if (cmd === 'toggle' && video.hasAttribute('src')) toggleVideo();
    return;
  }
  const pt = canvasPoint(e);
  if (foldShow && foldShow.isActive()) {
    foldShow.handleClick(pt);
    return;
  }
  if (portrait && Math.hypot(pt.x - (viewW - 34), pt.y - (viewH - 34)) <= 26) {
    bookAudio.toggle();
    return;
  }
  const p = book.toLocal(pt);
  const id = hit(p.x, p.y);
  if (id === 5) {
    bookAudio.toggle();
    return;
  }
  if (id >= 100) {
    const playCh = CHAPTERS[id - 100];
    if (playCh && playCh.playUrl) window.open(playCh.playUrl, '_blank', 'noopener');
    return;
  }
  if (id === 4) {
    if (foldShow) {
      foldShow.startFold(opening);
    } else {
      replay = true;
      goal = 0;
      bookAudio.playPaperRustle(0.9);
    }
  } else if (id >= 0) {
    play(id);
  }
}

function aim(e) {
  const pt = canvasPoint(e);
  const p = book.toLocal(pt);
  keyFocus = -1;
  if (pull) {
    const dx = e.clientX - pull.x, dy = e.clientY - pull.y;
    if (Math.hypot(dx, dy) > 6) pull.moved = true;
    if (pull.ribbon && pull.moved) {
      if (!pull.captured) {
        try { app.canvas.setPointerCapture(e.pointerId); pull.captured = true; } catch {}
      }
      // Pulling DOWN (dy > 0) folds the scenery directly with the finger or mouse!
      const pullDown = Math.max(0, dy);
      const maxPull = clamp(Math.min(bookScale * 165, Math.max(68, (viewH - pull.y) * 1.45)), 68, 165);
      goal = clamp(1 - pullDown / maxPull, 0, 1);
      opening = goal;
      bookAudio.playPaperRustle(0.35);
    } else if (portrait && pull.moved && Math.abs(dx) > Math.abs(dy) * 1.1) {
      pan = clamp(pull.pan - dx / bookScale, -maxPan, maxPan);
    }
    focus = -1;
    return;
  }
  if (e.pointerType === 'touch') {
    lastPointerTouch = true;
    return;
  }
  if (e.pointerType === 'mouse') {
    lastPointerTouch = false;
  }
  pointerX = clamp(pt.x / Math.max(1, viewW) * 2 - 1, -1, 1);
  pointerY = clamp(pt.y / Math.max(1, viewH) * 2 - 1, -1, 1);
  if (foldShow && foldShow.isActive()) {
    focus = -1;
    const fSt = foldShow.getState();
    app.canvas.style.cursor = (fSt.phase === 'closed_idle' || fSt.phase === 'painting') ? 'pointer' : 'default';
    return;
  }
  focus = mode ? -1 : hit(p.x, p.y);
  if (focus === 4 && foldShow) foldShow.preload();
  hoverNell = p.y > 388 && p.x < 940;
  app.canvas.style.cursor = mode
    ? (pageAction(e) ? 'pointer' : 'default')
    : focus === 4 ? 'grab' : focus < 0 ? (portrait ? 'grab' : 'default') : 'pointer';
}

function isChromeFocused(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(target.closest('.cg-hdr, .cg-foot, .cg-nav, .cg-mega, .studio-nav-btn, .studio-chapter-actions, .studio-video-controls, .studio-video-gate, .studio-open-play-hit, .studio-view-bar, .studio-cast-roster, .studio-cast-stage, .studio-slider, .studio-slider-bar, .studio-fold-controls'));
}

function bindEvents() {
  const cv = app.canvas;
  cv.onpointermove = aim;
  cv.onpointerleave = () => { focus = -1; pointerX = pointerY = 0; };
  cv.onpointerdown = e => {
    if (e.pointerType === 'touch') lastPointerTouch = true;
    else if (e.pointerType === 'mouse') lastPointerTouch = false;
    if (introActive) {
      e.preventDefault();
      skipIntroNow();
      return;
    }
    if (e.button !== 0 || pull) return;
    const p = locate(e);
    const isRibbon = !mode && !(foldShow && foldShow.isActive()) && hit(p.x, p.y) === 4;
    if (isRibbon) {
      if (foldShow) foldShow.preload();
      try { cv.setPointerCapture(e.pointerId); } catch {}
    }
    pull = { x: e.clientX, y: e.clientY, moved: false, ribbon: isRibbon, captured: isRibbon, id: e.pointerId, pan };
  };
  cv.onpointerup = e => {
    if (!pull || pull.id !== e.pointerId) return;
    const drag = pull;
    pull = null;
    if (drag.ribbon && drag.moved) {
      if (foldShow && opening <= 0.5) {
        // Release past halfway: continue smoothly from the EXACT current opening position (no jump back to 1!)
        replay = false;
        goal = opening;
        foldShow.startFold(opening);
      } else {
        // Release earlier: spring smoothly back to fully open
        goal = 1;
        replay = false;
      }
    }
    if (!drag.moved) activate(e);
  };
  cv.onpointercancel = () => { pull = null; goal = 1; };

  // Browser Back / Forward support for chapter URLs!
  window.addEventListener('popstate', () => {
    const idx = readChapterIndexFromLocation();
    if (idx >= 0) {
      play(idx, { pushHistory: false, skipLead: true });
    } else {
      returnHome({ pushHistory: false });
    }
  });

  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.body.classList.contains('cg-menu-open')) return;
    // Escape, Enter, Space skip straight to the open book during the opening intro!
    if (introActive && (e.key === 'Escape' || e.key === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      skipIntroNow();
      return;
    }
    // Escape MUST return to the open book from any chapter or closed-book fold state!
    if (e.key === 'Escape') {
      if (mode) {
        e.preventDefault();
        returnHome();
      } else if (foldShow && foldShow.isActiveOrLoading()) {
        e.preventDefault();
        foldShow.cancelOrUnfold();
      }
      return;
    }
    if (foldShow && foldShow.isActive() && (e.key === 'Enter' || e.code === 'Space')) {
      if (!isChromeFocused(e.target)) {
        e.preventDefault();
        foldShow.startUnfold();
        return;
      }
    }
    if (isChromeFocused(e.target)) return;
    const onCanvas = e.target === cv || e.target === document.body;
    if (!onCanvas) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const delta = e.key === 'ArrowLeft' ? -1 : 1;
      if (mode) { play((chosen + delta + CHAPTERS.length) % CHAPTERS.length); return; }
      keyFocus = keyFocus < 0 ? 0 : (keyFocus + delta + CHAPTERS.length) % CHAPTERS.length;
      focus = keyFocus;
      pan = clamp([0, -492, -500, 565][focus], -maxPan, maxPan);
    }
    if (e.key === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      if (mode) {
        const ch = CHAPTERS[chosen];
        if (getActiveView(ch) === 'watch' && chapterVideoUrl(ch)) toggleVideo();
      } else {
        play(keyFocus >= 0 ? keyFocus : 0);
      }
    }
    if (e.key.toLowerCase() === 'm') {
      const ch = CHAPTERS[chosen];
      if (mode && getActiveView(ch) === 'watch' && chapterVideoUrl(ch)) video.muted = !video.muted;
      else bookAudio.toggle();
    }
  });

  let resumeVideo = false;
  function suspendRender() {
    resumeVideo = mode && !video.paused;
    video.pause();
    bookAudio.suspend();
    if (foldShow) foldShow.suspendAudio();
    app.stop();
  }
  function resumeRender() {
    if (contextLost || document.hidden || isPausedOffscreen) return;
    if (resumeVideo && mode) video.play().catch(() => {});
    bookAudio.resume();
    app.start();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspendRender();
    else resumeRender();
  });
  window.addEventListener('pagehide', suspendRender);

  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver(entries => {
      const entry = entries[0];
      if (!entry) return;
      const visible = entry.isIntersecting && entry.intersectionRatio > 0;
      if (!visible && !isPausedOffscreen) {
        isPausedOffscreen = true;
        suspendRender();
      } else if (visible && isPausedOffscreen) {
        isPausedOffscreen = false;
        resumeRender();
      }
    }, { threshold: 0.01 });
    io.observe(stageEl);
  }

  cv.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    contextLost = true;
    app.stop();
    video.pause();
    bookAudio.suspend();
  });
  cv.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    if (app.renderer && typeof app.renderer.resetState === 'function') {
      try { app.renderer.resetState(); } catch {}
    }
    lastResizedW = 0;
    lastResizedH = 0;
    viewport();
    if (!document.hidden && !isPausedOffscreen) {
      app.start();
      bookAudio.resume();
    }
  });

  window.addEventListener('resize', viewport);
}

function exposeInspectionApi() {
  window.__STUDIO_BOOK__ = {
    getState: () => {
      const r = stageEl.getBoundingClientRect();
      const ch = CHAPTERS[chosen];
      return {
        variant: CG_VARIANT,
        tier: perfTier,
        assetScale,
        opening: Number(opening.toFixed(3)),
        logoDropT: Number(logoDropT.toFixed(3)),
        introActive,
        mode,
        chosen,
        currentSlug: mode ? ch.slug : null,
        chapterUrl: mode ? BASE_MOUNT + ch.slug + '/' : BASE_MOUNT,
        openBookBadges: spread ? spread.getBadgesState() : [],
        activeView: mode ? getActiveView(ch) : null,
        backBtnLabel: backBtnEl.textContent,
        nextBtnLabel: nextBtnEl.textContent,
        openPlayHref: (() => {
          for (const el of openPlayLinks.values()) {
            if (!el.hidden) return el.href;
          }
          return null;
        })(),
        openPlayLinks: Array.from(openPlayLinks.values())
          .filter(el => !el.hidden)
          .map(el => ({ slug: el.dataset.slug, href: el.href })),
        chapterPlayVisible: Boolean(mode && !chapterPlayBtnEl.hidden),
        chapterPlayHref: !chapterPlayBtnEl.hidden ? chapterPlayBtnEl.href : null,
        secondaryHref: !secondaryLinkEl.hidden ? secondaryLinkEl.href : null,
        videoGateLabel: videoGateLabelEl ? videoGateLabelEl.textContent : null,
        videoGated,
        saveData,
        reduced,
        castStage: {
          visible: Boolean(mode && !castStageEl.hidden),
          gameKey: castStageState.gameKey,
          entryId: castStageState.entryId,
          name: castNameEl.textContent,
          role: castRoleEl.textContent,
          move: castMoveEl.textContent,
          moveCount: castStageState.moveCount,
          loadedActors: Object.keys(castActorCache),
          playVisible: Boolean(mode && !castStageEl.hidden && !castPlayEl.hidden),
        },
        sliderVisible: Boolean(mode && !sliderEl.hidden),
        sliderSplit: astroturfedSplit,
        statusText: statusLineEl.textContent,
        progress: Number(progress.toFixed(3)),
        clickLead: Number(clickLead.toFixed(3)),
        focus,
        portrait,
        frameReady,
        activeMedia: activeMediaName,
        videoTime: Number((video.currentTime || 0).toFixed(3)),
        tickerStarted: !!(app.ticker && app.ticker.started),
        isPausedOffscreen,
        resizeCount,
        canvasCount: document.querySelectorAll('canvas').length,
        stageRect: { width: Math.round(r.width), height: Math.round(r.height) },
        bookScale: Number(bookScale.toFixed(4)),
        castleParallax: { x: Number(lastCastleParX.toFixed(4)), y: Number(lastCastleParY.toFixed(4)) },
        pointerSettled: Math.abs(cameraX - pointerX) < 0.0006 && Math.abs(cameraY - pointerY) < 0.0006,
        gpuTextureMB: Number((gpuTextureBytes / 1048576).toFixed(2)),
        director: director ? director.getDebugState() : null,
        env: envSys ? envSys.getDebugState() : null,
        audio: bookAudio.getState(),
        audioState: bookAudio.getState().state,
        foldState: foldShow ? foldShow.getState() : { phase: 'open', foldShut: 0, inkT: 0, assetsLoaded: false },
      };
    },
    worldToClient: (wx, wy) => {
      const g = book.toGlobal({ x: wx, y: wy });
      const r = app.canvas.getBoundingClientRect();
      return { x: r.left + g.x, y: r.top + g.y };
    },
    setPointerNorm: (nx, ny) => {
      pointerX = clamp(nx, -1, 1);
      pointerY = clamp(ny, -1, 1);
    },
    openChapter: i => play(clamp(i | 0, 0, CHAPTERS.length - 1)),
    returnHome,
    foldBook: (startOpening = opening) => foldShow && foldShow.startFold(startOpening),
    openBook: () => foldShow && foldShow.startUnfold(),
    preloadFold: () => foldShow && foldShow.preload(),
    replayInk: () => foldShow && foldShow.replayInk(),
    setManualClock: enabled => {
      if (enabled) app.stop();
      else if (!document.hidden && !isPausedOffscreen && !contextLost) app.start();
    },
    stepFrame: dtSec => {
      tick({ deltaMS: Math.max(1, (Number(dtSec) || 0.016) * 1000) });
      app.renderer.render(app.stage);
    },
    setView: v => setChapterView(CHAPTERS[chosen].slug, v),
    selectCast: (entryId, triggerIntro = false) => {
      const ch = CHAPTERS[chosen];
      if (ch && ch.castGame) selectCastMember(ch.castGame, entryId, triggerIntro);
    },
    stepCast: delta => stepCastMember(delta),
    triggerMove: (normX = null) => triggerCastMove(normX),
    setSliderSplit: pct => setAstroturfedSplit(pct),
    setPan: p => { pan = clamp(Number(p) || 0, -maxPan, maxPan); },
    triggerSharedMoment: kind => director && director.triggerSharedMoment(kind || null),
    triggerGust: s => envSys && envSys.triggerGust(s || 1.0),
    toggleAudio: () => bookAudio.toggle(),
    chapters: CHAPTERS.map(c => ({
      slug: c.slug,
      title: c.title,
      blurb: c.blurb.replace(/\n/g, ' '),
      playUrl: c.playUrl,
      statusText: c.statusText,
    })),
  };
}

function tick(clock) {
  if (contextLost || document.hidden || isPausedOffscreen) return;
  const dt = Math.min(0.05, clock.deltaMS / 1000);
  if (!reduced) time += dt;

  const foldActive = Boolean(foldShow && foldShow.isActive());
  const foldLoadingHold = Boolean(foldShow && foldShow.isActiveOrLoading() && !foldActive && goal < 0.99);
  if (foldActive) {
    opening = foldShow.getSceneryOpening();
  } else if (pull && pull.ribbon && pull.moved) {
    opening = goal;
  } else if (foldLoadingHold) {
    opening = goal;
  } else {
    const speed = goal === 0 ? 1.7 : 1.04;
    opening = reduced ? goal : opening + clamp(goal - opening, -dt * speed, dt * speed);
    if (replay && opening <= 0) {
      replay = false;
      goal = 1;
    }
  }

  let leadAntic = 0;
  if (mode && clickLead > 0) {
    clickLead = Math.max(0, clickLead - dt);
    leadAntic = 0.08 * (1 - clickLead / Math.max(0.01, clickLeadMax));
    if (clickLead === 0) bookAudio.playPageTurn();
  } else {
    progress = reduced ? mode : clamp(progress + (mode ? 1 : -1) * dt * 1.28);
  }

  if (!progress && !mode && keyFocus >= 0) focus = keyFocus;
  const zoom = ease(progress / 0.83);
  const cx = [845, 426, 319, 1410][chosen];
  const cy = [391, 191, 578, 628][chosen];

  const damp = Math.min(1, dt * 5.2);
  cameraX = Math.abs(pointerX - cameraX) < 0.0005 ? pointerX : mix(cameraX, pointerX, damp);
  cameraY = Math.abs(pointerY - cameraY) < 0.0005 ? pointerY : mix(cameraY, pointerY, damp);

  const extra = reduced || portrait ? 0 : 0.006;
  const totalZoom = Math.min(1, zoom + leadAntic);

  const safeTopNow = getVariantBSafeTop() * (1 - totalZoom);
  const availHNow = viewH - safeTopNow;
  // On mobile portrait, rest the open book slightly lower so the hanging logo + Nano Banana ink subtitle sit in clear sky ABOVE CI's rocket!
  const centerY = safeTopNow + availHNow * (portrait ? mix(0.585, 0.5, totalZoom) : 0.5);

  const openScaleNow = bookScale * (1 + extra + totalZoom * 1.83);
  const halfW = W / (2 * (1 + extra + totalZoom * 1.83));
  const halfH = H / (2 * (1 + extra + totalZoom * 1.83));
  const openPivotX = clamp(mix(836 + pan + cameraX * extra * 520, cx, totalZoom), portrait ? 0 : halfW, portrait ? W : W - halfW);
  const openPivotY = clamp(mix(470.5 + cameraY * extra * 290, cy, totalZoom), halfH, H - halfH);
  const openPosX = viewW / 2;
  const openPosY = centerY;

  book.scale.set(openScaleNow);
  book.pivot.set(openPivotX, openPivotY);
  book.position.set(openPosX, openPosY);

  if (foldShow) {
    foldShow.update(dt, time, viewW, viewH, getVariantBSafeTop(), portrait, {
      scale: openScaleNow,
      pivotX: openPivotX,
      pivotY: openPivotY,
      posX: openPosX,
      posY: openPosY,
    });
  }

  const hideLiveBook = Boolean(foldShow && foldShow.hidesOpenScene());
  scene.alpha = 1 - ease((progress - 0.32) / 0.44);
  scene.visible = !hideLiveBook && scene.alpha > 0;

  if (foldActive || opening < 0.5) {
    logoDropT = 0;
  } else if (!mode && opening >= 0.88) {
    logoDropT = reduced ? 1 : Math.min(1, logoDropT + dt / 0.36);
  }

  if (spread && scene.visible) {
    spread.update(time, opening, dt, focus, focus, cameraX, cameraY, progress, logoDropT);
  }
  if (!mode && progress < 0.65 && video.hasAttribute('src')) {
    unload();
  }
  if (story) {
    story.update(progress, dt);
  }
  const showMobHud = portrait && !mode && !foldActive && progress < 0.15;
  if (hangingMob) {
    const mobDrop = ease(logoDropT);
    hangingMob.visible = showMobHud && mobDrop > 0.01;
    hangingMob.alpha = mobDrop * (1 - ease(progress / 0.15));
    if (hangingMob.visible) {
      const safeTop = getVariantBSafeTop();
      const availH = Math.max(200, viewH - safeTop);
      const mobSwayX = reduced ? 0 : sin(time * 0.62) * 2.5;
      const mobRot = reduced ? 0 : sin(time * 0.54 + 0.4) * 0.009;
      hangingMob.position.set(viewW / 2 + mobSwayX, safeTop + Math.max(36, availH * 0.068) - (1 - mobDrop) * 90);
      hangingMob.rotation = mobRot;
    }
  }
  if (touchArrows) {
    touchArrows.visible = showMobHud;
  }
  if (mobileSoundSeal) {
    mobileSoundSeal.g.visible = showMobHud && opening > 0.95;
    mobileSoundSeal.sync(bookAudio.enabled, false);
    mobileSoundSeal.g.scale.set(0.86);
  }
}

function buildMobileHangingHud(parent) {
  const g = box(parent);
  const strings = add(g, new Graphics());
  const logoW = 166;
  const logoSp = tex.hangingLogo ? add(g, new Sprite(tex.hangingLogo)) : null;
  const logoH = logoSp ? Math.round(logoW * (logoSp.texture.height / logoSp.texture.width)) : 84;
  if (logoSp) {
    logoSp.anchor.set(0.5);
    logoSp.width = logoW;
    logoSp.height = logoH;
    logoSp.position.set(0, 0);
    const lx0 = -logoW * 0.5 + logoW * 0.288;
    const ly0 = -logoH * 0.5 + logoH * 0.058;
    const rx0 = -logoW * 0.5 + logoW * 0.774;
    const ry0 = -logoH * 0.5 + logoH * 0.152;
    strings
      .moveTo(lx0, -180).lineTo(lx0, ly0)
      .moveTo(rx0, -180).lineTo(rx0, ry0)
      .stroke({ color: 0xf4e3be, width: 1.4, alpha: 0.68 });
  }
  if (tex.hangingSubtitle) {
    const subSp = add(g, new Sprite(tex.hangingSubtitle));
    subSp.anchor.set(0.5);
    const subW = 204;
    const subH = Math.round(subW * (subSp.texture.height / subSp.texture.width));
    subSp.width = subW;
    subSp.height = subH;
    subSp.position.set(0, logoH * 0.5 + subH * 0.5 + 2);
  }
  g.visible = false;
  return g;
}

async function start() {
  const initDims = measureStage();
  const initPortrait = initDims.w / Math.max(1, initDims.h) < 1.04;
  const initialChapter = readChapterIndexFromLocation();
  const foldSuffix = perfTier === 'full' ? '' : '-half';

  // Mark static SR catalogue inert while interactive Pixi stage is active so hidden links never trap Tab focus
  const srCat = stageEl.querySelector('.studio-sr-catalogue');
  if (srCat) {
    srCat.inert = true;
    srCat.setAttribute('aria-hidden', 'true');
  }

  // First-visit closed-book 3D opening intro (skipped on direct chapter links, reduced-motion, data-saver, constrained, or repeat session visits)
  let introSeen = false;
  try { introSeen = sessionStorage.getItem('cg_studio_intro_seen') === '1'; } catch {}
  const wantIntro = initialChapter < 0 && !reduced && !saveData && !isConstrained &&
    params.get('skip_intro') !== '1' && (params.get('show_intro') === '1' || !introSeen);

  const bootEl = document.querySelector('#boot');
  if (wantIntro && bootEl) {
    bootEl.hidden = true;
  }

  // Early skip listeners active throughout intro boot & rest so click/tap/Enter/Space/Escape always skips cleanly
  function onEarlyPointerSkip(e) {
    if (e.pointerType === 'touch') lastPointerTouch = true;
    else if (e.pointerType === 'mouse') lastPointerTouch = false;
    if (introActive || wantIntro) {
      skipIntroNow();
    }
  }
  function onEarlyKeySkip(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if ((introActive || wantIntro) && (e.key === 'Escape' || e.key === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      skipIntroNow();
    }
  }
  if (wantIntro) {
    stageEl.addEventListener('pointerdown', onEarlyPointerSkip);
    document.addEventListener('keydown', onEarlyKeySkip);
  }

  const maxDpr = perfTier === 'full'
    ? Math.min(1.75, devicePixelRatio || 1, 2100 / Math.max(320, initDims.w))
    : perfTier === 'mobile'
      ? Math.min(2.25, devicePixelRatio || 1)
      : Math.min(1.5, devicePixelRatio || 1);

  await app.init({
    width: initDims.w,
    height: initDims.h,
    backgroundAlpha: 0,
    resolution: maxDpr,
    autoDensity: true,
    antialias: false,
    preference: 'webgl',
    autoStart: false,
  });

  lastResizedW = initDims.w;
  lastResizedH = initDims.h;
  stageEl.prepend(app.canvas);
  app.canvas.className = 'studio-canvas';
  app.canvas.tabIndex = 0;
  app.canvas.setAttribute('aria-label', 'Chubby Boys Studios interactive pop-up book');
  app.canvas.setAttribute('aria-describedby', 'hint');

  scene = box(app.stage);
  book = box(scene);
  book.pivot.set(W / 2, H / 2);

  if (typeof window.createFoldShow === 'function') {
    foldShow = window.createFoldShow({
      PIXI,
      app,
      stageEl,
      parent: app.stage,
      bleedLeftTex: null,
      bleedRightTex: null,
      bleedTopTex: null,
      bookAudio,
      reduced,
      isConstrained,
      getAssetTier: () => perfTier,
      onUnfolded: () => {
        introActive = false;
        goal = 1;
        opening = 1;
        replay = false;
        syncFocusChrome();
      },
      onFoldAborted: () => {
        introActive = false;
        goal = 1;
        replay = false;
        syncFocusChrome();
      },
    });
  }

  let tickerAdded = false;
  let introClosedAt = 0;

  // Wave A: preload core fold assets (omitting painter-hand-quill) with bounded 2200ms timeout
  const waveA = (wantIntro && foldShow)
    ? foldShow.preload(2200, { includeHand: false }).then(ok => {
        if (!ok || introSkipRequested) return false;
        viewport();
        if (!foldShow.startClosed()) return false;
        introActive = true;
        opening = 0;
        goal = 1;
        logoDropT = 0;
        introClosedAt = performance.now();
        if (!tickerAdded) {
          app.ticker.maxFPS = 60;
          app.ticker.add(tick);
          tickerAdded = true;
        }
        tick({ deltaMS: 16 });
        app.renderer.render(app.stage);
        if (!document.hidden && !isPausedOffscreen) app.start();
        return true;
      }).catch(() => false)
    : Promise.resolve(false);

  // Wave B: load open-book plates, character atlases, env atlas, and hanging logo/subtitle in parallel
  const plateKeys = initialChapter >= 0
    ? ['base', 'woods-clean', initPortrait ? 'pocket' : 'leaf']
    : ['base', 'woods-clean'];

  const waveB = Promise.all([
    document.fonts.load('italic 40px Book').catch(() => {}),
    document.fonts.load('650 25px "Atkinson Hyperlegible Next"').catch(() => {}),
    ...plateKeys.map(async key => {
      const im = await loadImage(plateUrl(key));
      img[key === 'woods-clean' ? 'woods' : key] = im;
    }),
    loadImage(`${SHARED_BASE}studio-fold/hanging-logo${foldSuffix}.webp`).then(im => {
      const res = im.naturalWidth / 240;
      tex.hangingLogo = new Texture({ source: new ImageSource({ resource: im, resolution: res }) });
      gpuTextureBytes += im.naturalWidth * im.naturalHeight * 4;
    }).catch(() => {}),
    loadImage(`${SHARED_BASE}studio-fold/hanging-subtitle${foldSuffix}.webp`).then(im => {
      const res = im.naturalWidth / 266;
      tex.hangingSubtitle = new Texture({ source: new ImageSource({ resource: im, resolution: res }) });
      gpuTextureBytes += im.naturalWidth * im.naturalHeight * 4;
    }).catch(() => {}),
    loadGridAtlas('nell'),
    loadGridAtlas('mali'),
    loadGridAtlas('ci'),
    loadGridAtlas('plume'),
    loadEnvAtlas(),
  ]);

  const [introStarted] = await Promise.all([waveA, waveB]);

  await buildPlates();
  if (foldShow) {
    foldShow.setBleedTextures(tex.bleedLeft, tex.bleedRight, tex.portraitSkyVeil);
  }
  spread = makeSpread(book);
  story = buildChapter(app.stage);
  hangingMob = buildMobileHangingHud(app.stage);
  touchArrows = type(app.stage, '‹     Swipe to explore the book     ›', 0, 0, 20, ivory);
  mobileSoundSeal = buildSoundSeal(app.stage);
  mobileSoundSeal.g.visible = false;

  waveBReady = true;
  viewport();
  // On mobile portrait root visits, open centered on The War of Songs (the featured playable release)
  if (portrait && initialChapter < 0) {
    pan = 0;
  }
  if (wantIntro) {
    stageEl.removeEventListener('pointerdown', onEarlyPointerSkip);
    document.removeEventListener('keydown', onEarlyKeySkip);
  }
  bindEvents();
  exposeInspectionApi();

  if (initialChapter >= 0) {
    logoDropT = 1;
    opening = 1;
    try {
      const chInit = CHAPTERS[initialChapter];
      history.replaceState({ chapter: null }, '', BASE_MOUNT);
      history.pushState({ chapter: chInit.slug }, '', BASE_MOUNT + chInit.slug + '/');
    } catch {}
    play(initialChapter, { pushHistory: false, instant: true });
    story.update(1);
  } else {
    syncFocusChrome();
  }

  if (!tickerAdded) {
    app.ticker.maxFPS = 60;
    app.ticker.add(tick);
    tickerAdded = true;
  }
  if (bootEl) bootEl.remove();

  if (introStarted && foldShow) {
    try { sessionStorage.setItem('cg_studio_intro_seen', '1'); } catch {}
    if (introSkipRequested || !introActive) {
      skipIntroNow();
    } else {
      const restLeft = Math.max(0, 600 - (performance.now() - introClosedAt));
      introRestTimer = setTimeout(() => {
        introRestTimer = null;
        if (introActive && !introSkipRequested && foldShow) {
          foldShow.startUnfold({ silent: true });
        }
      }, restLeft);
    }
    if (!document.hidden && !isPausedOffscreen) app.start();
  } else {
    // Fallback / non-intro boot: normal pop-up open (or instant for reduced motion / chapter link / early skip)
    introActive = false;
    if (introSkipRequested) {
      opening = 1;
      goal = 1;
      logoDropT = 1;
    } else if (reduced || initialChapter >= 0) {
      opening = 1;
      goal = 1;
      logoDropT = 1;
    } else {
      opening = 0;
      goal = 1;
      logoDropT = 0;
    }
    if (!document.hidden && !isPausedOffscreen) app.start();
  }
}

start().catch(e => {
  console.error(e);
  const boot = document.querySelector('#boot');
  if (boot) boot.textContent = 'The book could not open. Please use a WebGL-enabled browser.';
});
