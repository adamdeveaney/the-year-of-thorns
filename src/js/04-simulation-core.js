/* ============================================================================
   MODULE 4: COMPLETE GDD v2.1 SIMULATION ENGINE (PHASES 1-4 + 400-RUN SIM)
   ============================================================================ */

let S = null;
let hasLiveCampaign = false;
let midShiftSaveAccum = 0;
let selectedDiffId = "normal";
let selectedBarkeepGender = "male";
let activeGuildTab = "roster";
let manualPaused = false;
let modalPaused = false;
let tabPaused = false;

const holdState = {
  active: false,
  latched: false,
  alchAuto: false,
  targetPatronId: null,
  priorityPatronId: null,
  startedFromCanvas: false,
  pct: 0,
  dir: 1,
  tickAccum: 0
};
const barkeepAnim = { x: 536, y: 252, targetX: 536, clock: 6, pose: "idle", timer: 0 };
const barStaffEntities = [];

function resetBarStaffPositions() {
  const defs = [
    { id: "staff_1", name: "Tessa", role: "Barmaid", assetKey: "Barmaid_1",    homeX: 468, homeY: 306, pickupX: 488, pickupY: 305 },
    { id: "staff_2", name: "Elena", role: "Barmaid", assetKey: "Barmaid_2",    homeX: 582, homeY: 316, pickupX: 562, pickupY: 314 },
    { id: "staff_3", name: "Bram",  role: "Barback", assetKey: "Barback_Male", homeX: 648, homeY: 326, pickupX: 626, pickupY: 322 }
  ];
  barStaffEntities.length = 0;
  defs.forEach(d => {
    barStaffEntities.push({
      ...d,
      x: d.homeX, y: d.homeY, clock: 6,
      state: "idle", targetPatronId: null, timer: 0
    });
  });
}

function ensureBarStaffEntities() {
  if (!S || !S.barStaffHired) { barStaffEntities.length = 0; return; }
  if (barStaffEntities.length !== 3) resetBarStaffPositions();
}

function updateBarStaff(dt) {
  if (!S || !S.barStaffHired) return;
  ensureBarStaffEntities();
  if (S.phase !== "service") {
    barStaffEntities.forEach(st => {
      st.state = "idle"; st.targetPatronId = null; st.timer = 0;
      st.x = st.homeX; st.y = st.homeY; st.clock = 6;
    });
    return;
  }

  const moveToward = (st, tx, ty, speed) => {
    const dx = tx - st.x, dy = ty - st.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) st.clock = getClockAngle(st.x, st.y, tx, ty);
    const step = speed * dt;
    if (dist <= step) { st.x = tx; st.y = ty; return true; }
    st.x += (dx / dist) * step;
    st.y += (dy / dist) * step;
    return false;
  };

  const claimedIds = new Set();
  barStaffEntities.forEach(st => { if (st.targetPatronId) claimedIds.add(st.targetPatronId); });
  const diff = getDiff();

  barStaffEntities.forEach(st => {
    if (st.state === "serving") {
      st.timer -= dt;
      if (st.timer <= 0) {
        st.state = "idle";
        st.targetPatronId = null;
      }
      return;
    }

    // Validate current target if claiming one
    let target = st.targetPatronId ? S.patrons.find(p => p.id === st.targetPatronId && p.state === "waiting") : null;
    if (!target) {
      if (st.targetPatronId) claimedIds.delete(st.targetPatronId);
      st.targetPatronId = null;
      if (st.state === "fetching" || st.state === "delivering") st.state = "idle";
    }

    // Pick next highest-priority unclaimed waiting patron
    if (!target) {
      const cands = S.patrons.filter(p =>
        p.state === "waiting" &&
        !claimedIds.has(p.id) &&
        !(holdState.active && holdState.targetPatronId === p.id)
      );
      if (cands.length) {
        cands.sort((a, b) => {
          const pa = (a.patience / Math.max(1, a.maxPatience)) - (a.isSoldier ? 1.5 : 0) - (a.vipId ? 0.45 : 0);
          const pb = (b.patience / Math.max(1, b.maxPatience)) - (b.isSoldier ? 1.5 : 0) - (b.vipId ? 0.45 : 0);
          return pa - pb;
        });
        target = cands[0];
        st.targetPatronId = target.id;
        claimedIds.add(target.id);
        // If already near the bar pickup rail, skip straight to grabbing mug!
        const dPick = Math.hypot(st.pickupX - st.x, st.pickupY - st.y);
        st.state = dPick < 38 ? "delivering" : "fetching";
        st.timer = 0.14;
      }
    }

    if (!target) {
      // Drift calmly back toward home bar-front post
      if (Math.hypot(st.homeX - st.x, st.homeY - st.y) > 4) {
        st.state = "returning";
        moveToward(st, st.homeX, st.homeY, 165);
      } else {
        st.state = "idle";
        st.clock = 6;
      }
      return;
    }

    const isAlchStaff = S.tapTier === 3 && !diff.realLifeRules;
    const fetchSpd = isAlchStaff ? 330 : 265;
    const delivSpd = isAlchStaff ? 355 : 285;
    if (st.state === "fetching") {
      if (moveToward(st, st.pickupX, st.pickupY, fetchSpd)) {
        st.clock = 12;
        st.timer -= dt;
        if (st.timer <= 0) st.state = "delivering";
      }
    } else if (st.state === "delivering") {
      const destX = target.x + (target.x > st.x ? -18 : 18);
      const destY = Math.max(274, Math.min(426, target.y + 14));
      if (moveToward(st, destX, destY, delivSpd)) {
        st.clock = getClockAngle(st.x, st.y, target.x, target.y);
        const quality = isAlchStaff ? "perfect" : (Math.random() < (diff.realLifeRules ? 0.25 : 0.40) ? "perfect" : "good");
        completeServePatron(target, quality, { x: st.x, y: st.y - 26 });
        claimedIds.delete(target.id);
        st.targetPatronId = null;
        st.state = "serving";
        st.timer = isAlchStaff ? 0.16 : 0.24;
      }
    }
  });
}

const INTEL_RUMORS = [
  "\"Garrison shifts swap at midnight...\"",
  "\"Varek's granary tallies are forged...\"",
  "\"A courier rides from Eastgate at dawn...\"",
  "\"Two captains owe debts at the docks...\"",
  "\"The south postern key hangs in the armory...\"",
  "\"Red Banner rations were cut in half...\"",
  "\"Quartermaster takes bribes in silver...\"",
  "\"Signal fires wait on Whisper Ridge...\"",
  "\"The northern watchtower is short six men...\"",
  "\"Noble houses are quietly withholding coin...\""
];
let floatTexts = [];
let particles = [];
let uidCounter = 1000;

function nextUid(prefix) {
  uidCounter++;
  return `${prefix}_${uidCounter}_${Math.floor(Math.random() * 900 + 100)}`;
}
function isTitleHidden() {
  const el = document.getElementById("title-screen");
  return el && el.classList.contains("hidden");
}
function isSimulationPaused() {
  return manualPaused || modalPaused || tabPaused;
}
function addLog(msg, color = null) {
  if (!S) return;
  const cleanMsg = (typeof mobileizeCopy === "function") ? mobileizeCopy(msg) : msg;
  const tag = `Wk${S.week} ${DAYS_OF_WEEK[S.dayIdx]}`;
  S.logs.unshift({ tag, msg: cleanMsg, color });
  if (S.logs.length > 80) S.logs.length = 80;
  if (typeof renderLogBox === "function") renderLogBox();
}
function addFloatText(x, y, text, color = "#f3c852") {
  const spd = (S && S.shiftSpeed) ? S.shiftSpeed : 1;
  const life = spd >= 3 ? 0.95 : (spd >= 2 ? 1.15 : 1.45);
  floatTexts.push({ x, y, text, color, life, maxLife: life });
  while (floatTexts.length > 10) floatTexts.shift();
}
const coinArcs = [];
const deliveryArcs = [];
const activeQuips = [];
let quipCooldown = 5.5;

function spawnDeliveryArc(x0, y0, x1, y1, iconIdx, emoji) {
  if (SPRITE_RENDER_CFG.reducedEffects) return;
  deliveryArcs.push({
    x0, y0, x1, y1,
    cx: (x0 + x1) * 0.5,
    cy: Math.min(y0, y1) - 42,
    iconIdx, emoji,
    t: 0,
    dur: 0.42
  });
  while (deliveryArcs.length > 12) deliveryArcs.shift();
}

function spawnTavernQuip(x, y, text, color = "#241308") {
  if (!text) return;
  activeQuips.push({ x, y, text, color, life: 3.6, maxLife: 3.6 });
  if (activeQuips.length > 3) activeQuips.shift();
}

function getHeroBio(hero) {
  if (!hero) return "";
  if (hero.bio) return hero.bio;
  const pool = hero.isVespera ? HERO_BIOS.Vespera : (HERO_BIOS[hero.clsId] || HERO_BIOS.Fighter);
  const hash = (hero.name || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  hero.bio = pool[hash % pool.length];
  return hero.bio;
}

function pickQuipForHero(hero) {
  if (!hero) return "";
  if (hero.isVespera) return TAVERN_QUIPS.vespera[Math.floor(Math.random() * TAVERN_QUIPS.vespera.length)];
  if (S && S.patrons && S.patrons.some(p => p.isSoldier && p.state !== "leaving") && Math.random() < 0.45) {
    return TAVERN_QUIPS.regime[Math.floor(Math.random() * TAVERN_QUIPS.regime.length)];
  }
  if (S && S.pourStreak >= 4 && Math.random() < 0.40) {
    return TAVERN_QUIPS.streak[Math.floor(Math.random() * TAVERN_QUIPS.streak.length)];
  }
  if (typeof isWeekendBandActive === "function" && isWeekendBandActive() && Math.random() < 0.40) {
    return TAVERN_QUIPS.band[Math.floor(Math.random() * TAVERN_QUIPS.band.length)];
  }
  if (S && S.week >= 6 && Math.random() < 0.35) {
    return TAVERN_QUIPS.late_game[Math.floor(Math.random() * TAVERN_QUIPS.late_game.length)];
  }
  const pool = (TAVERN_QUIPS.general && TAVERN_QUIPS.general[hero.clsId]) || TAVERN_QUIPS.general.Fighter;
  return pool[Math.floor(Math.random() * pool.length)];
}

function spawnCoinArcs(x, y, count = 3) {
  if (SPRITE_RENDER_CFG.reducedEffects) return;
  for (let i = 0; i < count; i++) {
    coinArcs.push({
      x0: x + (Math.random() - 0.5) * 18,
      y0: y + (Math.random() - 0.5) * 10,
      cx: (x + 250) * 0.5 + (Math.random() - 0.5) * 70,
      cy: Math.min(y, 120) - 55 - Math.random() * 45,
      x1: 255 + (Math.random() - 0.5) * 18,
      y1: 12,
      t: -i * 0.08,
      dur: 0.62 + Math.random() * 0.16
    });
  }
}
function spawnServeParticles(x, y, quality) {
  if (SPRITE_RENDER_CFG.reducedEffects) return;
  const count = quality === "perfect" ? 14 : (quality === "good" ? 8 : 4);
  const palette = quality === "perfect"
    ? ["#ffe58f", "#fff6d6", "#f3c852", "#52c0ec"]
    : (quality === "good" ? ["#7bf29d", "#f5e8cf", "#f3c852"] : ["#b89f86", "#d9c298"]);
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
    const spd = 28 + Math.random() * 58;
    particles.push({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 12,
      size: quality === "perfect" ? 3 : 2.2,
      color: palette[i % palette.length],
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8
    });
  }
}

/* --- CAMPAIGN CREATION & SAVE MIGRATION --- */
function rollEndgameTraits() {
  const pool = TRAITS.slice();
  const sIdx = Math.floor(Math.random() * pool.length);
  const strengthTrait = pool.splice(sIdx, 1)[0];
  const wIdx = Math.floor(Math.random() * pool.length);
  const hazardWeakness = pool[wIdx];
  return { strengthTrait, hazardWeakness };
}

function pickUniqueHeroName(gender) {
  const pool = gender === "Female" ? HERO_NAMES_F : HERO_NAMES_M;
  const used = new Set();
  if (S) {
    (S.guild || []).forEach(h => { if (h && h.name) used.add(h.name); });
    (S.recruits || []).forEach(h => { if (h && h.name) used.add(h.name); });
    if (S.society) {
      (S.society.active || []).forEach(h => { if (h && h.name) used.add(h.name); });
      (S.society.nonActive || []).forEach(h => { if (h && h.name) used.add(h.name); });
    }
    (S.fallen || []).forEach(f => { if (f && f.name) used.add(f.name); });
  }
  const avail = pool.filter(n => !used.has(n));
  const src = avail.length ? avail : pool;
  return src[Math.floor(Math.random() * src.length)];
}

function pickUniqueHorseName(extraUsed = null) {
  const used = new Set(extraUsed || []);
  if (S) {
    (S.horses || []).forEach(h => { if (h && h.name) used.add(h.name); });
    (S.horseMarket || []).forEach(h => { if (h && h.name) used.add(h.name); });
  }
  const avail = HORSE_NAMES.filter(n => !used.has(n));
  const src = avail.length ? avail : HORSE_NAMES;
  return src[Math.floor(Math.random() * src.length)];
}

function rollHero(clsId, level = 1, forceVespera = false) {
  const cls = CLASSES.find(c => c.id === clsId) || CLASSES[0];
  const remTraits = TRAITS.filter(t => !cls.traits.includes(t));
  const weakness = remTraits[Math.floor(Math.random() * remTraits.length)];
  const gender = forceVespera ? "Female" : (Math.random() < 0.5 ? "Male" : "Female");
  const baseName = forceVespera ? 'Vespera ("The Botanist")' : pickUniqueHeroName(gender);
  const lv = Math.max(1, Math.min(10, level));
  const baseAssetKey = forceVespera ? "Vespera_Botanist" : `${cls.id}_${gender}`;
  const existingPool = (S ? [...(S.guild || []), ...(S.recruits || []), ...((S.society && S.society.active) || [])] : []);
  const app = (typeof rollHeroAppearance === "function")
    ? rollHeroAppearance(!!forceVespera, existingPool, baseAssetKey)
    : { assetKey: baseAssetKey, variantLabel: "", heritageStyle: "classic", skinId: "native", hairId: "native", outfitId: "default" };
  return {
    id: forceVespera ? "hero_vespera" : nextUid("hero"),
    name: baseName,
    clsId: cls.id,
    gender,
    baseAssetKey,
    assetKey: app.assetKey || baseAssetKey,
    variantLabel: app.variantLabel || "",
    heritageStyle: app.heritageStyle || "classic",
    skinId: app.skinId,
    hairId: app.hairId || "native",
    outfitId: app.outfitId,
    lv,
    xp: XP_THRESHOLDS[lv] || 0,
    traits: cls.traits.slice(),
    weakness,
    isVespera: !!forceVespera,
    bio: (function() {
      const pool = forceVespera ? (HERO_BIOS.Vespera || []) : ((HERO_BIOS && HERO_BIOS[cls.id]) || []);
      return pool.length ? pool[Math.floor(Math.random() * pool.length)] : "";
    })(),
    station: "floor",
    missionId: null,
    missionsCompleted: 0,
    injuredDays: 0,
    restDays: 0
  };
}

function buildDefaultCampaignState(diffId) {
  const diff = DIFFICULTIES[diffId] || DIFFICULTIES.normal;
  const eg = rollEndgameTraits();
  const prices = {};
  const servings = {};
  const knownReactions = {};
  MENU_ITEMS.forEach(m => {
    prices[m.id] = null;
    servings[m.id] = 0;
    knownReactions[m.id] = { minFair: null, maxFair: null, lastReaction: null, history: {} };
  });
  const pantry = { hops: 3, herbs: 0, berries: 0, spice: 0, honey: 0 };

  return {
    version: 5,
    diffId: diff.id,
    barkeepGender: selectedBarkeepGender === "female" ? "female" : "male",
    week: 1,
    dayIdx: 0,
    phase: "setup",
    room: "taproom",
    shiftElapsed: 0,
    spawnTimer: 1.5,
    gold: diff.startGold,
    intel: 0,
    suspicion: 0,
    taproomLv: 1,
    tapTier: 1,
    barStaffHired: false,
    renovations: [],
    sanctumRenovations: [],
    sanctumHatchUsed: false,
    courtyardRenovations: [],
    stageBuilt: false,
    blacksmithLv: 0,
    bsUnlock1Done: false,
    bsUnlock2A: false,
    bsUnlock2B: false,
    stablesBuilt: false,
    autoStock: true,
    pantry,
    servings,
    prices,
    knownReactions,
    chalkboard: ["cobalt_ale", "", "", ""],
    patrons: [],
    vipLoyalty: {},
    dailyHistory: [],
    peakSuspicion: 0,
    lastCallRung: false,
    lastCallServed: 0,
    tavernIncident: null,
    incidentDoneToday: false,
    vesperaArrived: false,
    guildUnlocked: false,
    guild: [],
    recruits: [],
    hiredToday: false,
    dailyBoard: [],
    weeklyBoard: [],
    activeMissions: [],
    missionReports: [],
    pendingChainOps: [],
    bandOffers: [],
    bookedBand: null,
    pendingFallenNotices: [],
    horses: [],
    horseMarket: [],
    breedingPairs: [],
    vesperaDead: false,
    society: {
      active: [],
      nonActive: [],
      fallen: [],
      initiatedThisWeek: false,
      initiatedCountThisWeek: 0
    },
    endgame: {
      strengthTrait: eg.strengthTrait,
      hazardWeakness: eg.hazardWeakness,
      recon30Done: false,
      recon30Revealed: false,
      recon40Done: false,
      recon40Revealed: false,
      overthrowProb: diff.realLifeRules ? 20 : 25,
      finaleMissionsToday: [],
      finaleLog: [],
      week46WarnedWeek: 0
    },
    dailyStats: { served: 0, salesGold: 0, tipGold: 0, intelEarned: 0, walkouts: 0, itemCounts: {}, bestStreakToday: 0, vipsServed: 0, incidentsStopped: 0 },
    stats: { totalServed: 0, totalPerfects: 0, totalGoldEarned: 0, bandsHosted: 0, missionsWon: 0, bestStreak: 0 },
    pourStreak: 0,
    shiftSpeed: 1,
    eventRushMult: 1.0,
    eventTipBonus: 0.0,
    activeShiftMod: null,
    originId: "innkeep",
    mutators: [],
    lastEventId: null,
    lastEventWeek: 0,
    eventsThisWeek: 0,
    stipendClaimedToday: false,
    seenDispatches: {},
    seenTutorials: {},
    seenRegimePatrol: false,
    legendary: {
      active: null,        // { questId, heroId, stageIdx, retryAvailable, spawnedWeek }
      completed: [],       // artifactIds earned this run (max 1 during 12-week campaign)
      failed: [],          // questIds lost this run
      questSpawnedThisRun: false,
      vesperaDone: false,
      aegisUsed: false,
      bowRetryWeek: 0
    },
    hotLeadWonThisWeek: false,
    secrets: {
      unlockedRecipes: [],
      winterCiderPerfects: 0,
      bandsBookedSet: [],
      cobaltChoirUnlocked: false,
      strangersMet: [],
      strangerCoupBonus: 0,
      hearthFound: false,
      signClicks: 0,
      signLuckyDone: false,
      candleVowUsed: false
    },
    eodSummary: [],
    logs: [],
    endlessMode: false,
    savedAt: 0,
    uidCounter: 1000
  };
}

function isFinaleMode(st = S) {
  return !!(st && st.week >= FINALE_WEEK && !st.endlessMode);
}

function createNewCampaignState(diffId, originId = "innkeep", mutators = []) {
  const state = buildDefaultCampaignState(diffId);
  state.originId = originId || "innkeep";
  state.mutators = Array.isArray(mutators) ? mutators.slice() : [];
  // Apply Barkeep Origin starting perks
  if (state.originId === "innkeep") {
    state.gold += 25;
    state.pantry.hops = (state.pantry.hops || 0) + 3;
  } else if (state.originId === "quartermaster") {
    state.gold = Math.max(10, state.gold - 15);
    state.pantry.hops = (state.pantry.hops || 0) + 4;
  } else if (state.originId === "alchemist") {
    state.gold = Math.max(10, state.gold - 10);
    state.intel = (state.intel || 0) + 3;
  } else if (state.originId === "outrider") {
    state.gold = Math.max(10, state.gold - 15);
  }
  S = state;
  hasLiveCampaign = true;
  midShiftSaveAccum = 0;
  barkeepAnim.x = MAP_COORDS.barkeepHome.x;
  barkeepAnim.targetX = MAP_COORDS.barkeepHome.x;
  barkeepAnim.y = MAP_COORDS.barkeepHome.y;
  barStaffEntities.length = 0;
  refreshBandOffers();
  if (typeof preloadCampaignAssets === "function") preloadCampaignAssets(state);
  addLog(`Sunday morning at The Cobalt Chicken. Check your Chalkboard prices, stock Hops, and open the doors for your first shift!`, "#f3c852");
  if (typeof recordMetaStat === "function") recordMetaStat("campaignsStarted", 1, true);
  saveActiveRun();
  saveMorningCheckpoint();
  return state;
}

function unlockVesperaAndGuild(showStory = true) {
  if (!S || S.guildUnlocked) return;
  S.vesperaArrived = true;
  S.guildUnlocked = true;
  if (!S.guild.some(h => h.isVespera) && !S.vesperaDead) {
    S.guild.unshift(rollHero("Assassin", 1, true));
  }
  refreshSundayRecruits();
  generateDailyBoard();
  generateWeeklyBoard();
  addLog(`Vespera ("The Botanist") arrived in her lavender cloak, claimed the back booth, and founded the Adventurers Guild! Open 🛡️ Guild → Recruits to hire your first operative.`, "#c295f5");
  saveActiveRun();
  if (showStory && typeof openStoryDispatch === "function") {
    openStoryDispatch("vespera_arrives");
  }
}

function migrateAndNormalizeState(raw) {
  if (!raw || typeof raw !== "object") return null;
  const dId = DIFFICULTIES[raw.diffId] ? raw.diffId : "normal";
  // CRITICAL: Pure side-effect-free base object — NEVER overwrites S or localStorage!
  const base = buildDefaultCampaignState(dId);
  const m = Object.assign(base, raw);

  if (m.phase === "closed" || m.phase === "prep") m.phase = "setup";
  m.endlessMode = !!raw.endlessMode;
  if (m.phase === "open" || m.phase === "active") m.phase = isFinaleMode(m) ? "ops" : "service";
  if (!["setup", "service", "ops", "eod", "gameover"].includes(m.phase)) m.phase = "setup";
  if (m.autoStock === undefined) m.autoStock = true;

  m.pantry = Object.assign({ hops: 0, herbs: 0, berries: 0, spice: 0, honey: 0 }, raw.pantry || {});
  m.servings = Object.assign(base.servings, raw.servings || {});
  m.prices = Object.assign({}, base.prices, raw.prices || {});
  m.knownReactions = Object.assign(base.knownReactions, raw.knownReactions || {});
  MENU_ITEMS.forEach(item => {
    if (!m.knownReactions[item.id]) m.knownReactions[item.id] = { minFair: null, maxFair: null, lastReaction: null, history: {} };
    if (!m.knownReactions[item.id].history) m.knownReactions[item.id].history = {};
    // Ensure locked/untouched recipes in legacy saves arrive unpriced for true price discovery when unlocked!
    const isUnlockedNow = item.secret
      ? !!(raw.secrets && Array.isArray(raw.secrets.unlockedRecipes) && raw.secrets.unlockedRecipes.includes(item.id))
      : item.reqTapLv <= (m.taproomLv || 1);
    const hasHistory = Object.keys(m.knownReactions[item.id].history).length > 0;
    const onBoard = Array.isArray(raw.chalkboard) && raw.chalkboard.some(c => (typeof c === "string" ? c : c && c.id) === item.id);
    if (!isUnlockedNow && !hasHistory && !(m.servings[item.id] > 0) && !onBoard) {
      m.prices[item.id] = null;
    }
    if (m.prices[item.id] !== null && m.prices[item.id] !== undefined) {
      const n = Number(m.prices[item.id]);
      m.prices[item.id] = (Number.isFinite(n) && n >= 1) ? Math.round(n) : null;
    } else {
      m.prices[item.id] = null;
    }
  });

  if (!Array.isArray(m.chalkboard)) m.chalkboard = ["cobalt_ale", "", "", ""];
  m.chalkboard = [0, 1, 2, 3].map(i => {
    const v = m.chalkboard[i];
    if (!v) return "";
    return typeof v === "string" ? v : (v.id || "");
  });
  if (!m.chalkboard.some(Boolean)) m.chalkboard[0] = "cobalt_ale";

  if (!Array.isArray(m.guild)) m.guild = [];
  if (raw.guildUnlocked === undefined) {
    m.guildUnlocked = (m.week > 1 || m.dayIdx >= 1 || m.guild.length > 0);
  }
  if (raw.vesperaArrived === undefined) {
    m.vesperaArrived = m.guildUnlocked;
  }
  if (m.guildUnlocked && m.guild.length === 0 && !m.vesperaDead && m.society && (!m.society.active || m.society.active.length === 0)) {
    m.guild = [rollHero("Assassin", 1, true)];
  }
  m.seenTutorials = raw.seenTutorials || {};
  m.seenRegimePatrol = !!(raw.seenRegimePatrol || (raw.suspicion || 0) > 0);
  m.pendingFallenNotices = Array.isArray(raw.pendingFallenNotices) ? raw.pendingFallenNotices : [];
  m.legendary = Object.assign({ active: null, completed: [], failed: [], questSpawnedThisRun: false, vesperaDone: false, aegisUsed: false, bowRetryWeek: 0 }, raw.legendary || {});
  if (m.legendary.completed && m.legendary.completed.length > 0) m.legendary.questSpawnedThisRun = true;
  if (!Array.isArray(m.legendary.completed)) m.legendary.completed = [];
  if (!Array.isArray(m.legendary.failed)) m.legendary.failed = [];
  m.hotLeadWonThisWeek = !!raw.hotLeadWonThisWeek;
  m.secrets = Object.assign({ unlockedRecipes: [], winterCiderPerfects: 0, bandsBookedSet: [], cobaltChoirUnlocked: false, strangersMet: [], strangerCoupBonus: 0, hearthFound: false, signClicks: 0, signLuckyDone: false, candleVowUsed: false }, raw.secrets || {});
  if (!Array.isArray(m.secrets.unlockedRecipes)) m.secrets.unlockedRecipes = [];
  if (!Array.isArray(m.secrets.bandsBookedSet)) m.secrets.bandsBookedSet = [];
  if (!Array.isArray(m.secrets.strangersMet)) m.secrets.strangersMet = [];
  const ensureHeroVar = (h) => {
    if (!h) return;
    const baseKey = h.isVespera ? "Vespera_Botanist" : `${h.clsId}_${h.gender || "Male"}`;
    if (!h.baseAssetKey) h.baseAssetKey = baseKey;
    if (!h.assetKey) h.assetKey = baseKey;
    if (h.injuredDays === undefined) h.injuredDays = 0;
    if (h.restDays === undefined) h.restDays = 0;
    if (!h.station) h.station = "floor";
    if (!h.skinId || !h.outfitId || !h.hairId) {
      const app = (typeof rollHeroAppearance === "function")
        ? rollHeroAppearance(!!h.isVespera, m.guild, baseKey)
        : { assetKey: baseKey, heritageStyle: "classic", skinId: "fair", hairId: "default", outfitId: "default" };
      if (!h.skinId) h.skinId = app.skinId;
      if (!h.hairId) h.hairId = app.hairId || "default";
      if (!h.outfitId) h.outfitId = app.outfitId;
      if (!h.heritageStyle) h.heritageStyle = /_Alt$/.test(h.assetKey) ? "alt" : "classic";
    }
  };
  m.guild.forEach(ensureHeroVar);

  m.recruits = Array.isArray(raw.recruits) ? raw.recruits : [];
  m.dailyBoard = Array.isArray(raw.dailyBoard) ? raw.dailyBoard : [];
  m.weeklyBoard = Array.isArray(raw.weeklyBoard) ? raw.weeklyBoard : [];
  m.activeMissions = Array.isArray(raw.activeMissions) ? raw.activeMissions : [];
  m.missionReports = Array.isArray(raw.missionReports) ? raw.missionReports : [];
  m.pendingChainOps = Array.isArray(raw.pendingChainOps) ? raw.pendingChainOps : [];
  m.bandOffers = Array.isArray(raw.bandOffers) ? raw.bandOffers : [];
  m.horses = Array.isArray(raw.horses) ? raw.horses : [];
  m.horseMarket = Array.isArray(raw.horseMarket) ? raw.horseMarket : [];
  m.breedingPairs = Array.isArray(raw.breedingPairs) ? raw.breedingPairs : [];
  m.patrons = Array.isArray(raw.patrons) ? raw.patrons : [];
  m.logs = Array.isArray(raw.logs) ? raw.logs : [];
  m.eodSummary = Array.isArray(raw.eodSummary) ? raw.eodSummary : [];

  m.society = Object.assign({ active: [], nonActive: [], fallen: [], initiatedThisWeek: false, initiatedCountThisWeek: 0 }, raw.society || {});
  m.society.active = Array.isArray(m.society.active) ? m.society.active : [];
  m.society.nonActive = Array.isArray(m.society.nonActive) ? m.society.nonActive : [];
  m.society.active.forEach(ensureHeroVar);
  m.society.nonActive.forEach(ensureHeroVar);
  m.society.active.forEach(ensureHeroVar);
  m.society.nonActive.forEach(ensureHeroVar);
  m.recruits.forEach(ensureHeroVar);
  m.society.fallen = Array.isArray(m.society.fallen) ? m.society.fallen : [];

  m.endgame = Object.assign(base.endgame, raw.endgame || {});
  if (!Array.isArray(m.endgame.finaleMissionsToday)) m.endgame.finaleMissionsToday = [];
  if (!Array.isArray(m.endgame.finaleLog)) m.endgame.finaleLog = [];
  m.dailyStats = Object.assign({ served: 0, salesGold: 0, tipGold: 0, intelEarned: 0, walkouts: 0, itemCounts: {}, bestStreakToday: 0, vipsServed: 0, incidentsStopped: 0 }, raw.dailyStats || {});
  if (!m.dailyStats.itemCounts || typeof m.dailyStats.itemCounts !== "object") m.dailyStats.itemCounts = {};
  m.stats = Object.assign({ totalServed: 0, totalPerfects: 0, totalGoldEarned: 0, bandsHosted: 0, missionsWon: 0, bestStreak: 0 }, raw.stats || {});
  m.vipLoyalty = (raw.vipLoyalty && typeof raw.vipLoyalty === "object") ? Object.assign({}, raw.vipLoyalty) : {};
  m.dailyHistory = Array.isArray(raw.dailyHistory) ? raw.dailyHistory : [];
  if (m.peakSuspicion === undefined) m.peakSuspicion = m.suspicion || 0;
  m.lastCallRung = !!raw.lastCallRung;
  m.lastCallServed = raw.lastCallServed || 0;
  m.incidentDoneToday = !!raw.incidentDoneToday;
  m.tavernIncident = (raw.tavernIncident && typeof raw.tavernIncident === "object") ? raw.tavernIncident : null;
  if (m.pourStreak === undefined) m.pourStreak = 0;
  if (!Array.isArray(m.renovations)) {
    const cnt = [0, 0, 4, 9, 13, 18][Math.max(1, Math.min(5, m.taproomLv || 1))] || 0;
    m.renovations = (typeof TAPROOM_RENOVATIONS !== "undefined")
      ? TAPROOM_RENOVATIONS.slice(0, cnt).map(r => r.id)
      : [];
  }
  if (!Array.isArray(m.sanctumRenovations)) m.sanctumRenovations = [];
  m.sanctumHatchUsed = !!raw.sanctumHatchUsed;
  if (!Array.isArray(m.courtyardRenovations)) m.courtyardRenovations = [];
  if (!m.shiftSpeed) m.shiftSpeed = 1;
  if (!m.eventRushMult) m.eventRushMult = 1.0;
  if (!m.eventTipBonus) m.eventTipBonus = 0.0;
  if (m.activeShiftMod === undefined) m.activeShiftMod = null;
  if (!m.originId) m.originId = "innkeep";
  if (!Array.isArray(m.mutators)) m.mutators = [];
  if (m.eventsThisWeek === undefined) m.eventsThisWeek = 0;
  m.seenDispatches = Object.assign({}, raw.seenDispatches || {});
  m.barkeepGender = raw.barkeepGender === "female" ? "female" : "male";
  // Advance uidCounter past saved value so resumed campaigns never collide IDs
  if (typeof raw.uidCounter === "number" && raw.uidCounter > uidCounter) {
    uidCounter = raw.uidCounter + 10;
  } else {
    uidCounter += 250;
  }
  if (typeof preloadCampaignAssets === "function") preloadCampaignAssets(m);

  return m;
}

function getActiveBarkeepAssetKey() {
  const g = (S && S.barkeepGender === "female") ? "Female" : "Male";
  const lv = S ? (S.taproomLv || 1) : 1;
  const tier = lv >= 5 ? "Lv5" : (lv >= 3 ? "Lv3" : "Lv1");
  return `Barkeep_${g}_${tier}`;
}

function getBarStaffAssetKey(baseKey, tapLv = null) {
  const lv = tapLv !== null ? tapLv : (S ? (S.taproomLv || 1) : 1);
  if (lv >= 5) return `${baseKey}_Lv5`;
  if (lv <= 2) return `${baseKey}_Lv1`;
  return baseKey;
}

function saveActiveRun(force = false) {
  if (!S || (!hasLiveCampaign && !force)) return false;
  if (S.phase === "gameover") return false;
  S.savedAt = Date.now();
  S.uidCounter = uidCounter;
  try {
    return safeSetStorage("year_of_thorns_active_run", JSON.stringify(S));
  } catch (e) {
    console.error("saveActiveRun serialization error:", e);
    return false;
  }
}
function saveMorningCheckpoint() {
  if (!S || !hasLiveCampaign) return false;
  try {
    return safeSetStorage("year_of_thorns_morning_ckpt", JSON.stringify(S));
  } catch (e) {
    return false;
  }
}

/* --- CLOCK ANGLE & WAYPOINT GRAPH PATHFINDING --- */
function getClockAngle(fromX, fromY, toX, toY) {
  const rad = Math.atan2(toX - fromX, fromY - toY);
  const deg = (rad * (180 / Math.PI) + 360) % 360;
  const clock = Math.round(deg / 30);
  return clock === 0 ? 12 : clock;
}

function clockToRowAndFlip(clock) {
  const c = ((Math.round(clock || 6) - 1 + 12) % 12) + 1;
  if (c === 12) return { row: 0, flip: false };
  if (c === 1 || c === 2) return { row: 1, flip: false };
  if (c === 3) return { row: 2, flip: false };
  if (c === 4 || c === 5) return { row: 3, flip: false };
  if (c === 6) return { row: 4, flip: false };
  if (c === 7 || c === 8) return { row: 3, flip: true };
  if (c === 9) return { row: 2, flip: true };
  return { row: 1, flip: true };
}

function findWaypointPath(startX, startY, destX, destY) {
  const wps = MAP_COORDS.waypoints || [];
  if (!wps.length) return [{ x: destX, y: destY }];

  const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  const nodeMap = {};
  const adj = {};
  wps.forEach(w => { nodeMap[w.id] = w; adj[w.id] = []; });
  (MAP_COORDS.edges || []).forEach(([a, b]) => {
    if (a !== b && adj[a] && adj[b]) {
      if (!adj[a].includes(b)) adj[a].push(b);
      if (!adj[b].includes(a)) adj[b].push(a);
    }
  });

  let startNode = wps[0], endNode = wps[0];
  let bestS = Infinity, bestE = Infinity;
  wps.forEach(w => {
    const ds = dist(startX, startY, w.x, w.y);
    const de = dist(destX, destY, w.x, w.y);
    if (ds < bestS) { bestS = ds; startNode = w; }
    if (de < bestE) { bestE = de; endNode = w; }
  });

  // Weighted Dijkstra shortest pixel-distance path (guarantees shortest clean walkway, zero dead-ends!)
  const gDist = {};
  const prev = {};
  const unvisited = new Set(wps.map(w => w.id));
  wps.forEach(w => { gDist[w.id] = Infinity; });
  gDist[startNode.id] = 0;

  while (unvisited.size) {
    let cur = null, curBest = Infinity;
    unvisited.forEach(id => { if (gDist[id] < curBest) { curBest = gDist[id]; cur = id; } });
    if (!cur || cur === endNode.id) break;
    unvisited.delete(cur);
    const cNode = nodeMap[cur];
    (adj[cur] || []).forEach(nb => {
      if (!unvisited.has(nb)) return;
      const alt = gDist[cur] + dist(cNode.x, cNode.y, nodeMap[nb].x, nodeMap[nb].y);
      if (alt < gDist[nb]) { gDist[nb] = alt; prev[nb] = cur; }
    });
  }

  const chain = [];
  if (gDist[endNode.id] < Infinity) {
    let ptr = endNode.id;
    while (ptr) {
      chain.unshift({ x: nodeMap[ptr].x, y: nodeMap[ptr].y });
      ptr = prev[ptr];
    }
  }
  // Skip redundant first node if patron is already standing right on it
  if (chain.length && dist(startX, startY, chain[0].x, chain[0].y) < 4) chain.shift();
  // Skip redundant final node if destination is already right on it
  if (!chain.length || dist(chain[chain.length - 1].x, chain[chain.length - 1].y, destX, destY) >= 3) {
    chain.push({ x: destX, y: destY });
  }
  return chain;
}

/* ============================================================================
   PHASE 1: TAVERN LOOP, CHALKBOARD, MOONLIGHTER PRICING & HOLD-TO-SERVE
   ============================================================================ */
function getDiff() {
  return DIFFICULTIES[S ? S.diffId : "normal"] || DIFFICULTIES.normal;
}
function getActiveSeats() {
  const lv = S ? S.taproomLv : 1;
  return (MAP_COORDS.seats || []).filter(st => (st.reqLv || 1) <= lv);
}
function getChalkSlotCaps() {
  const t = TAPROOM_TIERS[S ? S.taproomLv : 1];
  return { drinks: t.drinkSlots, foods: t.foodSlots, total: t.drinkSlots + t.foodSlots };
}
function isItemPriced(itemOrId) {
  if (!S) return false;
  const id = typeof itemOrId === "string" ? itemOrId : (itemOrId && itemOrId.id);
  if (!id || !S.prices) return false;
  return typeof S.prices[id] === "number" && Number.isFinite(S.prices[id]) && S.prices[id] >= 1;
}
function canStockItem(item) {
  if (!S || !item) return false;
  if (!isItemPriced(item.id)) return false;
  if ((S.servings[item.id] || 0) > 0) return true;
  if (!S.autoStock) return false;
  return item.ing.every(ingId => (S.pantry[ingId] || 0) >= 1);
}
function getSwillStockStatus() {
  if (!S || (typeof isFinaleMode === "function" && isFinaleMode())) {
    return { active: false, allDry: false, hasSwillPatron: false, servingSwillNow: false, outItems: [], missingIngs: [], unpricedItems: [], headline: "", shortMsg: "" };
  }
  const activeMenu = (S.chalkboard || []).filter(Boolean).map(id => MENU_ITEMS.find(m => m.id === id)).filter(Boolean);
  const unpricedItems = activeMenu.filter(m => !isItemPriced(m.id));
  const outItems = activeMenu.filter(m => !canStockItem(m));
  const allDry = activeMenu.length > 0 && outItems.length === activeMenu.length;
  const hasSwillPatron = (S.patrons || []).some(p => p.state === "waiting" && (p.isSwill || p.orderId === "swill"));
  const active = allDry || hasSwillPatron || outItems.length > 0;
  if (!active) return { active: false, allDry: false, hasSwillPatron: false, servingSwillNow: false, outItems: [], missingIngs: [], unpricedItems: [], headline: "", shortMsg: "" };

  const missingSet = new Set();
  let blockedByAutoOff = false;
  outItems.forEach(m => {
    if (!isItemPriced(m.id)) return;
    const hasIngs = m.ing.every(id => (S.pantry[id] || 0) >= 1);
    if (hasIngs && !S.autoStock) blockedByAutoOff = true;
    else {
      m.ing.forEach(id => {
        if ((S.pantry[id] || 0) <= 0) {
          const obj = INGREDIENTS.find(g => g.id === id);
          if (obj) missingSet.add(obj.name);
        }
      });
    }
  });
  const missingIngs = Array.from(missingSet);
  const servingSwillNow = allDry || hasSwillPatron;

  let headline = "";
  let shortMsg = "";
  if (unpricedItems.length && (allDry || unpricedItems.length === outItems.length)) {
    const nm = unpricedItems[0].name;
    headline = `⚠️ ${nm.toUpperCase()} IS UNPRICED — Tap Chalkboard to Set Initial Price!`;
    shortMsg = `Set an initial price for ${nm} in Chalkboard before brewing!`;
  } else if (servingSwillNow) {
    if (missingIngs.length) {
      const ingStr = missingIngs.slice(0, 2).join(" & ");
      headline = `⚠️ OUT OF ${ingStr.toUpperCase()} — SERVING 1g SWILL! Tap to Buy & Brew`;
      shortMsg = `Out of ${ingStr}! Serving 1g Swill — tap Chalkboard to buy & brew!`;
    } else if (blockedByAutoOff) {
      headline = `⚠️ TAPS DRY (Auto-Brew OFF) — SERVING 1g SWILL! Tap to Brew +${BREW_BATCH_SIZE}`;
      shortMsg = `Taps dry (Auto-Brew OFF)! Serving 1g Swill — tap Chalkboard to brew!`;
    } else {
      headline = `⚠️ OUT OF STOCK — SERVING 1g SWILL! Tap Chalkboard to Restock`;
      shortMsg = `Out of stock! Serving 1g Swill — tap Chalkboard to restock!`;
    }
  } else {
    const itemName = outItems[0] ? outItems[0].name : "Menu Item";
    if (missingIngs.length) {
      headline = `⚠️ OUT OF ${itemName.toUpperCase()} (0 ${missingIngs[0]}) — Tap to Restock`;
      shortMsg = `${itemName} is out (0 ${missingIngs[0]}) — tap Chalkboard to restock.`;
    } else {
      headline = `⚠️ ${itemName.toUpperCase()} EMPTY (Auto-Brew OFF) — Tap to Brew +${BREW_BATCH_SIZE}`;
      shortMsg = `${itemName} is empty (Auto-Brew OFF) — tap Chalkboard to brew.`;
    }
  }
  return { active, allDry, hasSwillPatron, servingSwillNow, outItems, missingIngs, unpricedItems, headline, shortMsg };
}
function refreshWaitingSwillPatrons() {
  if (!S || S.phase !== "service" || !Array.isArray(S.patrons)) return;
  S.patrons.forEach(p => {
    if (p.state === "waiting" && (p.isSwill || p.orderId === "swill")) {
      const ord = choosePatronOrder(p);
      if (ord && ord.itemId && !ord.isSwill) {
        p.orderId = ord.itemId;
        p.isSwill = false;
      }
    }
  });
}
function prepManualBatch(itemId) {
  if (!S) return false;
  const item = MENU_ITEMS.find(m => m.id === itemId);
  if (!item) return false;
  if (!isItemPriced(item.id)) {
    addLog(`Set an initial price for ${item.name} before brewing/prepping stock.`, "#ffe58f");
    return false;
  }
  if (!item.ing.every(ingId => (S.pantry[ingId] || 0) >= 1)) return false;
  item.ing.forEach(ingId => { S.pantry[ingId] -= 1; });
  S.servings[item.id] = (S.servings[item.id] || 0) + BREW_BATCH_SIZE;
  refreshWaitingSwillPatrons();
  SoundEngine.playSFX("serve_good");
  saveActiveRun();
  return true;
}
function consumeItemServing(itemId) {
  const item = MENU_ITEMS.find(m => m.id === itemId);
  if (!item || !isItemPriced(item.id)) return false;
  if ((S.servings[item.id] || 0) <= 0) {
    if (!S.autoStock || !item.ing.every(ingId => (S.pantry[ingId] || 0) >= 1)) return false;
    item.ing.forEach(ingId => { S.pantry[ingId] -= 1; });
    S.servings[item.id] = BREW_BATCH_SIZE;
  }
  S.servings[item.id] -= 1;
  return true;
}
function isWeekendBandActive() {
  if (!S || !S.stageBuilt || !S.bookedBand) return false;
  return S.dayIdx >= 4 && S.dayIdx <= 6;
}
function evaluatePriceReaction(item, price) {
  const diff = getDiff();
  const bandTol = (isWeekendBandActive() && S.bookedBand === "lowtide") ? 0.10 : 0.0;
  if (diff.realLifeRules && bandTol === 0) {
    if (price < item.sweet) return "cheap";
    if (price === item.sweet) return "fair";
    if (price <= Math.ceil(item.sweet * 1.18)) return "pricey";
    return "outrageous";
  }
  const cheapMax = Math.floor(item.sweet * 0.79);
  const fairMax = Math.floor(item.sweet * (1 + diff.fairTolUp + bandTol));
  const priceyMax = Math.floor(item.sweet * (1.28 + diff.fairTolUp + bandTol));
  if (price <= cheapMax) return "cheap";
  if (price <= fairMax) return "fair";
  if (price <= priceyMax) return "pricey";
  return "outrageous";
}
function setMenuPrice(itemId, delta) {
  if (!S) return;
  const item = MENU_ITEMS.find(m => m.id === itemId);
  if (!item || !isRecipeUnlocked(item)) return;
  const cur = isItemPriced(itemId) ? S.prices[itemId] : 0;
  if (cur === 0 && delta < 0) return;
  S.prices[itemId] = Math.max(1, Math.min(150, cur + delta));
  refreshWaitingSwillPatrons();
  saveActiveRun();
}
function setMenuPriceExact(itemId, rawVal) {
  if (!S) return;
  const item = MENU_ITEMS.find(m => m.id === itemId);
  if (!item || !isRecipeUnlocked(item)) return;
  const n = parseInt(rawVal, 10);
  if (!Number.isFinite(n) || n < 1) return;
  S.prices[itemId] = Math.max(1, Math.min(150, n));
  refreshWaitingSwillPatrons();
  saveActiveRun();
}
function toggleChalkboardItem(itemId) {
  if (!S || S.phase !== "setup") return;
  const item = MENU_ITEMS.find(m => m.id === itemId);
  if (!item || !isRecipeUnlocked(item)) return;

  const existingIdx = S.chalkboard.indexOf(itemId);
  if (existingIdx >= 0) {
    if (S.chalkboard.filter(Boolean).length <= 1) {
      addLog("At least 1 item must remain on the Daily Chalkboard.", "#ff9494");
      return;
    }
    S.chalkboard[existingIdx] = "";
    saveActiveRun();
    return;
  }
  if (!isItemPriced(itemId)) {
    addLog(`Set an initial price for ${item.name} before adding it to the Chalkboard.`, "#ffe58f");
    return;
  }

  const caps = getChalkSlotCaps();
  const activeItems = S.chalkboard.filter(Boolean).map(id => MENU_ITEMS.find(m => m.id === id)).filter(Boolean);
  const curDrinks = activeItems.filter(m => m.cat === "drink").length;
  const curFoods = activeItems.filter(m => m.cat === "food").length;

  if (item.cat === "drink" && curDrinks >= caps.drinks) {
    addLog(`Drink slots full (${caps.drinks}/${caps.drinks}). Remove a drink first.`, "#ff9494");
    return;
  }
  if (item.cat === "food" && curFoods >= caps.foods) {
    addLog(`Food slots full (${caps.foods}/${caps.foods}). Remove a food item first.`, "#ff9494");
    return;
  }
  const openSlot = S.chalkboard.findIndex(s => !s);
  if (openSlot >= 0) S.chalkboard[openSlot] = itemId;
  saveActiveRun();
}
function hasMutator(mutId, st = S) {
  const s = st || S;
  return !!(s && Array.isArray(s.mutators) && s.mutators.includes(mutId));
}
function getCurrentSeasonMod(wk = null) {
  const w = wk !== null ? wk : (S ? (S.week || 1) : 1);
  const sId = (typeof getGameSeasonId === "function") ? getGameSeasonId(w) : "spring";
  return (typeof SEASON_MODIFIERS !== "undefined" && SEASON_MODIFIERS[sId]) ? SEASON_MODIFIERS[sId] : {
    id: "spring", icon: "🌸", name: "Spring Thaw", shortDesc: "",
    ingCostMult: 1, drinkTipMult: 1, foodTipMult: 1, allTipMult: 1,
    vipChanceMult: 1, bandFeeMult: 1, xpMult: 1, forageBonus: 0, missionGoldMult: 1, soldierMult: 1
  };
}
function getActiveShiftMod() {
  if (!S || !S.activeShiftMod || typeof SHIFT_MODIFIERS === "undefined") return null;
  return SHIFT_MODIFIERS.find(m => m.id === S.activeShiftMod) || null;
}
function rollDailyShiftMod() {
  if (!S || isFinaleMode() || (S.week <= 1 && S.dayIdx < 3) || typeof SHIFT_MODIFIERS === "undefined") {
    if (S) S.activeShiftMod = null;
    return null;
  }
  if (S.dayIdx < 2 || Math.random() > 0.30) { S.activeShiftMod = null; return null; }
  const elig = SHIFT_MODIFIERS.filter(m => (m.minTapLv || 1) <= (S.taproomLv || 1));
  if (!elig.length) { S.activeShiftMod = null; return null; }
  const pick = elig[Math.floor(Math.random() * elig.length)];
  S.activeShiftMod = pick.id;
  addLog(`${pick.icon} TODAY'S SHIFT: ${pick.name} (${pick.shortDesc})!`, "#ffe58f");
  return pick;
}
function getEffectiveIngredientCost(idx) {
  const base = (getDiff().ingCosts && getDiff().ingCosts[idx]) || 10;
  const sMod = getCurrentSeasonMod();
  const originMult = (S && S.originId === "quartermaster") ? 0.85 : 1.0;
  return Math.max(1, Math.round(base * (sMod.ingCostMult || 1.0) * originMult));
}
function getHeroDisplayTitle(hero) {
  if (!hero) return "";
  if (hero.epithet) return `${hero.name}, ${hero.epithet}`;
  return hero.name;
}
function checkHeroEpithet(hero, summaryLines = null) {
  if (!hero || hero.epithet || typeof HERO_EPITHETS === "undefined") return false;
  const wins = hero.missionsCompleted || 0;
  if (wins < 3) return false;
  const pool = hero.isVespera ? HERO_EPITHETS.Vespera : (HERO_EPITHETS[hero.clsId] || HERO_EPITHETS.Fighter);
  const hash = (hero.name || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  hero.epithet = pool[hash % pool.length];
  const msg = `🏅 VETERAN EPITHET EARNED: ${hero.name} is now known as "${hero.name}, ${hero.epithet}" (+3% Permanent Ops Odds)!`;
  if (summaryLines) summaryLines.push(msg);
  addLog(msg, "#ffe58f");
  return true;
}
function getHeroSynergyBreakdown(hero, msn) {
  const notes = [];
  let bonus = 0;
  if (!hero || !S) return { bonus, notes };
  const wins = hero.missionsCompleted || 0;
  if (wins >= 6 || hero.lv >= 8) { bonus += 6; notes.push("★ Legend +6%"); }
  else if (wins >= 3 || hero.epithet) { bonus += 3; notes.push("🏅 Veteran +3%"); }
  // Mounted Bond: Knights & Cavaliers ride stabled warhorses!
  if ((hero.clsId === "Knight" || hero.clsId === "Cavalier") && S.stablesBuilt && Array.isArray(S.horses) && S.horses.length) {
    const bestStars = Math.max(...S.horses.map(h => h.stars || 0));
    if (bestStars >= 4.0) { bonus += 8; notes.push("🐎 4★+ Charger +8%"); }
    else if (bestStars >= 3.0) { bonus += 5; notes.push("🐎 3★+ Mount +5%"); }
  }
  // Squad Camaraderie: shares a Trait with another idle/active comrade at the same station!
  const allCrew = [...(S.guild || []), ...(S.society && S.society.active ? S.society.active : [])];
  const comrade = allCrew.find(other => other && other.id !== hero.id && other.injuredDays === 0 && other.station === hero.station && (hero.traits || []).some(t => (other.traits || []).includes(t)));
  if (comrade) { bonus += 4; notes.push(`🤝 Bond (${comrade.name.split(" ")[0]}) +4%`); }
  // Fallen Resolve: Thornbound fight harder in Week 12 if a comrade fell!
  if (isFinaleMode() && S.society && Array.isArray(S.society.fallen) && S.society.fallen.length > 0) {
    bonus += 3; notes.push("🕯️ For the Fallen +3%");
  }
  return { bonus, notes };
}
function buyIngredient(ingId, qty = 1) {
  if (!S) return;
  const idx = INGREDIENTS.findIndex(g => g.id === ingId);
  if (idx < 0 || INGREDIENTS[idx].reqTapLv > S.taproomLv) return;
  const unitCost = getEffectiveIngredientCost(idx);
  const totalCost = unitCost * qty;
  if (S.gold < totalCost) {
    addLog(`Need ${totalCost}g to buy ${qty}× ${INGREDIENTS[idx].name}.`, "#ff9494");
    return;
  }
  S.gold -= totalCost;
  S.pantry[ingId] = (S.pantry[ingId] || 0) + qty;
  refreshWaitingSwillPatrons();
  SoundEngine.playSFX("coin");
  saveActiveRun();
}

/* --- SUSPICION & PATRON SPAWNING / PATHING / POURING --- */
function getEffectiveSuspicion() {
  if (!S) return 0;
  let eff = S.suspicion;
  if (isWeekendBandActive() && (S.bookedBand === "velvet" || S.bookedBand === "lowtide")) {
    eff = Math.max(0, eff - 2);
  }
  return eff;
}
function hasRelic(artifactId) {
  return !!(S && S.legendary && Array.isArray(S.legendary.completed) && S.legendary.completed.includes(artifactId));
}

function isRecipeUnlocked(item) {
  if (!item) return false;
  if (item.secret) return !!(S && S.secrets && Array.isArray(S.secrets.unlockedRecipes) && S.secrets.unlockedRecipes.includes(item.id));
  return item.reqTapLv <= (S ? S.taproomLv : 1);
}

function unlockSecretMedal(medalId) {
  if (!META || !medalId) return false;
  if (!META.secretMedals) META.secretMedals = {};
  if (META.secretMedals[medalId]) return false;
  META.secretMedals[medalId] = Date.now();
  saveMetaProfile(true);
  const def = (typeof SECRET_MEDALS !== "undefined") ? SECRET_MEDALS.find(m => m.id === medalId) : null;
  if (def && typeof addLog === "function") {
    addLog(`🏅 SECRET MEDAL UNLOCKED: ${def.icon} ${def.name} — ${def.desc}`, "#ffe58f");
  }
  return true;
}

function unlockSecretRecipe(recipeId, reasonMsg) {
  if (!S || !S.secrets) return false;
  if (!Array.isArray(S.secrets.unlockedRecipes)) S.secrets.unlockedRecipes = [];
  if (S.secrets.unlockedRecipes.includes(recipeId)) return false;
  S.secrets.unlockedRecipes.push(recipeId);
  const item = MENU_ITEMS.find(m => m.id === recipeId);
  if (item) {
    if (S.prices[recipeId] === undefined) S.prices[recipeId] = null;
    if (!S.knownReactions[recipeId]) S.knownReactions[recipeId] = { minFair: null, maxFair: null, lastReaction: null, history: {} };
    addLog(`🔥 SECRET RECIPE DISCOVERED: ${item.emoji} ${item.name}! ${reasonMsg} Open Chalkboard to set its initial price & brew!`, "#ffe58f");
    if (typeof showSystemToast === "function") {
      showSystemToast("SECRET RECIPE DISCOVERED", `${item.emoji} ${item.name}`, `${reasonMsg} Open <b>Chalkboard [M]</b> to set its initial price and add it to your menu!`);
    }
    SoundEngine.playSFX("victory");
  }
  unlockSecretMedal("secret_brewer");
  saveActiveRun();
  return true;
}

function checkLegendaryCampusBonus(qDef) {
  if (!S || !qDef || !qDef.campusReq) return false;
  const req = qDef.campusReq;
  if (req.kind === "taproom") return S.taproomLv >= req.min;
  if (req.kind === "stables") return !!S.stablesBuilt;
  if (req.kind === "blacksmith") return (S.blacksmithLv || 0) >= req.min;
  if (req.kind === "tapTier") return (S.tapTier || 1) >= req.min;
  if (req.kind === "stage") return !!S.stageBuilt;
  if (req.kind === "horseStars") return (S.horses || []).some(h => h.stars >= req.min);
  if (req.kind === "intel") return (S.intel || 0) >= req.min;
  return false;
}

function calcLegendaryStageOdds(hero, qDef, stageIdx, usePart4Boost = false) {
  const stg = qDef && qDef.stages ? qDef.stages[stageIdx] : null;
  if (!hero || !qDef || !stg) return { chance: 50, matches: 0, clashed: false, casRate: 25, campusMet: false };
  const diff = getDiff();
  let matches = 0;
  (qDef.traits || []).forEach(t => { if ((hero.traits || []).includes(t)) matches++; });
  const clashed = !!(qDef.hazard && hero.weakness === qDef.hazard) || (qDef.traits || []).includes(hero.weakness);
  const campusMet = stageIdx === 1 ? checkLegendaryCampusBonus(qDef) : false;
  const bsBonus = [0, 5, 10, 15][S ? S.blacksmithLv : 0] || 0;
  const boostBonus = (stageIdx === 3 && usePart4Boost) ? 15 : 0;
  const raw = stg.baseChance + (hero.lv * 2.5) + Math.min(20, matches * 10) - (clashed ? 25 : 0) + (campusMet ? 12 : 0) + bsBonus + boostBonus + diff.msnMod - (stageIdx * 3);
  const chance = Math.max(diff.realLifeRules ? 0 : 15, Math.min(diff.msnCap, Math.round(raw)));
  const riskBase = { low: 5, medium: 12, high: 22, extreme: 32 }[stg.risk] || 15;
  let casRate = Math.round((clashed ? riskBase * 1.9 : riskBase) * diff.casMult);
  if (stageIdx === 3 && usePart4Boost) casRate = Math.round(casRate * (diff.realLifeRules ? 0.75 : 0.5));
  if (hasRelic("umbral_signet") && (qDef.traits || []).includes("Stealth")) casRate = Math.round(casRate * 0.5);
  return { chance, matches, clashed, casRate: Math.min(diff.realLifeRules ? 100 : 95, casRate), campusMet };
}

function checkLegendaryQuestTrigger() {
  if (!S || !S.legendary || S.taproomLv < 3) return false;
  if (!S.endlessMode && (S.week < 5 || S.week > 10)) return false;
  if (S.legendary.active) return false;
  if (typeof LEGENDARY_QUESTS === "undefined") return false;

  // STRICT CAMPAIGN CAP: Max 1 Legendary Relic (and max 1 discovery attempt) per 12-week run!
  // Uncapped in Liberated Endless Mode (Wk 13+) so collectors can finish their Vault post-game.
  if (!S.endlessMode) {
    if ((S.legendary.completed || []).length >= 1 || S.legendary.questSpawnedThisRun) return false;
  }

  const allHeroes = [...(S.guild || []), ...(S.society ? S.society.active : [])];

  // Eligible Vespera hidden quest (Wk 9+, Lv.8+, Susp <= 2)
  const vespHero = ((S.week >= 9 || S.endlessMode) && !S.vesperaDead && S.suspicion <= 2 && !S.legendary.vesperaDone && !S.legendary.failed.includes("leg_vespera"))
    ? allHeroes.find(h => h.isVespera && h.lv >= 8 && h.injuredDays === 0)
    : null;

  // Eligible clean-trait veteran class heroes (Lv.6+, 2+ missions won, weakness does NOT clash with class traits or quest hazard!)
  const candidates = [];
  allHeroes.forEach(h => {
    if (!h || h.isVespera || h.lv < 6 || h.injuredDays > 0) return;
    if ((h.missionsCompleted || 0) < 2) return;
    const qDef = LEGENDARY_QUESTS.find(q => !q.secret && q.clsId === h.clsId);
    if (!qDef) return;
    if (S.legendary.completed.includes(qDef.artifactId) || S.legendary.failed.includes(qDef.id)) return;
    if (h.weakness === qDef.hazard || (qDef.traits || []).includes(h.weakness)) return;
    candidates.push({ hero: h, qDef });
  });

  if (!vespHero && !candidates.length) return false;

  // Per-week discovery roll across 6 eligible weeks (Wk 5–10): ~18–20% cumulative per run!
  const rollChance = S.endlessMode ? 0.35 : (S.hotLeadWonThisWeek ? 0.042 : 0.034);
  if (Math.random() > rollChance) return false;

  if (!S.endlessMode) S.legendary.questSpawnedThisRun = true;

  // If Vespera qualifies (Wk 9+, Lv.8+), 40% share of the rare discovery goes to her secret quest (100% if no class hero qualifies)
  if (vespHero && (!candidates.length || Math.random() < 0.40)) {
    const vDef = LEGENDARY_QUESTS.find(q => q.id === "leg_vespera");
    S.legendary.active = { questId: "leg_vespera", heroId: vespHero.id, stageIdx: 0, retryAvailable: false, spawnedWeek: S.week, inProgress: false };
    addLog(`🌹 SECRET LEGENDARY QUEST UNLOCKED: Vespera beckons you to the Sanctum — "${vDef ? vDef.title : "The First Cobalt Rose"}" (5 Parts)!`, "#e6a8ff");
    if (typeof showSystemToast === "function") {
      showSystemToast("SECRET QUEST UNLOCKED", "🌹 The First Cobalt Rose", "Vespera has trusted you with her true lineage! Open <b>Missions</b> to begin Part I of her 5-part Legendary Quest.");
    }
    SoundEngine.playSFX("society");
    saveActiveRun();
    if (typeof showTutorialPopup === "function") showTutorialPopup("legendary_quests");
    return true;
  }

  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  S.legendary.active = {
    questId: pick.qDef.id,
    heroId: pick.hero.id,
    stageIdx: 0,
    retryAvailable: false,
    spawnedWeek: S.week,
    inProgress: false
  };
  addLog(`✨ LEGENDARY QUEST DISCOVERED! ${pick.hero.name} (${pick.hero.clsId}) uncovered "${pick.qDef.title}" — Part I is now sealed on your Mission Board!`, "#ffe58f");
  if (typeof showSystemToast === "function") {
    showSystemToast("RARE LEGENDARY QUEST", `${pick.qDef.artifactIcon} ${pick.qDef.title}`, `${pick.hero.name}'s clean record and sharp traits unlocked a 5-part Legendary Quest! Open <b>Missions</b> to pursue the <b>${pick.qDef.artifactName}</b>.`);
  }
  SoundEngine.playSFX("victory");
  saveActiveRun();
  if (typeof showTutorialPopup === "function") showTutorialPopup("legendary_quests");
  return true;
}

function dispatchLegendaryStage(heroId, usePart4Boost = false) {
  if (!S || !S.legendary || !S.legendary.active) return;
  const act = S.legendary.active;
  if (act.inProgress) { addLog("This Legendary Quest stage is already underway!", "#f3c852"); return; }
  const qDef = (typeof LEGENDARY_QUESTS !== "undefined") ? LEGENDARY_QUESTS.find(q => q.id === act.questId) : null;
  if (!qDef) return;
  const stg = qDef.stages[act.stageIdx];
  if (!stg) return;

  let fromSociety = false;
  let hero = (S.guild || []).find(h => h.id === heroId);
  if (!hero) {
    hero = (S.society && S.society.active ? S.society.active : []).find(h => h.id === heroId);
    fromSociety = !!hero;
  }
  if (!hero || hero.missionId || hero.injuredDays > 0) { addLog("Selected operative is busy or recovering.", "#ff9494"); return; }
  if (qDef.id === "leg_vespera" && !hero.isVespera) { addLog("Only Vespera can lead The First Cobalt Rose.", "#ff9494"); return; }
  if (qDef.id !== "leg_vespera" && hero.clsId !== qDef.clsId) { addLog(`Only a ${qDef.clsId} can lead ${qDef.title}.`, "#ff9494"); return; }

  const doBoost = !!(act.stageIdx === 3 && usePart4Boost && qDef.part4Cost);
  if (doBoost) {
    if (S.intel < qDef.part4Cost.intel || S.gold < qDef.part4Cost.gold) {
      addLog(`Need ${qDef.part4Cost.intel} Intel & ${qDef.part4Cost.gold}g for the Part IV tactical edge.`, "#ff9494");
      return;
    }
    S.intel -= qDef.part4Cost.intel;
    S.gold -= qDef.part4Cost.gold;
  }

  const msnId = nextUid("leg");
  act.inProgress = true;
  act.heroId = hero.id;
  hero.missionId = msnId;
  S.activeMissions.push({
    id: msnId,
    kind: "legendary_stage",
    legendaryQuestId: qDef.id,
    stageIdx: act.stageIdx,
    part4Boost: doBoost,
    title: `${qDef.artifactIcon} ${qDef.title} — ${stg.title}`,
    region: "Hidden Sector",
    reqTraits: qDef.traits.slice(),
    hazard: qDef.hazard,
    days: stg.days,
    totalDays: stg.days,
    daysLeft: stg.days,
    heroId: hero.id,
    heroName: hero.name,
    heroCls: hero.clsId,
    heroAssetKey: hero.assetKey,
    fromSociety,
    prepDraught: getDraughtConfig().enabled && hasRelic("eternal_alembic")
  });
  SoundEngine.playSFX("wax_seal");
  addLog(`✨ Dispatched ${hero.name} on ${qDef.title} (${stg.title}, ${stg.days}d)${doBoost ? " [Tactical Edge Active!]" : ""}.`, "#ffe58f");
  saveActiveRun();
}

function triggerCanvasEasterEgg(kind) {
  if (!S || !S.secrets) return;
  if (kind === "egg_hearth") {
    if (S.secrets.hearthFound) {
      addFloatText(118, 302, "Just warm mortar & ashes.", "#d9be92");
      return;
    }
    S.secrets.hearthFound = true;
    S.gold += 35;
    SoundEngine.playSFX("coin");
    addFloatText(118, 296, "🪨 Hidden Pouch! +35g", "#ffe58f");
    addLog("🪨 You pried up a loose hearthstone by the fireplace and found the previous innkeeper's stashed leather pouch! (+35g)", "#ffe58f");
    unlockSecretMedal("hearthstone_stash");
    saveActiveRun();
  } else if (kind === "egg_sign") {
    S.secrets.signClicks = (S.secrets.signClicks || 0) + 1;
    SoundEngine.playSFX(S.secrets.signClicks >= 5 ? "victory" : "door_bell");
    if (S.secrets.signClicks >= 5 && !S.secrets.signLuckyDone) {
      S.secrets.signLuckyDone = true;
      S.intel += 1;
      addFloatText(458, 235, "🐓 COCK-A-DOODLE-DOO! +1 🕵️ Intel!", "#ffe58f");
      addLog("🐓 The Cobalt Chicken sign crowed aloud! A passing scout laughed and dropped a coded note on your porch. (+1 Whispered Intel)", "#ffe58f");
      unlockSecretMedal("lucky_rooster");
      saveActiveRun();
    } else {
      addFloatText(458, 238, S.secrets.signLuckyDone ? "🐓 *Cluck!*" : `Sign creaks... (${S.secrets.signClicks}/5)`, "#f3c852");
    }
  }
}

function adjustSuspicion(delta, reason = "") {
  if (!S || isFinaleMode() || S.endlessMode || S.phase === "gameover") return;
  // Calm Renown I intro: Regime Suspicion only begins accumulating once you reach Tavern Renown II+!
  if (delta > 0 && (S.taproomLv || 1) < 2) return;
  // Warden's Master Ring Legendary Passive: halves Regime Suspicion gains (50% chance to negate +1)!
  if (delta > 0 && hasRelic("wardens_ring")) {
    const halved = Math.floor(delta / 2) + ((delta % 2 === 1 && Math.random() < 0.5) ? 1 : 0);
    if (halved < delta) {
      addLog(`🗝️ Warden's Master Ring muted patrol scrutiny (${delta} → ${halved} Suspicion).`, "#ffe58f");
      delta = halved;
      if (delta === 0) return;
    }
  }
  const old = S.suspicion;
  S.suspicion = Math.max(0, Math.min(10, S.suspicion + delta));
  if (S.suspicion > (S.peakSuspicion || 0)) S.peakSuspicion = S.suspicion;
  if (S.suspicion !== old && reason) {
    addLog(`${reason} (${delta > 0 ? "+" : ""}${delta} Suspicion → ${S.suspicion}/10)`, delta > 0 ? "#ff8a8a" : "#72e698");
  }
  if (S.suspicion >= 10) {
    triggerCampaignEnd(false, "⚔️ GARRISON RAID (10/10 SUSPICION)", "Regime shock-troops stormed The Cobalt Chicken, seizing the taproom and arresting your resistance cell.");
  }
}
function hasRenovation(renId) {
  return !!(S && Array.isArray(S.renovations) && S.renovations.includes(renId));
}
function hasSanctumRenovation(renId) {
  return !!(S && Array.isArray(S.sanctumRenovations) && S.sanctumRenovations.includes(renId));
}
function hasCourtyardRenovation(renId) {
  return !!(S && Array.isArray(S.courtyardRenovations) && S.courtyardRenovations.includes(renId));
}
function getCourtyardTipBonus() {
  if (!S || !Array.isArray(S.courtyardRenovations) || typeof COURTYARD_RENOVATIONS === "undefined") return 0;
  let sum = 0;
  S.courtyardRenovations.forEach(id => {
    const r = COURTYARD_RENOVATIONS.find(x => x.id === id);
    if (r) sum += (r.tipPct || 0);
  });
  return Math.round(sum * 1000) / 1000;
}
function buyCourtyardRenovation(renId) {
  if (!S || S.phase !== "setup" || typeof COURTYARD_RENOVATIONS === "undefined") return false;
  const r = COURTYARD_RENOVATIONS.find(x => x.id === renId);
  if (!r) return false;
  if (!Array.isArray(S.courtyardRenovations)) S.courtyardRenovations = [];
  if (S.courtyardRenovations.includes(r.id)) return false;
  if (S.courtyardRenovations.length < (r.reqPieces || 0)) return false;
  const cost = getUpgradePrice(r.cost);
  if (S.gold < cost) return false;
  S.gold -= cost;
  S.courtyardRenovations.push(r.id);
  window._courtyardCompKey = "";
  SoundEngine.playSFX(S.courtyardRenovations.length === COURTYARD_RENOVATIONS.length ? "victory" : "coin");
  addLog(`🏡 Exterior Built: ${r.name} (${r.perkTag} · ${S.courtyardRenovations.length}/${COURTYARD_RENOVATIONS.length})!`, "#72e698");
  if (typeof preloadCampaignAssets === "function") preloadCampaignAssets(S);
  saveActiveRun();
  return true;
}
function getSanctumCoupBonus(st = S) {
  const s = st || S;
  if (!s || !Array.isArray(s.sanctumRenovations) || typeof SANCTUM_RENOVATIONS === "undefined") return 0;
  let sum = 0;
  s.sanctumRenovations.forEach(id => {
    const r = SANCTUM_RENOVATIONS.find(x => x.id === id);
    if (r && r.coupBonus) sum += r.coupBonus;
  });
  return sum;
}
function buySanctumRenovation(renId) {
  if (!S || S.phase !== "setup" || (S.taproomLv || 1) < 3 || typeof SANCTUM_RENOVATIONS === "undefined") return false;
  const r = SANCTUM_RENOVATIONS.find(x => x.id === renId);
  if (!r) return false;
  if (!Array.isArray(S.sanctumRenovations)) S.sanctumRenovations = [];
  if (S.sanctumRenovations.includes(r.id)) return false;
  if (S.sanctumRenovations.length < (r.reqPieces || 0)) return false;
  const cost = getUpgradePrice(r.cost);
  if (S.gold < cost) return false;
  S.gold -= cost;
  S.sanctumRenovations.push(r.id);
  window._sanctumCompKey = "";
  SoundEngine.playSFX(S.sanctumRenovations.length === SANCTUM_RENOVATIONS.length ? "victory" : "society");
  addLog(`🌹 Upgraded Upstairs Sanctum: ${r.name} (${r.perkTag} · ${S.sanctumRenovations.length}/${SANCTUM_RENOVATIONS.length})!`, "#e6a8ff");
  if (typeof preloadCampaignAssets === "function") preloadCampaignAssets(S);
  saveActiveRun();
  return true;
}
function getRenovationTipBonus() {
  if (!S) return 0;
  let sum = 0;
  if (Array.isArray(S.renovations) && typeof TAPROOM_RENOVATIONS !== "undefined") {
    S.renovations.forEach(id => {
      const r = TAPROOM_RENOVATIONS.find(x => x.id === id);
      if (r) sum += (r.tipPct || 0);
    });
  }
  sum += getCourtyardTipBonus();
  return Math.round(sum * 1000) / 1000;
}
function computeRenownLevelFromRenovations(rens) {
  const list = Array.isArray(rens) ? rens : [];
  const n = list.length;
  if (n >= 17) return 5;
  if (n >= 13) return 4;
  if (n >= 9 || (n >= 8 && list.includes("secret_panel"))) return 3;
  if (n >= 4) return 2;
  return 1;
}
function getNextRenownTierInfo() {
  if (!S) return null;
  const lv = S.taproomLv || 1;
  if (lv >= 5) return null;
  const next = TAPROOM_TIERS[lv + 1];
  const owned = (S.renovations || []).length;
  return {
    nextLv: lv + 1,
    title: next.title || `Renown Tier ${lv + 1}`,
    reqPieces: next.reqPieces || 0,
    remaining: Math.max(0, (next.reqPieces || 0) - owned)
  };
}
function buyRenovation(renId) {
  if (!S || S.phase !== "setup" || typeof TAPROOM_RENOVATIONS === "undefined") return false;
  const r = TAPROOM_RENOVATIONS.find(x => x.id === renId);
  if (!r) return false;
  if (!Array.isArray(S.renovations)) S.renovations = [];
  if (S.renovations.includes(r.id)) return false;
  if (S.renovations.length < (r.reqPieces || 0)) return false;
  const cost = getUpgradePrice(r.cost);
  if (S.gold < cost) return false;

  S.gold -= cost;
  S.renovations.push(r.id);
  window._taproomCompKey = "";
  const prevLv = S.taproomLv || 1;
  const newLv = Math.max(prevLv, computeRenownLevelFromRenovations(S.renovations));
  S.taproomLv = newLv;
  SoundEngine.playSFX(newLv > prevLv ? "victory" : "coin");
  if (r.id === "secret_panel" && prevLv >= 3) {
    S.intel = (S.intel || 0) + 2;
    addLog(`🌹 Built ${r.name} (+${Math.round(r.tipPct * 100)}% Tips & +2 Whispered Intel · ${S.renovations.length}/${TAPROOM_RENOVATIONS.length} Renovations)!`, "#e6a8ff");
  } else {
    addLog(`🔨 Built ${r.name} (+${Math.round(r.tipPct * 100)}% Tips · ${S.renovations.length}/${TAPROOM_RENOVATIONS.length} Renovations)!`, "#72e698");
  }

  if (newLv > prevLv) {
    const tDef = TAPROOM_TIERS[newLv];
    const newItems = MENU_ITEMS.filter(m => !m.secret && m.reqTapLv === newLv).map(m => m.name).join(" & ");
    addLog(`🏆 TAVERN RENOWN TIER ${newLv} (${tDef.title})! Guild expanded to ${tDef.guildCap} slots${newItems ? `, unlocked ${newItems}` : ""}!`, "#ffe58f");
    generateDailyBoard();
    generateWeeklyBoard();
    if (typeof preloadCampaignAssets === "function") preloadCampaignAssets(S);
    if (newLv === 2 && hasMutator("shadow_ops")) {
      adjustSuspicion(1, "Shadow Ops mutator heat at Renown II");
    }
    if (newLv === 2 && typeof showTutorialPopup === "function") {
      showTutorialPopup("suspicion_patrols");
    }
    if (newLv >= 3 && prevLv < 3 && typeof openStoryDispatch === "function") {
      saveActiveRun();
      openStoryDispatch("society_founded");
      return true;
    }
  } else if (r.id === "secret_panel" && S.taproomLv >= 3 && S.seenDispatches && !S.seenDispatches.society_founded && typeof openStoryDispatch === "function") {
    saveActiveRun();
    openStoryDispatch("society_founded");
    return true;
  }
  if (typeof preloadCampaignAssets === "function") preloadCampaignAssets(S);
  if (typeof checkAllAchievements === "function") checkAllAchievements();
  saveActiveRun();
  return true;
}

function getStagePatienceDrainMult() {
  if (!S) return 1.0;
  let mult = 1.0;
  if (hasRenovation("iron_lanterns")) mult *= 0.92;
  if (hasCourtyardRenovation("ext_window_boxes")) mult *= 0.90;
  if (S.stageBuilt) {
    const stageHero = S.guild.find(h => !h.missionId && h.injuredDays === 0 && h.station === "stage");
    if (stageHero) {
      const aligned = stageHero.traits.includes("Stealth") || stageHero.traits.includes("Charisma");
      let red = aligned ? 0.25 : 0.15;
      if (isWeekendBandActive() && S.bookedBand === "crows") red *= 2;
      mult *= (1 - red);
    }
    if (isWeekendBandActive() && S.bookedBand === "lateshift") mult *= 0.70;
  }
  if (hasMutator("high_stakes")) mult *= 1.15;
  return Math.max(0.35, mult);
}

function choosePatronOrder(patron) {
  const activeMenu = S.chalkboard.filter(Boolean).map(id => MENU_ITEMS.find(m => m.id === id)).filter(Boolean);
  if (!activeMenu.length) return { itemId: "swill", isSwill: true };

  if (patron.isSoldier) {
    const stocked = activeMenu.filter(m => canStockItem(m));
    const pool = stocked.length ? stocked : activeMenu;
    const drinks = pool.filter(m => m.cat === "drink");
    const pickPool = (drinks.length && Math.random() < 0.75) ? drinks : pool;
    return { itemId: pickPool[Math.floor(Math.random() * pickPool.length)].id, isSwill: !stocked.length };
  }

  const pDef = PATRON_TIERS[patron.tier] || PATRON_TIERS[1];
  const tasteMatches = activeMenu.filter(m => m.reqTapLv >= pDef.minItemLv && m.reqTapLv <= pDef.maxItemLv);
  if (!tasteMatches.length) {
    return { itemId: null, walkoutMsg: patron.tier === 1 ? "Too rich! 💸" : "Nothing fitting! 🍷" };
  }

  let stockedMatches = tasteMatches.filter(m => canStockItem(m));
  if (!stockedMatches.length) {
    const anyStocked = activeMenu.filter(m => canStockItem(m) && !(patron.tier === 5 && m.reqTapLv <= 2));
    if (anyStocked.length) stockedMatches = anyStocked;
  }
  if (!stockedMatches.length) return { itemId: "swill", isSwill: true };

  const weighted = [];
  stockedMatches.forEach(m => {
    let w = 10;
    if (pDef.foodBias && m.cat === "food") w += 12;
    if (isWeekendBandActive()) {
      if (S.bookedBand === "heavyhearts" && (m.id === "cobalt_ale" || m.id === "woods_ale")) w += 14;
      if (S.bookedBand === "coldfront" && m.cat === "food") w += 14;
      if (S.bookedBand === "glassharbor" && m.reqTapLv >= 4) w += 14;
    }
    for (let i = 0; i < w; i++) weighted.push(m);
  });
  const chosen = weighted[Math.floor(Math.random() * weighted.length)] || stockedMatches[0];
  return { itemId: chosen.id, isSwill: false };
}

function getSeatFootPoint(seat) {
  if (!seat) return null;
  if (seat.type === "standing") {
    return { x: seat.seatX, y: seat.seatY };
  }
  // Barstools S1-S4: stop cleanly below the wooden stool legs (never walk through stools or up into the bar!)
  if (seat.type === "stool") {
    if (seat.id === "S6" || seat.id === "S17") {
      return { x: seat.seatX + 24, y: seat.seatY + 34 };
    }
    return { x: seat.seatX, y: seat.seatY + 38 };
  }
  // Table Chairs: stop right at the outer foot/edge of the chair (16px out toward the approach aisle) and snap cleanly onto the cushion!
  const dx = (seat.approachX ?? seat.seatX) - seat.seatX;
  const dy = (seat.approachY ?? (seat.seatY + 18)) - seat.seatY;
  const d = Math.hypot(dx, dy);
  if (d < 4) return { x: seat.seatX, y: seat.seatY + 16 };
  const pull = Math.min(18, d);
  return {
    x: Math.round(seat.seatX + (dx / d) * pull),
    y: Math.round(seat.seatY + (dy / d) * pull)
  };
}

function spawnPatron(forceType = null) {
  if (!S) return false;
  const activeSeats = getActiveSeats();
  let openSeats = activeSeats.filter(st => !S.patrons.some(p => p.seatId === st.id && p.state !== "leaving"));
  // Zero-bottleneck smart turnover: if every seat is taken when a new patron arrives, send the oldest served drinker out so throughput NEVER stalls!
  if (!openSeats.length) {
    const drinkers = S.patrons
      .filter(p => p.state === "drinking")
      .sort((a, b) => (a.servedAt ?? 0) - (b.servedAt ?? 0));
    if (drinkers.length) {
      sendPatronOut(drinkers[0], "🍻");
      openSeats = activeSeats.filter(st => !S.patrons.some(p => p.seatId === st.id && p.state !== "leaving"));
    }
  }
  if (!openSeats.length) return false;
  const seat = openSeats[Math.floor(Math.random() * openSeats.length)];
  // If this entering patron takes the very last open seat, give them a 2.0s lead before the oldest served guest gets up to leave (packs the bar!)
  if (openSeats.length === 1) {
    const drinkers = S.patrons
      .filter(p => p.state === "drinking")
      .sort((a, b) => (a.servedAt ?? 0) - (b.servedAt ?? 0));
    const alreadyReleasing = drinkers.some(p => typeof p.releaseTimer === "number");
    if (drinkers.length && !alreadyReleasing) {
      drinkers[0].releaseTimer = 2.0;
    }
  }

  const sMod = getCurrentSeasonMod();
  const shMod = getActiveShiftMod();
  const effSusp = S.endlessMode ? 0 : getEffectiveSuspicion();
  let soldierChance = 0;
  // Regime Soldiers & Officers only start patrolling inside the bar once you reach Tavern Renown III+!
  if (!S.endlessMode && (S.taproomLv || 1) >= 3) {
    if (effSusp >= 7) soldierChance = 0.75;
    else if (effSusp >= 4) soldierChance = 0.45;
    else if (effSusp >= 2) soldierChance = 0.20;
    soldierChance = Math.min(0.88, soldierChance * (sMod.soldierMult || 1.0) * (shMod ? (shMod.soldierMult || 1.0) : 1.0));
  }

  const isSoldier = forceType === "soldier" ? true : (forceType === "civilian" ? false : (Math.random() < soldierChance));
  const gender = Math.random() < 0.5 ? "Male" : "Female";

  let tier = 1, assetKey = "Patron_1_Male", basePatience = 24, baseSpeed = 1.0, roleLabel = "Woodsman", vipDef = null, hoodedDef = null;
  if (isSoldier) {
    const isOfficer = S.taproomLv >= 3 && Math.random() < 0.32;
    assetKey = `${isOfficer ? "Regime_Officer" : "Regime_Soldier"}_${gender}`;
    roleLabel = isOfficer ? "Regime Officer" : "Regime Soldier";
    basePatience = 15;
    S.seenRegimePatrol = true;
    SoundEngine.playSFX("soldier_alert");
    if (typeof triggerHaptic === "function") triggerHaptic([18, 40, 24]);
    if (typeof showTutorialPopup === "function") showTutorialPopup("suspicion_patrols");
  } else {
    // Rare unmarked "Hooded Stranger" Secret VIP (~8% chance Wk 3+, max 2 per run, NO VIP crown tag!)
    const hasHoodedNow = S.patrons.some(p => p.hoodedStrangerId && p.state !== "leaving");
    const unseenHooded = (!hasHoodedNow && S.week >= 3 && S.secrets && (S.secrets.strangersMet || []).length < 2 && typeof HOODED_STRANGERS !== "undefined")
      ? HOODED_STRANGERS.filter(h => !(S.secrets.strangersMet || []).includes(h.id))
      : [];
    const hasVipNow = S.patrons.some(p => p.vipId && p.state !== "leaving");
    const eligVips = (!hasVipNow && typeof VIP_REGULARS !== "undefined")
      ? VIP_REGULARS.filter(v => v.reqTapLv <= S.taproomLv)
      : [];
    const vipRoll = Math.min(0.58, 0.16 * (sMod.vipChanceMult || 1.0) * (shMod ? (shMod.vipMult || 1.0) : 1.0) * (hasMutator("vip_rush") ? 2.0 : 1.0) * (hasCourtyardRenovation("ext_flower_planter") ? 1.15 : 1.0));
    if (unseenHooded.length && Math.random() < 0.08) {
      hoodedDef = unseenHooded[Math.floor(Math.random() * unseenHooded.length)];
      tier = Math.min(S.taproomLv, 4);
      assetKey = "Patron_Hooded_Stranger";
      roleLabel = hoodedDef.name;
      basePatience = 24;
      baseSpeed = 0.96;
      if (S.room === "taproom") SoundEngine.playSFX("door_bell");
    } else if (eligVips.length && Math.random() < vipRoll) {
      vipDef = eligVips[Math.floor(Math.random() * eligVips.length)];
      tier = vipDef.tier;
      assetKey = vipDef.assetKey;
      roleLabel = `★ ${vipDef.name}`;
      basePatience = (PATRON_TIERS[tier] ? PATRON_TIERS[tier].patience : 24) + 5;
      baseSpeed = 1.06;
      if (S.room === "taproom") SoundEngine.playSFX("door_bell");
      if (typeof showTutorialPopup === "function") showTutorialPopup("vips_brawls");
    } else {
      const weights = [];
      for (let t = 1; t <= S.taproomLv; t++) {
        let w = 10;
        if (t === 4 && (S.blacksmithLv >= 1 || S.stablesBuilt)) w += 6;
        if (t === 5 && (S.stageBuilt || S.horses.some(h => h.stars >= 3.0))) w += 8;
        if (isWeekendBandActive() && (S.bookedBand === "glassharbor" || S.bookedBand === "silverline") && t >= 4) w += 8;
        for (let i = 0; i < w; i++) weights.push(t);
      }
      tier = weights[Math.floor(Math.random() * weights.length)] || 1;
      assetKey = `Patron_${tier}_${gender}`;
      roleLabel = PATRON_TIERS[tier].name;
      basePatience = PATRON_TIERS[tier].patience;
      baseSpeed = PATRON_TIERS[tier].speed;
      if (S.room === "taproom") SoundEngine.playSFX(Math.random() < 0.35 ? "door_creak" : "door_bell");
    }
  }

  const maxPatience = +(basePatience * getDiff().patienceMult * (shMod ? (shMod.patienceMult || 1.0) : 1.0) * (hasCourtyardRenovation("ext_street_lamps") ? 1.15 : 1.0)).toFixed(1);
  const walkSpeed = 148 * baseSpeed * (isWeekendBandActive() && S.bookedBand === "highwater" ? 1.40 : 1.0);
  const footPt = getSeatFootPoint(seat) || { x: seat.seatX, y: seat.seatY };
  const path = findWaypointPath(MAP_COORDS.door.x, MAP_COORDS.door.y, seat.approachX, seat.approachY);
  if (Math.hypot(footPt.x - seat.approachX, footPt.y - seat.approachY) > 4) {
    path.push(footPt);
  }

  S.patrons.push({
    id: nextUid("pat"),
    isSoldier, tier, gender, roleLabel, assetKey,
    vipId: vipDef ? vipDef.id : null,
    vipFav: vipDef ? vipDef.favItem : null,
    vipGreet: vipDef ? vipDef.greet : (hoodedDef ? hoodedDef.hintQuote : null),
    hoodedStrangerId: hoodedDef ? hoodedDef.id : null,
    seatId: seat.id, seatClock: seat.clock || 6,
    x: MAP_COORDS.door.x, y: MAP_COORDS.door.y,
    clock: 12, speed: walkSpeed, path,
    state: "entering",
    patience: maxPatience, maxPatience,
    orderId: null, isSwill: false,
    drinkTimer: 0, bubbleText: "", bubbleTimer: 0
  });
  return true;
}

function resolveTavernIncident() {
  if (!S || !S.tavernIncident) return false;
  const inc = S.tavernIncident;
  S.tavernIncident = null;
  S.gold += 12;
  const canCool = !getDiff().realLifeRules && S.suspicion > 0 && S.brawlSuspWeek !== S.week;
  if (canCool) {
    S.brawlSuspWeek = S.week;
    adjustSuspicion(-1, `${inc.title} swiftly quelled`);
  }
  if (S.dailyStats) S.dailyStats.incidentsStopped = (S.dailyStats.incidentsStopped || 0) + 1;
  SoundEngine.playSFX("brawl_stop");
  if (typeof triggerHaptic === "function") triggerHaptic([16, 20, 24]);
  spawnServeParticles(inc.x, inc.y - 16, "perfect");
  addFloatText(inc.x, inc.y - 42, canCool ? "🥊 Peace Kept! +12g · -1 Susp!" : "🥊 Peace Kept! +12g!", "#72e698");
  addLog(`Your staff swiftly broke up a ${inc.title}! (+12g${canCool ? ", -1 Suspicion" : ""})`, "#72e698");
  if (typeof unlockAchievement === "function") unlockAchievement("bouncer");
  if (typeof recordMetaStat === "function") recordMetaStat("totalBrawlsStopped", 1);
  saveActiveRun();
  return true;
}

function checkAllAchievements() {
  if (!S || typeof unlockAchievement !== "function") return;
  if (S.pourStreak >= 5) unlockAchievement("streak_5");
  if (S.pourStreak >= 10) unlockAchievement("streak_10");
  if (S.stats && S.stats.totalGoldEarned >= 1000) unlockAchievement("gold_1000");
  if (S.guild && S.guild.length >= 5) unlockAchievement("full_guild");
  if (isWeekendBandActive()) unlockAchievement("band_night");
  if (S.horses && S.horses.some(h => (h.gen || 1) >= 2 || (Array.isArray(h.gen1) && h.gen1.length > 0))) unlockAchievement("horse_gen2");
  if (S.taproomLv >= 3) unlockAchievement("sanctum_open");
  if (S.taproomLv >= 5) unlockAchievement("royal_tavern");
  if (S.week >= 6 && (S.peakSuspicion || 0) <= 3) unlockAchievement("ghost_cover");
  if (S.lastCallServed >= 3) unlockAchievement("last_call");
  if (S.vipLoyalty && Object.values(S.vipLoyalty).some(v => v >= 3)) unlockAchievement("vip_friend");
}

function startServiceShift() {
  if (!S) return;
  if (isFinaleMode()) {
    S.phase = "ops";
    S.shiftElapsed = 0;
    if (S.barStaffHired) resetBarStaffPositions();
  manualPaused = false;
    addLog(`Week ${S.week} ${DAYS_OF_WEEK[S.dayIdx]} Operations launched! Executing Coup missions...`, "#b98df0");
    SoundEngine.playSFX("society");
    saveActiveRun();
    return;
  }

  if (!S.chalkboard.some(Boolean)) S.chalkboard[0] = "cobalt_ale";
  // Guard: require at least 1 priced Chalkboard item before opening doors so Day 1 doesn't accidentally serve all Swill!
  if (!S.chalkboard.some(id => id && isItemPriced(id))) {
    addLog("Set an initial price on your Chalkboard before opening the tavern doors!", "#ffe58f");
    if (typeof showSystemToast === "function") {
      showSystemToast("PRICE YOUR MENU FIRST", "🍺 Set an Initial Price", "New drinks &amp; foods arrive unpriced (<b>??g</b>). Set a starting price on your Chalkboard so patrons don't get served 1g Swill!");
    }
    if (typeof openModal === "function") openModal("modal-menu");
    return;
  }
  S.phase = "service";
  S.shiftElapsed = 0;
  S.spawnTimer = 0.7;
  S.patrons = [];
  S.dailyStats = { served: 0, salesGold: 0, tipGold: 0, intelEarned: 0, walkouts: 0, itemCounts: {}, bestStreakToday: 0, vipsServed: 0, incidentsStopped: 0 };
  S.pourStreak = 0;
  S.lastCallRung = false;
  S.lastCallServed = 0;
  S.tavernIncident = null;
  S.incidentDoneToday = false;
  S.stipendClaimedToday = false;
  if (typeof preloadCampaignAssets === "function") preloadCampaignAssets(S);
  if (S.barStaffHired) resetBarStaffPositions();
  manualPaused = false;
  holdState.active = false;
  holdState.latched = false;
  holdState.priorityPatronId = null;
  holdState.startedFromCanvas = false;
  addLog(`Doors opened at 12:00 PM! Chalkboard slots locked — adjust prices live anytime [M].`, "#f3c852");
  const bandObj = (isWeekendBandActive() && S.bookedBand && typeof BANDS !== "undefined") ? BANDS.find(b => b.id === S.bookedBand) : null;
  window._shiftBannerText = `☀️ Week ${S.week} · ${DAYS_OF_WEEK[S.dayIdx]}${bandObj ? ` — 🎸 ${bandObj.name} Live!` : " — Doors Open!"}`;
  window._shiftBannerTimer = 2.6;
  checkAllAchievements();
  saveActiveRun();
}

function getNextWaitingPatron() {
  if (!S) return null;
  const waiting = S.patrons.filter(p => p.state === "waiting");
  if (!waiting.length) return null;
  if (holdState.priorityPatronId) {
    const prio = waiting.find(p => p.id === holdState.priorityPatronId);
    if (prio) return prio;
    // Clear priority only if that patron is no longer entering or waiting
    if (!S.patrons.some(p => p.id === holdState.priorityPatronId && p.state === "entering")) {
      holdState.priorityPatronId = null;
    }
  }
  waiting.sort((a, b) => {
    const ra = (a.patience / a.maxPatience) - (a.isSoldier && a.patience < 6 ? 0.25 : 0);
    const rb = (b.patience / b.maxPatience) - (b.isSoldier && b.patience < 6 ? 0.25 : 0);
    return ra - rb;
  });
  return waiting[0];
}

function getPourZones() {
  const diff = getDiff();
  const narrow = diff.pourNarrow || 1.0;
  // On Real Life, Brass Tap slightly widens pour zones instead of granting an auto-Good sloppy safety floor!
  const rlBrassGood = (diff.realLifeRules && S && S.tapTier >= 2) ? 4 : 0;
  const rlBrassPerf = (diff.realLifeRules && S && S.tapTier >= 2) ? 2 : 0;
  const goodW = Math.round(28 * narrow) + rlBrassGood;
  const perfW = Math.round(11 * narrow) + rlBrassPerf;
  const center = 76;
  return {
    goodStart: center - Math.floor(goodW / 2),
    goodEnd: center + Math.ceil(goodW / 2),
    perfStart: center - Math.floor(perfW / 2),
    perfEnd: center + Math.ceil(perfW / 2)
  };
}

function beginHoldServe(targetPatronId = null, fromCanvas = false) {
  if (!S || S.phase !== "service" || isSimulationPaused()) return;
  // Prevent click-spamming while an Alchemist Tap infusion is already charging!
  if (holdState.active && holdState.alchAuto) return;
  const target = targetPatronId
    ? S.patrons.find(p => p.id === targetPatronId && p.state === "waiting")
    : getNextWaitingPatron();

  if (!target) {
    if (S.patrons.some(p => p.state === "entering")) {
      holdState.latched = true;
      holdState.active = false;
      holdState.alchAuto = false;
      holdState.startedFromCanvas = false;
      const st = document.getElementById("serve-status-text");
      if (st) st.innerHTML = `<b style="color:var(--gold);">Tap Ready:</b> Holding latch — will begin pouring the instant your guest sits!`;
    }
    return;
  }

  holdState.latched = false;
  holdState.active = true;
  holdState.alchAuto = (S.tapTier === 3 && !getDiff().realLifeRules);
  holdState.targetPatronId = target.id;
  holdState.startedFromCanvas = !!fromCanvas;
  holdState.pct = 0;
  holdState.dir = 1;
  holdState.tickAccum = 0;
  if (typeof triggerHaptic === "function") triggerHaptic(12);
  barkeepAnim.pose = "pouring";
  // Glide Barkeep behind the bar counter toward the draft tap or the served barstool patron!
  barkeepAnim.targetX = Math.max(452, Math.min(624, target.y < 292 ? target.x : (MAP_COORDS.barTap ? MAP_COORDS.barTap.x : 565)));
  barkeepAnim.clock = getClockAngle(barkeepAnim.x, barkeepAnim.y, target.x, target.y);
}

function releaseHoldServe(fromAlchComplete = false) {
  holdState.latched = false;
  if (!holdState.active) return;
  // Alchemist Tap auto-infuses to 76% Gold Perfect over ~0.84s; early key-up does not spam-fire or cancel it!
  if (holdState.alchAuto && !fromAlchComplete) return;
  const pct = holdState.pct;
  const fromCanvas = holdState.startedFromCanvas;
  const wasAlch = holdState.alchAuto;
  holdState.active = false;
  holdState.alchAuto = false;
  holdState.startedFromCanvas = false;
  barkeepAnim.pose = "idle";
  barkeepAnim.targetX = MAP_COORDS.barkeepHome.x || 536;
  barkeepAnim.clock = MAP_COORDS.barkeepHome.clock || 6;

  if (!S || S.phase !== "service") return;
  const targetId = holdState.targetPatronId;
  const patron = S.patrons.find(p => p.id === targetId && p.state === "waiting") || getNextWaitingPatron();
  holdState.targetPatronId = null;
  if (!patron) return;

  // Quick-click (<16% fill) directly on a patron locks them as Priority Serve First without spilling a Sloppy drink!
  if (fromCanvas && pct < 16 && !wasAlch) {
    holdState.priorityPatronId = patron.id;
    SoundEngine.playSFX("ui_click");
    addFloatText(patron.x, patron.y - 84, "🎯 Serve First!", "#7be0ff");
    if (typeof renderHUD === "function") renderHUD(true);
    return;
  }

  if (holdState.priorityPatronId === patron.id) holdState.priorityPatronId = null;

  const zones = getPourZones();
  let quality = "sloppy";
  if (wasAlch) quality = "perfect";
  else if (pct >= zones.perfStart && pct <= zones.perfEnd) quality = "perfect";
  else if (pct >= zones.goodStart && pct <= zones.goodEnd) quality = "good";
  else if (S.tapTier >= 2 && !getDiff().realLifeRules) quality = "good";

  completeServePatron(patron, quality);
}

function sendPatronOut(patron, bubble = "") {
  patron.state = "leaving";
  patron.bubbleText = bubble;
  patron.bubbleTimer = bubble ? 2.0 : 0;
  if (holdState.targetPatronId === patron.id) {
    holdState.active = false;
    holdState.alchAuto = false;
    holdState.targetPatronId = null;
    barkeepAnim.pose = "idle";
  }
  // Immediately step cleanly off the stool/chair onto its foot point BEFORE routing to the door!
  const seat = (MAP_COORDS.seats || []).find(s => s.id === patron.seatId);
  const exitPath = [];
  let fromX = patron.x, fromY = patron.y;
  if (seat && Math.hypot(patron.x - seat.seatX, patron.y - seat.seatY) < 28) {
    const footPt = getSeatFootPoint(seat) || { x: seat.approachX, y: seat.approachY };
    patron.x = footPt.x;
    patron.y = footPt.y;
    fromX = footPt.x;
    fromY = footPt.y;
    if (Math.hypot(seat.approachX - footPt.x, seat.approachY - footPt.y) > 4) {
      exitPath.push({ x: seat.approachX, y: seat.approachY });
      fromX = seat.approachX;
      fromY = seat.approachY;
    }
  }
  patron.path = exitPath.concat(findWaypointPath(fromX, fromY, MAP_COORDS.door.x, MAP_COORDS.door.y));
}

function completeServePatron(patron, quality, sourcePos = null) {
  const diff = getDiff();
  if (patron.isSwill || patron.orderId === "swill") {
    S.gold += 1;
    S.pourStreak = 0;
    S.dailyStats.served += 1;
    S.dailyStats.salesGold += 1;
    if (S.stats) { S.stats.totalServed += 1; S.stats.totalGoldEarned += 1; }
    patron.state = "drinking";
    patron.drinkTimer = 2.6;
    patron.bubbleText = "Swill... +1g";
    patron.bubbleTimer = 2.0;
    addFloatText(patron.x, patron.y - 44, "+1g (Swill)", "#b89f86");
    SoundEngine.playSFX("serve_miss");
    return;
  }

  const item = MENU_ITEMS.find(m => m.id === patron.orderId) || MENU_ITEMS[0];
  if (!consumeItemServing(item.id)) {
    patron.isSwill = true;
    completeServePatron(patron, quality);
    return;
  }

  const price = S.prices[item.id] || item.sweet;
  const reaction = evaluatePriceReaction(item, price);
  const reactEmoji = { cheap: "🤩", fair: "😊", pricey: "😒", outrageous: "😡" }[reaction] || "😊";

  const kr = S.knownReactions[item.id] || { minFair: null, maxFair: null, lastReaction: null, history: {} };
  kr.lastReaction = `${price}g → ${reactEmoji} ${reaction.toUpperCase()}`;
  if (!kr.history) kr.history = {};
  kr.history[price] = reactEmoji;
  if (reaction === "fair") {
    kr.minFair = kr.minFair === null ? price : Math.min(kr.minFair, price);
    kr.maxFair = kr.maxFair === null ? price : Math.max(kr.maxFair, price);
  }
  S.knownReactions[item.id] = kr;

  if (reaction === "outrageous") {
    S.dailyStats.walkouts += 1;
    S.pourStreak = 0;
    if (typeof triggerHaptic === "function") triggerHaptic([35, 30, 35]);
    SoundEngine.playSFX("outrageous");
    addFloatText(patron.x, patron.y - 46, "😡 Outrageous!", "#ff6b6b");
    if (typeof showOverpriceAlert === "function") showOverpriceAlert(item.name, price);
    if (patron.isSoldier) {
      const activeIds = S.chalkboard.filter(Boolean);
      const allOutrageous = activeIds.length > 0 && activeIds.every(id => {
        const it = MENU_ITEMS.find(m => m.id === id);
        return it && evaluatePriceReaction(it, S.prices[id] || it.sweet) === "outrageous";
      });
      if (diff.realLifeRules || allOutrageous) {
        adjustSuspicion(1, "Regime Soldier enraged by Outrageous gouging");
      }
    }
    sendPatronOut(patron, "😡");
    return;
  }

  // Update Pour Combo Streak (Good / Perfect pours build Tavern Momentum!)
  if (quality === "perfect" || quality === "good") {
    S.pourStreak = (S.pourStreak || 0) + 1;
    if (S.dailyStats && S.pourStreak > (S.dailyStats.bestStreakToday || 0)) S.dailyStats.bestStreakToday = S.pourStreak;
    if (S.stats && S.pourStreak > (S.stats.bestStreak || 0)) S.stats.bestStreak = S.pourStreak;
  } else {
    S.pourStreak = 0;
  }
  const streakBonus = S.pourStreak >= 8 ? 0.20 : (S.pourStreak >= 5 ? 0.12 : (S.pourStreak >= 3 ? 0.06 : 0));
  const lastCallBonus = S.lastCallRung ? 0.15 : 0;
  const vipBonus = (patron.vipId && (reaction === "fair" || reaction === "cheap")) ? 0.25 : 0;

  const baseEarned = Math.max(1, Math.round(price * diff.payoutMult));
  let tipGold = 0;

  if (!patron.isSoldier) {
    const pDef = PATRON_TIERS[patron.tier] || PATRON_TIERS[1];
    const snobZero = pDef.snobLv1 && item.reqTapLv === 1;
    if (!snobZero) {
      let tipChance = 0.40 + pDef.tipBonus;
      let stageTipAdd = 0;

      if (S.stageBuilt) {
        const stChanceByLv = [0, 0.06, 0.09, 0.12, 0.15, 0.18][S.taproomLv] || 0.06;
        const stAddByLv    = [0, 0.04, 0.06, 0.08, 0.10, 0.12][S.taproomLv] || 0.04;
        tipChance += stChanceByLv;
        stageTipAdd += stAddByLv;
        if (isWeekendBandActive()) {
          const bandBoost = [0, 0.06, 0.08, 0.10, 0.12, 0.14][S.taproomLv] || 0.06;
          tipChance += bandBoost;
          stageTipAdd += bandBoost * 0.5;
          if (S.bookedBand === "caitlin") tipChance = Math.max(tipChance, 0.90);
        }
      }
      if (reaction === "cheap") tipChance += 0.12;
      if (reaction === "pricey") tipChance *= 0.45;

      if (Math.random() < Math.min(0.92, tipChance)) {
        // Clean ADDITIVE tip stack (never compounding 6x multipliers!)
        const sweetBonus = reaction === "fair" ? 0.15 : 0.0;
        const pourBonus = quality === "perfect" ? 0.25 : (quality === "good" ? 0.10 : 0.0);
        let bandItemAdd = 0;
        if (isWeekendBandActive()) {
          if (S.bookedBand === "heavyhearts" && (item.id === "cobalt_ale" || item.id === "woods_ale")) bandItemAdd += 0.12;
          if (S.bookedBand === "coldfront" && item.cat === "food") bandItemAdd += 0.12;
          if (S.bookedBand === "glassharbor" && item.reqTapLv >= 4) bandItemAdd += 0.14;
          if (S.bookedBand === "silverline") bandItemAdd += 0.15;
        }
        const renTipAdd = (typeof getRenovationTipBonus === "function") ? getRenovationTipBonus() : 0;
        const sModC = getCurrentSeasonMod();
        const shModC = getActiveShiftMod();
        const seasonTipAdd = ((sModC.allTipMult || 1.0) - 1.0) + ((item.cat === "food" ? (sModC.foodTipMult || 1.0) : (sModC.drinkTipMult || 1.0)) - 1.0);
        const stormRoofBonus = (shModC && shModC.id === "storm_night" && hasCourtyardRenovation("ext_copper_roof")) ? 0.10 : 0;
        const shiftTipAdd = (shModC ? (shModC.tipBonus || 0) : 0) + (hasMutator("high_stakes") ? 0.20 : 0) + stormRoofBonus;
        const tipCap = (patron.vipId || hasMutator("high_stakes")) ? 1.15 : 1.00;
        const totalTipPct = Math.max(0, Math.min(tipCap, sweetBonus + pourBonus + streakBonus + lastCallBonus + vipBonus + stageTipAdd + bandItemAdd + renTipAdd + seasonTipAdd + (S.eventTipBonus || 0) + shiftTipAdd));
        const rawTip = price * totalTipPct * diff.payoutMult;
        if (rawTip >= 0.5) tipGold = Math.max(1, Math.round(rawTip));
      }
    }

    if (quality === "good" || quality === "perfect") {
      const shModI = getActiveShiftMod();
      const originIntelAdd = (S && S.originId === "alchemist") ? 0.10 : 0;
      let intelChance = ((quality === "perfect" ? 0.45 : 0.22) + pDef.intelBonus + originIntelAdd) * (shModI ? (shModI.intelMult || 1.0) : 1.0);
      if (isWeekendBandActive() && (S.bookedBand === "velvet" || S.bookedBand === "cobalt_choir")) intelChance += (S.bookedBand === "cobalt_choir" ? 0.15 : 0.20);
      if (Math.random() < intelChance) {
        S.intel += 1;
        S.dailyStats.intelEarned += 1;
        addFloatText(patron.x + 14, patron.y - 62, "+1 🕵️ Intel", "#52c0ec");
        if (typeof INTEL_RUMORS !== "undefined" && INTEL_RUMORS.length) {
          const rumor = INTEL_RUMORS[Math.floor(Math.random() * INTEL_RUMORS.length)];
          addFloatText(patron.x, patron.y - 78, rumor, "#d9c2ff");
        }
      }
    }
  }

  const totalGold = baseEarned + tipGold;
  S.gold += totalGold;
  S.dailyStats.served += 1;
  S.dailyStats.salesGold += baseEarned;
  S.dailyStats.tipGold += tipGold;
  if (!S.dailyStats.itemCounts) S.dailyStats.itemCounts = {};
  if (item) S.dailyStats.itemCounts[item.id] = (S.dailyStats.itemCounts[item.id] || 0) + 1;
  if (S.lastCallRung) S.lastCallServed = (S.lastCallServed || 0) + 1;

  // SECRET 1: Off-Book Recipe #1 — Serve 10 Perfect Brambleberry Ciders during Winter -> Hearthfire Mulled Reserve!
  if (quality === "perfect" && item && item.id === "cider" && typeof getGameSeasonId === "function" && getGameSeasonId(S.week) === "winter") {
    S.secrets.winterCiderPerfects = (S.secrets.winterCiderPerfects || 0) + 1;
    if (S.secrets.winterCiderPerfects >= 10) {
      unlockSecretRecipe("hearthfire_reserve", "Ten Perfect winter Brambleberry Ciders inspired an off-book spiced vintage!");
    }
  }
  // SECRET 2: Off-Book Recipe #2 Effect — Perfect Cobalt Nightcap to a Regime Soldier cools -1 Suspicion!
  if (quality === "perfect" && item && item.id === "cobalt_nightcap" && patron.isSoldier && S.suspicion > 0) {
    adjustSuspicion(-1, "💙 Cobalt Nightcap soothed a suspicious Regime patrol");
    addFloatText(patron.x, patron.y - 72, "💙 -1 Suspicion!", "#6bd4ff");
  }
  // SECRET 3: Unmarked Hooded Stranger Perfect-Pour Reveal!
  if (patron.hoodedStrangerId && quality === "perfect" && typeof HOODED_STRANGERS !== "undefined") {
    const hs = HOODED_STRANGERS.find(x => x.id === patron.hoodedStrangerId);
    if (hs && S.secrets && !S.secrets.strangersMet.includes(hs.id)) {
      S.secrets.strangersMet.push(hs.id);
      hs.apply(S);
      patron.roleLabel = `★ ${hs.revealName}`;
      addFloatText(patron.x, patron.y - 74, `🧥 ${hs.revealName}!`, "#ffe58f");
      addLog(`🧥 SECRET ALLY REVEALED: ${hs.revealMsg}`, "#ffe58f");
      if (typeof showSystemToast === "function") showSystemToast("SECRET ALLY REVEALED", `🧥 ${hs.revealName}`, hs.revealMsg);
      unlockSecretMedal("hooded_ally");
      SoundEngine.playSFX("victory");
      saveActiveRun();
    }
  }

  // VIP Regular Loyalty Progression & Special Gifts at Loyalty 3 and 5!
  if (patron.vipId && (reaction === "fair" || reaction === "cheap")) {
    if (!S.vipLoyalty) S.vipLoyalty = {};
    const newLoy = (S.vipLoyalty[patron.vipId] || 0) + 1;
    S.vipLoyalty[patron.vipId] = newLoy;
    S.dailyStats.vipsServed = (S.dailyStats.vipsServed || 0) + 1;
    const vDef = (typeof VIP_REGULARS !== "undefined") ? VIP_REGULARS.find(v => v.id === patron.vipId) : null;
    if (vDef) {
      addFloatText(patron.x, patron.y - 64, `★ ${vDef.name} Loyalty ${newLoy}!`, "#ffe58f");
      const gift = newLoy === 3 ? vDef.giftLv3 : (newLoy === 5 ? vDef.giftLv5 : null);
      if (gift) {
        if (gift.kind === "pantry") S.pantry[gift.ing] = (S.pantry[gift.ing] || 0) + gift.qty;
        else if (gift.kind === "gold") S.gold += gift.amt;
        else if (gift.kind === "intel") S.intel += gift.amt;
        else if (gift.kind === "susp" && S.suspicion > 0) adjustSuspicion(gift.amt, `${vDef.name} cooled rumors`);
        addLog(`★ VIP Gift (${vDef.name}): ${gift.msg}`, "#ffe58f");
        if (typeof showVipGiftBanner === "function") showVipGiftBanner(vDef.name, newLoy, gift.msg);
      }
    }
  }
  if (typeof checkAllAchievements === "function") checkAllAchievements();
  if (S.stats) {
    S.stats.totalServed += 1;
    S.stats.totalGoldEarned += totalGold;
    if (quality === "perfect") S.stats.totalPerfects += 1;
  }
  if (typeof recordMetaStat === "function") {
    recordMetaStat("totalDrinksServed", 1);
    recordMetaStat("totalGoldEarned", totalGold);
    if (quality === "perfect") recordMetaStat("totalPerfectPours", 1);
    if (patron.vipId && (reaction === "fair" || reaction === "cheap")) recordMetaStat("totalVipsServed", 1);
    if (typeof recordMetaMax === "function") recordMetaMax("bestStreakEver", S.pourStreak || 0);
  }

  patron.state = "drinking";
  // Full-house linger: served guests stay happily in their seats until every seat is full,
  // then the oldest served patron stands up 2.0s after the filling guest enters to keep the bar packed!
  patron.servedAt = S.shiftElapsed;
  patron.releaseTimer = null;
  patron.drinkTimer = 999;
  patron.bubbleText = `${reactEmoji} +${totalGold}g`;
  patron.bubbleTimer = 2.0;
  spawnServeParticles(patron.x, patron.y - 26, quality);
  const tapX = sourcePos ? sourcePos.x : (barkeepAnim ? barkeepAnim.x : 550);
  const tapY = sourcePos ? sourcePos.y : ((barkeepAnim ? barkeepAnim.y : 250) - 24);
  spawnDeliveryArc(tapX, tapY, patron.x, patron.y - 28, item ? item.iconIdx : UI_ICON_IDX.swill, item ? item.emoji : "🍺");
  if (typeof spawnCoinArcs === "function") spawnCoinArcs(patron.x, patron.y - 34, Math.min(6, Math.max(2, Math.ceil(totalGold / 8))));
  if (typeof triggerHaptic === "function") triggerHaptic(quality === "perfect" ? 24 : (quality === "good" ? 10 : 0));

  const qTag = quality === "perfect" ? "PERFECT!" : (quality === "good" ? "GOOD" : "OK");
  const streakTag = S.pourStreak >= 3 ? ` 🔥×${S.pourStreak}` : "";
  addFloatText(patron.x, patron.y - 46, `${reactEmoji} +${baseEarned}g${tipGold ? ` (+${tipGold}g tip)` : ""} [${qTag}]${streakTag}`, quality === "perfect" ? "#ffe58f" : "#72e698");
  if (typeof spawnServeBurst === "function") spawnServeBurst(patron.x, patron.y - 44, quality === "perfect", S.pourStreak || 0);
  SoundEngine.playSFX(quality === "perfect" ? "serve_perfect" : (quality === "good" ? "serve_good" : "fair"));
  if ((quality === "perfect" || quality === "good") && S.pourStreak >= 2 && typeof SoundEngine.playStreakChime === "function") {
    SoundEngine.playStreakChime(S.pourStreak, quality === "perfect");
  }
  if (tipGold > 0) SoundEngine.playSFX("coin");
  saveActiveRun();
  if (typeof renderDeck === "function") renderDeck();
}

function stepPatronMovement(p, dt) {
  if (!p.path || !p.path.length) return true;
  let step = Math.max(0.5, (p.speed || 104) * dt);
  let guard = 0;
  while (p.path.length && step > 0 && guard++ < 8) {
    const target = p.path[0];
    if (!target || !Number.isFinite(target.x) || !Number.isFinite(target.y)) {
      p.path.shift();
      continue;
    }
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 1) p.clock = getClockAngle(p.x, p.y, target.x, target.y);
    if (d <= step) {
      p.x = target.x;
      p.y = target.y;
      step -= d;
      p.path.shift();
    } else {
      p.x += (dx / d) * step;
      p.y += (dy / d) * step;
      step = 0;
    }
  }
  return p.path.length === 0;
}

function updateServiceShift(rawDt) {
  if (!S) return;
  const spd = S.shiftSpeed || 1;
  const dt = rawDt * spd;
  if (S.phase === "ops") {
    S.shiftElapsed += dt;
    if (S.shiftElapsed >= OPS_DURATION) endShiftAt8PM();
    return;
  }
  if (S.phase !== "service") return;
  S.shiftElapsed += dt;
  // Periodic mid-shift auto-save every 4s so mobile screen-lock / app switch never loses shift progress
  midShiftSaveAccum += rawDt;
  if (midShiftSaveAccum >= 4.0) {
    midShiftSaveAccum = 0;
    saveActiveRun();
  }

  // 11:00 PM "Last Call Bell" (+15% Bonus Tips on Final Wave!)
  if (!S.lastCallRung && S.shiftElapsed >= SHIFT_DURATION - 6) {
    S.lastCallRung = true;
    SoundEngine.playSFX("last_call_bell");
    addLog("🔔 LAST CALL (11:00 PM)! Clear the final wave for +15% Bonus Tips!", "#ffe58f");
    addFloatText(480, 120, "🔔 LAST CALL! +15% BONUS TIPS!", "#ffe58f");
  }

  // Mid-Shift Rowdy Brawl / Pickpocket Tap-to-Stop Mini-Event (Lv.2+, max 1/shift)
  if (S.tavernIncident) {
    S.tavernIncident.timer -= dt;
    if (S.tavernIncident.timer <= 0) {
      const inc = S.tavernIncident;
      S.tavernIncident = null;
      addFloatText(inc.x, inc.y - 40, `⚠️ ${inc.title} escalated! +1 Susp`, "#ff6b6b");
      adjustSuspicion(1, `Unchecked ${inc.title} drew patrol attention`);
      if (S.phase === "gameover") return;
    }
  } else if (!S.incidentDoneToday && S.taproomLv >= 2 && S.shiftElapsed >= 7 && S.shiftElapsed <= 22) {
    const seatedCivs = S.patrons.filter(p => (p.state === "waiting" || p.state === "drinking") && !p.isSoldier && !p.vipId);
    if (seatedCivs.length >= 2 && Math.random() < dt * 0.14) {
      S.incidentDoneToday = true;
      const targetP = seatedCivs[Math.floor(Math.random() * seatedCivs.length)];
      const isBrawl = Math.random() < 0.55;
      if (hasRelic("breakers_gauntlets")) {
        S.gold += 15;
        if (S.suspicion > 0) adjustSuspicion(-1, "🥊 Breaker's Gauntlets auto-quelled a taproom brawl");
        addFloatText(targetP.x, targetP.y - 60, "🥊 Brawl Auto-Quelled! +15g", "#ffe58f");
        addLog(`🥊 Breaker's Gauntlets instantly silenced a ${isBrawl ? "Rowdy Brawl" : "Pickpocket"} (+15g)!`, "#ffe58f");
      } else {
        // Place the brawl on the closest wide-open hardwood floor spot (so fighting patrons never clip through chairs or tables!)
        const brawlSpots = [
          { x: 618, y: 374 }, // Wide open hardwood highway east of Table 3
          { x: 354, y: 392 }, // Open center floor between Table 1 & Table 3
          { x: 565, y: 408 }, // Open south hardwood floor below Table 3
          { x: 642, y: 342 }  // Open bar-east lane below S4
        ];
        let bestSpot = brawlSpots[0], bestDist = Infinity;
        for (const sp of brawlSpots) {
          const d = Math.hypot(sp.x - targetP.x, sp.y - targetP.y);
          if (d < bestDist) { bestDist = d; bestSpot = sp; }
        }
        const bx = bestSpot.x, by = bestSpot.y;
        const variant = isBrawl ? (Math.random() < 0.72 ? 0 : 1) : 1;
        if (typeof ensureAssetLoaded === "function") ensureAssetLoaded("Brawl_Fight_Sheet");
        S.tavernIncident = {
          x: bx, y: by, seatId: targetP.seatId,
          kind: isBrawl ? "brawl" : "pickpocket",
          variant,
          title: isBrawl ? "Rowdy Brawl" : "Table Pickpocket",
          timer: 10.5, maxTimer: 10.5
        };
        SoundEngine.playSFX("soldier_alert");
        addLog(`⚡ ${S.tavernIncident.title} broke out! Tap it on the floor to break it up (+12g, -1 Susp)!`, "#ff9494");
        if (typeof showTutorialPopup === "function") showTutorialPopup("vips_brawls");
      }
    }
  }

  // Periodic ambient living tavern chatter from idle heroes in the Taproom!
  if (S.room === "taproom" && S.guild && S.guild.length) {
    quipCooldown -= rawDt;
    if (quipCooldown <= 0) {
      quipCooldown = 9.5 + Math.random() * 6.5;
      const speakers = S.guild.filter(h => !h.missionId && h.injuredDays <= 0 && h.station !== "forge" && h.station !== "stables" && h.station !== "garden");
      if (speakers.length) {
        const sp = speakers[Math.floor(Math.random() * speakers.length)];
        let slot = null;
        if (sp.isVespera) slot = (MAP_COORDS.guildSlots || [])[0];
        else {
          const idx = speakers.filter(x => !x.isVespera).indexOf(sp) + 1;
          slot = (MAP_COORDS.guildSlots || [])[idx % 20];
        }
        if (slot) spawnTavernQuip(slot.x, slot.y - 70, pickQuipForHero(sp));
      }
    }
  }

  if (S.shiftElapsed < SPAWN_CUTOFF_SEC) {
    S.spawnTimer -= dt;
    if (S.spawnTimer <= 0) {
      spawnPatron();
      // Occasional pair of friends walks in together once Bar Staff is hired (lively, never overstuffed!)
      if (S.barStaffHired && Math.random() < 0.22) {
        spawnPatron();
      }
      const baseByLv = [0, 2.85, 2.45, 2.15, 1.85, 1.60][S.taproomLv] || 2.5;
      const staffMult = S.barStaffHired ? 0.78 : 1.0;
      const shModSp = getActiveShiftMod();
      const shiftSpMult = (shModSp ? (1 / Math.max(0.5, shModSp.spawnMult || 1.0)) : 1.0) * (hasMutator("vip_rush") ? 0.87 : 1.0) * (hasCourtyardRenovation("ext_cobble_road") ? 0.92 : 1.0);
      const jitter = 0.84 + Math.random() * 0.32;
      S.spawnTimer = baseByLv * SPAWN_RATE_SCALE * staffMult * shiftSpMult * (S.eventRushMult || 1.0) * jitter;
    }
  }

  // Update hired Full Bar Staff (2 Barmaids + 1 Barback auto-serving across the Taproom!)
  if (S.barStaffHired) updateBarStaff(dt);

  // Keep pour meter needle at natural human speed (rawDt) even when shift speed is 2x or 3x!
  if (holdState.active) {
    if (holdState.alchAuto) {
      // Alchemist Tap: smooth ~0.84s infusion charge to 76% Gold Perfect (cannot be 0ms click-spammed!)
      holdState.pct += 90 * rawDt;
      holdState.tickAccum += rawDt;
      if (holdState.tickAccum >= 0.12) {
        holdState.tickAccum = 0;
        SoundEngine.playSFX("pour_tick");
      }
      if (holdState.pct >= 76) {
        holdState.pct = 76;
        releaseHoldServe(true);
      }
    } else {
      const sweepSpeed = 84;
      holdState.pct += holdState.dir * sweepSpeed * rawDt;
      if (holdState.pct >= 100) { holdState.pct = 100; holdState.dir = -1; }
      if (holdState.pct <= 0)   { holdState.pct = 0;   holdState.dir = 1;  }
      holdState.tickAccum += rawDt;
      if (holdState.tickAccum >= 0.10) {
        holdState.tickAccum = 0;
        SoundEngine.playSFX("pour_tick");
      }
    }
  }

  const drainMult = getStagePatienceDrainMult();
  for (let i = S.patrons.length - 1; i >= 0; i--) {
    const p = S.patrons[i];
    if (p.bubbleTimer > 0) {
      p.bubbleTimer -= dt;
      if (p.bubbleTimer <= 0) { p.bubbleTimer = 0; p.bubbleText = ""; }
    }
    if (p.state === "entering") {
      if (stepPatronMovement(p, dt)) {
        // Snap cleanly onto the exact chair/barstool cushion the instant feet reach the base of the seat!
        const seatObj = (MAP_COORDS.seats || []).find(s => s.id === p.seatId);
        if (seatObj) {
          p.x = seatObj.seatX;
          p.y = seatObj.seatY;
        }
        p.clock = p.seatClock;
        const ord = choosePatronOrder(p);
        if (!ord.itemId) {
          addFloatText(p.x, p.y - 42, ord.walkoutMsg || "Left", "#ff9494");
          S.dailyStats.walkouts += 1;
          sendPatronOut(p, "💸");
        } else {
          p.state = "waiting";
          // VIP Regular prefers their favorite item if currently on the Chalkboard!
          if (p.vipFav && S.chalkboard.includes(p.vipFav)) {
            p.orderId = p.vipFav;
            p.isSwill = false;
          } else {
            p.orderId = ord.itemId;
            p.isSwill = !!ord.isSwill;
          }
          if (p.vipGreet && typeof spawnTavernQuip === "function") {
            spawnTavernQuip(p.x, p.y - 68, p.vipGreet);
            p.vipGreet = null;
          }
          if (holdState.latched && !holdState.active) beginHoldServe(p.id);
        }
      }
    } else if (p.state === "waiting") {
      const pouringThis = holdState.active && holdState.targetPatronId === p.id;
      if (!pouringThis) p.patience -= dt * drainMult;
      if (p.patience <= 0) {
        S.dailyStats.walkouts += 1;
        S.pourStreak = 0;
        if (typeof triggerHaptic === "function") triggerHaptic([35, 30, 35]);
        if (p.isSoldier) {
          addFloatText(p.x, p.y - 46, "⚠️ Soldier Unserved! +1 Susp", "#ff4d4d");
          adjustSuspicion(1, "Unserved Regime Soldier stormed out");
          if (S.phase === "gameover") return;
        } else {
          addFloatText(p.x, p.y - 42, "⏳ Walked Out!", "#ff9494");
        }
        sendPatronOut(p, "😡");
      }
    } else if (p.state === "drinking") {
      // Stay seated enjoying drinks until the bar is full; once scheduled, count down the 2s lead before leaving!
      if (typeof p.releaseTimer === "number") {
        p.releaseTimer -= dt;
        if (p.releaseTimer <= 0) sendPatronOut(p, "");
      }
    } else if (p.state === "leaving") {
      if (stepPatronMovement(p, dt)) S.patrons.splice(i, 1);
    }
  }

  // If all seats are currently full and no served drinker is scheduled to leave yet, start a 2.0s lead on the oldest served patron!
  if (S.shiftElapsed < SPAWN_CUTOFF_SEC) {
    const openCnt = getActiveSeats().length - S.patrons.filter(x => x.state !== "leaving").length;
    if (openCnt <= 0) {
      const drinkers = S.patrons
        .filter(x => x.state === "drinking")
        .sort((a, b) => (a.servedAt ?? 0) - (b.servedAt ?? 0));
      if (drinkers.length && !drinkers.some(x => typeof x.releaseTimer === "number")) {
        drinkers[0].releaseTimer = 2.0;
      }
    }
  }

  if (S.shiftElapsed >= SHIFT_DURATION) endShiftAt8PM();
}

/* ============================================================================
   PHASE 2: ADVENTURERS GUILD, CAMPUS STATIONS & FTL MISSION RESOLUTION
   ============================================================================ */
function isClassUnlocked(cls) {
  if (!S || cls.reqTapLv > S.taproomLv) return false;
  if (cls.reqAddon === "stage" && !S.stageBuilt) return false;
  if (cls.reqAddon === "stables" && !S.stablesBuilt) return false;
  if (cls.reqAddon === "blacksmith" && S.blacksmithLv < 1) return false;
  return true;
}

function refreshSundayRecruits() {
  if (!S) return;
  const unlocked = CLASSES.filter(isClassUnlocked);
  S.recruits = [];
  for (let i = 0; i < 5; i++) {
    const cls = unlocked[Math.floor(Math.random() * unlocked.length)] || CLASSES[0];
    const startLv = 1 + Math.floor(Math.random() * S.taproomLv);
    const h = rollHero(cls.id, startLv, false);
    h.cost = getDiff().hirePerLv * startLv;
    S.recruits.push(h);
  }
}

function hireRecruit(recId) {
  if (!S) return;
  const cap = TAPROOM_TIERS[S.taproomLv].guildCap;
  if (S.hiredToday) { addLog("You can hire at most 1 recruit per day.", "#ff9494"); return; }
  if (S.guild.length >= cap) { addLog(`Guild Hall full (${cap}/${cap}). Upgrade Taproom or initiate into Petal & Thorn.`, "#ff9494"); return; }
  const idx = S.recruits.findIndex(r => r.id === recId);
  if (idx < 0) return;
  const rec = S.recruits[idx];
  if (S.gold < rec.cost) { addLog(`Need ${rec.cost}g to hire ${rec.name}.`, "#ff9494"); return; }

  S.gold -= rec.cost;
  S.hiredToday = true;
  S.recruits.splice(idx, 1);
  delete rec.cost;
  S.guild.push(rec);
  SoundEngine.playSFX("coin");
  addLog(`Hired Lv.${rec.lv} ${rec.clsId} ${rec.name} (${rec.traits.join("+")}, Weak: ${rec.weakness}).`, "#72e698");
  if (typeof recordMetaStat === "function") recordMetaStat("totalHeroesHired", 1);
  saveActiveRun();
}

function dismissHero(heroId) {
  if (!S) return;
  const idx = S.guild.findIndex(h => h.id === heroId);
  if (idx < 0) return;
  const h = S.guild[idx];
  if (h.isVespera) { addLog("Vespera cannot be dismissed.", "#ff9494"); return; }
  if (h.missionId) { addLog("Cannot dismiss an operative while away on a mission.", "#ff9494"); return; }
  S.guild.splice(idx, 1);
  addLog(`Dismissed ${h.name} from the Guild.`, "#b89f86");
  saveActiveRun();
}

function getStationCap(stationId) {
  if (!S) return 0;
  const t = TAPROOM_TIERS[S.taproomLv];
  if (stationId === "floor") return 99;
  if (stationId === "garden") return t.gardenSlots;
  if (stationId === "stage") return S.stageBuilt ? 1 : 0;
  if (stationId === "forge") return S.blacksmithLv >= 1 ? 1 : 0;
  if (stationId === "stables") return S.stablesBuilt ? t.stableSlots : 0;
  return 0;
}

function assignHeroStation(heroId, stationId) {
  if (!S) return;
  const h = S.guild.find(x => x.id === heroId);
  if (!h || h.missionId) return;
  const cap = getStationCap(stationId);
  if (cap <= 0) return;
  if (stationId !== "floor") {
    const cur = S.guild.filter(x => x.id !== heroId && !x.missionId && x.station === stationId).length;
    if (cur >= cap) { addLog(`Station full (${cur}/${cap} assigned).`, "#ff9494"); return; }
  }
  h.station = stationId;
  saveActiveRun();
}

function grantHeroXP(hero, xpGain) {
  if (!hero || xpGain <= 0) return false;
  let mult = (getCurrentSeasonMod().xpMult || 1.0) * (S && S.originId === "outrider" ? 1.10 : 1.0);
  if (S && S.society && Array.isArray(S.society.active) && S.society.active.some(x => x && x.id === hero.id) && hasSanctumRenovation("sanctum_banner_altar")) {
    mult *= 1.15;
  }
  hero.xp = Math.min(XP_THRESHOLDS[10], (hero.xp || 0) + Math.round(xpGain * mult));
  let leveled = false;
  while (hero.lv < 10 && hero.xp >= XP_THRESHOLDS[hero.lv + 1]) {
    hero.lv += 1;
    leveled = true;
  }
  return leveled;
}

function rollTwoDistinctTraits() {
  const a = TRAITS[Math.floor(Math.random() * TRAITS.length)];
  const rem = TRAITS.filter(t => t !== a);
  return [a, rem[Math.floor(Math.random() * rem.length)]];
}

function getMissionLaunchSusp(msn) {
  if (!msn) return 0;
  if (msn.hotLead && msn.hotLead.zeroSusp) return 0;
  const diff = getDiff();
  if (msn.kind === "risky_daily") return 1;
  if (msn.kind === "std_weekly" || msn.kind === "chain_weekly") return diff.id === "easy" ? 1 : 2;
  if (msn.kind === "bs_unlock_1" || msn.kind === "bs_unlock_2a" || msn.kind === "bs_unlock_2b") return (diff.id === "hard" || diff.realLifeRules) ? 3 : 2;
  if (msn.kind === "society_weekly") return diff.realLifeRules ? 3 : 2;
  if (msn.kind === "recon_30" || msn.kind === "recon_40") return (diff.id === "hard" || diff.realLifeRules) ? 3 : 2;
  return 0;
}

function maybeAttachHotLead(msn, chance) {
  if (!msn || typeof MISSION_HOT_LEADS === "undefined" || Math.random() >= chance) return;
  // Filter zero_susp only for missions that actually cost launch suspicion
  const baseSusp = getMissionLaunchSusp(msn);
  const pool = MISSION_HOT_LEADS.filter(h => {
    if (h.zeroSusp && baseSusp <= 0) return false;
    if (h.goldMult > 1 && !(msn.goldReward > 0)) return false;
    return true;
  });
  if (!pool.length) return;
  const hl = pool[Math.floor(Math.random() * pool.length)];
  msn.hotLead = Object.assign({}, hl);
  if (hl.goldMult > 1 && msn.goldReward) msn.goldReward = Math.round(msn.goldReward * hl.goldMult);
  if (hl.xpMult > 1 && msn.xp) msn.xp = Math.round(msn.xp * hl.xpMult);
  msn.launchSusp = getMissionLaunchSusp(msn);
}

function generateDailyBoard() {
  if (!S || isFinaleMode()) { if (S) S.dailyBoard = []; return; }
  const total = TAPROOM_TIERS[S.taproomLv].dailies;
  const forageCount = [0, 1, 2, 3, 4, 5][S.taproomLv] || 1;
  const unlockedIngs = INGREDIENTS.filter(g => g.reqTapLv <= S.taproomLv);
  const board = [];
  const usedTitles = new Set();
  const makeCopy = (kind, ingObj = null) => {
    let copy = (typeof buildProceduralMissionCopy === "function")
      ? buildProceduralMissionCopy(kind, S.taproomLv, ingObj)
      : { title: kind, brief: "", region: "Outskirts Hollow", landmark: "the crossroads" };
    for (let tries = 0; tries < 5 && usedTitles.has(copy.title); tries++) {
      copy = buildProceduralMissionCopy(kind, S.taproomLv, ingObj);
    }
    usedTitles.add(copy.title);
    return copy;
  };

  for (let i = 0; i < forageCount; i++) {
    const ing = unlockedIngs[i % unlockedIngs.length];
    const copy = makeCopy("forage", ing);
    const m = {
      id: nextUid("dmsn"), kind: "forage",
      title: copy.title, brief: copy.brief, region: copy.region, landmark: copy.landmark,
      days: 1, intelCost: 0, baseRate: 100,
      reqTraits: ["Survival", i % 2 === 0 ? "Stealth" : "Education"],
      hazard: null, casBase: 0, casClash: 0, xp: 35, ingReward: ing.id, launchSusp: 0
    };
    board.push(m);
  }

  const riskyGold = [0, 20, 30, 40, 50, 60][S.taproomLv] || 20;
  const riskyCount = S.taproomLv >= 5 ? 2 : 1;
  for (let r = 0; r < riskyCount && board.length < total; r++) {
    const [t1, t2] = rollTwoDistinctTraits();
    const hazPool = TRAITS.filter(t => t !== t1 && t !== t2);
    const copy = makeCopy("risky_daily");
    const m = {
      id: nextUid("dmsn"), kind: "risky_daily",
      title: copy.title, brief: copy.brief, region: copy.region, landmark: copy.landmark,
      days: 1, intelCost: 0, baseRate: 65, reqTraits: [t1, t2],
      hazard: hazPool[Math.floor(Math.random() * hazPool.length)],
      casBase: 8, casClash: 20, goldReward: riskyGold, intelReward: 1, xp: 45
    };
    m.launchSusp = getMissionLaunchSusp(m);
    board.push(m);
  }

  while (board.length < total) {
    const copy = makeCopy("daily_cover");
    const m = {
      id: nextUid("dmsn"), kind: "daily_cover",
      title: copy.title, brief: copy.brief, region: copy.region, landmark: copy.landmark,
      days: 1, intelCost: 0, baseRate: 75, reqTraits: ["Charisma", "Stealth"],
      hazard: null, casBase: 0, casClash: 0, goldReward: 10, suspClear: 1, xp: 35, launchSusp: 0
    };
    board.push(m);
  }

  // Highlight up to 1 exciting "Hot Lead" bonus modifier on the Daily Board
  if (board.length) {
    const pick = board[Math.floor(Math.random() * board.length)];
    maybeAttachHotLead(pick, 0.50);
  }
  S.dailyBoard = board;
}

function generateWeeklyBoard() {
  if (!S || isFinaleMode()) { if (S) S.weeklyBoard = []; return; }
  const count = TAPROOM_TIERS[S.taproomLv].weeklies;
  const stdGold = [0, 140, 180, 220, 270, 320][S.taproomLv] || 140;
  const rl = getDiff().realLifeRules;
  const board = [];
  const usedTitles = new Set();
  const makeCopy = (kind) => {
    let copy = (typeof buildProceduralMissionCopy === "function")
      ? buildProceduralMissionCopy(kind, S.taproomLv)
      : { title: kind, brief: "", region: "Outskirts Hollow", landmark: "the crossroads" };
    for (let tries = 0; tries < 5 && usedTitles.has(copy.title); tries++) {
      copy = buildProceduralMissionCopy(kind, S.taproomLv);
    }
    usedTitles.add(copy.title);
    return copy;
  };

  // Inject any unlocked Two-Stage Chain Payoff Operations at the top of the Weekly Board!
  if (Array.isArray(S.pendingChainOps) && S.pendingChainOps.length) {
    while (S.pendingChainOps.length) {
      const ch = S.pendingChainOps.shift();
      const [t1, t2] = rollTwoDistinctTraits();
      const hazPool = TRAITS.filter(t => t !== t1 && t !== t2);
      const m = {
        id: nextUid("cmsn"), kind: "chain_weekly", isChain: true, societyOnly: !!ch.societyOnly,
        title: ch.title, brief: ch.brief, region: ch.region || "Harbor Quarter", landmark: ch.landmark || "the hidden vault",
        days: 3, intelCost: ch.societyOnly ? 4 : 2, baseRate: ch.societyOnly ? (rl ? 45 : 52) : 48,
        reqTraits: [t1, t2], hazard: hazPool[Math.floor(Math.random() * hazPool.length)],
        casBase: ch.societyOnly ? 26 : 18, casClash: ch.societyOnly ? 55 : 44,
        goldReward: Math.round((ch.societyOnly ? 320 : stdGold) * 1.45), xp: ch.societyOnly ? 300 : 250
      };
      m.launchSusp = getMissionLaunchSusp(m);
      board.push(m);
    }
  }

  for (let i = 0; i < count; i++) {
    const [t1, t2] = rollTwoDistinctTraits();
    const hazPool = TRAITS.filter(t => t !== t1 && t !== t2);
    const copy = makeCopy("std_weekly");
    const m = {
      id: nextUid("wmsn"), kind: "std_weekly",
      title: copy.title, brief: copy.brief, region: copy.region, landmark: copy.landmark,
      chainTitle: copy.chainTitle, chainBrief: copy.chainBrief,
      days: 3, intelCost: 2, baseRate: 44, reqTraits: [t1, t2],
      hazard: hazPool[Math.floor(Math.random() * hazPool.length)],
      casBase: 20, casClash: 45, goldReward: stdGold, xp: 210
    };
    m.launchSusp = getMissionLaunchSusp(m);
    board.push(m);
  }

  if (S.taproomLv >= 2) {
    const copy = makeCopy("counter_weekly");
    const clr = getDiff().id === "easy" ? 4 : (rl ? 2 : 3);
    board.push({
      id: nextUid("wmsn"), kind: "counter_weekly",
      title: copy.title, brief: copy.brief, region: copy.region, landmark: copy.landmark,
      days: 3, intelCost: 2, baseRate: 54, reqTraits: ["Stealth", "Education"],
      hazard: "Strength", casBase: 12, casClash: 30, goldReward: 40, suspClear: clr, xp: 210, launchSusp: 0
    });
  }

  if (S.blacksmithLv === 1 && S.taproomLv >= 3 && !S.bsUnlock1Done) {
    const m = {
      id: nextUid("wmsn"), kind: "bs_unlock_1",
      title: `Forge Blueprint: Reinforced Anvil`,
      brief: `Recover royal tempering plans from Varek's Old Foundry to unlock Blacksmith Stage 2 (+10% Global Mission Win).`,
      region: "Garrison Ward", landmark: "the Red Banner foundry",
      days: 3, intelCost: 4, baseRate: 30, reqTraits: ["Strength", "Education"],
      hazard: "Stealth", casBase: 32, casClash: 65, goldReward: 150, xp: 260
    };
    m.launchSusp = getMissionLaunchSusp(m);
    board.push(m);
  }
  if (S.blacksmithLv === 2 && !S.bsUnlock2A && (rl ? S.taproomLv >= 5 : S.taproomLv >= 4)) {
    const m = {
      id: nextUid("wmsn"), kind: "bs_unlock_2a",
      title: `Foundry Ore Heist (Part 1/2)`,
      brief: `Intercept high-carbon Ironspire ingots along the river barges to begin the Masterwork Foundry upgrade.`,
      region: "Harbor Quarter", landmark: "the iron-loading wharf",
      days: 3, intelCost: 4, baseRate: 30, reqTraits: ["Strength", "Education"],
      hazard: "Charisma", casBase: 32, casClash: 65, goldReward: 150, xp: 260
    };
    m.launchSusp = getMissionLaunchSusp(m);
    board.push(m);
  }
  if (S.blacksmithLv === 2 && S.bsUnlock2A && !S.bsUnlock2B && S.taproomLv >= 5) {
    const m = {
      id: nextUid("wmsn"), kind: "bs_unlock_2b",
      title: `Masterwork Crucible (Part 2/2)`,
      brief: `Liberate the master smith's hearth bellows from Ironspire Approaches to unlock +15% Global Mission Win.`,
      region: "Ironspire Approaches", landmark: "the royal forge annex",
      days: 3, intelCost: 4, baseRate: 30, reqTraits: ["Strength", "Education"],
      hazard: "Survival", casBase: 32, casClash: 65, goldReward: 150, xp: 260
    };
    m.launchSusp = getMissionLaunchSusp(m);
    board.push(m);
  }

  if (S.taproomLv >= 3 && S.society.active.length > 0) {
    for (let s = 0; s < 2; s++) {
      const [t1, t2] = rollTwoDistinctTraits();
      const hazPool = TRAITS.filter(t => t !== t1 && t !== t2);
      const copy = makeCopy("society_weekly");
      const m = {
        id: nextUid("smsn"), kind: "society_weekly", societyOnly: true,
        title: copy.title, brief: copy.brief, region: copy.region, landmark: copy.landmark,
        chainTitle: copy.chainTitle, chainBrief: copy.chainBrief,
        days: 3, intelCost: 4, baseRate: rl ? 45 : 52, reqTraits: [t1, t2],
        hazard: hazPool[Math.floor(Math.random() * hazPool.length)],
        casBase: 26, casClash: 58, goldReward: 240 + s * 70, xp: 280
      };
      m.launchSusp = getMissionLaunchSusp(m);
      board.push(m);
    }
  }

  // Highlight up to 1 exciting "Hot Lead" bonus modifier on standard/society weeklies
  const hlPool = board.filter(x => x.kind === "std_weekly" || x.kind === "society_weekly" || x.kind === "counter_weekly");
  if (hlPool.length) {
    maybeAttachHotLead(hlPool[Math.floor(Math.random() * hlPool.length)], 0.60);
  }

  if (S.week >= 7 && !S.endgame.recon30Done) {
    const m = {
      id: "recon_wk30", kind: "recon_30",
      title: `🎯 MILESTONE (Wk 7): Scout Regime Weak Point`,
      brief: `Infiltrate Whisper Ridge Watch to uncover Varek's key Coup Strength Trait (+15% Win on all Week 12 Finale Ops!).`,
      region: "Whisper Ridge", landmark: "the watchtower war-room",
      days: 3, intelCost: 6, baseRate: rl ? 18 : 30, reqTraits: ["Stealth", "Education"],
      hazard: "Strength", casBase: 28, casClash: 58, goldReward: 200, xp: 280
    };
    m.launchSusp = getMissionLaunchSusp(m);
    board.unshift(m);
  }
  if (S.week >= 9 && !S.endgame.recon40Done) {
    const m = {
      id: "recon_wk40", kind: "recon_40",
      title: `🎯 MILESTONE (Wk 9): Capitol Hazard Infiltration`,
      brief: `Map the Ironspire garrison traps to expose Varek's lethal Finale Hazard before the Week 12 uprising begins.`,
      region: "Ironspire Approaches", landmark: "the inner gatehouse",
      days: 3, intelCost: 6, baseRate: rl ? 18 : 30, reqTraits: ["Charisma", "Stealth"],
      hazard: "Survival", casBase: 28, casClash: 58, goldReward: 200, xp: 280
    };
    m.launchSusp = getMissionLaunchSusp(m);
    board.unshift(m);
  }
  S.weeklyBoard = board;
}

function getDraughtIngId() {
  return (S && S.taproomLv >= 2) ? "herbs" : "hops";
}

function getDraughtConfig() {
  const diff = getDiff();
  if (diff.realLifeRules) {
    return { enabled: false, riskMult: 1.0, riskPct: 0, injuryMercy: false, ingId: "herbs", ingCount: 0, goldCost: 0 };
  }
  const ingId = getDraughtIngId();
  if (diff.id === "hard") {
    return { enabled: true, riskMult: 0.80, riskPct: 20, injuryMercy: false, ingId, ingCount: 2, goldCost: 50 };
  }
  return { enabled: true, riskMult: 0.50, riskPct: 50, injuryMercy: true, ingId, ingCount: 1, goldCost: 0 };
}

function calcMissionOdds(hero, msn, useBriefing = false, prepOpts = null) {
  if (!hero || !msn) return { chance: 10, matches: 0, clashed: false, casRate: 0 };
  const dCfg = getDraughtConfig();
  const prepMap = !!(prepOpts ? prepOpts.map : msn.prepMap);
  const prepDraught = dCfg.enabled && !!(prepOpts ? prepOpts.draught : msn.prepDraught);
  if (msn.baseRate >= 100) {
    let matches = 0;
    (msn.reqTraits || []).forEach(t => { if (hero.traits.includes(t)) matches++; });
    return { chance: 100, matches, clashed: false, casRate: 0 };
  }
  const diff = getDiff();
  let matches = 0;
  (msn.reqTraits || []).forEach(t => { if (hero.traits.includes(t)) matches++; });
  const clashed = !!(msn.hazard && hero.weakness === msn.hazard);
  const bsBonus = [0, 5, 10, 15][S ? S.blacksmithLv : 0] || 0;
  const briefBonus = (useBriefing && !diff.realLifeRules) ? 10 : 0;
  const mapBonus = prepMap ? (diff.realLifeRules ? 8 : 10) : 0;

  // Legendary Artifact Tactical Passives!
  let relicOdds = 0;
  let relicCasMult = 1.0;
  const isFinaleOp = isFinaleMode();
  if (S && S.legendary && S.legendary.completed && S.legendary.completed.length) {
    if (hasRelic("umbral_signet")) {
      if ((msn.reqTraits || []).includes("Stealth")) relicOdds += 15;
      if (isFinaleOp) relicCasMult *= 0.5;
    }
    if (hasRelic("breakers_gauntlets") && (msn.reqTraits || []).includes("Strength")) relicOdds += 15;
    if (hasRelic("eternal_alembic") && isFinaleOp && ((msn.reqTraits || []).includes("Survival") || (msn.reqTraits || []).includes("Education"))) relicOdds += 15;
    if (hasRelic("gilded_lute") && isFinaleOp && S.dayIdx <= 2) relicOdds += 10;
    if (hasRelic("astral_spurs")) relicOdds += (isFinaleOp ? 12 : 5);
    if (hasRelic("wardens_ring") && isFinaleOp) relicOdds += 15;
    if (hasRelic("anvil_sledge") && isFinaleOp) relicOdds += 3; // +1 virtual level
    if (hasRelic("first_cobalt_rose") && isFinaleOp) relicOdds += 10;
  }

  // Modular Sanctum Tactical Upgrades!
  const isThornbound = !!(S && S.society && Array.isArray(S.society.active) && S.society.active.some(x => x && x.id === hero.id));
  let sanctumOdds = 0;
  if (isThornbound && hasSanctumRenovation("sanctum_armory")) sanctumOdds += 5;
  if (isFinaleOp && hasSanctumRenovation("sanctum_war_table")) sanctumOdds += 6;
  const sanctumCasMult = (hasSanctumRenovation("sanctum_apothecary") && (isThornbound || msn.days >= 3 || isFinaleOp)) ? 0.75 : 1.0;

  // Hero Veteran Epithets, Mounted Bonds & Squad Camaraderie!
  const syn = getHeroSynergyBreakdown(hero, msn);
  const originMsnBonus = (S && S.originId === "outrider") ? 5 : 0;

  const raw = msn.baseRate + (hero.lv * 3) + Math.min(30, matches * 15) - (clashed ? 25 : 0) + bsBonus + diff.msnMod + briefBonus + mapBonus + relicOdds + sanctumOdds + syn.bonus + originMsnBonus;
  // Real Life has NO 10% mercy floor — pure math down to 0%!
  const chance = Math.max(diff.realLifeRules ? 0 : 10, Math.min(diff.msnCap, Math.round(raw)));
  const baseCas = clashed ? (msn.casClash || 0) : (msn.casBase || 0);
  const draughtMult = prepDraught ? dCfg.riskMult : 1.0;
  const casMult = draughtMult * relicCasMult * sanctumCasMult;
  const casRate = Math.min(100, Math.round(baseCas * diff.casMult * casMult));
  return { chance, matches, clashed, casRate, bondNotes: syn.notes };
}

function dispatchMission(msnId, heroId, fromSociety = false, prepOpts = null) {
  if (!S) return;
  let msnIdx = S.dailyBoard.findIndex(m => m.id === msnId);
  let boardArr = S.dailyBoard;
  if (msnIdx < 0) { msnIdx = S.weeklyBoard.findIndex(m => m.id === msnId); boardArr = S.weeklyBoard; }
  if (msnIdx < 0) return;
  const msn = boardArr[msnIdx];

  const pool = fromSociety ? S.society.active : S.guild;
  const hero = pool.find(h => h.id === heroId);
  if (!hero || hero.missionId || hero.injuredDays > 0) return;
  if (msn.societyOnly && !fromSociety) { addLog("Only Active Petal & Thorn operatives can run Society Weeklies.", "#ff9494"); return; }
  if (!msn.societyOnly && fromSociety && msn.kind !== "recon_30" && msn.kind !== "recon_40") {
    addLog("Active Society operatives run Society Weeklies, Recon, and Finale ops.", "#ff9494"); return;
  }
  const dCfg = getDraughtConfig();
  const useMap = !!(prepOpts && prepOpts.map && msn.baseRate < 100);
  const useDraught = dCfg.enabled && !!(prepOpts && prepOpts.draught && (msn.casBase > 0 || msn.casClash > 0));
  const mapIntelCost = hasSanctumRenovation("sanctum_cipher_press") ? 0 : 1;
  const totalIntel = (msn.intelCost || 0) + (useMap ? mapIntelCost : 0);
  const draughtIng = dCfg.ingId;
  if (S.intel < totalIntel) { addLog(`Need ${totalIntel} 🕵️ Whispered Intel to launch ${msn.title}${useMap ? " with Scout Map" : ""}.`, "#ff9494"); return; }
  const freeDraught = hasRelic("eternal_alembic");
  if (useDraught && !freeDraught) {
    const ingObj = INGREDIENTS.find(g => g.id === draughtIng);
    if ((S.pantry[draughtIng] || 0) < dCfg.ingCount) {
      addLog(`Need ${dCfg.ingCount} ${ingObj ? ingObj.name : draughtIng} in Pantry to pack a Healing Draught.`, "#ff9494");
      return;
    }
    if (dCfg.goldCost > 0 && S.gold < dCfg.goldCost) {
      addLog(`Need ${dCfg.goldCost}g to pack a Healing Draught on Hard.`, "#ff9494");
      return;
    }
  }

  S.intel -= totalIntel;
  if (useDraught && !freeDraught) {
    S.pantry[draughtIng] = Math.max(0, (S.pantry[draughtIng] || 0) - dCfg.ingCount);
    if (dCfg.goldCost > 0) S.gold = Math.max(0, S.gold - dCfg.goldCost);
  }
  if (msn.kind === "recon_30") S.endgame.recon30Done = true;
  if (msn.kind === "recon_40") S.endgame.recon40Done = true;

  const launchSusp = getMissionLaunchSusp(msn);
  if (launchSusp > 0) adjustSuspicion(launchSusp, `Launched ${msn.title}`);
  if (S.phase === "gameover") return;

  boardArr.splice(msnIdx, 1);
  const activeEntry = Object.assign({}, msn, {
    heroId: hero.id,
    heroName: hero.name,
    heroCls: hero.clsId,
    heroAssetKey: hero.assetKey,
    fromSociety,
    totalDays: msn.days,
    daysLeft: msn.days,
    prepMap: useMap,
    prepDraught: useDraught
  });
  hero.missionId = activeEntry.id;
  S.activeMissions.push(activeEntry);
  const gearTag = (useMap || useDraught) ? ` [${[useMap ? "🗺️ Map" : "", useDraught ? "🧪 Draught" : ""].filter(Boolean).join(" + ")}]` : "";
  addLog(`Dispatched ${hero.name} to ${msn.region || "the field"} on "${msn.title}" (${msn.days}d)${gearTag}.`, "#52c0ec");
  saveActiveRun();
}

function handleOperativeCasualty(hero, fromSociety, msn, odds, summaryLines) {
  if (odds.casRate <= 0 || Math.random() * 100 >= odds.casRate) return "none";
  const diff = getDiff();
  const dCfg = getDraughtConfig();
  const draughtSaves = !!(dCfg.enabled && dCfg.injuryMercy && msn.prepDraught);
  // Easy & Normal Draughts retain injury mercy; Hard Draughts (-20% risk only) & Real Life (no Draughts) have NO Draught injury mercy!
  if (!diff.realLifeRules && (diff.id === "easy" || draughtSaves) && (msn.kind === "recon_30" || msn.kind === "recon_40" || Math.random() < (draughtSaves ? 0.65 : 0.50))) {
    hero.injuredDays = 3;
    const msg = `🩹 ${hero.name} was injured on ${msn.title} (Recovering for 3 days).`;
    summaryLines.push(msg); addLog(msg, "#f3c852");
    return "injured";
  }

  if (fromSociety) {
    // Cobalt-Forged Aegis Legendary Passive: blocks the FIRST fatal Coup wound any Inner Circle hero would suffer!
    if (hasRelic("cobalt_aegis") && S.legendary && !S.legendary.aegisUsed) {
      S.legendary.aegisUsed = true;
      hero.injuredDays = 1;
      const msg = `🛡️ COBALT-FORGED AEGIS SAVED ${hero.name}! The legendary shield deflected a fatal blow during ${msn.title}!`;
      summaryLines.push(msg); addLog(msg, "#66b8ff");
      return "injured";
    }
    // Modular Sanctum Escape Trapdoor: rescues your FIRST Thornbound who would fall in action!
    if (hasSanctumRenovation("sanctum_escape_rug") && !S.sanctumHatchUsed) {
      S.sanctumHatchUsed = true;
      hero.injuredDays = 1;
      const msg = `🚪 SANCTUM ESCAPE HATCH SAVED ${hero.name}! They slipped through the hidden cellar tunnel during ${msn.title}!`;
      summaryLines.push(msg); addLog(msg, "#e6a8ff");
      return "injured";
    }
    const idx = S.society.active.findIndex(x => x.id === hero.id);
    if (idx >= 0) S.society.active.splice(idx, 1);
    S.society.fallen.push({
      id: hero.id,
      name: hero.name,
      clsId: hero.clsId,
      assetKey: hero.assetKey,
      lv: hero.lv,
      missionsCompleted: hero.missionsCompleted || 0,
      finalOp: (msn && msn.title) ? msn.title : "Covert Operation",
      weekDied: S.week
    });
  } else {
    const idx = S.guild.findIndex(x => x.id === hero.id);
    if (idx >= 0) S.guild.splice(idx, 1);
  }
  if (hero.isVespera) {
    S.vesperaDead = true;
    if (S.legendary && S.legendary.active && S.legendary.active.questId === "leg_vespera") {
      if (!S.legendary.failed.includes("leg_vespera")) S.legendary.failed.push("leg_vespera");
      S.legendary.active = null;
    }
  }
  if (typeof recordMetaStat === "function") recordMetaStat("totalHeroesFallen", 1, true);
  if (!Array.isArray(S.pendingFallenNotices)) S.pendingFallenNotices = [];
  S.pendingFallenNotices.push({
    name: hero.name,
    clsId: hero.clsId,
    assetKey: hero.assetKey,
    lv: hero.lv,
    fromSociety: !!fromSociety,
    isVespera: !!hero.isVespera,
    missionTitle: (msn && msn.title) ? msn.title : "Covert Operation",
    region: (msn && msn.region) ? msn.region : "the outskirts",
    missionsCompleted: hero.missionsCompleted || 0,
    week: S.week
  });
  const deathMsg = `🕯️ FALLEN: ${hero.name} (Lv.${hero.lv} ${hero.clsId}) perished on ${msn.title}!${fromSociety ? " A candle lights on the Bench of the Fallen." : ""}`;
  summaryLines.push(deathMsg); addLog(deathMsg, "#ff5c5c");
  SoundEngine.playSFX("defeat");
  return "fallen";
}

function pushMissionReport(hero, msn, outcome, odds, rewardTxt) {
  if (!S) return "";
  if (!Array.isArray(S.missionReports)) S.missionReports = [];
  const summary = (typeof buildMissionDebrief === "function")
    ? buildMissionDebrief(hero, msn, outcome, odds, rewardTxt)
    : `${hero ? hero.name : "Operative"}: ${msn.title} (${outcome})`;
  S.missionReports.unshift({
    id: nextUid("rep"),
    week: S.week,
    dayIdx: S.dayIdx,
    heroName: hero ? hero.name : (msn.heroName || "Operative"),
    heroCls: hero ? hero.clsId : (msn.heroCls || ""),
    heroAssetKey: hero ? hero.assetKey : (msn.heroAssetKey || ""),
    heroLv: hero ? hero.lv : 1,
    title: msn.title,
    region: msn.region || "Outskirts Hollow",
    outcome,
    rewardTxt: (rewardTxt || "").trim(),
    summary,
    isChain: !!msn.isChain,
    hotLeadBadge: msn.hotLead ? msn.hotLead.badge : ""
  });
  if (S.missionReports.length > 20) S.missionReports.length = 20;
  return summary;
}

function resolveCompletedMissions(summaryLines) {
  const diff = getDiff();
  for (let i = S.activeMissions.length - 1; i >= 0; i--) {
    const m = S.activeMissions[i];
    m.daysLeft -= 1;
    if (m.daysLeft > 0) continue;

    S.activeMissions.splice(i, 1);
    const pool = m.fromSociety ? S.society.active : S.guild;
    const hero = pool.find(h => h.id === m.heroId);
    if (!hero) continue;
    hero.missionId = null;

    if (m.kind === "legendary_stage") {
      const qDef = (typeof LEGENDARY_QUESTS !== "undefined") ? LEGENDARY_QUESTS.find(q => q.id === m.legendaryQuestId) : null;
      const legOdds = qDef ? calcLegendaryStageOdds(hero, qDef, m.stageIdx, !!m.part4Boost) : { chance: 65, matches: 2, clashed: false, casRate: 20 };
      const legWin = (Math.random() * 100) < legOdds.chance;
      if (S.legendary && S.legendary.active && S.legendary.active.questId === m.legendaryQuestId) {
        S.legendary.active.inProgress = false;
      }
      if (legWin && qDef) {
        hero.missionsCompleted = (hero.missionsCompleted || 0) + 1;
        checkHeroEpithet(hero, summaryLines);
        grantHeroXP(hero, m.stageIdx === 4 ? 120 : 45);
        if (m.stageIdx >= 4) {
          if (!S.legendary.completed.includes(qDef.artifactId)) S.legendary.completed.push(qDef.artifactId);
          if (qDef.id === "leg_vespera") S.legendary.vesperaDone = true;
          S.legendary.active = null;
          S.gold += 200; S.intel += 4;
          if (!META.artifacts) META.artifacts = {};
          META.artifacts[qDef.artifactId] = { unlockedAt: Date.now(), heroName: hero.name, week: S.week };
          saveMetaProfile(true);
          const classRelics = LEGENDARY_QUESTS.filter(q => !q.secret);
          if (classRelics.every(q => META.artifacts[q.artifactId])) unlockSecretMedal("master_of_relics");
          const msg = `🏆 LEGENDARY ARTIFACT CLAIMED: ${qDef.artifactIcon} ${qDef.artifactName}! (${qDef.passiveTag}) +200g, +4 Intel!`;
          summaryLines.push(msg); addLog(msg, "#ffe58f");
          pushMissionReport(hero, m, "win", legOdds, `${qDef.artifactIcon} ${qDef.artifactName} (+200g, +4 Intel)`);
          if (typeof showSystemToast === "function") {
            showSystemToast("LEGENDARY ARTIFACT CLAIMED!", `${qDef.artifactIcon} ${qDef.artifactName}`, `${hero.name} completed <b>${qDef.title}</b>! ${qDef.passiveDesc}`);
          }
          SoundEngine.playSFX("victory");
        } else {
          if (S.legendary && S.legendary.active) {
            S.legendary.active.stageIdx = m.stageIdx + 1;
            S.legendary.active.retryAvailable = false;
          }
          const nextStg = qDef.stages[m.stageIdx + 1];
          const msg = `✨ ${hero.name} (${legOdds.chance}%) conquered ${m.title}! Unlocked ${nextStg ? nextStg.title : "next stage"} (+45 XP).`;
          summaryLines.push(msg); addLog(msg, "#ffe58f");
          pushMissionReport(hero, m, "win", legOdds, `Unlocked ${nextStg ? nextStg.title : "next stage"} (+45 XP)`);
          SoundEngine.playSFX("serve_good");
        }
      } else if (qDef) {
        const cas = handleOperativeCasualty(hero, m.fromSociety, m, legOdds, summaryLines);
        pushMissionReport(hero, m, cas === "none" ? "fail" : cas, legOdds, cas === "fallen" ? "Quest lost" : "Stage ready for retry");
        if (cas === "fallen" && m.stageIdx >= 4) {
          S.legendary.failed.push(qDef.id);
          S.legendary.active = null;
          const msg = `💔 ${qDef.title} was lost with ${hero.name}'s fall on the final stage.`;
          summaryLines.push(msg); addLog(msg, "#ff7878");
        } else {
          if (S.legendary && S.legendary.active) S.legendary.active.retryAvailable = true;
          const msg = `⚠️ ${hero.name} (${legOdds.chance}%) was forced back on ${m.title}. Regroup and retry when ready!`;
          summaryLines.push(msg); addLog(msg, "#ffba6b");
        }
      }
      continue;
    }

    const odds = calcMissionOdds(hero, m, false);
    const win = (Math.random() * 100) < odds.chance;

    if (win) {
      hero.missionsCompleted = (hero.missionsCompleted || 0) + 1;
      checkHeroEpithet(hero, summaryLines);
      if (S.stats) S.stats.missionsWon += 1;
      if (typeof recordMetaStat === "function") {
        recordMetaStat("totalMissionsWon", 1);
        if (m.hotLead) recordMetaStat("totalHotLeadsWon", 1);
        if (m.isChain) recordMetaStat("totalChainOpsWon", 1);
      }
      let rewardTxt = "";
      if (m.kind === "forage") {
        const springBonus = (getCurrentSeasonMod().forageBonus || 0);
        const qty = (odds.matches >= 2 ? 2 : 1) + springBonus;
        S.pantry[m.ingReward] = (S.pantry[m.ingReward] || 0) + qty;
        const ingObj = INGREDIENTS.find(g => g.id === m.ingReward);
        rewardTxt = `+${qty} ${ingObj ? ingObj.name : m.ingReward}${springBonus ? " (🌸 Spring!)" : ""}`;
        if (odds.matches >= 2) {
          const bonusG = Math.round(10 * diff.payoutMult);
          S.gold += bonusG; rewardTxt += `, +${bonusG}g`;
          if (typeof recordMetaStat === "function") recordMetaStat("totalGoldEarned", bonusG);
        }
      } else {
        const g = Math.round((m.goldReward || 0) * diff.payoutMult * (getCurrentSeasonMod().missionGoldMult || 1.0) * (hasMutator("shadow_ops") ? 1.25 : 1.0));
        if (g > 0) {
          S.gold += g; rewardTxt += `+${g}g `;
          if (typeof recordMetaStat === "function") recordMetaStat("totalGoldEarned", g);
        }
        if (m.kind === "risky_daily") {
          S.intel += 1; rewardTxt += `+1 🕵️ Intel `;
          if (typeof recordMetaStat === "function") recordMetaStat("totalIntelEarned", 1);
        }
        if (m.kind === "daily_cover") { adjustSuspicion(-1, `${hero.name} completed Daily Cover`); rewardTxt += `-1 Suspicion `; }
        if (m.kind === "counter_weekly") {
          const clr = diff.id === "easy" ? -4 : (diff.realLifeRules ? -2 : -3);
          adjustSuspicion(clr, `${hero.name} completed Counter-Op`);
          rewardTxt += `${clr} Suspicion `;
        }
        if (m.kind === "std_weekly" || m.kind === "chain_weekly") {
          const unlocked = INGREDIENTS.filter(x => x.reqTapLv <= S.taproomLv);
          const topIng = unlocked[unlocked.length - 1];
          const rQty = (m.kind === "chain_weekly" ? 3 : 2) + (Math.random() < 0.5 ? 1 : 0);
          S.pantry[topIng.id] = (S.pantry[topIng.id] || 0) + rQty;
          rewardTxt += `+${rQty} ${topIng.name} `;
        }
        if (m.kind === "bs_unlock_1") { S.bsUnlock1Done = true; rewardTxt += `(Reinforced Forge Unlocked!) `; }
        if (m.kind === "bs_unlock_2a") { S.bsUnlock2A = true; rewardTxt += `(Foundry Part 1 Complete!) `; }
        if (m.kind === "bs_unlock_2b") { S.bsUnlock2B = true; rewardTxt += `(Masterwork Foundry Unlocked!) `; }
        if (m.kind === "recon_30") { S.endgame.recon30Revealed = true; rewardTxt += `REVEALED STRENGTH: ${S.endgame.strengthTrait}! `; }
        if (m.kind === "recon_40") { S.endgame.recon40Revealed = true; rewardTxt += `REVEALED HAZARD: ${S.endgame.hazardWeakness}! `; }
      }
      // Hot Lead Rare Pantry Cache Bonus + Bonus Legendary Quest Discovery Roll!
      if (m.hotLead && m.hotLead.bonusIng > 0) {
        const unlocked = INGREDIENTS.filter(x => x.reqTapLv <= S.taproomLv);
        const topIng = unlocked[unlocked.length - 1] || INGREDIENTS[0];
        S.pantry[topIng.id] = (S.pantry[topIng.id] || 0) + m.hotLead.bonusIng;
        rewardTxt += `+${m.hotLead.bonusIng} ${topIng.name} (Hot Lead) `;
      }
      if (m.hotLead) S.hotLeadWonThisWeek = true;
      // Two-Stage Chain Operation Unlock (~40% on completed Weekly / Society Heists!)
      let chainNote = "";
      if ((m.kind === "std_weekly" || m.kind === "society_weekly") && m.chainTitle && Math.random() < 0.42) {
        if (!Array.isArray(S.pendingChainOps)) S.pendingChainOps = [];
        if (S.pendingChainOps.length < 2) {
          S.pendingChainOps.push({
            title: m.chainTitle,
            brief: m.chainBrief,
            region: m.region,
            landmark: m.landmark,
            societyOnly: !!m.societyOnly
          });
          chainNote = ` • 🔗 Unlocked Chain Op next week!`;
        }
      }
      const lvUp = grantHeroXP(hero, m.xp);
      const debrief = pushMissionReport(hero, m, "win", odds, `${rewardTxt.trim()}${lvUp ? ` • Lv.${hero.lv}!` : ""}${chainNote}`);
      const line = `✅ ${debrief}`;
      summaryLines.push(line); addLog(line, "#72e698");
    } else {
      if (typeof recordMetaStat === "function") recordMetaStat("totalMissionsFailed", 1);
      if (m.kind === "risky_daily") adjustSuspicion(1, `Botched ${m.title}`);
      if (diff.realLifeRules && (m.kind === "std_weekly" || m.kind === "chain_weekly" || m.kind === "recon_30" || m.kind === "recon_40")) {
        adjustSuspicion(1, `Compromised weekly operation`);
      }
      const casRes = handleOperativeCasualty(hero, m.fromSociety, m, odds, summaryLines);
      if (casRes === "fallen") {
        pushMissionReport(hero, m, "fallen", odds, "Operative Fallen");
      } else {
        if (!diff.realLifeRules) grantHeroXP(hero, Math.round(m.xp * 0.30));
        if (!diff.realLifeRules && (m.kind === "recon_30" || m.kind === "recon_40")) {
          if (m.kind === "recon_30") S.endgame.recon30Revealed = true;
          if (m.kind === "recon_40") S.endgame.recon40Revealed = true;
          adjustSuspicion(2, "Emergency Intel Fallback extraction");
          const traitMsg = m.kind === "recon_30" ? `Strength: ${S.endgame.strengthTrait}` : `Hazard: ${S.endgame.hazardWeakness}`;
          const debrief = pushMissionReport(hero, m, casRes === "injured" ? "injured" : "fail", odds, `Emergency Intel: ${traitMsg} (+2 Susp)`);
          const fbLine = `⚠️ ${debrief}`;
          summaryLines.push(fbLine); addLog(fbLine, "#f3c852");
        } else {
          const debrief = pushMissionReport(hero, m, casRes === "injured" ? "injured" : "fail", odds, casRes === "injured" ? "Injured 3d" : "Aborted");
          const fLine = `${casRes === "injured" ? "🩹" : "❌"} ${debrief}`;
          summaryLines.push(fLine); addLog(fLine, "#ff9494");
        }
      }
    }
  }
}

/* ============================================================================
   PHASE 4: CAMPUS UPGRADES, WEEKEND BANDS, BLACKSMITH & 6-STALL STABLES
   ============================================================================ */
function getUpgradePrice(baseCost) {
  return Math.round(baseCost * getDiff().costMult);
}

function buyUpgrade(upgKey) {
  if (!S || S.phase !== "setup") return;
  const diff = getDiff();
  if (upgKey === "tap_brass" && S.tapTier === 1 && S.taproomLv >= 2) {
    const cost = getUpgradePrice(160);
    if (S.gold < cost) return;
    S.gold -= cost; S.tapTier = 2;
    SoundEngine.playSFX("coin");
    addLog(diff.realLifeRules ? `Installed Pressurized Brass Tap (Widened Pour Zones)!` : `Installed Pressurized Brass Tap (Auto-Good Pour Floor)! Full Bar Staff is now unlocked!`, "#72e698");
  } else if (upgKey === "bar_staff" && !S.barStaffHired && S.tapTier >= 2) {
    const cost = getUpgradePrice(360);
    if (S.gold < cost) return;
    S.gold -= cost; S.barStaffHired = true;
    resetBarStaffPositions();
    SoundEngine.playSFX("victory");
    addLog(`🍻 Hired Full Bar Staff (Tessa, Elena & Bram)! Your tavern now auto-serves every table & standing spot — even at 3× speed!`, "#ffe58f");
  } else if (upgKey === "tap_alch" && S.tapTier === 2 && S.barStaffHired && S.taproomLv >= 3 && !diff.realLifeRules) {
    const cost = getUpgradePrice(950);
    if (S.gold < cost) return;
    S.gold -= cost; S.tapTier = 3;
    SoundEngine.playSFX("victory");
    addLog(`Installed Master Alchemist Tap! Bar Staff now serve 100% PERFECT (+25% speed) & manual tap auto-infuses Gold Perfect!`, "#ffe58f");
  } else if (upgKey === "stage" && !S.stageBuilt && S.week >= 2) {
    const cost = getUpgradePrice(240);
    if (S.gold < cost) return;
    S.gold -= cost; S.stageBuilt = true;
    refreshBandOffers();
    SoundEngine.playSFX("coin");
    addLog(`Built Live Music Stage! Bards & Weekend Bands unlocked!`, "#ffe58f");
    if (typeof showTutorialPopup === "function") showTutorialPopup("stage_bands");
  } else if (upgKey === "stables" && !S.stablesBuilt && S.taproomLv >= 2) {
    const cost = getUpgradePrice(400);
    if (S.gold < cost) return;
    S.gold -= cost; S.stablesBuilt = true;
    refreshHorseMarket();
    SoundEngine.playSFX("horse");
    addLog(`Built 6-Stall Courtyard Warhorse Stables! Knights, Cavaliers & Breeding unlocked!`, "#72e698");
    if (typeof showTutorialPopup === "function") showTutorialPopup("stables_breeding");
  } else if (upgKey === "bs_1" && S.blacksmithLv === 0) {
    const cost = getUpgradePrice(320);
    if (S.gold < cost) return;
    S.gold -= cost; S.blacksmithLv = 1;
    SoundEngine.playSFX("anvil");
    generateWeeklyBoard();
    addLog(`Built Courtyard Blacksmith Stage 1 (+5% Global Mission Success)!`, "#72e698");
    if (typeof showTutorialPopup === "function") showTutorialPopup("forge_blacksmith");
  } else if (upgKey === "bs_2" && S.blacksmithLv === 1 && S.bsUnlock1Done && S.taproomLv >= 3) {
    const cost = getUpgradePrice(950);
    if (S.gold < cost) return;
    S.gold -= cost; S.blacksmithLv = 2;
    SoundEngine.playSFX("anvil");
    generateWeeklyBoard();
    addLog(`Built Reinforced Forge Stage 2 (+10% Global Mission Success)!`, "#ffe58f");
  } else if (upgKey === "bs_3" && S.blacksmithLv === 2 && S.bsUnlock2B && S.taproomLv >= 5) {
    const cost = getUpgradePrice(diff.realLifeRules ? 2400 : 1800);
    if (S.gold < cost) return;
    S.gold -= cost; S.blacksmithLv = 3;
    SoundEngine.playSFX("anvil");
    addLog(`Built Masterwork Foundry Stage 3 (+15% Global Mission Success)!`, "#ffe58f");
  }
  if (typeof preloadCampaignAssets === "function") preloadCampaignAssets(S);
  saveActiveRun();
}

function refreshBandOffers() {
  if (!S) return;
  const pool = BANDS.filter(b => !b.secret).slice();
  const picks = [];
  if (S.secrets && S.secrets.cobaltChoirUnlocked) {
    picks.push("cobalt_choir");
  }
  while (picks.length < 3 && pool.length) {
    picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id);
  }
  S.bandOffers = picks;
  S.bookedBand = null;
}

function bookWeekendBand(bandId) {
  if (!S || !S.stageBuilt || S.bookedBand || S.dayIdx > 4) return;
  const band = BANDS.find(b => b.id === bandId);
  if (!band) return;
  const fee = Math.round(getUpgradePrice(band.fee) * (getCurrentSeasonMod().bandFeeMult || 1.0));
  if (S.gold < fee) { addLog(`Need ${fee}g to book ${band.name}.`, "#ff9494"); return; }
  S.gold -= fee;
  S.bookedBand = band.id;
  if (S.stats) S.stats.bandsHosted += 1;
  if (S.secrets) {
    if (!Array.isArray(S.secrets.bandsBookedSet)) S.secrets.bandsBookedSet = [];
    if (!band.secret && !S.secrets.bandsBookedSet.includes(band.id)) S.secrets.bandsBookedSet.push(band.id);
    if (band.id === "cobalt_choir") unlockSecretMedal("cobalt_choir");
    if (!S.secrets.cobaltChoirUnlocked && S.secrets.bandsBookedSet.length >= 3 && S.taproomLv >= 4) {
      S.secrets.cobaltChoirUnlocked = true;
      addLog(`🎼 SECRET BAND UNLOCKED: "The Cobalt Choir" will appear on your next weekly Band Board!`, "#e6a8ff");
      if (typeof showSystemToast === "function") {
        showSystemToast("SECRET ENCORE BAND UNLOCKED", "🎼 The Cobalt Choir", "Having hosted 3 touring bands at Tavern Renown IV+, a legendary rebel choir has offered to perform next week!");
      }
    }
  }
  if (typeof preloadCampaignAssets === "function") preloadCampaignAssets(S);
  SoundEngine.playSFX("coin");
  addLog(`Booked ${band.name} (${fee}g) for Thursday, Friday & Saturday!`, "#ffe58f");
  saveActiveRun();
}

function getHorseVal(stars) {
  const clamped = Math.max(0, Math.min(5, Math.round(stars * 2) / 2));
  return HORSE_TIERS.find(t => t.stars === clamped) || HORSE_TIERS[0];
}
function makeMarketHorse(maxStars, gender, extraUsed = null) {
  const steps = Math.round(maxStars * 2);
  const stars = Math.floor(Math.random() * (steps + 1)) * 0.5;
  const val = getHorseVal(stars);
  const name = pickUniqueHorseName(extraUsed);
  if (extraUsed) extraUsed.add(name);
  return {
    id: nextUid("hrs"),
    name,
    gender, stars, gen: 1, buyPrice: val.buy, sellPrice: val.sell,
    breeding: false, gen1: [], gen2: [], gen3: []
  };
}
function refreshHorseMarket() {
  if (!S || !S.stablesBuilt) return;
  const capStars = S.taproomLv >= 3 ? 3.0 : 2.0;
  const batchUsed = new Set();
  S.horseMarket = [
    makeMarketHorse(capStars, "M", batchUsed), makeMarketHorse(capStars, "M", batchUsed),
    makeMarketHorse(capStars, "F", batchUsed), makeMarketHorse(capStars, "F", batchUsed)
  ];
}
function buyMarketHorse(hId) {
  if (!S || !S.stablesBuilt) return;
  if (S.horses.length + S.breedingPairs.length >= 6) { addLog("All 6 Stable stalls are occupied or reserved!", "#ff9494"); return; }
  const idx = S.horseMarket.findIndex(h => h.id === hId);
  if (idx < 0) return;
  const h = S.horseMarket[idx];
  if (S.gold < h.buyPrice) { addLog(`Need ${h.buyPrice}g to buy ${h.name}.`, "#ff9494"); return; }
  S.gold -= h.buyPrice;
  S.horseMarket.splice(idx, 1);
  S.horses.push(h);
  SoundEngine.playSFX("horse");
  addLog(`Purchased ${h.stars.toFixed(1)}★ ${h.gender === "M" ? "Stallion" : "Mare"} ${h.name} (${h.buyPrice}g).`, "#72e698");
  saveActiveRun();
}
function sellHorse(hId) {
  if (!S) return;
  const idx = S.horses.findIndex(h => h.id === hId);
  if (idx < 0) return;
  const h = S.horses[idx];
  if (h.breeding) { addLog(`${h.name} is locked during breeding.`, "#ff9494"); return; }
  S.horses.splice(idx, 1);
  S.gold += h.sellPrice;
  SoundEngine.playSFX("coin");
  addLog(`Sold ${h.stars.toFixed(1)}★ ${h.name} for ${h.sellPrice}g.`, "#ffe58f");
  saveActiveRun();
}
function getAllAncestors3Gen(h) {
  return new Set([...(h.gen1 || []), ...(h.gen2 || []), ...(h.gen3 || [])]);
}
function canBreedHorses(h1, h2) {
  if (!h1 || !h2 || h1.id === h2.id) return { ok: false, reason: "Select two horses." };
  if (h1.gender === h2.gender) return { ok: false, reason: "Requires 1 Stallion (♂) and 1 Mare (♀)." };
  if (h1.breeding || h2.breeding) return { ok: false, reason: "Already breeding." };
  if (S.breedingPairs.length >= 2) return { ok: false, reason: "Max 2 simultaneous breeding pairs." };
  if (S.horses.length + S.breedingPairs.length >= 6) return { ok: false, reason: "Requires 1 open stall reserved for the foal." };
  const a1 = getAllAncestors3Gen(h1), a2 = getAllAncestors3Gen(h2);
  if (a1.has(h2.id) || a2.has(h1.id)) return { ok: false, reason: "Blocked: Direct 3-generation ancestor!" };
  for (const anc of a1) if (a2.has(anc)) return { ok: false, reason: "Blocked: Shared ancestor within 3 generations!" };
  return { ok: true, reason: "Unrelated bloodlines ready." };
}
function startHorseBreeding(idA, idB) {
  if (!S || !S.stablesBuilt) return;
  const hA = S.horses.find(h => h.id === idA), hB = S.horses.find(h => h.id === idB);
  const chk = canBreedHorses(hA, hB);
  if (!chk.ok) { addLog(chk.reason, "#ff9494"); return; }
  const sire = hA.gender === "M" ? hA : hB, dam = hA.gender === "F" ? hA : hB;
  sire.breeding = true; dam.breeding = true;
  S.breedingPairs.push({ id: nextUid("pair"), sireId: sire.id, damId: dam.id, daysLeft: 3 });
  SoundEngine.playSFX("horse");
  addLog(`Started 3-day breeding: ${sire.name} (${sire.stars.toFixed(1)}★) × ${dam.name} (${dam.stars.toFixed(1)}★).`, "#72e698");
  saveActiveRun();
}
function resolveHorseBreeding(summaryLines) {
  if (!S || !S.stablesBuilt) return;
  const stablehands = S.guild.filter(h => !h.missionId && h.injuredDays === 0 && h.station === "stables");
  let pairHandIdx = 0;

  for (let i = S.breedingPairs.length - 1; i >= 0; i--) {
    const bp = S.breedingPairs[i];
    bp.daysLeft -= 1;
    if (bp.daysLeft > 0) continue;

    S.breedingPairs.splice(i, 1);
    const sire = S.horses.find(h => h.id === bp.sireId), dam = S.horses.find(h => h.id === bp.damId);
    if (sire) sire.breeding = false;
    if (dam) dam.breeding = false;
    if (!sire || !dam) continue;

    const hand = stablehands[pairHandIdx++] || null;
    const survAligned = hand && hand.traits.includes("Survival");
    let weights = [15, 25, 30, 20, 10];
    if (survAligned) weights = [5, 15, 35, 28, 17];
    else if (hand)   weights = [10, 20, 32, 25, 13];

    const avg = Math.round(((sire.stars + dam.stars) / 2) * 2) / 2;
    if (!getDiff().realLifeRules && hand && avg <= 1.5) {
      weights = [Math.max(2, weights[0] - 5), Math.max(5, weights[1] - 5), weights[2], weights[3] + 6, weights[4] + 4];
    }

    const r = Math.random() * 100;
    const mods = [-1.0, -0.5, 0.0, 0.5, 1.0];
    let acc = 0, delta = 0;
    for (let k = 0; k < 5; k++) { acc += weights[k]; if (r < acc) { delta = mods[k]; break; } }

    const foalStars = Math.max(0.0, Math.min(5.0, avg + delta));
    const foalGen = Math.max(sire.gen || 1, dam.gen || 1) + 1;
    const val = getHorseVal(foalStars);
    const foal = {
      id: nextUid("foal"),
      name: pickUniqueHorseName(),
      gender: Math.random() < 0.5 ? "M" : "F",
      stars: foalStars, gen: foalGen, buyPrice: val.buy, sellPrice: val.sell, breeding: false,
      gen1: [sire.id, dam.id],
      gen2: [...(sire.gen1 || []), ...(dam.gen1 || [])],
      gen3: [...(sire.gen2 || []), ...(dam.gen2 || [])]
    };

    if (S.horses.length < 6) {
      S.horses.push(foal);
      const msg = `🐎 Foal Born! ${foal.name} (Gen ${foal.gen} · ${foal.stars.toFixed(1)}★ ${foal.gender === "M" ? "♂" : "♀"}, Resale: ${foal.sellPrice}g).`;
      summaryLines.push(msg); addLog(msg, "#ffe58f");
    } else {
      S.gold += foal.sellPrice;
      const msg = `🐎 Foal Born (Gen ${foal.gen} · ${foal.stars.toFixed(1)}★) — Stables full, sold for +${foal.sellPrice}g!`;
      summaryLines.push(msg); addLog(msg, "#ffe58f");
    }
    if (typeof checkAllAchievements === "function") checkAllAchievements();
  }
}

/* ============================================================================
   PHASE 3: PETAL & THORN, WEEK 12 COUP FINALE & 12:00 AM MIDNIGHT END-OF-DAY
   ============================================================================ */
function initiateIntoSociety(heroId) {
  if (!S || S.taproomLv < 3) return;
  const initCnt = S.society.initiatedCountThisWeek || (S.society.initiatedThisWeek ? 1 : 0);
  if (initCnt >= 2) { addLog("Max 2 Petal & Thorn initiations per calendar week.", "#ff9494"); return; }
  if (S.society.active.length >= 5) { addLog("All 5 Active Thornbound seats are filled.", "#ff9494"); return; }
  const idx = S.guild.findIndex(h => h.id === heroId);
  if (idx < 0) return;
  const h = S.guild[idx];
  if (h.lv < 7) { addLog(`${h.name} must reach Level 7 to join Petal and Thorn.`, "#ff9494"); return; }
  if (h.missionId || h.injuredDays > 0) { addLog(`${h.name} must be idle and healthy.`, "#ff9494"); return; }

  S.guild.splice(idx, 1);
  h.station = "sanctum";
  h.restDays = 0;
  S.society.active.push(h);
  S.society.initiatedCountThisWeek = initCnt + 1;
  S.society.initiatedThisWeek = S.society.initiatedCountThisWeek >= 2;
  SoundEngine.playSFX("society");
  generateWeeklyBoard();
  addLog(`🌹 Initiated Lv.${h.lv} ${h.name} into Petal and Thorn (${S.society.active.length}/5 Active)! Freed 1 Guild slot.`, "#ff9ebb");
  saveActiveRun();
}

function retireSocietyMember(heroId) {
  if (!S) return;
  if (S.society.nonActive.length >= 5) { addLog("Non-Active Society roster capped at 5.", "#ff9494"); return; }
  const idx = S.society.active.findIndex(h => h.id === heroId);
  if (idx < 0) return;
  const h = S.society.active[idx];
  if (h.missionId) { addLog("Cannot retire an operative while away on a mission.", "#ff9494"); return; }
  S.society.active.splice(idx, 1);
  S.society.nonActive.push(h);
  addLog(`Moved ${h.name} permanently to Non-Active Cover (+${getDiff().nonActiveGold}g/day).`, "#b98df0");
  saveActiveRun();
}

function generateFinaleDayMissions() {
  if (!S || !isFinaleMode()) return;
  const rl = getDiff().realLifeRules;
  const sTrait = S.endgame.strengthTrait;
  const wHazard = S.endgame.hazardWeakness;
  const others = TRAITS.filter(t => t !== sTrait && t !== wHazard);
  const titles = [
    "Sever Garrison Telegraph", "Bribe Gate Captains", "Sabotage Artillery Convoy",
    "Intercept Marshal Dispatches", "Arm Underground Cell", "Infiltrate Treasury Vault",
    "Seize Signal Tower", "Turn Palace Quartermaster", "Collapse Supply Bridge", "Secure Safe-House Network"
  ];
  const finCfg = {
    easy:     { base: 34, casBase: 14, casClash: 36 },
    normal:   { base: 32, casBase: 20, casClash: 48 },
    hard:     { base: 26, casBase: 26, casClash: 58 },
    reallife: { base: 22, casBase: 32, casClash: 68 }
  }[S.diffId] || { base: 32, casBase: 20, casClash: 48 };
  const dayNum = Math.max(1, (S.week - FINALE_WEEK) * 7 + S.dayIdx + 1);
  S.endgame.finaleMissionsToday = [0, 1].map(slot => {
    const t2 = others[Math.floor(Math.random() * others.length)] || TRAITS[0];
    return {
      id: `fin_d${dayNum}_s${slot}`,
      title: `Day ${dayNum} Op #${slot + 1}: ${titles[(dayNum * 2 + slot) % titles.length]}`,
      baseRate: finCfg.base,
      reqTraits: [sTrait, t2],
      hazard: Math.random() < 0.65 ? wHazard : others[(slot + 1) % others.length],
      casBase: finCfg.casBase, casClash: finCfg.casClash,
      heroId: null, briefing: false
    };
  });
}

function assignFinaleOperative(slotIdx, heroId, toggleBriefing = false) {
  if (!S || !isFinaleMode() || S.phase !== "setup") return;
  const op = S.endgame.finaleMissionsToday[slotIdx];
  if (!op) return;
  if (toggleBriefing) {
    if (getDiff().realLifeRules) return;
    if (op.briefing) { op.briefing = false; S.intel += 3; }
    else if (S.intel >= 3) { op.briefing = true; S.intel -= 3; }
    else { addLog("Need 3 🕵️ Whispered Intel for a +10% Tactical Briefing.", "#ff9494"); }
    saveActiveRun();
    return;
  }
  S.endgame.finaleMissionsToday.forEach((o, i) => { if (i !== slotIdx && o.heroId === heroId) o.heroId = null; });
  op.heroId = heroId || null;
  saveActiveRun();
}

function resolveFinaleDayAt8PM(lines) {
  const diff = getDiff();
  const rl = diff.realLifeRules;
  const maxCap = 100;
  const winGain = 4;
  const lossPen = rl ? 7 : (S.diffId === "easy" ? 4 : 5);

  // Decrement existing rest timers FIRST, then apply fresh 1-day rest to today's dispatched heroes
  S.society.active.forEach(h => {
    if (h.restDays > 0) h.restDays -= 1;
    if (h.injuredDays > 0) h.injuredDays -= 1;
  });

  S.endgame.finaleMissionsToday.forEach(op => {
    const hero = S.society.active.find(h => h.id === op.heroId);
    if (!hero) {
      S.endgame.overthrowProb = Math.max(0, S.endgame.overthrowProb - lossPen);
      const msg = `❌ ${op.title} unstaffed (Forfeit: -${lossPen}% → ${S.endgame.overthrowProb}%).`;
      lines.push(msg); addLog(msg, "#ff9494");
      return;
    }
    const odds = calcMissionOdds(hero, op, op.briefing);
    hero.restDays = 1; // Universal 1-day rest cooldown tomorrow!
    let succeeded = (Math.random() * 100) < odds.chance;
    // Whisperwind Longbow Legendary Passive: first failed Finale op each week auto-retries cleanly!
    if (!succeeded && hasRelic("whisperwind_bow") && S.legendary && S.legendary.bowRetryWeek !== S.week) {
      S.legendary.bowRetryWeek = S.week;
      succeeded = (Math.random() * 100) < odds.chance;
      lines.push(`🏹 Whisperwind Longbow loosed a second volley for ${hero.name} on ${op.title} — ${succeeded ? "STRUCK TRUE!" : "narrowly missed."}`);
    }
    if (succeeded) {
      S.endgame.overthrowProb = Math.min(maxCap, S.endgame.overthrowProb + winGain);
      const msg = `✅ ${hero.name} (${odds.chance}%) WON ${op.title}! (+${winGain}% → ${S.endgame.overthrowProb}%)`;
      lines.push(msg); addLog(msg, "#72e698");
    } else {
      S.endgame.overthrowProb = Math.max(0, S.endgame.overthrowProb - lossPen);
      const msg = `❌ ${hero.name} (${odds.chance}%) FAILED ${op.title} (-${lossPen}% → ${S.endgame.overthrowProb}%).`;
      lines.push(msg); addLog(msg, "#ff9494");
      handleOperativeCasualty(hero, true, op, odds, lines);
    }
  });
}

function endShiftAt8PM() {
  if (!S || S.phase === "eod" || S.phase === "gameover") return;
  S.phase = "eod";
  S.patrons = [];
  holdState.active = false;
  holdState.latched = false;
  barkeepAnim.pose = "idle";
  if (S.barStaffHired) resetBarStaffPositions();
  const diff = getDiff();
  const lines = [];

  if (!isFinaleMode()) {
    lines.push(`🍺 Service Summary: Served <b>${S.dailyStats.served}</b> guests (+${S.dailyStats.salesGold}g sales, +${S.dailyStats.tipGold}g tips, +${S.dailyStats.intelEarned} 🕵️ Intel${S.dailyStats.walkouts ? `, ${S.dailyStats.walkouts} walkouts` : ""}).`);

    // Resolve Bar Campus Idle Stations (GDD v2.0 Recalibrated Stipend Economy +12 XP/day)
    let campusGold = 0;
    let coverAlignedCount = 0;
    const unlockedIngs = INGREDIENTS.filter(g => g.reqTapLv <= S.taproomLv);

    S.guild.forEach(h => {
      if (h.missionId) return;
      if (h.injuredDays > 0) { h.injuredDays -= 1; return; }
      const choirMult = (isWeekendBandActive() && S.bookedBand === "cobalt_choir") ? 1.25 : 1.0;
      grantHeroXP(h, Math.round(18 * choirMult));
      const st = h.station || "floor";
      if (st === "garden") {
        const pick = unlockedIngs[Math.floor(Math.random() * unlockedIngs.length)] || unlockedIngs[0];
        S.pantry[pick.id] = (S.pantry[pick.id] || 0) + 1;
        const aligned = h.traits.includes("Survival") || h.traits.includes("Education");
        const g = aligned ? Math.round(2 * diff.payoutMult) : 0;
        campusGold += g;
        lines.push(`🌱 ${h.name} harvested +1 ${pick.name}${g ? ` (+${g}g)` : ""}.`);
        // SECRET RECIPE #2: Alchemist Lv.5+ tending Herb Garden during Autumn discovers Cobalt Nightcap!
        if (h.clsId === "Alchemist" && h.lv >= 5 && typeof getGameSeasonId === "function" && getGameSeasonId(S.week) === "autumn") {
          unlockSecretRecipe("cobalt_nightcap", `${h.name} distilled autumn moon-herbs into a calming Cobalt Nightcap (Perfect pours to Regime Soldiers cool -1 Suspicion)!`);
        }
      } else if (st === "stage" && S.stageBuilt) {
        let base = 11;
        if (isWeekendBandActive() && S.bookedBand === "crows") base *= 2;
        campusGold += Math.round(base * diff.payoutMult);
        if (h.traits.includes("Charisma") || h.traits.includes("Stealth") || h.traits.includes("Education")) coverAlignedCount++;
      } else if (st === "forge" && S.blacksmithLv >= 1) {
        const aligned = h.traits.includes("Strength") || h.traits.includes("Education");
        campusGold += Math.round((aligned ? 18 : 12) * diff.payoutMult);
      } else if (st === "stables" && S.stablesBuilt) {
        const aligned = h.traits.includes("Survival");
        campusGold += Math.round((aligned ? 17 : 11) * diff.payoutMult);
      } else {
        const aligned = h.traits.includes("Strength") || h.traits.includes("Charisma");
        campusGold += Math.round((aligned ? 15 : 9) * diff.payoutMult);
        if (h.traits.includes("Charisma") || h.traits.includes("Stealth") || h.traits.includes("Education")) coverAlignedCount++;
      }
    });

    S.society.active.forEach(h => { if (!h.missionId && h.injuredDays > 0) h.injuredDays -= 1; });

    const nonActGold = S.society.nonActive.length * diff.nonActiveGold;
    let boardingGold = 0;
    if (S.stablesBuilt && diff.boardingPerStar > 0) {
      const spurBonus = hasRelic("astral_spurs") ? 1.0 : 0;
      S.horses.forEach(hr => { boardingGold += Math.max(2, Math.round((hr.stars + spurBonus) * diff.boardingPerStar)); });
    }
    const totalPassive = campusGold + nonActGold + boardingGold;
    if (totalPassive > 0) {
      S.gold += totalPassive;
      lines.push(`🏰 Campus & Passive Income: +${campusGold}g stations${nonActGold ? `, +${nonActGold}g Non-Active Society` : ""}${boardingGold ? `, +${boardingGold}g Stables boarding` : ""}.`);
    }

    // Idle Campus Cover: Easy (1+ hero, 100%), Normal (2+ heroes 100%, or 1 at 40%), Hard (2+ heroes at 50%), Real Life (disabled — must run active Cover/Counter-Ops!)
    if (S.suspicion > 0 && !diff.realLifeRules) {
      let coverCleared = false;
      if (diff.id === "easy" && coverAlignedCount >= 1) coverCleared = true;
      else if (diff.id === "normal" && (coverAlignedCount >= 2 || (coverAlignedCount === 1 && Math.random() < 0.40))) coverCleared = true;
      else if (diff.id === "hard" && coverAlignedCount >= 2 && Math.random() < 0.50) coverCleared = true;
      if (coverCleared) {
        adjustSuspicion(-1, "Campus Floor/Stage cover pacified patrols");
        lines.push(`🕵️ Idle Campus Cover cleared -1 Suspicion Segment.`);
      }
    }
    if (S.dayIdx === 6 && isWeekendBandActive() && (S.bookedBand === "velvet" || S.bookedBand === "lowtide" || S.bookedBand === "cobalt_choir") && S.suspicion > 0) {
      adjustSuspicion(-1, S.bookedBand === "cobalt_choir" ? "The Cobalt Choir's rebel anthem rallied the tavern" : "Weekend cover band dispersed Regime informants");
      lines.push(`🎸 Weekend Band Cover cleared -1 Suspicion Segment.`);
    }

    resolveCompletedMissions(lines);
    if (S.phase === "gameover") return;
    resolveHorseBreeding(lines);

    if (S.dayIdx === 6 && S.week >= 10 && S.week <= 11 && !diff.realLifeRules) {
      const weeksLeft = 11 - S.week;
      const needed = 5 - S.society.active.length;
      if (needed > 0 && S.endgame.week46WarnedWeek !== S.week) {
        S.endgame.week46WarnedWeek = S.week;
        const warnMsg = `⚠️ THORNBOUND WARNING: Petal & Thorn has ${S.society.active.length}/5 Active Thornbound with ${weeksLeft} week(s) left before Week 12!`;
        lines.push(warnMsg); addLog(warnMsg, "#ff6b6b");
      }
    }
  } else {
    resolveFinaleDayAt8PM(lines);
  }

  S.eodSummary = lines;
  // Record rolling 7-day Profit & Suspicion history for the EOD Sparkline Chart
  if (!Array.isArray(S.dailyHistory)) S.dailyHistory = [];
  const todayGold = (S.dailyStats ? (S.dailyStats.salesGold || 0) + (S.dailyStats.tipGold || 0) : 0);
  S.dailyHistory.push({
    tag: `W${S.week} ${DAYS_OF_WEEK[S.dayIdx]}`,
    gold: todayGold,
    susp: S.suspicion,
    served: S.dailyStats ? (S.dailyStats.served || 0) : 0
  });
  if (S.dailyHistory.length > 7) S.dailyHistory.shift();
  S.tavernIncident = null;
  if (typeof unlockAchievement === "function") unlockAchievement("first_shift");
  if (typeof checkAllAchievements === "function") checkAllAchievements();
  if (typeof recordMetaMax === "function") {
    recordMetaMax("bestSingleDayGold", todayGold);
    recordMetaMax("highestWeekReached", S.week || 1);
    recordMetaMax("highestTaproomLv", S.taproomLv || 1);
  }
  if (isWeekendBandActive() && typeof recordMetaStat === "function") recordMetaStat("totalBandsHosted", 1);
  saveActiveRun(); // Checkpoint BEFORE any optional ad/stipend
  if (typeof openModal === "function") openModal("modal-eod");
}

function claimNightlyStipend(choice) {
  if (!S || S.stipendClaimedToday || isFinaleMode() || getDiff().realLifeRules) return;
  S.stipendClaimedToday = true;
  if (choice === "gold") {
    const amt = getDiff().stipendGold || 15;
    S.gold += amt;
    S.eodSummary.push(`👑 Guildmaster's Daily Stipend Claimed: +${amt}g Bonus Tips!`);
    SoundEngine.playSFX("coin");
  } else {
    const unlocked = INGREDIENTS.filter(g => g.reqTapLv <= S.taproomLv);
    const pick = unlocked[unlocked.length - 1] || unlocked[0];
    S.pantry[pick.id] = (S.pantry[pick.id] || 0) + 1;
    S.eodSummary.push(`👑 Guildmaster's Daily Stipend Claimed: +1 ${pick.name}!`);
    SoundEngine.playSFX("serve_good");
  }
  saveActiveRun();
}

function getDistrictInfluenceStatus(d, st, forcePreFinale = false) {
  const s = st || S;
  if (!d || !s) return "fear";
  if (s.phase === "victory" || s.endlessMode) return "free";
  // During Weeks 51-52 Finale (after start prob is initialized), align district map state directly with live Coup Overthrow Probability!
  if (!forcePreFinale && typeof isFinaleMode === "function" && isFinaleMode(s)) {
    const prob = (s.endgame && typeof s.endgame.overthrowProb === "number") ? s.endgame.overthrowProb : 25;
    const thresholds = {
      outskirts:     { ready: 0,  stir: 0  },
      millbrook:     { ready: 25, stir: 10 },
      whisper_ridge: { ready: 42, stir: 22 },
      harbor:        { ready: 58, stir: 36 },
      garrison:      { ready: 72, stir: 52 },
      citadel:       { ready: 85, stir: 68 }
    };
    const th = thresholds[d.id] || { ready: 60, stir: 35 };
    if (prob >= th.ready) return "ready";
    if (prob >= th.stir) return "stirring";
    return "fear";
  }
  return d.statusFn ? d.statusFn(s) : "fear";
}

function getKingdomInfluenceSummary(st, forcePreFinale = false) {
  const s = st || S;
  const districts = (typeof KINGDOM_DISTRICTS !== "undefined") ? KINGDOM_DISTRICTS : [];
  let readyCnt = 0, stirCnt = 0, fearCnt = 0, freeCnt = 0;
  let mapBonus = 0;
  districts.forEach(d => {
    const status = getDistrictInfluenceStatus(d, s, forcePreFinale);
    if (status === "free") freeCnt++;
    else if (status === "ready") { readyCnt++; if (d.id !== "citadel") mapBonus += 3; }
    else if (status === "stirring") { stirCnt++; if (d.id !== "citadel") mapBonus += 1; }
    else fearCnt++;
  });
  const diff = (typeof DIFFICULTIES !== "undefined" && s && DIFFICULTIES[s.diffId]) ? DIFFICULTIES[s.diffId] : (typeof getDiff === "function" ? getDiff() : { id: "normal", realLifeRules: false });
  let coupOdds = 0;
  if (s && (s.phase === "victory" || s.endlessMode)) {
    coupOdds = 100;
  } else if (!forcePreFinale && s && typeof isFinaleMode === "function" && isFinaleMode(s)) {
    coupOdds = Math.round((s.endgame && typeof s.endgame.overthrowProb === "number") ? s.endgame.overthrowProb : 25);
  } else if (s) {
    // Exact same formula used when Week 12 Coup Finale starts — Map Influence directly drives your starting Coup %!
    const baseMap = { easy: 10, normal: 7, hard: 4, reallife: 2 };
    let p = (baseMap[s.diffId] ?? 7) + mapBonus;
    if (!diff.realLifeRules) {
      const cleanZero = s.diffId === "hard" ? 8 : 10;
      const cleanLow  = s.diffId === "hard" ? 3 : 4;
      if ((s.suspicion || 0) === 0) p += cleanZero;
      else if ((s.suspicion || 0) <= 4) p += cleanLow;
    }
    const compRelics = (s.legendary && Array.isArray(s.legendary.completed)) ? s.legendary.completed : [];
    let relicStart = 0;
    compRelics.forEach(artId => {
      relicStart += (artId === "first_cobalt_rose" ? 10 : 8);
    });
    if (compRelics.includes("cipher_codex") && (s.intel || 0) > 0) {
      relicStart += Math.min(10, s.intel * 2);
    }
    const secretBonus = Math.min(8, s.secrets ? (s.secrets.strangerCoupBonus || 0) : 0) + (s.secrets && s.secrets.candleVowUsed ? 4 : 0);
    const extCoupBonus = (s && Array.isArray(s.courtyardRenovations) && s.courtyardRenovations.includes("ext_cobalt_garden")) ? 3 : 0;
    const sanctumBonus = getSanctumCoupBonus(s) + (hasMutator("shadow_ops", s) ? 4 : 0) + extCoupBonus;
    coupOdds = Math.min(85, Math.max(0, Math.round(p + relicStart + secretBonus + sanctumBonus)));
  }
  return { total: districts.length, readyCnt, stirCnt, fearCnt, freeCnt, mapBonus, coupOdds };
}

function resolveWeek52Coup() {
  const diff = getDiff();
  const prob = S.endgame.overthrowProb;
  const goldenDawn = !!(S.legendary && S.legendary.vesperaDone);
  const finishWin = (baseTitle, baseDetail) => {
    const vespDead = !!S.vesperaDead;
    if (goldenDawn) {
      unlockSecretMedal("golden_dawn");
      const gdLine = vespDead
        ? `${baseDetail} With Vespera's First Cobalt Rose blooming atop the Sanctum in her memory, the noble houses rallied bloodlessly to honor her sacrifice and rebuild the kingdom!`
        : `${baseDetail} With Vespera's First Cobalt Rose blooming atop the Sanctum, the noble houses rallied bloodlessly to rebuild the kingdom!`;
      triggerCampaignEnd(true, "🌅 GOLDEN DAWN — TRUE LIBERATION!", gdLine);
    } else {
      const winLine = vespDead
        ? `${baseDetail} At dawn, a single cobalt rose is laid beside Vespera's courtyard statue — her hidden plans saw the realm freed at last.`
        : baseDetail;
      triggerCampaignEnd(true, baseTitle, winLine);
    }
  };
  if (!diff.realLifeRules && prob >= 85) {
    finishWin("🌹 DECISIVE OVERTHROW VICTORY!", `With ${prob}% Overthrow Probability (≥85% Decisive Threshold), Petal and Thorn toppled the militant Regime without contest!`);
    return;
  }
  if (!diff.realLifeRules && prob < 25) {
    triggerCampaignEnd(false, "⛓️ UPRISING CRUSHED (<25%)", `At only ${prob}% Overthrow Probability, the conspiracy lacked the momentum to breach the Capitol.`);
    return;
  }
  const roll = Math.floor(Math.random() * 100) + 1;
  if (roll <= prob) {
    finishWin("🌹 THE REGIME HAS FALLEN!", `Final Coup Roll: ${roll} vs. ${prob}% Overthrow Probability — SUCCESS! The Cobalt Chicken liberated the realm!`);
  } else {
    triggerCampaignEnd(false, "⛓️ FINAL COUP DEFEATED", `Final Coup Roll: ${roll} vs. ${prob}% Overthrow Probability — FAILED. The Regime garrison held the palace.`);
  }
}

function triggerCampaignEnd(won, title, detail) {
  if (!S) return;
  S.phase = "gameover";
  if (won) {
    META.victories[S.diffId] = (META.victories[S.diffId] || 0) + 1;
    if (S.diffId === "hard" || S.diffId === "reallife") META.realLifeUnlocked = true;
    if (typeof unlockAchievement === "function") unlockAchievement("liberator");
    if ((S.society.fallen || []).length === 0) unlockSecretMedal("bloodless_coup");
    if ((S.peakSuspicion || 0) <= 2) unlockSecretMedal("ghost_innkeeper");
    saveMetaProfile();
    SoundEngine.playSFX("victory");
  } else {
    SoundEngine.playSFX("defeat");
  }
  if (typeof recordCampaignResult === "function") recordCampaignResult(won, title, S);
  hasLiveCampaign = false;
  safeRemoveStorage("year_of_thorns_active_run");
  if (typeof showGameOverModal === "function") showGameOverModal(won, title, detail);
}

function enterEndlessMode() {
  if (!S) return;
  S.endlessMode = true;
  S.week = Math.max(13, (S.week || 12) + 1);
  S.dayIdx = 0;
  S.phase = "setup";
  S.room = "taproom";
  S.suspicion = 0;
  S.shiftElapsed = 0;
  S.patrons = [];
  S.activeMissions = [];
  S.stipendClaimedToday = false;
  S.hiredToday = false;
  S.eventsThisWeek = 0;
  [...(S.guild || []), ...(S.society && S.society.active ? S.society.active : [])].forEach(h => { if (h) h.missionId = null; });
  if (S.legendary && S.legendary.active) S.legendary.active = null;
  refreshSundayRecruits();
  generateDailyBoard();
  generateWeeklyBoard();
  if (S.stageBuilt) refreshBandOffers();
  if (S.stablesBuilt) refreshHorseMarket();
  hasLiveCampaign = true;
  addLog(`👑 LIBERATED ENDLESS MODE BEGINS (Week ${S.week})! The Regime is gone (0 Suspicion forever). Keep pouring ales, hosting bands, breeding 5★ horses, and hunting remaining Legendary Relics!`, "#ffe58f");
  SoundEngine.playSFX("victory");
  saveActiveRun();
  saveMorningCheckpoint();
}

function advanceToNextMorning() {
  if (!S || S.phase !== "eod") return;

  if (!S.endlessMode && S.week === FINALE_WEEK && S.dayIdx === 6) {
    if (typeof closeAllModals === "function") closeAllModals(true);
    resolveWeek52Coup();
    return;
  }

  S.dayIdx += 1;
  let newWeek = false;
  if (S.dayIdx > 6) { S.dayIdx = 0; S.week += 1; newWeek = true; }

  S.phase = "setup";
  S.shiftElapsed = 0;
  S.pourStreak = 0;
  S.eventRushMult = 1.0;
  S.eventTipBonus = 0.0;
  S.hiredToday = false;
  S.stipendClaimedToday = false;

  if (newWeek) {
    S.eventsThisWeek = 0;
    S.society.initiatedThisWeek = false;
    S.society.initiatedCountThisWeek = 0;
    if (S.week === FINALE_WEEK && !S.endlessMode) {
      // Recall & force-resolve any active Week 11 missions/legendary stages so NO operative is locked out of Week 12!
      if (S.activeMissions && S.activeMissions.length) {
        const recallLines = [];
        S.activeMissions.forEach(am => { am.daysLeft = 1; });
        resolveCompletedMissions(recallLines);
      }
      [...(S.guild || []), ...(S.society && S.society.active ? S.society.active : [])].forEach(h => { if (h) h.missionId = null; });
      if (S.legendary && S.legendary.active) S.legendary.active = null;

      const diff = getDiff();
      const infSum = getKingdomInfluenceSummary(S, true);
      const startProb = infSum.coupOdds;
      S.endgame.overthrowProb = startProb;
      S.room = "sanctum";
      addLog(`🌹 WEEK 12 COUP FINALE BEGINS! Tavern closed. Starting Coup Probability: ${startProb}% (${infSum.readyCnt}/${infSum.total} districts Ready to Rise → +${infSum.mapBonus}% Revolutionary Influence!).`, "#ff9ebb");
    } else if (!isFinaleMode()) {
      refreshSundayRecruits();
      generateWeeklyBoard();
      if (S.stageBuilt) refreshBandOffers();
      if (S.stablesBuilt) refreshHorseMarket();
      if (hasRenovation("hang_herb_bundles")) {
        S.pantry.hops = (S.pantry.hops || 0) + 1;
        addLog("🌿 Hanging Hop Bundles dried +1 Free Hops for the pantry!", "#72e698");
      }
      if (hasSanctumRenovation("sanctum_hearth") && S.suspicion > 0) {
        adjustSuspicion(-1, "Smokeless Signal Hearth kept attic meetings hidden");
        addLog("🔥 Smokeless Signal Hearth cooled -1 Suspicion at Sunday dawn!", "#72e698");
      }
      if (hasSanctumRenovation("sanctum_cipher_press")) {
        S.intel = (S.intel || 0) + 1;
        addLog("🖨️ Sanctum Cipher Press forged +1 Whispered Intel!", "#92d8ff");
      }
      if (S.guildUnlocked) checkLegendaryQuestTrigger();
      S.hotLeadWonThisWeek = false;
      // Real Life: Unpredictable Regime Crackdown / Garrison Inspection RNG (Wk 4+)
      if (getDiff().realLifeRules && !S.endlessMode && S.week >= 4 && Math.random() < 0.16) {
        const spike = Math.random() < 0.22 ? 2 : 1;
        adjustSuspicion(spike, "Unannounced Red Banner garrison inspection");
        if (S.phase === "gameover") return;
        addLog(`⚠️ REGIME CRACKDOWN! Varek's patrol swept the road at dawn (+${spike} Suspicion).`, "#ff7a7a");
        if (typeof showSystemToast === "function") {
          showSystemToast("REGIME CRACKDOWN", `⚠️ Garrison Sweep (+${spike} Suspicion)`, "Red Banner inspectors searched the trade road unexpectedly! Run Cover or Counter-Ops to stay ahead of a raid.");
        }
      }
    }
  }

  if (!isFinaleMode()) {
    if (S.guildUnlocked) generateDailyBoard();
    rollDailyShiftMod();
    if (!newWeek && S.dayIdx === 3 && hasCourtyardRenovation("ext_manicured_lawn")) {
      S.pantry.herbs = (S.pantry.herbs || 0) + 1;
      addLog("🌿 Manicured Courtyard Flower Beds yielded +1 Free Forest Herbs!", "#72e698");
    }
    if (!newWeek && S.dayIdx === 4 && hasSanctumRenovation("sanctum_cipher_press")) {
      S.intel = (S.intel || 0) + 1;
      addLog("🖨️ Sanctum Cipher Press intercepted Thursday dispatches (+1 Whispered Intel)!", "#92d8ff");
    }
  } else {
    generateFinaleDayMissions();
  }

  if (typeof closeAllModals === "function") closeAllModals(true);

  // Day 2 (Week 1, Monday): Vespera arrives in the back booth and founds the Adventurers Guild!
  if (S.week === 1 && S.dayIdx === 1 && !S.guildUnlocked) {
    unlockVesperaAndGuild(true);
    saveMorningCheckpoint();
    return;
  }

  saveActiveRun();
  saveMorningCheckpoint();
  if (typeof preloadCampaignAssets === "function") preloadCampaignAssets(S);

  let dispatchedStory = false;
  if (newWeek && typeof openStoryDispatch === "function") {
    if (S.week === 7) { openStoryDispatch("week30_recon"); dispatchedStory = true; }
    else if (S.week === 9) { openStoryDispatch("week40_recon"); dispatchedStory = true; }
    else if (S.week === FINALE_WEEK) { openStoryDispatch("week51_finale"); dispatchedStory = true; }
  }
  // Roll 1-2 FTL-style Weekly Random Tavern Events (starting Week 1 Wednesday so Days 1-2 onboarding stays clean!)
  if (!dispatchedStory && !isFinaleMode() && (S.week > 1 || S.dayIdx >= 3) && (S.eventsThisWeek || 0) < 2) {
    const evChance = (S.eventsThisWeek || 0) === 0 ? 0.34 : 0.16;
    if (Math.random() < evChance && typeof openRandomTavernEvent === "function") {
      openRandomTavernEvent();
    }
  }
}

function getLowPantryRestockPlan(targetUnits = 5) {
  if (!S) return { items: [], totalCost: 0 };
  const needed = new Set();
  (S.chalkboard || []).filter(Boolean).forEach(id => {
    const it = MENU_ITEMS.find(m => m.id === id);
    if (it && Array.isArray(it.ing)) it.ing.forEach(ingId => needed.add(ingId));
  });
  const items = [];
  let totalCost = 0;
  const costs = getDiff().ingCosts || [8, 16, 24, 32, 40];
  needed.forEach(ingId => {
    const idx = INGREDIENTS.findIndex(x => x.id === ingId);
    if (idx < 0) return;
    const cur = S.pantry[ingId] || 0;
    const buyQty = Math.max(0, targetUnits - cur);
    if (buyQty > 0) {
      const unitCost = getEffectiveIngredientCost(idx);
      items.push({ ingId, name: INGREDIENTS[idx].name, qty: buyQty, unitCost, cost: buyQty * unitCost });
      totalCost += buyQty * unitCost;
    }
  });
  return { items, totalCost };
}

function restockLowPantry(targetUnits = 5) {
  if (!S) return;
  const plan = getLowPantryRestockPlan(targetUnits);
  if (!plan.items.length) {
    addLog("All active Chalkboard ingredients are already stocked to 5+!", "#72e698");
    return;
  }
  let boughtAny = false;
  let spent = 0;
  const boughtNames = [];
  plan.items.forEach(it => {
    const affordable = Math.min(it.qty, Math.floor(S.gold / Math.max(1, it.unitCost)));
    if (affordable > 0) {
      S.gold -= affordable * it.unitCost;
      S.pantry[it.ingId] = (S.pantry[it.ingId] || 0) + affordable;
      spent += affordable * it.unitCost;
      boughtNames.push(`+${affordable} ${it.name}`);
      boughtAny = true;
    }
  });
  if (boughtAny) {
    refreshWaitingSwillPatrons();
    SoundEngine.playSFX("coin");
    addLog(`📦 Restocked Pantry (${boughtNames.join(", ")}) for ${spent}g.`, "#72e698");
    saveActiveRun();
  } else {
    addLog("Not enough Gold to restock ingredients.", "#ff9494");
  }
}

function cycleShiftSpeed() {
  if (!S) return 1;
  const steps = [1, 2, 3];
  const idx = steps.indexOf(S.shiftSpeed || 1);
  S.shiftSpeed = steps[(idx + 1) % steps.length];
  return S.shiftSpeed;
}

/* ============================================================================
   BUILT-IN 400-RUN CAMPAIGN BALANCE SIMULATOR (12-WEEK / 30s SHIFT MATH)
   ============================================================================ */
function simulateSingleCampaign(diffId, skillRate = 0.82) {
  const diff = DIFFICULTIES[diffId];
  const rl = diff.realLifeRules;
  let gold = diff.startGold, intel = 0, susp = 0, tapLv = 1, tapTier = 1, barStaff = false;
  let stage = false, bsLv = 0, stables = false, lv3Week = 0, lv5Week = 0;
  const simRens = [];
  const simSanctum = [];
  const simExt = [];
  const eg = rollEndgameTraits();
  const others = TRAITS.filter(t => t !== eg.strengthTrait && t !== eg.hazardWeakness);
  let recon30 = false, recon40 = false;
  const guild = [rollHero("Assassin", 1, true)];
  const socActive = [];
  let horses = [];
  let relicSpawned = false, relicWon = false, vesperaRelic = false, strangerBonus = 0;
  let hasWardens = false, hasAegis = false, hasBow = false, hasCodex = false, aegisUsed = false;

  const avgOrderByLv = [0, 6.0, 9.0, 13.0, 17.0, 22.0];
  const avgIngShareByLv = [0, 0.20, 0.24, 0.26, 0.27, 0.28];
  const ingScale = diff.ingCosts[0] / 7.0;
  let wk2Lv = 1, wk6Lv = 1, wk2NightGold = 0, wk6NightGold = 0, wk10NightGold = 0;

  for (let wk = 1; wk <= 11; wk++) {
    let brawlCooledThisWk = false;
    const hotLeadWk = wk >= 2 && Math.random() < 0.60 * skillRate;
    const cap = TAPROOM_TIERS[tapLv].guildCap;
    const hiresWanted = Math.min(2, cap - guild.length);
    for (let hh = 0; hh < hiresWanted; hh++) {
      if (guild.length < Math.min(cap, tapLv * 2 + 2) && gold > 110) {
        let unlocked = CLASSES.filter(c => c.reqTapLv <= tapLv && (!c.reqAddon || (c.reqAddon === "stage" && stage) || (c.reqAddon === "stables" && stables) || (c.reqAddon === "blacksmith" && bsLv >= 1)));
        if (recon30 && Math.random() < skillRate) {
          const aligned = unlocked.filter(c => (c.traits || []).includes(eg.strengthTrait));
          if (aligned.length) unlocked = aligned;
        }
        const pick = unlocked[Math.floor(Math.random() * unlocked.length)] || CLASSES[0];
        const lv = 1 + Math.floor(Math.random() * tapLv);
        const cost = diff.hirePerLv * lv;
        if (gold >= cost + 40) { gold -= cost; guild.push(rollHero(pick.id, lv, false)); }
      }
    }
    const tryBuy = (base, fn) => { const c = Math.round(base * diff.costMult); if (gold >= c) { gold -= c; fn(); return true; } return false; };
    // Uncapped realistic player buying loop — tests true tech-tree pacing without artificial caps!
    for (let rb = 0; rb < 18; rb++) {
      const nextRen = (typeof TAPROOM_RENOVATIONS !== "undefined")
        ? TAPROOM_RENOVATIONS.find(r => !simRens.includes(r.id) && simRens.length >= (r.reqPieces || 0))
        : null;
      if (nextRen && tryBuy(nextRen.cost, () => {
        simRens.push(nextRen.id);
        const nl = computeRenownLevelFromRenovations(simRens);
        if (nl > tapLv) { tapLv = nl; if (tapLv >= 3 && !lv3Week) lv3Week = wk; if (tapLv >= 5 && !lv5Week) lv5Week = wk; }
      })) { /* bought piece */ } else break;
    }
    if (tapTier === 1 && tapLv >= 2) tryBuy(160, () => { tapTier = 2; });
    if (!barStaff && tapTier >= 2) tryBuy(360, () => { barStaff = true; });
    if (!stage && wk >= 2) tryBuy(240, () => { stage = true; });
    if (bsLv === 0 && wk >= 2) tryBuy(320, () => { bsLv = 1; });
    if (!stables && tapLv >= 2) tryBuy(400, () => { stables = true; horses = [1.0, 1.0]; });
    if (tapTier === 2 && barStaff && !rl && tapLv >= 3) tryBuy(950, () => { tapTier = 3; });
    if (bsLv === 1 && tapLv >= 3) tryBuy(950, () => { bsLv = 2; });
    if (bsLv === 2 && tapLv >= 5) tryBuy(rl ? 2400 : 1800, () => { bsLv = 3; });
    // Also invest in Courtyard Exterior & Upstairs Sanctum renovations like a real player!
    if (tapLv >= 2 && typeof COURTYARD_RENOVATIONS !== "undefined") {
      const nextExt = COURTYARD_RENOVATIONS.find(r => !simExt.includes(r.id) && simExt.length >= (r.reqPieces || 0));
      if (nextExt && gold >= Math.round(nextExt.cost * diff.costMult) + 200) tryBuy(nextExt.cost, () => simExt.push(nextExt.id));
    }
    if (tapLv >= 3 && typeof SANCTUM_RENOVATIONS !== "undefined") {
      const nextSan = SANCTUM_RENOVATIONS.find(r => !simSanctum.includes(r.id) && simSanctum.length >= (r.reqPieces || 0));
      if (nextSan) tryBuy(nextSan.cost, () => simSanctum.push(nextSan.id));
    }

    if (stables && horses.length >= 2) {
      for (let br = 0; br < 2; br++) {
        const avg = (horses[0] + horses[1]) / 2;
        const foal = Math.min(5.0, avg + (Math.random() < (Math.random() < skillRate ? 0.42 : 0.25) ? 0.5 : 0));
        horses.push(foal);
        horses.sort((a, b) => b - a);
        if (horses.length > 6) { const sold = horses.pop(); gold += getHorseVal(sold).sell; }
      }
    }

    // Strict max 1 relic per 12-week campaign & <=20% cumulative discovery chance (Wk 5-10)
    if (tapLv >= 3 && wk >= 5 && wk <= 10 && !relicSpawned) {
      const allH = [...guild, ...socActive];
      const hasCls = allH.some(h => !h.isVespera && h.lv >= 6);
      const hasVesp = wk >= 9 && susp <= 2 && allH.some(h => h.isVespera && h.lv >= 8);
      if (hasCls || hasVesp) {
        const wkRoll = hotLeadWk ? 0.042 : 0.034;
        if (Math.random() < wkRoll) {
          relicSpawned = true;
          const isV = hasVesp && (!hasCls || Math.random() < 0.40);
          const compRate = diffId === "easy" ? 0.76 : (diffId === "normal" ? 0.62 : (diffId === "hard" ? 0.44 : 0.22));
          if (Math.random() < compRate) {
            relicWon = true;
            vesperaRelic = isV;
            if (!isV) {
              const r = Math.random();
              if (r < 0.12) hasWardens = true; else if (r < 0.24) hasAegis = true; else if (r < 0.36) hasBow = true; else if (r < 0.48) hasCodex = true;
            }
          }
        }
      }
    }

    // Real Life: Unpredictable Regime Crackdown / Patrol Inspection RNG (Wk 4+)
    if (rl && wk >= 4 && Math.random() < 0.16) {
      susp += (Math.random() < 0.22 ? 2 : 1);
      if (susp >= 10) return { won: false, raided: true, startProb: 0, endProb: 0, gold, lv3Week, lv5Week, relicSpawned, relics: relicWon ? 1 : 0 };
    }

    if (wk >= 7 && !recon30 && intel >= 6) {
      intel -= 6; susp += hasWardens ? 1 : (rl ? 3 : 2);
      const best = [...socActive, ...guild].sort((a, b) => b.lv - a.lv)[0];
      const raw = (rl ? 18 : 30) + best.lv * 3 + (Math.random() < skillRate ? 30 : 15) + bsLv * 5 + diff.msnMod;
      const odds = Math.max(rl ? 0 : 10, Math.min(diff.msnCap, raw));
      if (Math.random() * 100 < odds) recon30 = true;
      else if (!rl && (diffId === "easy" || Math.random() * 100 >= 28 * diff.casMult)) { recon30 = true; susp += 2; }
    }
    if (wk >= 9 && !recon40 && intel >= 6) {
      intel -= 6; susp += hasWardens ? 1 : (rl ? 3 : 2);
      const best = [...socActive, ...guild].sort((a, b) => b.lv - a.lv)[0];
      const raw = (rl ? 18 : 30) + best.lv * 3 + (Math.random() < skillRate ? 30 : 15) + bsLv * 5 + diff.msnMod;
      const odds = Math.max(rl ? 0 : 10, Math.min(diff.msnCap, raw));
      if (Math.random() * 100 < odds) recon40 = true;
      else if (!rl && (diffId === "easy" || Math.random() * 100 >= 28 * diff.casMult)) { recon40 = true; susp += 2; }
    }

    for (let d = 0; d < 7; d++) {
      const baseByLv = [0, 2.85, 2.45, 2.15, 1.85, 1.60][tapLv];
      const staffMult = barStaff ? 0.78 : 1.0;
      const customers = Math.round((27 / (baseByLv * SPAWN_RATE_SCALE * staffMult)) * (barStaff ? 1.22 : 1.0));
      const renTipSum = simRens.reduce((acc, id) => {
        const rr = (typeof TAPROOM_RENOVATIONS !== "undefined") ? TAPROOM_RENOVATIONS.find(x => x.id === id) : null;
        return acc + (rr ? rr.tipPct : 0);
      }, 0);
      const avgP = avgOrderByLv[tapLv];
      const ingPerSrv = avgP * avgIngShareByLv[tapLv] * ingScale * (Math.random() < skillRate ? 0.78 : 1.0);
      const sRatio = tapLv < 3 ? 0 : (susp >= 7 ? 0.65 : (susp >= 4 ? 0.40 : (susp >= 2 ? 0.18 : 0)));
      const civs = Math.round(customers * (1 - sRatio));
      const tipProb = Math.min(0.92, 0.42 + tapLv * 0.04 + (stage ? 0.06 + tapLv * 0.025 + (d >= 4 ? 0.08 : 0) : 0));
      const baseTipPct = (tapTier === 3 && !rl ? 0.38 : (tapTier === 2 && !rl ? 0.26 : (skillRate * 0.24))) + (skillRate >= 0.8 ? 0.12 : 0.05);
      const stageAdd = stage ? (0.04 + tapLv * 0.018 + (d >= 4 ? 0.08 : 0)) : 0;
      const totalTipPct = Math.min(1.00, baseTipPct + stageAdd + renTipSum);
      const dailySales = Math.round(customers * Math.max(1, avgP * diff.payoutMult - ingPerSrv));
      const dailyTips = Math.round(civs * tipProb * avgP * totalTipPct * diff.payoutMult);
      const dayNet = dailySales + dailyTips;
      if (wk === 2 && d === 3) wk2NightGold = dayNet;
      if (wk === 6 && d === 3) wk6NightGold = dayNet;
      if (wk === 10 && d === 3) wk10NightGold = dayNet;
      gold += dayNet;
      gold += Math.round(guild.length * 12 * diff.payoutMult) + ((!rl && tapLv >= 2) ? diff.stipendGold : 0);
      if (stables && !rl) gold += horses.reduce((s, h) => s + Math.max(2, Math.round(h * diff.boardingPerStar)), 0);
      if (stage && d >= 4) gold -= Math.round(30 * diff.costMult / 3);

      if (wk >= 2 && Math.random() < 0.28 * skillRate) {
        gold += 12;
        if (!rl && susp > 0 && !brawlCooledThisWk) { susp = Math.max(0, susp - 1); brawlCooledThisWk = true; }
      }
      if (wk >= 3 && strangerBonus < 6 && Math.random() < 0.06 * skillRate) strangerBonus += 3;
      intel += Math.round(civs * (tapTier === 3 && !rl ? 0.34 : 0.22) * skillRate);
      guild.forEach(h => grantHeroXP(h, 46));
      if (d === 6) socActive.forEach(h => grantHeroXP(h, 35));

      const suspGain = tapLv < 2 ? 0 : (rl ? 0.19 : (diffId === "hard" ? 0.13 : (diffId === "normal" ? 0.08 : 0.06))) * (1.28 - skillRate * 0.56);
      if (Math.random() < suspGain) susp += (hasWardens && Math.random() < 0.5) ? 0 : 1;
      let coverRate = skillRate * (rl ? 0.32 : (diffId === "hard" ? 0.40 : (diffId === "normal" ? 0.50 : 0.60)));
      if (rl && susp >= 6) coverRate += 0.14 * skillRate;
      if (susp > 0 && Math.random() < coverRate) susp = Math.max(0, susp - 1);
      if (susp >= 10) return { won: false, raided: true, startProb: 0, endProb: 0, gold, lv3Week, lv5Week, relicSpawned, relics: relicWon ? 1 : 0 };
    }
    // Up to 2 Thornbound initiations per week!
    for (let ini = 0; ini < 2; ini++) {
      if (tapLv >= 3 && socActive.length < 5) {
        const cands = guild.map((h, i) => ({ h, i })).filter(x => x.h.lv >= 7);
        if (cands.length) {
          if (Math.random() < skillRate) {
            cands.sort((a, b) => {
              const sa = (recon30 && a.h.traits.includes(eg.strengthTrait) ? 1 : 0) - (recon40 && a.h.weakness === eg.hazardWeakness ? 2 : 0);
              const sb = (recon30 && b.h.traits.includes(eg.strengthTrait) ? 1 : 0) - (recon40 && b.h.weakness === eg.hazardWeakness ? 2 : 0);
              return sb - sa;
            });
          }
          socActive.push(guild.splice(cands[0].i, 1)[0]);
        }
      }
    }
    if (wk === 2) wk2Lv = tapLv;
    if (wk === 6) wk6Lv = tapLv;
  }

  const startMap = { easy: 24, normal: 21, hard: 15, reallife: 10 };
  let startProb = startMap[diffId] || 19;
  if (!rl) {
    const cleanZero = diffId === "hard" ? 8 : 10;
    const cleanLow  = diffId === "hard" ? 3 : 4;
    if (susp === 0) startProb += cleanZero;
    else if (susp <= 4) startProb += cleanLow;
  }
  const sanctumCoup = simSanctum.reduce((acc, id) => {
    const sr = (typeof SANCTUM_RENOVATIONS !== "undefined") ? SANCTUM_RENOVATIONS.find(x => x.id === id) : null;
    return acc + (sr ? (sr.coupBonus || 0) : 0);
  }, 0) + (simExt.includes("ext_cobalt_garden") ? 3 : 0);
  const relicStart = relicWon ? (vesperaRelic ? 10 : 8) : 0;
  startProb = Math.min(82, startProb + sanctumCoup + relicStart + (hasCodex ? Math.min(10, intel * 2) : 0) + strangerBonus);
  let prob = startProb;
  const maxCap = 100;
  const finCfg = {
    easy:     { base: 34, casBase: 14, casClash: 36 },
    normal:   { base: 32, casBase: 20, casClash: 48 },
    hard:     { base: 26, casBase: 26, casClash: 58 },
    reallife: { base: 22, casBase: 32, casClash: 68 }
  }[diffId] || { base: 32, casBase: 20, casClash: 48 };
  const winGain = 4;
  const lossPen = rl ? 7 : (diffId === "easy" ? 4 : 5);
  socActive.forEach(h => { h.restDays = 0; });
  for (let day = 0; day < 7; day++) {
    let bowUsed = false;
    const avail = socActive.filter(h => h.restDays === 0);
    socActive.forEach(h => { if (h.restDays > 0) h.restDays = 0; });
    for (let op = 0; op < 2; op++) {
      if (!avail.length) { prob = Math.max(0, prob - lossPen); continue; }
      const t2 = others[Math.floor(Math.random() * others.length)] || TRAITS[0];
      const opTraits = [eg.strengthTrait, t2];
      const opHazard = Math.random() < 0.65 ? eg.hazardWeakness : others[(op + 1) % others.length];
      const brief = !rl && intel >= 3;
      const relOp = relicWon ? (vesperaRelic ? 10 : 6) : 0;
      const evalHero = (h) => {
        const m = opTraits.reduce((s, t) => s + (h.traits.includes(t) ? 1 : 0), 0);
        const cl = h.weakness === opHazard;
        const raw = finCfg.base + h.lv * 3 + Math.min(30, m * 15) - (cl ? 25 : 0) + bsLv * 5 + diff.msnMod + (brief ? 10 : 0) + relOp;
        return { chance: Math.max(rl ? 0 : 10, Math.min(diff.msnCap, Math.round(raw))), clashed: cl };
      };
      if (Math.random() < skillRate) avail.sort((a, b) => evalHero(b).chance - evalHero(a).chance);
      const hero = avail.shift();
      hero.restDays = 1;
      if (brief) intel -= 3;
      const { chance, clashed } = evalHero(hero);
      let ok = Math.random() * 100 < chance;
      if (!ok && hasBow && !bowUsed) { bowUsed = true; ok = Math.random() * 100 < chance; }
      if (ok) prob = Math.min(maxCap, prob + winGain);
      else {
        prob = Math.max(0, prob - lossPen);
        const cas = Math.min(100, (clashed ? finCfg.casClash : finCfg.casBase) * diff.casMult);
        if (Math.random() * 100 < cas && (diffId !== "easy" || Math.random() >= 0.5)) {
          if (hasAegis && !aegisUsed) aegisUsed = true;
          else {
            const i = socActive.indexOf(hero);
            if (i >= 0) socActive.splice(i, 1);
          }
        }
      }
    }
  }
  let won = false;
  if (!rl && prob >= 85) won = true;
  else if (!rl && prob < 25) won = false;
  else won = Math.random() * 100 < prob;
  return { won, raided: false, startProb, endProb: prob, gold, lv3Week, lv5Week, wk2Lv, wk6Lv, wk2NightGold, wk6NightGold, wk10NightGold, renCount: simRens.length, relicSpawned, relics: relicWon ? 1 : 0 };
}

function runCampaignSimulation() {
  const diffSel = document.getElementById("sim-diff-select").value;
  const skill = parseFloat(document.getElementById("sim-skill-select").value) || 0.82;
  const diffs = diffSel === "ALL" ? ["easy", "normal", "hard", "reallife"] : [diffSel];
  const rows = diffs.map(dId => {
    let wins = 0, raids = 0, sumProb = 0, sumGold = 0, sumLv5 = 0, lv5Cnt = 0;
    for (let i = 0; i < 100; i++) {
      const res = simulateSingleCampaign(dId, skill);
      if (res.won) wins++;
      if (res.raided) raids++;
      sumProb += res.endProb;
      sumGold += res.gold;
      if (res.lv5Week > 0) { sumLv5 += res.lv5Week; lv5Cnt++; }
    }
    return `<tr>
      <td><b>${DIFFICULTIES[dId].name}</b></td>
      <td style="color:var(--green);"><b>${wins}%</b></td>
      <td style="color:#ff8a8a;">${raids}%</td>
      <td>${Math.round(sumProb / 100)}%</td>
      <td>${lv5Cnt ? `Wk ${Math.round(sumLv5 / lv5Cnt)}` : "—"}</td>
      <td>${Math.round(sumGold / 100)}g</td>
    </tr>`;
  });
  const out = document.getElementById("sim-results-box");
  if (out) {
    out.innerHTML = `<table class="sim-table">
      <thead><tr><th>Difficulty</th><th>Win Rate</th><th>Raided</th><th>Avg Finale %</th><th>Avg Lv.5 Wk</th><th>Avg Spare Gold</th></tr></thead>
      <tbody>${rows.join("")}</tbody>
    </table>`;
  }
}
