// Communitygeeks homepage interactions (on-demand hero reel,
// Direction B mechanical selector, and studio-only "One more game?" exit).
// Progressive enhancement: degrades cleanly without JavaScript or when reduced motion is requested.
(() => {
  const root = document.documentElement;
  root.classList.add('js');

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery.matches;

  const hydrateVideo = (video) => {
    if (!video) return false;
    if (!video.getAttribute('src') && video.dataset.src) {
      video.setAttribute('src', video.dataset.src);
      video.preload = 'metadata';
      video.load();
      return true;
    }
    return false;
  };

  // =========================================================================
  // 1. On-Demand Hero Stage (#hero-stage + .hero-picks)
  // =========================================================================
  const initHeroStage = () => {
    const stage = document.getElementById('hero-stage');
    if (!stage) return;

    const frame = stage.querySelector('.hero-stage-frame');
    const media = stage.querySelector('.hero-stage-media');
    const video = stage.querySelector('video');
    const playBtn = stage.querySelector('.hero-play-btn');
    const playLabel = playBtn ? playBtn.querySelector('[data-play-label]') : null;
    const pickButtons = [...stage.querySelectorAll('.hero-pick[data-reel], [data-hero-reel]')];
    const reelBar = stage.querySelector('[data-hero-reel-bar]');
    const reelStatus = reelBar ? reelBar.querySelector('[data-reel-status]') : null;
    const reelPrimary = reelBar ? reelBar.querySelector('[data-reel-primary]') : null;
    const reelSecondary = reelBar ? reelBar.querySelector('[data-reel-secondary]') : null;

    const syncReelLink = (el, label, url, isExt) => {
      if (!el || !label || !url) return;
      el.textContent = label;
      el.setAttribute('href', url);
      if (isExt) {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener');
      } else {
        el.removeAttribute('target');
        el.removeAttribute('rel');
      }
    };

    const syncPlayButton = (isPlaying) => {
      if (!playBtn) return;
      const pauseText = playBtn.dataset.labelPause || 'Pause reel';
      const playText = playBtn.dataset.labelPlay || 'Play reel';
      playBtn.dataset.state = isPlaying ? 'playing' : 'paused';
      playBtn.setAttribute('aria-pressed', String(isPlaying));
      playBtn.setAttribute('aria-label', isPlaying ? pauseText : playText);
      if (playLabel) playLabel.textContent = isPlaying ? pauseText : playText;
    };

    const pauseHeroVideo = () => {
      if (video && !video.paused) video.pause();
      syncPlayButton(false);
    };

    const playHeroOnDemand = () => {
      if (!video) return;
      hydrateVideo(video);
      video.play().then(() => syncPlayButton(true)).catch(() => syncPlayButton(false));
    };

    if (video) {
      // Cold load stays poster-only until user interacts.
      video.preload = 'none';
      syncPlayButton(false);

      video.addEventListener('play', () => syncPlayButton(true));
      video.addEventListener('pause', () => syncPlayButton(false));
      video.addEventListener('click', () => {
        if (video.paused) playHeroOnDemand();
        else pauseHeroVideo();
      });

      if (playBtn) {
        playBtn.addEventListener('click', () => {
          if (video.paused) playHeroOnDemand();
          else pauseHeroVideo();
        });
      }

      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            if (!entry.isIntersecting || entry.intersectionRatio < 0.15) {
              pauseHeroVideo();
            }
          },
          { threshold: [0, 0.15] }
        );
        observer.observe(stage);
      }
    }

    // Subtle desktop fine-pointer parallax (disabled on reduced motion)
    const finePointer =
      window.matchMedia('(pointer: fine)').matches &&
      window.matchMedia('(hover: hover)').matches;

    if (frame && media && finePointer) {
      let rect = null;
      let rafId = 0;
      let targetX = 0;
      let targetY = 0;

      const commitParallax = () => {
        rafId = 0;
        media.style.setProperty('--px', `${targetX.toFixed(2)}px`);
        media.style.setProperty('--py', `${targetY.toFixed(2)}px`);
      };

      const resetParallax = () => {
        targetX = 0;
        targetY = 0;
        if (!rafId) rafId = window.requestAnimationFrame(commitParallax);
      };

      frame.addEventListener('pointerenter', () => {
        if (reducedMotion) return;
        rect = frame.getBoundingClientRect();
      });
      frame.addEventListener('pointermove', (event) => {
        if (reducedMotion) return;
        if (!rect) rect = frame.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
        targetX = Math.max(-3, Math.min(3, nx * 3));
        targetY = Math.max(-3, Math.min(3, ny * 3));
        if (!rafId) rafId = window.requestAnimationFrame(commitParallax);
      });
      frame.addEventListener('pointerleave', () => {
        rect = null;
        resetParallax();
      });
      window.addEventListener('resize', () => { rect = null; }, { passive: true });
      motionQuery.addEventListener('change', (event) => {
        if (event.matches) resetParallax();
      });
    }

    const selectReel = (btn) => {
      const reelKey = btn.dataset.reel || btn.dataset.heroReel || 'wartburg';
      stage.dataset.reel = reelKey;

      pickButtons.forEach((item) => {
        const on = item === btn;
        item.classList.toggle('is-active', on);
        item.setAttribute('aria-selected', String(on));
        item.setAttribute('aria-pressed', String(on));
      });

      if (reelStatus && btn.dataset.barStatus) reelStatus.textContent = btn.dataset.barStatus;
      syncReelLink(reelPrimary, btn.dataset.primaryLabel, btn.dataset.primaryUrl, btn.dataset.primaryExt === '1');
      syncReelLink(reelSecondary, btn.dataset.secondaryLabel, btn.dataset.secondaryUrl, btn.dataset.secondaryExt === '1');

      if (video) {
        const nextSrc = btn.dataset.src || '';
        const nextPoster = btn.dataset.poster || '';
        const nextAria = btn.dataset.ariaLabel || '';
        if (nextPoster) video.setAttribute('poster', nextPoster);
        if (nextAria) video.setAttribute('aria-label', nextAria);
        if (nextSrc) {
          video.dataset.src = nextSrc;
          if (video.getAttribute('src') !== nextSrc) {
            if (reducedMotion) {
              video.pause();
              video.removeAttribute('src');
              video.load();
              syncPlayButton(false);
            } else {
              video.setAttribute('src', nextSrc);
              video.preload = 'metadata';
              video.load();
              video.play().then(() => syncPlayButton(true)).catch(() => syncPlayButton(false));
            }
          }
        }
      }
    };

    pickButtons.forEach((btn, idx) => {
      btn.addEventListener('click', () => selectReel(btn));
      btn.addEventListener('keydown', (event) => {
        let nextIdx = -1;
        if (event.key === 'ArrowRight') nextIdx = (idx + 1) % pickButtons.length;
        else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + pickButtons.length) % pickButtons.length;
        else if (event.key === 'Home') nextIdx = 0;
        else if (event.key === 'End') nextIdx = pickButtons.length - 1;
        if (nextIdx >= 0) {
          event.preventDefault();
          pickButtons[nextIdx].focus();
          selectReel(pickButtons[nextIdx]);
        }
      });
    });

    motionQuery.addEventListener('change', (event) => {
      reducedMotion = event.matches;
      if (reducedMotion) pauseHeroVideo();
    });
  };

  // =========================================================================
  // 2. Arcade — Direction B, Mechanical Selector (#ma-stage)
  // =========================================================================
  const initDirectionBSelector = () => {
    const stage = document.getElementById('ma-stage');
    const dataEl = document.getElementById('home-arcade-data');
    if (!stage || !dataEl) return;

    let games = [];
    try {
      games = JSON.parse(dataEl.textContent || '[]');
    } catch {
      return;
    }
    if (!games.length) return;

    let activeIdx = Number(stage.dataset.activeIdx || 0) % games.length;
    let spinning = false;

    const bCrts = [...stage.querySelectorAll('.mb-crt')];
    const carriage = document.getElementById('mb-rail-carriage');
    const railNum = document.getElementById('mb-rail-num');
    const mobRailGlow = document.getElementById('mb-mob-rail-glow');

    const plaque = document.getElementById('mb-plaque');
    const plaqueSlot = document.getElementById('mb-plaque-slot');
    const plaqueMain = document.getElementById('mb-plaque-main');
    const plaqueBy = document.getElementById('mb-plaque-by');

    const mobPoster = document.getElementById('ma-mob-poster');
    const mobSlot = document.getElementById('ma-mob-slot');
    const mobTitle = document.getElementById('ma-mob-title');
    const mobCreator = document.getElementById('ma-mob-creator');
    const mobPlaque = document.getElementById('mb-mob-plaque');
    const mobPlaqueMain = document.getElementById('mb-mob-plaque-main');
    const mobPlaqueBy = document.getElementById('mb-mob-plaque-by');

    const liveRegion = document.getElementById('mb-live');

    const renderStation = (idx, opts = {}) => {
      const { chasing = false, landed = false } = opts;
      activeIdx = ((idx % games.length) + games.length) % games.length;
      stage.dataset.activeIdx = String(activeIdx);
      const g = games[activeIdx];

      bCrts.forEach((el, i) => {
        el.classList.toggle('is-active', i === activeIdx);
        el.classList.toggle('is-chasing', chasing && i === activeIdx);
      });
      if (carriage) carriage.dataset.pos = String(activeIdx);
      if (railNum) railNum.textContent = g.slot;
      if (mobRailGlow) mobRailGlow.dataset.pos = String(activeIdx);

      if (mobPoster) {
        mobPoster.src = g.poster;
        mobPoster.alt = `${g.title} gameplay`;
      }
      if (mobSlot) mobSlot.textContent = `Station ${g.slot} · ${g.platform}`;
      if (mobTitle) mobTitle.textContent = g.title;
      if (mobCreator) mobCreator.textContent = g.creator;

      const labelText = landed ? `Play ${g.title} ↗` : g.title;
      const ariaText = `Play ${g.title} by ${g.creator} (opens in a new tab)`;

      if (plaque) {
        plaque.href = g.url;
        plaque.dataset.landed = landed ? '1' : '0';
        plaque.classList.toggle('is-landed', landed);
        plaque.setAttribute('aria-label', ariaText);
      }
      if (plaqueSlot) plaqueSlot.textContent = g.slot;
      if (plaqueMain) plaqueMain.textContent = labelText;
      if (plaqueBy) plaqueBy.textContent = `by ${g.creator}`;

      if (mobPlaque) {
        mobPlaque.href = g.url;
        mobPlaque.dataset.landed = landed ? '1' : '0';
        mobPlaque.classList.toggle('is-landed', landed);
        mobPlaque.setAttribute('aria-label', ariaText);
      }
      if (mobPlaqueMain) mobPlaqueMain.textContent = labelText;
      if (mobPlaqueBy) mobPlaqueBy.textContent = `by ${g.creator}`;

      if (landed) {
        stage.dataset.landed = '1';
        if (liveRegion) {
          liveRegion.textContent = `Selected ${g.title} by ${g.creator}. Activate the nameplate to open the game.`;
        }
      }
    };

    const runSpin = () => {
      if (spinning) return;
      const target = (activeIdx + 1 + Math.floor(Math.random() * Math.max(1, games.length - 1))) % games.length;

      if (reducedMotion) {
        renderStation(target, { chasing: false, landed: true });
        return;
      }

      spinning = true;
      const delays = [70, 80, 95, 110, 130, 160, 200, 250];
      let cur = activeIdx;
      const baseSteps = delays.length;
      const neededMod = (target - cur + games.length * 10) % games.length;
      const totalSteps = baseSteps + ((neededMod - (baseSteps % games.length) + games.length) % games.length);

      let step = 0;
      const advance = () => {
        cur = (cur + 1) % games.length;
        step += 1;
        renderStation(cur, { chasing: true, landed: false });
        if (step >= totalSteps) {
          spinning = false;
          renderStation(cur, { chasing: false, landed: true });
          return;
        }
        const delay = delays[Math.min(delays.length - 1, Math.floor((step / totalSteps) * delays.length))];
        window.setTimeout(advance, delay);
      };
      advance();
    };

    bCrts.forEach((el, i) => {
      el.addEventListener('click', () => {
        if (spinning) return;
        renderStation(i, { chasing: false, landed: true });
      });
    });

    stage.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.action;
        if (act === 'spin') runSpin();
        else if (act === 'prev' && !spinning) renderStation(activeIdx - 1, { chasing: false, landed: true });
        else if (act === 'next' && !spinning) renderStation(activeIdx + 1, { chasing: false, landed: true });
      });
    });

    renderStation(activeIdx, { chasing: false, landed: false });
  };

  // =========================================================================
  // 4. Small Studio-Only Exit (#one-more-game)
  //    Picks strictly from public Chubby Boys Studios titles and opens their
  //    Studio chapters (no embargoed titles, no extra video surfaces).
  // =========================================================================
  const STUDIO_CHAPTERS = [
    {
      title: 'The War of Songs',
      kicker: 'Chubby Boys Studios · Playable Windows build on itch.io',
      desc: 'Nell knows Muay Thai. The men guarding Wartburg Castle have swords.',
      img: '/assets/home/normalised/wartburg-dragon-card-800.webp',
      href: '/studio/war-of-songs/',
      cta: 'Open The War of Songs chapter',
    },
    {
      title: 'Eighth Street: World Brawl',
      kicker: 'Chubby Boys Studios · Playable in browser on Spawn',
      desc: 'Mali takes on Bangkok’s backstreet brawlers in tight neon alleys.',
      img: '/assets/home/normalised/soi8-street-brawl-800.webp',
      href: '/studio/soi-8/',
      cta: 'Open Eighth Street chapter',
    },
    {
      title: 'Astroturfed',
      kicker: 'Chubby Boys Studios · In development (Godot 4 & Blender)',
      desc: 'A small astronaut on a giant factory floor, locked to real 3D room geometry.',
      img: '/studio/assets/media/astroturfed-assembly-poster-800.webp',
      href: '/studio/astroturfed/',
      cta: 'Open Astroturfed chapter',
    },
  ];

  const initOneMoreGame = () => {
    const band = document.getElementById('one-more-game');
    if (!band) return;

    const rigEl = document.getElementById('omg-rig');
    const domes = [...band.querySelectorAll('[data-omg-side]')];
    const reveal = document.getElementById('omg-reveal');
    const rImg = document.getElementById('omg-reveal-img');
    const rKicker = document.getElementById('omg-reveal-kicker');
    const rTitle = document.getElementById('omg-reveal-title');
    const rDesc = document.getElementById('omg-reveal-desc');
    const rChapter = document.getElementById('omg-reveal-chapter');
    const resetBtn = document.getElementById('omg-reset');
    if (!domes.length || !reveal) return;

    let cursor = 0;
    let locked = false;
    let aimSide = '';
    let lastBtn = null;
    let inView = false;

    const clearPoses = () => {
      band.classList.remove(
        'is-idle-b',
        'is-aim-left',
        'is-aim-right',
        'is-pressing-left',
        'is-pressing-right',
        'is-recoiling'
      );
    };

    const showChapter = (item) => {
      if (rImg) {
        rImg.src = item.img;
        rImg.alt = `${item.title} artwork`;
      }
      if (rKicker) rKicker.textContent = item.kicker;
      if (rTitle) rTitle.textContent = item.title;
      if (rDesc) rDesc.textContent = item.desc;
      if (rChapter) {
        rChapter.href = item.href;
        rChapter.textContent = item.cta;
      }
      if (rigEl) {
        rigEl.inert = true;
        rigEl.setAttribute('aria-hidden', 'true');
      }
      clearPoses();
      reveal.hidden = false;
      band.classList.add('is-revealed');
      if (rChapter) rChapter.focus({ preventScroll: true });
    };

    const resetRig = () => {
      reveal.hidden = true;
      locked = false;
      aimSide = '';
      band.classList.remove('is-revealed');
      clearPoses();
      if (rigEl) {
        rigEl.inert = false;
        rigEl.removeAttribute('aria-hidden');
      }
      if (lastBtn) lastBtn.focus({ preventScroll: true });
    };

    domes.forEach((dome) => {
      const side = dome.dataset.omgSide === 'right' ? 'right' : 'left';
      dome.addEventListener('pointerenter', () => {
        if (locked) return;
        aimSide = side;
        clearPoses();
        band.classList.add(`is-aim-${side}`);
      });
      dome.addEventListener('focus', () => {
        if (locked) return;
        aimSide = side;
        clearPoses();
        band.classList.add(`is-aim-${side}`);
      });
      const clearAim = () => {
        if (locked) return;
        aimSide = '';
        clearPoses();
      };
      dome.addEventListener('pointerleave', clearAim);
      dome.addEventListener('blur', clearAim);

      dome.addEventListener('click', () => {
        if (locked) return;
        locked = true;
        lastBtn = dome;
        const item = STUDIO_CHAPTERS[cursor % STUDIO_CHAPTERS.length];
        cursor += 1;

        if (reducedMotion) {
          showChapter(item);
          return;
        }
        clearPoses();
        band.classList.add(`is-pressing-${side}`);
        window.setTimeout(() => {
          band.classList.remove(`is-pressing-${side}`);
          band.classList.add('is-recoiling');
          window.setTimeout(() => showChapter(item), 180);
        }, 160);
      });
    });

    if (resetBtn) resetBtn.addEventListener('click', resetRig);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && band.classList.contains('is-revealed')) {
        event.preventDefault();
        resetRig();
      }
    });

    window.setInterval(() => {
      if (!inView || aimSide || locked || reducedMotion || band.classList.contains('is-revealed')) return;
      band.classList.toggle('is-idle-b');
    }, 1800);

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          inView = Boolean(entry && entry.isIntersecting && entry.intersectionRatio >= 0.15);
          if (!inView) band.classList.remove('is-idle-b');
        },
        { threshold: [0, 0.15] }
      );
      obs.observe(band);
    }
  };

  const boot = () => {
    initHeroStage();
    initDirectionBSelector();
    initOneMoreGame();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
