// Communitygeeks Studio Showcase (/studio/) interactions.
// Progressive enhancement: degrades cleanly without JavaScript or when reduced motion is requested.
(() => {
  const root = document.documentElement;
  root.classList.add('js');

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery.matches;
  const smoothBehavior = () => (reducedMotion ? 'auto' : 'smooth');

  const hydrateVideo = (video, options = {}) => {
    if (!video) return false;
    const { forcePlay = false } = options;
    let hydratedNow = false;
    if (!video.getAttribute('src') && video.dataset.src) {
      video.setAttribute('src', video.dataset.src);
      video.preload = 'metadata';
      video.load();
      hydratedNow = true;
    }
    if (forcePlay || (video.dataset.autoplay === '1' && !reducedMotion)) {
      video.play().catch(() => {});
    }
    return hydratedNow;
  };

  // 1. World Strip Anchor Jump Rail
  const initWorldJumps = () => {
    document.querySelectorAll('.world-strip [data-world-jump], .world-strip a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (event) => {
        const href = link.getAttribute('href') || '';
        if (!href.startsWith('#') || href.length < 2) return;
        const target = document.querySelector(href);
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: smoothBehavior(), block: 'start' });
        const heading = target.querySelector('h2') || target;
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      });
    });
  };

  // 2. Spawn-Inspired CI Two-Door Drop-In (#studio-dropin)
  const STUDIO_FALLBACK_DECK = [
    {
      id: 'astroturfed-scrubber',
      track: 'ai',
      meta: 'Flagship · Astroturfed',
      title: 'Scrub blockout to painted room',
      hook: 'Drag the 20-degree orthographic 3D blockout against the final painted room.',
      action: 'Open the room scrubber',
      href: '#studio-scrubber',
      target: '#studio-scrubber',
      split: 85
    },
    {
      id: 'soi8-play',
      track: 'gaming',
      meta: 'Playable Bangkok demo · Spawn',
      title: 'Play Eighth Street: World Brawl',
      hook: 'Drop straight into our neon Bangkok co-op demo in your browser on Spawn.',
      action: 'Play Bangkok demo',
      href: 'https://www.spawn.co/@detherion/soi-8-world-brawl',
      external: true
    },
    {
      id: 'noel-chapter',
      track: 'ai',
      meta: 'Three.js painterly 3D · Alsace',
      title: 'See Noël: The Fight for Christmas',
      hook: 'Built from real photos of snow-covered Alsatian vineyards and Hunawihr church.',
      action: 'Jump to Noël 3D',
      href: '#world-noel',
      target: '#world-noel'
    },
    {
      id: 'cast-lash',
      track: 'ai',
      meta: '12-character cast · Noël 3D',
      title: 'Inspect Ice Mage Lash',
      hook: 'Lineless painterly 3D opponent built for snowy vineyard duels.',
      action: 'Focus Lash in the cast',
      href: '#studio-cast',
      target: '#studio-cast',
      filterCast: 'noel',
      focusCast: 'lash'
    }
  ];

  const initStudioDropIn = () => {
    const section = document.getElementById('studio-dropin');
    if (!section) return;

    const dealBtn = section.querySelector('[data-deal-doors]');
    const statusEl = section.querySelector('[data-dropin-status]');
    const doorEls = [...section.querySelectorAll('.door-card')];
    if (doorEls.length < 2) return;

    const parseDeck = () => {
      const dataEl = document.getElementById('studio-dropin-data');
      if (!dataEl) return STUDIO_FALLBACK_DECK;
      try {
        const parsed = JSON.parse(dataEl.textContent || '');
        const list = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed.items)
            ? parsed.items
            : Array.isArray(parsed.doors)
              ? parsed.doors
              : [];
        return list.length >= 2 ? list : STUDIO_FALLBACK_DECK;
      } catch {
        return STUDIO_FALLBACK_DECK;
      }
    };

    const deck = parseDeck();
    const pairKey = (a, b) => [a.id || a.title, b.id || b.title].sort().join('::');
    const titleKey = (a, b) => [String(a || '').trim(), String(b || '').trim()].sort().join('::');

    const buildPairs = (items) => {
      const gaming = items.filter((item) => item.track === 'gaming');
      const ai = items.filter((item) => item.track === 'ai');
      const pairs = [];
      const minTrack = Math.min(gaming.length, ai.length);
      for (let i = 0; i < minTrack; i += 1) {
        pairs.push([gaming[i], ai[i]]);
      }
      const leftover = [
        ...gaming.slice(minTrack),
        ...ai.slice(minTrack),
        ...items.filter((item) => item.track !== 'gaming' && item.track !== 'ai')
      ];
      for (let i = 0; i + 1 < leftover.length; i += 2) {
        pairs.push([leftover[i], leftover[i + 1]]);
      }
      if (gaming.length >= 2 && ai.length >= 2) {
        for (let i = 0; i < minTrack; i += 1) {
          const candidate = [gaming[i], ai[(i + 1) % ai.length]];
          const key = pairKey(candidate[0], candidate[1]);
          if (!pairs.some((p) => pairKey(p[0], p[1]) === key)) {
            pairs.push(candidate);
          }
        }
      }
      if (!pairs.length && items.length >= 2) {
        pairs.push([items[0], items[1]]);
      }
      return pairs;
    };

    const pairs = buildPairs(deck);
    let pairIndex = 0;
    const initialDomTitles = doorEls.slice(0, 2).map((el) => {
      const t = el.querySelector('[data-door-title]');
      return t ? t.textContent : '';
    });
    let lastKey = pairKey(pairs[0][0], pairs[0][1]);
    let lastTitleKey = titleKey(initialDomTitles[0], initialDomTitles[1]);

    const applyDoor = (el, item, slotIndex, animate) => {
      const track = item.track || (slotIndex === 0 ? 'gaming' : 'ai');
      const focusCast = item.focusCast || item.focus_cast || '';
      const filterCast = item.filterCast || item.filter_cast || '';
      const ctaText = item.action !== undefined ? item.action : item.cta;
      el.dataset.track = track;
      el.setAttribute('href', item.href || item.target || '#world-soi8');

      if (item.external) {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener');
      } else {
        el.removeAttribute('target');
        el.removeAttribute('rel');
      }

      if (item.target) el.dataset.target = item.target;
      else delete el.dataset.target;

      if (focusCast) el.dataset.focusCast = focusCast;
      else delete el.dataset.focusCast;

      if (filterCast) el.dataset.filterCast = filterCast;
      else delete el.dataset.filterCast;

      if (item.split !== undefined && item.split !== null && item.split !== '') {
        el.dataset.split = String(item.split);
      } else {
        delete el.dataset.split;
      }

      const metaEl = el.querySelector('[data-door-meta]');
      const titleEl = el.querySelector('[data-door-title]');
      const hookEl = el.querySelector('[data-door-hook]');
      const ctaEl = el.querySelector('[data-door-cta]');

      if (metaEl && item.meta !== undefined) metaEl.textContent = item.meta;
      if (titleEl && item.title !== undefined) titleEl.textContent = item.title;
      if (hookEl && item.hook !== undefined) hookEl.textContent = item.hook;
      if (ctaEl && ctaText !== undefined) ctaEl.textContent = ctaText;

      if (animate && !reducedMotion) {
        el.classList.remove('is-dealing');
        void el.offsetWidth;
        el.classList.add('is-dealing');
      }
    };

    const pickNextPair = () => {
      if (pairs.length <= 1) return pairs[0];
      let nextIdx = (pairIndex + 1) % pairs.length;
      let guard = 0;
      while (
        (pairKey(pairs[nextIdx][0], pairs[nextIdx][1]) === lastKey ||
          titleKey(pairs[nextIdx][0].title, pairs[nextIdx][1].title) === lastTitleKey) &&
        guard < pairs.length
      ) {
        nextIdx = (nextIdx + 1) % pairs.length;
        guard += 1;
      }
      pairIndex = nextIdx;
      const chosen = pairs[pairIndex];
      lastKey = pairKey(chosen[0], chosen[1]);
      lastTitleKey = titleKey(chosen[0].title, chosen[1].title);
      return chosen;
    };

    if (dealBtn) {
      dealBtn.addEventListener('click', () => {
        const nextPair = pickNextPair();
        applyDoor(doorEls[0], nextPair[0], 0, true);
        applyDoor(doorEls[1], nextPair[1], 1, true);
        if (statusEl) {
          statusEl.textContent = `Showing: ${nextPair[0].title} or ${nextPair[1].title} (${deck.length} doors in the deck)`;
        }
        if (!reducedMotion) {
          dealBtn.classList.add('is-spinning');
          window.setTimeout(() => dealBtn.classList.remove('is-spinning'), 260);
        }
      });
    }

    doorEls.forEach((door) => {
      door.addEventListener('click', (event) => {
        const targetSel = door.dataset.target || door.getAttribute('href') || '';
        if (!targetSel.startsWith('#') || targetSel.length < 2) return;

        const targetEl = document.querySelector(targetSel);
        if (!targetEl) return;

        event.preventDefault();
        targetEl.scrollIntoView({ behavior: smoothBehavior(), block: 'start' });

        if (door.dataset.focusCast || door.dataset.filterCast) {
          const castSection = document.getElementById('studio-cast');
          if (castSection) {
            castSection.dispatchEvent(
              new CustomEvent('cg:focus-cast', {
                detail: {
                  filter: door.dataset.filterCast || '',
                  id: door.dataset.focusCast || ''
                }
              })
            );
          }
        }

        if (door.dataset.split) {
          const scrubber = document.getElementById('studio-scrubber');
          if (scrubber) {
            scrubber.dispatchEvent(
              new CustomEvent('cg:scrub', { detail: { split: Number(door.dataset.split) } })
            );
          }
        }

        if (!targetEl.hasAttribute('tabindex')) {
          targetEl.setAttribute('tabindex', '-1');
        }
        targetEl.focus({ preventScroll: true });
      });
    });
  };

  // 3. Executive Share Button ([data-copy-studio-url]) with honest failure fallback
  const copyText = async (text) => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return false;
      }
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = Boolean(document.execCommand && document.execCommand('copy'));
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  };

  const initCopyStudioUrl = () => {
    const buttons = [...document.querySelectorAll('[data-copy-studio-url]')];
    if (!buttons.length) return;

    buttons.forEach((btn) => {
      let timerId = 0;
      const container = btn.closest('.studio-hero-copy, .studio-closing-main, section') || document;
      const statusEl = container.querySelector('[data-copy-status]');
      const fallbackEl = container.querySelector('.studio-copy-fallback') || document.querySelector('.studio-copy-fallback');
      const fallbackInput = fallbackEl ? fallbackEl.querySelector('.studio-copy-input') : null;

      btn.addEventListener('click', async () => {
        const url = btn.dataset.copyStudioUrl || 'https://communitygeeks.ai/studio/';
        const copiedLabel = btn.dataset.copiedMessage || 'Studio link copied';
        const fallbackLabel = btn.dataset.failedMessage || 'Copy link below';
        const ok = await copyText(url);

        if (timerId) window.clearTimeout(timerId);

        if (ok) {
          if (fallbackEl) fallbackEl.hidden = true;
          btn.classList.add('is-copied');
          if (statusEl) {
            statusEl.textContent = '';
            window.requestAnimationFrame(() => {
              statusEl.textContent = copiedLabel;
            });
          }
          timerId = window.setTimeout(() => {
            btn.classList.remove('is-copied');
          }, 2400);
        } else {
          btn.classList.remove('is-copied');
          if (statusEl) {
            statusEl.textContent = '';
            window.requestAnimationFrame(() => {
              statusEl.textContent = fallbackLabel;
            });
          }
          if (fallbackEl) {
            fallbackEl.hidden = false;
            if (fallbackInput) {
              fallbackInput.value = url;
              fallbackInput.focus();
              fallbackInput.select();
            }
          }
        }
      });
    });
  };

  // 4. Lazy-Loading & Offscreen Guard for Chapter Gameplay Videos (.world-video-box)
  const initWorldVideos = () => {
    const boxes = [...document.querySelectorAll('.world-video-box')];
    if (!boxes.length) return;

    const controllers = [];

    boxes.forEach((box) => {
      const video = box.querySelector('video');
      if (!video) return;

      const playBtn = box.querySelector('.world-play-btn');
      const playLabel = playBtn ? playBtn.querySelector('[data-play-label]') : null;

      const state = {
        box,
        video,
        playBtn,
        userPaused: false,
        userExplicitPlay: false,
        inView: false
      };

      const syncButton = (isPlaying) => {
        if (!playBtn) return;
        const pauseText = playBtn.dataset.labelPause || 'Pause reel';
        const playText = playBtn.dataset.labelPlay || 'Play reel';
        playBtn.dataset.state = isPlaying ? 'playing' : 'paused';
        playBtn.setAttribute('aria-pressed', String(!isPlaying));
        playBtn.setAttribute('aria-label', isPlaying ? pauseText : playText);
        if (playLabel) playLabel.textContent = isPlaying ? pauseText : playText;
      };

      const pauseAtStart = () => {
        video.removeAttribute('autoplay');
        video.autoplay = false;
        video.pause();
        try {
          video.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata loads.
        }
        syncButton(false);
      };

      state.syncButton = syncButton;
      state.pauseAtStart = pauseAtStart;

      video.addEventListener('play', () => {
        if (reducedMotion && !state.userExplicitPlay) {
          pauseAtStart();
          return;
        }
        syncButton(true);
      });
      video.addEventListener('pause', () => syncButton(false));
      video.addEventListener('click', () => {
        if (!video.getAttribute('src') && video.dataset.src) {
          state.userPaused = false;
          state.userExplicitPlay = true;
          hydrateVideo(video, { forcePlay: true });
        }
      });

      if (reducedMotion) {
        pauseAtStart();
        video.addEventListener('loadedmetadata', () => {
          if (reducedMotion && !state.userExplicitPlay) pauseAtStart();
        }, { once: true });
      } else {
        syncButton(!video.paused && Boolean(video.getAttribute('src')));
      }

      if (playBtn) {
        playBtn.addEventListener('click', () => {
          if (!video.getAttribute('src') && video.dataset.src) {
            state.userPaused = false;
            state.userExplicitPlay = true;
            hydrateVideo(video, { forcePlay: false });
            video.play().then(() => syncButton(true)).catch(() => syncButton(false));
            return;
          }
          if (video.paused) {
            state.userPaused = false;
            state.userExplicitPlay = true;
            video.play().then(() => syncButton(true)).catch(() => syncButton(false));
          } else {
            state.userPaused = true;
            state.userExplicitPlay = false;
            video.pause();
            syncButton(false);
          }
        });
      }

      controllers.push(state);
    });

    if ('IntersectionObserver' in window) {
      const byBox = new Map(controllers.map((c) => [c.box, c]));

      const hydrateObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const ctrl = byBox.get(entry.target);
            if (!ctrl) return;
            hydrateVideo(ctrl.video, { forcePlay: false });
            hydrateObserver.unobserve(entry.target);
          });
        },
        { rootMargin: '240px 0px', threshold: 0.01 }
      );

      const playbackObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const ctrl = byBox.get(entry.target);
            if (!ctrl) return;
            const visible = entry.isIntersecting && entry.intersectionRatio >= 0.15;
            ctrl.inView = visible;
            if (!visible) {
              if (!ctrl.video.paused) ctrl.video.pause();
            } else if (!ctrl.userPaused && !reducedMotion) {
              if (!ctrl.video.getAttribute('src') && ctrl.video.dataset.src) {
                hydrateVideo(ctrl.video, { forcePlay: true });
              } else {
                ctrl.video.play().catch(() => ctrl.syncButton(false));
              }
            }
          });
        },
        { threshold: [0, 0.15, 0.25] }
      );

      controllers.forEach((ctrl) => {
        if (!ctrl.video.getAttribute('src') && ctrl.video.dataset.src) {
          hydrateObserver.observe(ctrl.box);
        }
        playbackObserver.observe(ctrl.box);
      });
    } else {
      controllers.forEach((ctrl) => hydrateVideo(ctrl.video, { forcePlay: false }));
    }

    motionQuery.addEventListener('change', (event) => {
      reducedMotion = event.matches;
      controllers.forEach((ctrl) => {
        if (reducedMotion) {
          ctrl.pauseAtStart();
        } else if (ctrl.inView && !ctrl.userPaused && ctrl.video.getAttribute('src')) {
          ctrl.video.play().catch(() => ctrl.syncButton(false));
        }
      });
    });
  };

  // 5. Embedded Blockout-to-Paint Drag Scrubber (#studio-scrubber)
  const initStudioScrubber = () => {
    const scrubber = document.getElementById('studio-scrubber');
    if (!scrubber) return;

    const range = scrubber.querySelector('.scrub-range');
    const presets = [...scrubber.querySelectorAll('[data-scrub-preset]')];
    const readout = scrubber.querySelector('[data-scrub-readout]');

    const applySplit = (rawValue) => {
      const numeric = Number(rawValue);
      const clamped = Number.isFinite(numeric) ? Math.max(5, Math.min(95, Math.round(numeric))) : 50;
      scrubber.style.setProperty('--split', `${clamped}%`);

      if (range) {
        range.value = String(clamped);
        range.setAttribute('aria-valuetext', `${clamped}% blockout, ${100 - clamped}% painted room`);
      }

      if (readout) {
        readout.textContent = `${clamped}% blockout · ${100 - clamped}% painted`;
      }

      presets.forEach((btn) => {
        const presetVal = Number(btn.dataset.scrubPreset);
        btn.setAttribute('aria-pressed', String(presetVal === clamped));
      });
    };

    if (range) {
      range.addEventListener('input', () => applySplit(range.value));
      range.addEventListener('change', () => applySplit(range.value));
      range.addEventListener('pointerdown', () => scrubber.classList.add('is-dragging'));
      const endDrag = () => scrubber.classList.remove('is-dragging');
      range.addEventListener('pointerup', endDrag);
      range.addEventListener('pointercancel', endDrag);
      range.addEventListener('blur', endDrag);
    }

    presets.forEach((btn) => {
      btn.addEventListener('click', () => {
        applySplit(btn.dataset.scrubPreset);
        if (range) range.focus({ preventScroll: true });
      });
    });

    scrubber.addEventListener('cg:scrub', (event) => {
      if (event.detail && event.detail.split !== undefined) {
        applySplit(event.detail.split);
      }
    });

    applySplit(range ? range.value : 50);
  };

  // 6. 13-Character 4-World Cast Inspector (#studio-cast) + Delegated Deep-Links
  const initStudioCast = () => {
    const section = document.getElementById('studio-cast');
    if (!section) return;

    const filterBtns = [...section.querySelectorAll('[data-cast-filter]')];
    const rosterBtns = [...section.querySelectorAll('.studio-cast-btn')];
    const spotlight = section.querySelector('.studio-cast-spotlight');
    if (!rosterBtns.length || !spotlight) return;

    const spotAvif = spotlight.querySelector('[data-spotlight-avif]');
    const spotImg = spotlight.querySelector('[data-spotlight-img]');
    const spotGame = spotlight.querySelector('[data-spotlight-game]');
    const spotName = spotlight.querySelector('[data-spotlight-name]');
    const spotRole = spotlight.querySelector('[data-spotlight-role]');
    const spotRig = spotlight.querySelector('[data-spotlight-rig]');
    const spotGate = spotlight.querySelector('[data-spotlight-gate]');

    let activeBtn = rosterBtns.find((btn) => btn.getAttribute('aria-pressed') === 'true') || rosterBtns[0];

    const selectCast = (btn, animate) => {
      if (!btn) return;
      activeBtn = btn;

      rosterBtns.forEach((item) => {
        const on = item === btn;
        item.classList.toggle('is-active', on);
        item.setAttribute('aria-pressed', String(on));
      });

      const data = btn.dataset;
      const thumbImg = btn.querySelector('img');
      const thumbAvif = btn.querySelector('source[type="image/avif"]');
      const nextImg = data.img || (thumbImg ? thumbImg.getAttribute('src') : '');
      const nextAvif = data.avif || (thumbAvif ? thumbAvif.getAttribute('srcset') : '');

      spotlight.dataset.game = data.game || 'soi8';

      if (spotAvif) {
        if (nextAvif) spotAvif.setAttribute('srcset', nextAvif);
        else spotAvif.removeAttribute('srcset');
      }
      if (spotImg && nextImg) {
        spotImg.removeAttribute('srcset');
        spotImg.setAttribute('src', nextImg);
        spotImg.setAttribute('alt', data.alt || `${data.name || 'Character'} from ${data.gameLabel || 'Chubby Boys Studios'}`);
      }
      if (spotGame && data.gameLabel) spotGame.textContent = data.gameLabel;
      if (spotName && data.name) spotName.textContent = data.name;
      if (spotRole && data.role) spotRole.textContent = data.role;
      if (spotRig && data.rig) spotRig.textContent = data.rig;
      if (spotGate && data.gate) spotGate.textContent = data.gate;

      if (animate && !reducedMotion) {
        spotlight.classList.remove('is-updating');
        void spotlight.offsetWidth;
        spotlight.classList.add('is-updating');
      }
    };

    const applyFilter = (filterKey) => {
      filterBtns.forEach((btn) => {
        const on = (btn.dataset.castFilter || 'all') === filterKey;
        if (btn.getAttribute('role') === 'tab' || btn.hasAttribute('aria-selected')) {
          btn.setAttribute('aria-selected', String(on));
        }
        if (btn.hasAttribute('aria-pressed') || btn.getAttribute('role') !== 'tab') {
          btn.setAttribute('aria-pressed', String(on));
        }
      });

      rosterBtns.forEach((btn) => {
        const matches = filterKey === 'all' || btn.dataset.game === filterKey;
        btn.hidden = !matches;
      });

      if (activeBtn && activeBtn.hidden) {
        const firstVisible = rosterBtns.find((btn) => !btn.hidden);
        if (firstVisible) selectCast(firstVisible, true);
      }
    };

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyFilter(btn.dataset.castFilter || 'all');
      });
    });

    rosterBtns.forEach((btn) => {
      btn.addEventListener('click', () => selectCast(btn, true));
      btn.addEventListener('keydown', (event) => {
        const visible = rosterBtns.filter((item) => !item.hidden);
        const currentIdx = visible.indexOf(btn);
        if (currentIdx === -1) return;

        let nextIdx = -1;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          nextIdx = (currentIdx + 1) % visible.length;
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          nextIdx = (currentIdx - 1 + visible.length) % visible.length;
        } else if (event.key === 'Home') {
          nextIdx = 0;
        } else if (event.key === 'End') {
          nextIdx = visible.length - 1;
        }

        if (nextIdx >= 0) {
          event.preventDefault();
          visible[nextIdx].focus();
          selectCast(visible[nextIdx], true);
        }
      });
    });

    const focusCastTarget = (filterKey, targetId) => {
      if (filterKey) {
        applyFilter(filterKey);
      }
      if (targetId) {
        const match = rosterBtns.find((btn) => btn.dataset.castId === targetId);
        if (match) {
          if (match.hidden) applyFilter('all');
          selectCast(match, true);
        }
      }
    };

    section.addEventListener('cg:focus-cast', (event) => {
      const detail = event.detail || {};
      focusCastTarget(detail.filter || '', detail.id || '');
    });

    // Delegated deep-link handler for a[data-focus-cast], a[data-filter-cast], button[data-focus-cast], button[data-filter-cast]
    document.addEventListener('click', (event) => {
      const trigger = event.target.closest(
        'a[data-focus-cast], a[data-filter-cast], button[data-focus-cast], button[data-filter-cast]'
      );
      if (!trigger) return;
      if (trigger.classList.contains('door-card') || trigger.closest('#studio-cast')) return;

      event.preventDefault();
      focusCastTarget(trigger.dataset.filterCast || '', trigger.dataset.focusCast || '');
      section.scrollIntoView({ behavior: smoothBehavior(), block: 'start' });
      const heading = section.querySelector('h2') || section;
      if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    });

    selectCast(activeBtn, false);
  };

  const boot = () => {
    initWorldJumps();
    initStudioDropIn();
    initCopyStudioUrl();
    initWorldVideos();
    initStudioScrubber();
    initStudioCast();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
