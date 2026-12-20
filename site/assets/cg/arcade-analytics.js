/* Chubby Boys Arcade — Production Analytics Engine
 * Exported as window.ArcadeAnalytics (and window.ArcadeAnalyticsV32 alias):
 *   - Single owner of arcade_outbound_launch (never emits generic outbound_click)
 *   - Strictly ignores reserved/coming-soon slots, copy buttons, Discord links, shares, and previews for outbound launches
 *   - Honors ?qa_no_track=1 and localStorage.getItem('umami.disabled') === '1' so QA traffic never enters Umami reports
 *   - Exact 4 mutually exclusive acquisition categories (creator_driven, partner_driven, owned, unattributed)
 *   - Exact 30-min idle visit timeout rollover, verified_gameplay: [], confirmed_gameplay: false
 *   - Full try/catch resilience when Umami is blocked, undefined, or throws
 */

(function () {
  "use strict";

  const VISIT_KEY = "chubby_boys_arcade_visit";
  const VISITOR_KEY = "chubby_boys_arcade_visitor";
  const LOG_KEY = "chubby_boys_arcade_event_log";
  const SESSION_IDLE_MS = 30 * 60 * 1000;
  const RETURN_MIN_MS = 800;

  const OWNED_SOURCES = ["x", "linkedin", "substack", "discord", "youtube", "instagram", "tiktok", "communitygeeks"];
  const OWNED_MEDIUMS = ["organic_social", "newsletter", "community", "organic_video", "owned_social", "email"];
  const PARTNER_SOURCES = ["guest_curator", "partner_newsletter", "overwolf", "spawn", "opengame", "partner"];
  const PARTNER_MEDIUMS = ["curator_referral", "partner_referral", "partner_newsletter", "partner"];

  let visit = null;
  let eventLog = loadEventLog();
  let colourDirection = "d";
  let suppressed = false;

  function isLocalHost() {
    const h = (window.location.hostname || "").toLowerCase();
    return (
      window.location.protocol === "file:" ||
      h === "localhost" ||
      h === "127.0.0.1" ||
      h === "::1" ||
      h === "[::1]" ||
      h === ""
    );
  }

  function isProdHost() {
    const h = (window.location.hostname || "").toLowerCase();
    return h === "communitygeeks.ai" || h.endsWith(".communitygeeks.ai");
  }

  function hasUmamiTrack() {
    return Boolean(window.umami && typeof window.umami.track === "function");
  }

  function isTrackingOptedOut() {
    try {
      const params = new URLSearchParams(window.location.search || "");
      if (params.get("qa_no_track") === "1" || params.get("qa_no_track") === "true") return true;
    } catch (_err) {}
    try {
      if (window.localStorage.getItem("umami.disabled") === "1") return true;
    } catch (_err) {}
    return false;
  }

  function getAnalyticsMode() {
    if (isTrackingOptedOut()) return "disabled";
    const hasQaReceiver = Boolean(window.__ARCADE_QA_RECEIVER__);
    if (isLocalHost()) {
      if (hasQaReceiver || hasUmamiTrack()) return "qa";
      return "local";
    }
    if (hasQaReceiver) return "qa";
    if (isProdHost() && hasUmamiTrack()) return "production";
    return "local";
  }

  function nowMs() {
    return Date.now() + (getAnalyticsMode() === "qa" ? Number(window.__ARCADE_QA_CLOCK_OFFSET_MS__ || 0) : 0);
  }

  function isReservedGame(gameObj) {
    return Boolean(!gameObj || typeof gameObj !== "object" || gameObj.is_reserved === true || gameObj.status === "reserved" || !gameObj.game_id);
  }

  function sanitizeParam(val, toLower) {
    if (val == null) return null;
    let s = String(val).trim();
    if (!s) return null;
    s = s.replace(/[^a-zA-Z0-9._\-:/@ ]+/g, "").slice(0, 80).trim();
    if (!s) return null;
    return toLower ? s.toLowerCase() : s;
  }

  function loadEventLog() {
    try {
      const raw = window.sessionStorage.getItem(LOG_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(-400) : [];
    } catch (_err) {
      return [];
    }
  }

  function saveEventLog() {
    try {
      window.sessionStorage.setItem(LOG_KEY, JSON.stringify(eventLog.slice(-400)));
    } catch (_err) {}
  }

  function loadVisitorState() {
    try {
      const raw = window.localStorage.getItem(VISITOR_KEY);
      if (!raw) return { seen_editions: [] };
      const parsed = JSON.parse(raw);
      return {
        seen_editions: Array.isArray(parsed && parsed.seen_editions) ? parsed.seen_editions : []
      };
    } catch (_err) {
      return { seen_editions: [] };
    }
  }

  function saveVisitorState(vState) {
    try {
      window.localStorage.setItem(VISITOR_KEY, JSON.stringify(vState));
    } catch (_err) {}
  }

  function loadVisitState() {
    try {
      const raw = window.sessionStorage.getItem(VISIT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || !parsed.visit_id) return null;
      if (nowMs() - Number(parsed.last_activity_at || 0) > SESSION_IDLE_MS) {
        window.sessionStorage.removeItem(VISIT_KEY);
        return null;
      }
      return parsed;
    } catch (_err) {
      return null;
    }
  }

  function saveVisitState(touchActivity) {
    if (!visit) return;
    if (touchActivity !== false) {
      visit.last_activity_at = nowMs();
    }
    try {
      window.sessionStorage.setItem(VISIT_KEY, JSON.stringify(visit));
    } catch (_err) {}
  }

  function makeVisitId() {
    return "v_" + nowMs().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function makeUnattributedAcquisition(editionObj) {
    return {
      acquisition_category: "unattributed",
      acquisition_source: "direct",
      acquisition_medium: "none",
      acquisition_campaign: "none",
      acquisition_content: "none",
      acquisition_term: "none",
      acquisition_platform: "direct",
      ref: null,
      is_creator_referral: false,
      referring_developer_id: null,
      referring_game_id: null,
      arrival_edition_id: (editionObj && (editionObj.edition_id || editionObj.slug)) || "issue-01"
    };
  }

  function parseAcquisitionFromUrl(editionObj, arrivalGameObj) {
    const params = new URLSearchParams(window.location.search || "");
    const utmSource = sanitizeParam(params.get("utm_source"), true);
    const utmMedium = sanitizeParam(params.get("utm_medium"), true);
    const utmCampaign = sanitizeParam(params.get("utm_campaign"), false);
    const utmContent = sanitizeParam(params.get("utm_content"), false);
    const utmTerm = sanitizeParam(params.get("utm_term"), false);
    const refRaw = sanitizeParam(params.get("ref"), false);

    const isCreator = Boolean(
      utmMedium === "developer_referral" ||
        utmSource === "developer" ||
        (refRaw && /^dev_/i.test(refRaw))
    );

    const isPartner =
      !isCreator &&
      Boolean(
        (utmMedium && PARTNER_MEDIUMS.includes(utmMedium)) ||
          (utmSource && PARTNER_SOURCES.includes(utmSource)) ||
          (refRaw && /^(curator|partner)_/i.test(refRaw))
      );

    const isOwned =
      !isCreator &&
      !isPartner &&
      Boolean(
        utmSource &&
          OWNED_SOURCES.includes(utmSource) &&
          utmMedium &&
          OWNED_MEDIUMS.includes(utmMedium)
      );

    let category = "unattributed";
    if (isCreator) category = "creator_driven";
    else if (isPartner) category = "partner_driven";
    else if (isOwned) category = "owned";

    const liveArrival = !isReservedGame(arrivalGameObj) ? arrivalGameObj : null;
    let referringDeveloperId = null;
    if (isCreator) {
      if (refRaw && /^dev_/i.test(refRaw)) {
        referringDeveloperId = refRaw.replace(/^dev_/i, "") || null;
      } else if (liveArrival && liveArrival.developer_id) {
        referringDeveloperId = liveArrival.developer_id;
      } else if (refRaw) {
        referringDeveloperId = refRaw;
      }
    }

    return {
      acquisition_category: category,
      acquisition_source: utmSource || "direct",
      acquisition_medium: utmMedium || "none",
      acquisition_campaign: utmCampaign || "none",
      acquisition_content: utmContent || "none",
      acquisition_term: utmTerm || "none",
      acquisition_platform: utmSource || "direct",
      ref: refRaw || null,
      is_creator_referral: isCreator,
      referring_developer_id: referringDeveloperId,
      referring_game_id: isCreator && liveArrival ? liveArrival.game_id : null,
      arrival_edition_id: (editionObj && (editionObj.edition_id || editionObj.slug)) || "issue-01"
    };
  }

  function cleanObject(obj) {
    const out = {};
    for (const key of Object.keys(obj)) {
      const v = obj[key];
      if (v !== undefined && v !== null) out[key] = v;
    }
    return out;
  }

  function buildBaseProps(editionObj, gameObj, extra) {
    const acq = (visit && visit.acquisition) || makeUnattributedAcquisition(editionObj);
    const edId = (editionObj && (editionObj.edition_id || editionObj.slug)) || acq.arrival_edition_id || "issue-01";
    const edList = visit && visit.edition_distinct_game_ids && visit.edition_distinct_game_ids[edId];

    const props = {
      edition_id: edId,
      colour_direction: colourDirection || "d",
      acquisition_category: acq.acquisition_category || "unattributed",
      acquisition_source: acq.acquisition_source || "direct",
      acquisition_medium: acq.acquisition_medium || "none",
      acquisition_campaign: acq.acquisition_campaign || "none",
      acquisition_content: acq.acquisition_content || "none",
      acquisition_platform: acq.acquisition_platform || "direct",
      is_creator_referral: Boolean(acq.is_creator_referral),
      referring_game_id: acq.referring_game_id || null,
      referring_developer_id: acq.referring_developer_id || null,
      distinct_games_launched: visit ? visit.distinct_game_ids.length : 0,
      edition_distinct_games_launched: Array.isArray(edList) ? edList.length : 0
    };

    if (!isReservedGame(gameObj)) {
      if (gameObj.game_id) props.game_id = gameObj.game_id;
      if (gameObj.developer_id) props.developer_id = gameObj.developer_id;
      if (gameObj.title) props.game_title = gameObj.title;
      if (gameObj.platform) props.platform = gameObj.platform;
      if (gameObj.engine_verified === true && gameObj.engine) props.engine = gameObj.engine;
      if (gameObj.genre) props.genre = gameObj.genre;
      if (Number.isFinite(gameObj.cabinet_position)) props.cabinet_position = gameObj.cabinet_position;
    }

    if (extra && typeof extra === "object") Object.assign(props, extra);
    return cleanObject(props);
  }

  function emit(name, props) {
    if (suppressed) return null;
    if (!name || !String(name).startsWith("arcade_")) return null;

    const optedOut = isTrackingOptedOut();
    const mode = getAnalyticsMode();
    const cleanProps = cleanObject(props || {});
    const entry = {
      name,
      props: cleanProps,
      mode,
      visit_id: visit ? visit.visit_id : null,
      ts: nowMs()
    };

    if (!optedOut) {
      eventLog.push(entry);
      if (eventLog.length > 400) eventLog.shift();
      saveEventLog();

      if (mode === "qa" || mode === "production") {
        try {
          if (hasUmamiTrack()) window.umami.track(name, cleanProps);
        } catch (_err) {
          // Never interrupt play when tracking is blocked or throws
        }
      }

      if (mode === "qa" && typeof window.__ARCADE_QA_RECEIVER__ === "function") {
        try {
          window.__ARCADE_QA_RECEIVER__(name, cleanProps);
        } catch (_err) {}
      }
    }

    saveVisitState(true);
    return entry;
  }

  function createFreshVisit(acquisitionObj) {
    const now = nowMs();
    return {
      visit_id: makeVisitId(),
      started_at: now,
      last_activity_at: now,
      colour_direction: colourDirection,
      acquisition: acquisitionObj,
      distinct_game_ids: [],
      first_game_edition_id: null,
      edition_distinct_game_ids: {},
      first_launch_at: null,
      last_launch_at: null,
      second_distinct_fired: false,
      referral_cross_discovery_fired: false,
      completed_tv_channels: [],
      return_edition_fired_ids: [],
      pending_spin: null,
      pending_recommendation: null,
      pending_departure: null,
      enter_fired: false
    };
  }

  function evaluateReturnEditionVisit(editionObj) {
    if (!visit || !editionObj) return;
    const visitor = loadVisitorState();
    const editionId = editionObj.edition_id || editionObj.slug || "issue-01";
    const editionTs = Date.parse(editionObj.published_at || "");

    const priorFromEarlierVisits = visitor.seen_editions.filter(
      (se) => se && se.first_visit_id && se.first_visit_id !== visit.visit_id
    );

    if (priorFromEarlierVisits.length > 0 && Number.isFinite(editionTs)) {
      let priorLatest = null;
      let maxPriorTs = -Infinity;
      for (const se of priorFromEarlierVisits) {
        const ts = Date.parse(se.published_at || "");
        if (Number.isFinite(ts) && ts > maxPriorTs) {
          maxPriorTs = ts;
          priorLatest = se;
        }
      }

      const alreadyRecordedForEdition = visitor.seen_editions.some((se) => se.edition_id === editionId);
      const alreadyFiredThisVisit = (visit.return_edition_fired_ids || []).includes(editionId);

      if (priorLatest && editionTs > maxPriorTs && !alreadyRecordedForEdition && !alreadyFiredThisVisit) {
        if (!Array.isArray(visit.return_edition_fired_ids)) visit.return_edition_fired_ids = [];
        visit.return_edition_fired_ids.push(editionId);
        emit(
          "arcade_return_edition_visit",
          buildBaseProps(editionObj, null, {
            prior_edition_id: priorLatest.edition_id,
            prior_edition_published_at: priorLatest.published_at,
            previous_editions_seen: priorFromEarlierVisits.length,
            published_at: editionObj.published_at
          })
        );
      }
    }

    if (!visitor.seen_editions.some((se) => se.edition_id === editionId)) {
      visitor.seen_editions.push({
        edition_id: editionId,
        published_at: editionObj.published_at || new Date(nowMs()).toISOString(),
        first_visit_id: visit.visit_id
      });
      saveVisitorState(visitor);
    }
  }

  function ensureActiveVisit(editionObj, contextGameObj) {
    if (suppressed) return false;
    const ed = editionObj || { edition_id: "issue-01", published_at: "2026-12-20T18:00:00Z" };
    const safeGame = !isReservedGame(contextGameObj) ? contextGameObj : null;

    if (!visit) {
      visit = createFreshVisit(makeUnattributedAcquisition(ed));
      visit.enter_fired = true;
      saveVisitState(true);
      emit(
        "arcade_enter",
        buildBaseProps(ed, safeGame, {
          entry_surface: "workshop_overview",
          session_reason: "lazy_init"
        })
      );
      evaluateReturnEditionVisit(ed);
      return true;
    }

    if (nowMs() - Number(visit.last_activity_at || 0) > SESSION_IDLE_MS) {
      try { window.sessionStorage.removeItem(VISIT_KEY); } catch (_err) {}
      visit = createFreshVisit(makeUnattributedAcquisition(ed));
      visit.enter_fired = true;
      saveVisitState(true);
      emit(
        "arcade_enter",
        buildBaseProps(ed, null, {
          entry_surface: "workshop_overview",
          session_reason: "idle_timeout_rollover"
        })
      );
      evaluateReturnEditionVisit(ed);
      return true;
    }

    return false;
  }

  function initSession(opts) {
    const options = opts || {};
    const editionObj = options.edition || { edition_id: "issue-01", published_at: "2026-12-20T18:00:00Z" };
    const arrivalGameObj = !isReservedGame(options.arrivalGame) ? options.arrivalGame : null;
    colourDirection = "d";

    const existing = loadVisitState();
    const isResumed = Boolean(existing);

    if (existing) {
      visit = existing;
      if (!visit.edition_distinct_game_ids || typeof visit.edition_distinct_game_ids !== "object") {
        visit.edition_distinct_game_ids = {};
      }
      visit.colour_direction = colourDirection;
      visit.last_activity_at = nowMs();
    } else {
      visit = createFreshVisit(parseAcquisitionFromUrl(editionObj, arrivalGameObj));
    }

    saveVisitState(true);

    if (!visit.enter_fired) {
      visit.enter_fired = true;
      emit(
        "arcade_enter",
        buildBaseProps(editionObj, arrivalGameObj, {
          entry_surface: arrivalGameObj ? "game_deeplink" : "workshop_overview",
          session_reason: "initial_entry"
        })
      );
    }

    evaluateReturnEditionVisit(editionObj);
    saveVisitState(true);
    return { visit_id: visit.visit_id, resumed: isResumed, mode: getAnalyticsMode() };
  }

  function setPendingSpin(editionObj, gameObj) {
    if (!visit || suppressed || isReservedGame(gameObj)) return;
    visit.pending_spin = {
      game_id: gameObj.game_id,
      edition_id: editionObj.edition_id || editionObj.slug,
      cabinet_position: gameObj.cabinet_position
    };
    saveVisitState(false);
  }

  function clearPendingSpin() {
    if (!visit || !visit.pending_spin) return;
    visit.pending_spin = null;
    saveVisitState(false);
  }

  function setPendingRecommendation(character, editionObj, gameObj) {
    if (!visit || suppressed || isReservedGame(gameObj)) return;
    visit.pending_recommendation = {
      character: String(character || "mali").toLowerCase(),
      game_id: gameObj.game_id,
      edition_id: editionObj.edition_id || editionObj.slug,
      cabinet_position: gameObj.cabinet_position
    };
    saveVisitState(false);
  }

  function clearPendingRecommendation() {
    if (!visit || !visit.pending_recommendation) return;
    visit.pending_recommendation = null;
    saveVisitState(false);
  }

  function clearPendingAttributions() {
    clearPendingSpin();
    clearPendingRecommendation();
  }

  function trackScreenSelect(editionObj, gameObj, source) {
    if (isReservedGame(gameObj)) return;
    ensureActiveVisit(editionObj, gameObj);
    if (!visit) return;

    if (source !== "spin" && visit.pending_spin && visit.pending_spin.game_id !== gameObj.game_id) {
      clearPendingSpin();
    }
    if (
      source !== "mali" &&
      source !== "nell" &&
      source !== "mali_whisper" &&
      visit.pending_recommendation &&
      visit.pending_recommendation.game_id !== gameObj.game_id
    ) {
      clearPendingRecommendation();
    }

    emit(
      "arcade_screen_select",
      buildBaseProps(editionObj, gameObj, {
        interaction_source: source || "click"
      })
    );
  }

  function trackOutboundLaunch(editionObj, gameObj, source) {
    if (isReservedGame(gameObj)) return;
    ensureActiveVisit(editionObj, gameObj);
    if (!visit) return;

    const now = nowMs();
    const editionId = editionObj.edition_id || editionObj.slug;
    const gameId = gameObj.game_id;

    const timeToFirst = visit.first_launch_at == null ? Math.max(0, now - visit.started_at) : null;
    const timeSincePrev = visit.last_launch_at != null ? Math.max(0, now - visit.last_launch_at) : null;

    const isNewDistinct = !visit.distinct_game_ids.includes(gameId);
    if (isNewDistinct) {
      visit.distinct_game_ids.push(gameId);
      if (visit.distinct_game_ids.length === 1) {
        visit.first_game_edition_id = editionId;
      }
    }

    if (!visit.edition_distinct_game_ids || typeof visit.edition_distinct_game_ids !== "object") {
      visit.edition_distinct_game_ids = {};
    }
    if (!Array.isArray(visit.edition_distinct_game_ids[editionId])) {
      visit.edition_distinct_game_ids[editionId] = [];
    }
    if (!visit.edition_distinct_game_ids[editionId].includes(gameId)) {
      visit.edition_distinct_game_ids[editionId].push(gameId);
    }

    const distinctCount = visit.distinct_game_ids.length;
    const editionDistinctCount = visit.edition_distinct_game_ids[editionId].length;

    emit(
      "arcade_outbound_launch",
      buildBaseProps(editionObj, gameObj, {
        interaction_source: source || "crt",
        confirmed_gameplay: false,
        distinct_games_launched: distinctCount,
        edition_distinct_games_launched: editionDistinctCount,
        time_to_first_launch_ms: timeToFirst,
        time_since_prev_launch_ms: timeSincePrev
      })
    );

    if (visit.first_launch_at == null) {
      visit.first_launch_at = now;
      emit(
        "arcade_first_launch",
        buildBaseProps(editionObj, gameObj, {
          interaction_source: source || "crt",
          confirmed_gameplay: false,
          distinct_games_launched: distinctCount,
          edition_distinct_games_launched: editionDistinctCount,
          time_to_first_launch_ms: Math.max(0, now - visit.started_at)
        })
      );
    }

    if (visit.pending_spin && visit.pending_spin.game_id === gameId && visit.pending_spin.edition_id === editionId) {
      emit(
        "arcade_spin_launch",
        buildBaseProps(editionObj, gameObj, {
          interaction_source: "spin",
          distinct_games_launched: distinctCount
        })
      );
      clearPendingSpin();
    } else if (visit.pending_spin) {
      clearPendingSpin();
    }

    if (
      visit.pending_recommendation &&
      visit.pending_recommendation.game_id === gameId &&
      visit.pending_recommendation.edition_id === editionId
    ) {
      const charName = visit.pending_recommendation.character;
      emit(
        "arcade_recommendation_launch",
        buildBaseProps(editionObj, gameObj, {
          character: charName,
          interaction_source: `recommendation_${charName}`,
          distinct_games_launched: distinctCount
        })
      );
      clearPendingRecommendation();
    } else if (visit.pending_recommendation) {
      clearPendingRecommendation();
    }

    if (isNewDistinct) {
      emit(
        "arcade_visit_depth",
        buildBaseProps(editionObj, gameObj, {
          distinct_games_launched: distinctCount,
          edition_distinct_games_launched: editionDistinctCount,
          interaction_source: source || "crt"
        })
      );

      if (distinctCount >= 2 && !visit.second_distinct_fired) {
        visit.second_distinct_fired = true;
        const firstGameId = visit.distinct_game_ids[0];
        const firstEdId = visit.first_game_edition_id || editionId;
        const liveInEd = Array.isArray(editionObj && editionObj.games)
          ? editionObj.games.filter((g) => !isReservedGame(g))
          : null;
        const bothInCurrentEd = liveInEd
          ? liveInEd.some((g) => g.game_id === firstGameId) && liveInEd.some((g) => g.game_id === gameId)
          : true;
        const sameEdition = firstEdId === editionId && bothInCurrentEd;
        const scope = sameEdition ? "within_current_edition" : "cross_edition";

        emit(
          "arcade_second_distinct_game",
          buildBaseProps(editionObj, gameObj, {
            first_game_id: firstGameId,
            second_game_id: gameId,
            first_game_edition_id: firstEdId,
            second_game_edition_id: editionId,
            discovery_scope: scope,
            distinct_games_launched: distinctCount,
            edition_distinct_games_launched: editionDistinctCount,
            time_since_prev_launch_ms: timeSincePrev,
            interaction_source: source || "crt"
          })
        );
      }
    }

    const acq = visit.acquisition || {};
    const refGameId = acq.referring_game_id;
    if (
      acq.is_creator_referral === true &&
      acq.acquisition_category === "creator_driven" &&
      Boolean(refGameId) &&
      visit.distinct_game_ids[0] === refGameId &&
      isNewDistinct === true &&
      gameId !== refGameId &&
      !visit.referral_cross_discovery_fired
    ) {
      visit.referral_cross_discovery_fired = true;
      emit(
        "arcade_referral_cross_discovery",
        buildBaseProps(editionObj, gameObj, {
          referring_game_id: refGameId,
          referring_developer_id: acq.referring_developer_id || null,
          discovered_game_id: gameId,
          distinct_games_launched: distinctCount,
          interaction_source: source || "crt"
        })
      );
    }

    visit.last_launch_at = now;
    visit.pending_departure = {
      game_id: gameId,
      edition_id: editionId,
      cabinet_position: gameObj.cabinet_position || 1,
      slot_index: Number.isInteger(gameObj.slot_index) ? gameObj.slot_index : Math.max(0, (gameObj.cabinet_position || 1) - 1),
      departed_at: now,
      saw_hidden: false
    };
    saveVisitState(true);
  }

  function markTabHiddenOrBlurred() {
    if (!visit || !visit.pending_departure) return;
    visit.pending_departure.saw_hidden = true;
    saveVisitState(false);
  }

  function consumeGenuineGameReturn(editionObj, gameObj) {
    const rolledOver = ensureActiveVisit(editionObj, gameObj);
    if (rolledOver || !visit || !visit.pending_departure) return null;

    const dep = visit.pending_departure;
    const elapsedMs = nowMs() - Number(dep.departed_at || 0);
    if (!dep.saw_hidden || elapsedMs < RETURN_MIN_MS) return null;

    visit.pending_departure = null;
    saveVisitState(true);

    emit(
      "arcade_game_return",
      buildBaseProps(editionObj, gameObj, {
        observed_departure_ms: Math.round(elapsedMs),
        returned_from_game_id: dep.game_id,
        confirmed_gameplay: false
      })
    );
    return dep;
  }

  function trackSpinUse(editionObj, winnerGame, preferredUnlaunched) {
    if (isReservedGame(winnerGame)) return;
    ensureActiveVisit(editionObj, winnerGame);
    if (!visit) return;
    clearPendingRecommendation();
    setPendingSpin(editionObj, winnerGame);
    emit(
      "arcade_spin_use",
      buildBaseProps(editionObj, winnerGame, {
        interaction_source: "spin",
        preferred_unlaunched: Boolean(preferredUnlaunched)
      })
    );
  }

  function trackTvOpen(editionObj, gameObj, source) {
    if (isReservedGame(gameObj)) return;
    ensureActiveVisit(editionObj, gameObj);
    if (!visit) return;
    clearPendingSpin();
    if (source !== "mali") clearPendingRecommendation();
    emit(
      "arcade_tv_open",
      buildBaseProps(editionObj, gameObj, {
        interaction_source: source || "tv"
      })
    );
  }

  function trackTvChannel(editionObj, gameObj, channelNum) {
    if (isReservedGame(gameObj)) return;
    ensureActiveVisit(editionObj, gameObj);
    if (!visit) return;
    emit(
      "arcade_tv_channel",
      buildBaseProps(editionObj, gameObj, {
        channel_number: channelNum,
        interaction_source: "tv"
      })
    );
  }

  function trackTvComplete(editionObj, gameObj, channelNum) {
    if (isReservedGame(gameObj)) return;
    ensureActiveVisit(editionObj, gameObj);
    if (!visit) return;
    const key = `${editionObj.edition_id || editionObj.slug}:${gameObj.game_id}`;
    if (!Array.isArray(visit.completed_tv_channels)) visit.completed_tv_channels = [];
    if (visit.completed_tv_channels.includes(key)) return;
    visit.completed_tv_channels.push(key);
    emit(
      "arcade_tv_complete",
      buildBaseProps(editionObj, gameObj, {
        channel_number: channelNum,
        beats_completed: 3,
        interaction_source: "tv"
      })
    );
  }

  function trackCharacterOpen(character, editionObj, recommendedGame) {
    if (isReservedGame(recommendedGame)) return;
    ensureActiveVisit(editionObj, recommendedGame);
    if (!visit) return;
    clearPendingAttributions();
    emit(
      "arcade_character_open",
      buildBaseProps(editionObj, recommendedGame, {
        character: String(character || "mali").toLowerCase(),
        interaction_source: String(character || "mali").toLowerCase()
      })
    );
  }

  function trackRecommendationClick(character, editionObj, gameObj, destination) {
    if (isReservedGame(gameObj)) return;
    ensureActiveVisit(editionObj, gameObj);
    if (!visit) return;
    clearPendingSpin();
    setPendingRecommendation(character, editionObj, gameObj);
    emit(
      "arcade_recommendation_click",
      buildBaseProps(editionObj, gameObj, {
        character: String(character || "mali").toLowerCase(),
        destination: destination || "crt",
        interaction_source: `recommendation_${String(character || "mali").toLowerCase()}`
      })
    );
  }

  function trackWorkbenchOpen(editionObj, featuredGame, triggerSource) {
    ensureActiveVisit(editionObj, featuredGame || null);
    if (!visit) return;
    clearPendingAttributions();
    emit(
      "arcade_workbench_open",
      buildBaseProps(editionObj, !isReservedGame(featuredGame) ? featuredGame : null, {
        interaction_source: triggerSource || "workbench"
      })
    );
  }

  function trackShare(editionObj, gameObj, surface, shareUrl, copyMethod) {
    if (isReservedGame(gameObj)) return;
    ensureActiveVisit(editionObj, gameObj);
    if (!visit) return;
    emit(
      "arcade_share",
      buildBaseProps(editionObj, gameObj, {
        share_surface: surface || "crt",
        share_url: shareUrl || "",
        copy_method: copyMethod || "clipboard",
        interaction_source: `share_${surface || "crt"}`
      })
    );
  }

  function runSuppressed(fn) {
    const prev = suppressed;
    suppressed = true;
    try {
      return fn();
    } finally {
      suppressed = prev;
    }
  }

  function getVisitState() {
    if (!visit) return null;
    return JSON.parse(JSON.stringify(visit));
  }

  function getSummary() {
    const counts = {};
    for (const e of eventLog) counts[e.name] = (counts[e.name] || 0) + 1;
    return {
      mode: getAnalyticsMode(),
      opted_out: isTrackingOptedOut(),
      visit_id: visit ? visit.visit_id : null,
      counts,
      events: eventLog.map((e) => ({ name: e.name, props: { ...e.props }, mode: e.mode, visit_id: e.visit_id, ts: e.ts })),
      distinct_game_ids: visit ? [...visit.distinct_game_ids] : [],
      edition_distinct_game_ids: visit ? JSON.parse(JSON.stringify(visit.edition_distinct_game_ids || {})) : {},
      acquisition: visit ? { ...visit.acquisition } : null,
      verified_gameplay: []
    };
  }

  const api = {
    initSession,
    ensureActiveVisit,
    nowMs,
    isTrackingOptedOut,
    getAnalyticsMode,
    getVisitState,
    getSummary,
    clearPendingSpin,
    clearPendingRecommendation,
    clearPendingAttributions,
    trackScreenSelect,
    trackOutboundLaunch,
    markTabHiddenOrBlurred,
    consumeGenuineGameReturn,
    trackSpinUse,
    trackTvOpen,
    trackTvChannel,
    trackTvComplete,
    trackCharacterOpen,
    trackRecommendationClick,
    trackWorkbenchOpen,
    trackShare,
    runSuppressed
  };

  window.ArcadeAnalytics = api;
  window.ArcadeAnalyticsV32 = api;
})();
