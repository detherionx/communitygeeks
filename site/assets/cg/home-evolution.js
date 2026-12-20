// Communitygeeks Version 3.0 Enter-a-World homepage interactions.
// Progressive enhancement: degrades cleanly without JavaScript or when reduced motion is requested.
(() => {
  const root = document.documentElement;
  root.classList.add('js');

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery.matches;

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

  // 1. Cinematic Expansive Hero Stage (#hero-stage + .hero-picks)
  const initHeroStage = () => {
    const stage = document.getElementById('hero-stage');
    if (!stage) return;

    const frame = stage.querySelector('.hero-stage-frame');
    const media = stage.querySelector('.hero-stage-media');
    const video = stage.querySelector('video');
    const playBtn = stage.querySelector('.hero-play-btn');
    const playLabel = playBtn ? playBtn.querySelector('[data-play-label]') : null;
    const pickButtons = [...stage.querySelectorAll('.hero-pick[data-reel], [data-hero-reel]')];

    let userPaused = false;
    let userExplicitPlay = false;
    let inView = true;
    const isMobileHero = () => window.matchMedia('(max-width: 760px)').matches;

    const syncPlayButton = (isPlaying) => {
      if (!playBtn) return;
      const pauseText = playBtn.dataset.labelPause || 'Pause reel';
      const playText = playBtn.dataset.labelPlay || 'Play reel';
      playBtn.dataset.state = isPlaying ? 'playing' : 'paused';
      playBtn.setAttribute('aria-pressed', String(!isPlaying));
      playBtn.setAttribute('aria-label', isPlaying ? pauseText : playText);
      if (playLabel) playLabel.textContent = isPlaying ? pauseText : playText;
    };

    const pauseAtStart = () => {
      if (!video) return;
      video.removeAttribute('autoplay');
      video.autoplay = false;
      video.pause();
      try {
        video.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata loads.
      }
      syncPlayButton(false);
    };

    if (video) {
      video.addEventListener('play', () => {
        if (reducedMotion && !userExplicitPlay) {
          pauseAtStart();
          return;
        }
        syncPlayButton(true);
      });
      video.addEventListener('pause', () => syncPlayButton(false));
      video.addEventListener('click', () => {
        if (!video.getAttribute('src') && video.dataset.src) {
          userPaused = false;
          userExplicitPlay = true;
          hydrateVideo(video, { forcePlay: true });
        }
      });

      if (reducedMotion) {
        pauseAtStart();
        video.addEventListener('loadedmetadata', () => {
          if (reducedMotion && !userExplicitPlay) pauseAtStart();
        }, { once: true });
      } else if (isMobileHero()) {
        // Keep mobile initial load lightweight: show poster until user taps Play or switches game.
        video.preload = 'none';
        syncPlayButton(Boolean(video.getAttribute('src')) && !video.paused);
      } else if (!video.getAttribute('src') && video.dataset.src) {
        const autoDesktop = video.dataset.autoplayDesktop === '1' || video.dataset.autoplay === '1';
        hydrateVideo(video, { forcePlay: autoDesktop });
        syncPlayButton(autoDesktop);
      } else {
        syncPlayButton(!video.paused);
      }

      if (playBtn) {
        playBtn.addEventListener('click', () => {
          if (!video.getAttribute('src') && video.dataset.src) {
            userPaused = false;
            userExplicitPlay = true;
            hydrateVideo(video, { forcePlay: false });
            video.play().then(() => syncPlayButton(true)).catch(() => syncPlayButton(false));
            return;
          }
          if (video.paused) {
            userPaused = false;
            userExplicitPlay = true;
            video.play().then(() => syncPlayButton(true)).catch(() => syncPlayButton(false));
          } else {
            userPaused = true;
            userExplicitPlay = false;
            video.pause();
            syncPlayButton(false);
          }
        });
      }

      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            const visible = entry.isIntersecting && entry.intersectionRatio >= 0.15;
            inView = visible;
            if (!visible) {
              if (!video.paused) video.pause();
            } else if (!userPaused && !reducedMotion) {
              if (isMobileHero()) {
                if (userExplicitPlay && video.getAttribute('src')) {
                  video.play().catch(() => syncPlayButton(false));
                }
              } else {
                hydrateVideo(video, { forcePlay: false });
                video.play().catch(() => syncPlayButton(false));
              }
            }
          },
          { threshold: [0, 0.15, 0.25] }
        );
        observer.observe(stage);
      }
    }

    // Subtle desktop fine-pointer parallax (max +-3px via --px / --py)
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

      window.addEventListener('resize', () => {
        rect = null;
      }, { passive: true });

      motionQuery.addEventListener('change', (event) => {
        if (event.matches) resetParallax();
      });
    }

    // Rectangular 2-Game Switcher (.hero-pick[data-reel="soi8"|"astroturfed"])
    const selectReel = (btn) => {
      const reelKey = btn.dataset.reel || btn.dataset.heroReel || 'soi8';
      stage.dataset.reel = reelKey;

      pickButtons.forEach((item) => {
        const on = item === btn;
        item.classList.toggle('is-active', on);
        if (item.getAttribute('role') === 'tab' || item.hasAttribute('aria-selected')) {
          item.setAttribute('aria-selected', String(on));
        }
        item.setAttribute('aria-pressed', String(on));
      });

      if (video) {
        const nextSrc = btn.dataset.src || '';
        const nextPoster = btn.dataset.poster || '';
        const nextAria = btn.dataset.ariaLabel || '';
        if (nextPoster) video.setAttribute('poster', nextPoster);
        if (nextAria) video.setAttribute('aria-label', nextAria);
        if (nextSrc) {
          video.dataset.src = nextSrc;
          if (video.getAttribute('src') !== nextSrc) {
            userPaused = false;
            userExplicitPlay = true;
            video.setAttribute('src', nextSrc);
            video.preload = 'metadata';
            video.load();
            if (reducedMotion || !inView) {
              pauseAtStart();
            } else {
              video.play().then(() => syncPlayButton(true)).catch(() => syncPlayButton(false));
            }
          }
        }
      }
    };

    if (pickButtons.length) {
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
    }

    motionQuery.addEventListener('change', (event) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        pauseAtStart();
      } else if (video && inView && !userPaused) {
        if (!isMobileHero() || userExplicitPlay) {
          video.play().catch(() => syncPlayButton(false));
        }
      }
    });
  };

  // 2. Interactive Drag-to-Scrub Geometry Lock (#craft-scrubber)
  const initCraftScrubber = () => {
    const scrubber = document.getElementById('craft-scrubber');
    if (!scrubber) return;

    const range = scrubber.querySelector('.scrub-range');
    const presets = [...scrubber.querySelectorAll('[data-scrub-preset]')];

    const applySplit = (rawValue) => {
      const numeric = Number(rawValue);
      const clamped = Number.isFinite(numeric) ? Math.max(5, Math.min(95, Math.round(numeric))) : 50;
      scrubber.style.setProperty('--split', `${clamped}%`);

      if (range) {
        range.value = String(clamped);
        range.setAttribute('aria-valuetext', `${clamped}% blockout, ${100 - clamped}% painted room`);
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

    applySplit(range ? range.value : 50);
  };

  // 3. Signature Animated Articulated Arcade Rig & In-Place Video Reveal (#one-more-game)
  // Holds only 3 actual games with fresh distinct gameplay clips.
  const ARCADE_SURPRISES = [
    {
      id: 'soi8-river',
      pool: 'gaming',
      title: 'Soi 8: World Brawl',
      video: '/assets/home/normalised/soi8-river-run-clip.mp4',
      poster: '/assets/home/normalised/soi8-river-run-poster.webp',
      burstImg: '/assets/home/normalised/cast-skater.webp',
      href: 'https://www.spawn.co/@detherion/soi-8-world-brawl',
      cta: 'Play now',
      external: true
    },
    {
      id: 'soi8-street',
      pool: 'gaming',
      title: 'Soi 8: World Brawl',
      video: '/assets/home/normalised/soi8-street-clip.mp4',
      poster: '/assets/home/normalised/soi8-street-poster.webp',
      burstImg: '/assets/home/normalised/cast-mali.webp',
      href: 'https://www.spawn.co/@detherion/soi-8-world-brawl',
      cta: 'Play now',
      external: true
    },
    {
      id: 'astroturfed-foundry',
      pool: 'ai',
      title: 'Astroturfed',
      video: '/assets/home/normalised/astroturfed-foundry-clip.mp4',
      poster: '/assets/home/normalised/astroturfed-foundry-poster.webp',
      burstImg: '/assets/home/normalised/cast-warden-ci.webp',
      href: '/studio/#world-astroturfed',
      cta: 'See Astroturfed',
      external: false
    }
  ];

  const initArcadeCabinet = () => {
    const band = document.getElementById('one-more-game') || document.querySelector('.arcade-band');
    if (!band) return;

    const rigEl = band.querySelector('.arcade-rig');
    const domes = [...band.querySelectorAll('.arcade-dome[data-arcade-pick]')];
    const cinema = band.querySelector('.arcade-cinema');
    const cinemaVideo = band.querySelector('.arcade-cinema-video');
    const cinemaTitle = band.querySelector('[data-cinema-title]');
    const cinemaCta = band.querySelector('[data-cinema-cta]');
    const resetBtn = band.querySelector('[data-arcade-reset]');
    if (!domes.length || !cinema || !cinemaVideo) return;

    const pools = {
      gaming: ARCADE_SURPRISES.filter((s) => s.pool === 'gaming'),
      ai: ARCADE_SURPRISES.filter((s) => s.pool === 'ai')
    };
    const cursors = { gaming: 0, ai: 0 };

    let stateLocked = false;
    let aimSide = '';
    let pressTimer = 0;
    let recoilTimer = 0;
    let lastTriggerBtn = null;
    let inView = false;

    const clearTimers = () => {
      if (pressTimer) {
        window.clearTimeout(pressTimer);
        pressTimer = 0;
      }
      if (recoilTimer) {
        window.clearTimeout(recoilTimer);
        recoilTimer = 0;
      }
    };

    const setAim = (side) => {
      if (stateLocked) return;
      aimSide = side;
      if (side) band.classList.remove('is-idle-b');
      band.classList.toggle('is-aim-gaming', side === 'gaming');
      band.classList.toggle('is-aim-ai', side === 'ai');
    };

    const nextSurprise = (side) => {
      const list = pools[side] && pools[side].length ? pools[side] : ARCADE_SURPRISES;
      const idx = cursors[side] % list.length;
      cursors[side] = (idx + 1) % list.length;
      return list[idx];
    };

    const lockRigBehindCinema = () => {
      if (rigEl) {
        rigEl.inert = true;
        rigEl.setAttribute('aria-hidden', 'true');
      }
      domes.forEach((d) => {
        d.disabled = true;
        d.setAttribute('tabindex', '-1');
      });
    };

    const unlockRig = () => {
      if (rigEl) {
        rigEl.inert = false;
        rigEl.removeAttribute('aria-hidden');
      }
      domes.forEach((d) => {
        d.disabled = false;
        d.removeAttribute('tabindex');
      });
    };

    const showCinema = (item) => {
      if (cinemaTitle) cinemaTitle.textContent = item.title;
      if (cinemaCta) {
        cinemaCta.textContent = item.cta;
        cinemaCta.setAttribute('href', item.href);
        if (item.external) {
          cinemaCta.setAttribute('target', '_blank');
          cinemaCta.setAttribute('rel', 'noopener');
        } else {
          cinemaCta.removeAttribute('target');
          cinemaCta.removeAttribute('rel');
        }
      }

      cinemaVideo.setAttribute('poster', item.poster);
      cinemaVideo.setAttribute('aria-label', `${item.title} gameplay preview`);
      if (cinemaVideo.getAttribute('src') !== item.video) {
        cinemaVideo.setAttribute('src', item.video);
        cinemaVideo.preload = 'metadata';
        cinemaVideo.load();
      } else {
        try {
          cinemaVideo.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata loads.
        }
      }

      lockRigBehindCinema();
      cinema.hidden = false;
      band.classList.remove(
        'is-idle-b',
        'is-aim-gaming',
        'is-aim-ai',
        'is-pressing-gaming',
        'is-pressing-ai',
        'is-recoiling'
      );
      band.classList.add('is-revealed');

      if (!reducedMotion) {
        cinemaVideo.play().catch(() => {});
      } else {
        cinemaVideo.pause();
      }

      const focusTarget = cinemaCta || resetBtn;
      if (focusTarget) focusTarget.focus({ preventScroll: true });
    };

    const resetConsole = () => {
      clearTimers();
      cinemaVideo.pause();
      try {
        cinemaVideo.currentTime = 0;
      } catch {
        // Ignore seek errors.
      }
      cinema.hidden = true;
      stateLocked = false;
      aimSide = '';
      band.classList.remove(
        'is-revealed',
        'is-recoiling',
        'is-pressing-gaming',
        'is-pressing-ai',
        'is-aim-gaming',
        'is-aim-ai',
        'is-idle-b'
      );
      unlockRig();
      if (lastTriggerBtn) lastTriggerBtn.focus({ preventScroll: true });
    };

    const triggerDome = (dome) => {
      if (stateLocked) return;
      const side = dome.dataset.arcadePick === 'ai' ? 'ai' : 'gaming';
      const item = nextSurprise(side);
      lastTriggerBtn = dome;
      stateLocked = true;
      aimSide = '';
      clearTimers();

      band.classList.remove(
        'is-idle-b',
        'is-aim-gaming',
        'is-aim-ai',
        'is-pressing-gaming',
        'is-pressing-ai',
        'is-recoiling'
      );
      band.classList.add(`is-pressing-${side}`);

      if (reducedMotion) {
        showCinema(item);
        return;
      }

      pressTimer = window.setTimeout(() => {
        pressTimer = 0;
        band.classList.remove(`is-pressing-${side}`);
        band.classList.add('is-recoiling');
        recoilTimer = window.setTimeout(() => {
          recoilTimer = 0;
          showCinema(item);
        }, 220);
      }, 190);
    };

    domes.forEach((dome) => {
      const side = dome.dataset.arcadePick === 'ai' ? 'ai' : 'gaming';
      dome.addEventListener('pointerenter', () => setAim(side));
      dome.addEventListener('focus', () => setAim(side));
      dome.addEventListener('pointerleave', () => setAim(''));
      dome.addEventListener('blur', () => setAim(''));
      dome.addEventListener('click', () => triggerDome(dome));
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', resetConsole);
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && band.classList.contains('is-revealed')) {
        event.preventDefault();
        resetConsole();
      }
    });

    // Subtle authored idle swap (~1650ms) only when in view, idle, and motion is allowed
    window.setInterval(() => {
      if (
        !inView ||
        aimSide ||
        stateLocked ||
        reducedMotion ||
        band.classList.contains('is-revealed')
      ) {
        return;
      }
      band.classList.toggle('is-idle-b');
    }, 1650);

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          inView = entry.isIntersecting && entry.intersectionRatio >= 0.15;
          if (!inView) {
            band.classList.remove('is-idle-b');
          }
          if (!band.classList.contains('is-revealed')) return;
          if (!inView) {
            if (!cinemaVideo.paused) cinemaVideo.pause();
          } else if (!reducedMotion) {
            cinemaVideo.play().catch(() => {});
          }
        },
        { threshold: [0, 0.15, 0.25] }
      );
      observer.observe(band);
    }

    motionQuery.addEventListener('change', (event) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        band.classList.remove('is-idle-b');
        if (!cinemaVideo.paused) cinemaVideo.pause();
      }
    });
  };

  const boot = () => {
    initHeroStage();
    initCraftScrubber();
    initArcadeCabinet();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
