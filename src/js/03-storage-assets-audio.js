/* ============================================================================
   MODULE 3: SAFE STORAGE, FILE://-SAFE 76-ASSET LOADER & LAYERED WEB AUDIO
   ============================================================================ */

const MEM_STORE = {};
let STORAGE_WRITE_OK = true;

function isLocalStorageAvailable() {
  try {
    const k = "__cc_storage_probe__";
    window.localStorage.setItem(k, "1");
    const ok = window.localStorage.getItem(k) === "1";
    window.localStorage.removeItem(k);
    STORAGE_WRITE_OK = ok;
    return ok;
  } catch (e) {
    STORAGE_WRITE_OK = false;
    return false;
  }
}

function safeGetStorage(key) {
  try {
    const v = window.localStorage.getItem(key);
    return v !== null ? v : (MEM_STORE[key] || null);
  } catch (e) {
    return MEM_STORE[key] || null;
  }
}
function safeSetStorage(key, val) {
  MEM_STORE[key] = val;
  try {
    window.localStorage.setItem(key, val);
    STORAGE_WRITE_OK = true;
    return true;
  } catch (e) {
    STORAGE_WRITE_OK = false;
    console.warn("localStorage write failed for", key, e);
    return false;
  }
}
function safeRemoveStorage(key) {
  delete MEM_STORE[key];
  try { window.localStorage.removeItem(key); } catch (e) {}
}
function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/* --- PERMANENT META PROFILE (PERSISTS ACROSS CAMPAIGNS) --- */
function createDefaultLifetimeStats() {
  return {
    campaignsStarted: 0,
    campaignsWon: 0,
    campaignsLost: 0,
    totalDrinksServed: 0,
    totalPerfectPours: 0,
    totalGoldEarned: 0,
    totalIntelEarned: 0,
    totalMissionsWon: 0,
    totalMissionsFailed: 0,
    totalHeroesHired: 0,
    totalHeroesFallen: 0,
    totalBrawlsStopped: 0,
    totalBandsHosted: 0,
    totalVipsServed: 0,
    bestStreakEver: 0,
    highestWeekReached: 1,
    highestTaproomLv: 1,
    bestSingleDayGold: 0
  };
}

let META = {
  victories: { easy: 0, normal: 0, hard: 0, reallife: 0 },
  realLifeUnlocked: false,
  adsRemoved: false,
  reducedEffects: false,
  onboardingDismissed: false,
  musicVol: 0.78,
  sfxVol: 0.85,
  achievements: {},
  artifacts: {},
  secretMedals: {},
  lifetime: createDefaultLifetimeStats(),
  runHistory: []
};

function loadMetaProfile() {
  const raw = safeGetStorage("year_of_thorns_meta_profile");
  if (!raw) return;
  try {
    const p = JSON.parse(raw);
    if (p && typeof p === "object") {
      META.victories = Object.assign({ easy: 0, normal: 0, hard: 0, reallife: 0 }, p.victories || {});
      META.realLifeUnlocked = !!p.realLifeUnlocked || META.victories.hard > 0;
      META.adsRemoved = !!p.adsRemoved;
      META.reducedEffects = !!p.reducedEffects;
      META.onboardingDismissed = !!p.onboardingDismissed;
      if (typeof p.musicVol === "number") META.musicVol = Math.max(0, Math.min(1, p.musicVol));
      if (typeof p.sfxVol === "number") META.sfxVol = Math.max(0, Math.min(1, p.sfxVol));
      if (p.achievements && typeof p.achievements === "object") META.achievements = Object.assign({}, p.achievements);
      if (p.artifacts && typeof p.artifacts === "object") META.artifacts = Object.assign({}, p.artifacts);
      if (p.secretMedals && typeof p.secretMedals === "object") META.secretMedals = Object.assign({}, p.secretMedals);
      META.lifetime = Object.assign(createDefaultLifetimeStats(), (p.lifetime && typeof p.lifetime === "object") ? p.lifetime : {});
      META.runHistory = Array.isArray(p.runHistory) ? p.runHistory.slice(0, 12) : [];
      SPRITE_RENDER_CFG.reducedEffects = META.reducedEffects;
    }
  } catch (e) {}
}

let _metaSaveTimer = null;
function saveMetaProfile(immediate = true) {
  if (immediate) {
    if (_metaSaveTimer) { clearTimeout(_metaSaveTimer); _metaSaveTimer = null; }
    safeSetStorage("year_of_thorns_meta_profile", JSON.stringify(META));
    return;
  }
  if (_metaSaveTimer) return;
  _metaSaveTimer = setTimeout(() => {
    _metaSaveTimer = null;
    safeSetStorage("year_of_thorns_meta_profile", JSON.stringify(META));
  }, 600);
}

function recordMetaStat(field, delta = 1, immediate = false) {
  if (!META || !delta) return;
  if (!META.lifetime) META.lifetime = createDefaultLifetimeStats();
  META.lifetime[field] = (META.lifetime[field] || 0) + delta;
  saveMetaProfile(immediate);
}

function recordMetaMax(field, val, immediate = false) {
  if (!META || typeof val !== "number") return;
  if (!META.lifetime) META.lifetime = createDefaultLifetimeStats();
  if (val > (META.lifetime[field] || 0)) {
    META.lifetime[field] = val;
    saveMetaProfile(immediate);
  }
}

function recordCampaignResult(won, title, stateObj) {
  if (!META) return;
  if (!META.lifetime) META.lifetime = createDefaultLifetimeStats();
  if (!Array.isArray(META.runHistory)) META.runHistory = [];
  if (won) META.lifetime.campaignsWon = (META.lifetime.campaignsWon || 0) + 1;
  else META.lifetime.campaignsLost = (META.lifetime.campaignsLost || 0) + 1;
  if (stateObj) {
    META.lifetime.highestWeekReached = Math.max(META.lifetime.highestWeekReached || 1, stateObj.week || 1);
    META.lifetime.highestTaproomLv = Math.max(META.lifetime.highestTaproomLv || 1, stateObj.taproomLv || 1);
    META.runHistory.unshift({
      date: Date.now(),
      diffId: stateObj.diffId || "normal",
      won: !!won,
      title: title || (won ? "Victory" : "Defeat"),
      week: stateObj.week || 1,
      dayIdx: stateObj.dayIdx || 0,
      gold: (stateObj.stats && stateObj.stats.totalGoldEarned) || stateObj.gold || 0,
      taproomLv: stateObj.taproomLv || 1,
      served: (stateObj.stats && stateObj.stats.totalServed) || 0,
      missionsWon: (stateObj.stats && stateObj.stats.missionsWon) || 0
    });
    if (META.runHistory.length > 12) META.runHistory.length = 12;
  }
  saveMetaProfile(true);
}

function unlockAchievement(achId) {
  if (!achId || !META) return false;
  if (!META.achievements) META.achievements = {};
  if (META.achievements[achId]) return false;
  const def = (typeof ACHIEVEMENTS !== "undefined") ? ACHIEVEMENTS.find(a => a.id === achId) : null;
  if (!def) return false;
  META.achievements[achId] = Date.now();
  saveMetaProfile(true);
  if (typeof SoundEngine !== "undefined" && SoundEngine.playSFX) SoundEngine.playSFX("achievement");
  if (typeof showAchievementToast === "function") showAchievementToast(def);
  return true;
}

/* --- LIVE COORDINATE & SLICER CONFIGURATION --- */
let MAP_COORDS = deepClone(DEFAULT_MAP_COORDS);

function loadSavedCoords() {
  const raw = safeGetStorage("year_of_thorns_coordinates");
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.coordsVersion === DEFAULT_MAP_COORDS.coordsVersion) {
        MAP_COORDS = Object.assign(deepClone(DEFAULT_MAP_COORDS), parsed);
      } else {
        safeRemoveStorage("year_of_thorns_coordinates");
      }
    } catch (e) {}
  }
  const sRaw = safeGetStorage("year_of_thorns_slicer_cfg");
  if (sRaw) {
    try {
      const sc = JSON.parse(sRaw);
      if (sc.renderHeight) SPRITE_RENDER_CFG.renderHeight = +sc.renderHeight;
      if (sc.hipOffset !== undefined) SPRITE_RENDER_CFG.hipOffset = +sc.hipOffset;
      if (sc.sheetOverrides) SPRITE_RENDER_CFG.sheetOverrides = sc.sheetOverrides;
    } catch (e) {}
  }
}
function saveSlicerConfig() {
  safeSetStorage("year_of_thorns_slicer_cfg", JSON.stringify(SPRITE_RENDER_CFG));
}
function getSheetLayout(assetKey) {
  const ov = SPRITE_RENDER_CFG.sheetOverrides[assetKey];
  if (ov && ov !== "auto" && SHEET_PRESETS[ov]) return SHEET_PRESETS[ov];
  const entry = ASSET_MANIFEST[assetKey];
  if (entry && entry.layout && SHEET_PRESETS[entry.layout]) return SHEET_PRESETS[entry.layout];
  return SHEET_PRESETS.hero_5x4;
}

/* --- DUAL-MODE FILE://-SAFE 76-ASSET LOADER & ITEMS_UI ICON ENGINE --- */
const LOADED_ASSETS = {};
const ASSET_URLS = {};
const ASSET_STATUS = {};
const AUDIO_OVERRIDES = {};

function countLoadedAssets() {
  return Object.keys(ASSET_MANIFEST).filter(k => !!LOADED_ASSETS[k]).length;
}

function isMagentaPixel(r, g, b) {
  return (r >= 155 && b >= 155 && g <= 115 && (r + b - 2 * g) >= 150 && Math.abs(r - b) <= 70);
}
function isPureMagentaSeed(r, g, b) {
  return (r >= 225 && g <= 42 && b >= 225 && Math.abs(r - b) <= 38);
}

// Only needed when loading opaque legacy .jfif files with #FF00FF backgrounds (e.g. via local folder picker).
// Already-transparent .png files bypass pixel manipulation entirely so file:// never taints!
function processChromaKey(img, keyMode, sourceName = "") {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h || keyMode === "skip") return img;
  if (sourceName.toLowerCase().split("?")[0].endsWith(".png")) return img; // Pre-converted clean transparent PNG (incl. ?v=2 cache-busted files)!

  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const cx = c.getContext("2d", { willReadFrequently: true });
  cx.drawImage(img, 0, 0);

  let imgData;
  try {
    imgData = cx.getImageData(0, 0, w, h);
  } catch (e) {
    return img; // Graceful file:// fallback without crashing
  }
  const d = imgData.data;
  if (d[3] < 20 && d[(w - 1) * 4 + 3] < 20) return c;

  if (keyMode === "global") {
    for (let i = 0; i < d.length; i += 4) {
      if (isMagentaPixel(d[i], d[i + 1], d[i + 2])) d[i + 3] = 0;
    }
    cx.putImageData(imgData, 0, 0);
    return c;
  }

  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0, qTail = 0;

  const trySeed = (idx) => {
    if (visited[idx]) return;
    const p = idx * 4;
    if (isMagentaPixel(d[p], d[p + 1], d[p + 2])) {
      visited[idx] = 1;
      queue[qTail++] = idx;
    }
  };
  for (let x = 0; x < w; x++) { trySeed(x); trySeed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { trySeed(y * w); trySeed(y * w + (w - 1)); }
  for (let idx = 0; idx < total; idx += 2) {
    if (!visited[idx]) {
      const p = idx * 4;
      if (isPureMagentaSeed(d[p], d[p + 1], d[p + 2])) {
        visited[idx] = 1;
        queue[qTail++] = idx;
      }
    }
  }
  while (qHead < qTail) {
    const curr = queue[qHead++];
    d[curr * 4 + 3] = 0;
    const cxPos = curr % w;
    const cyPos = (curr / w) | 0;
    if (cxPos > 0) { const ni = curr - 1; if (!visited[ni] && isMagentaPixel(d[ni*4], d[ni*4+1], d[ni*4+2])) { visited[ni]=1; queue[qTail++]=ni; } }
    if (cxPos < w - 1) { const ni = curr + 1; if (!visited[ni] && isMagentaPixel(d[ni*4], d[ni*4+1], d[ni*4+2])) { visited[ni]=1; queue[qTail++]=ni; } }
    if (cyPos > 0) { const ni = curr - w; if (!visited[ni] && isMagentaPixel(d[ni*4], d[ni*4+1], d[ni*4+2])) { visited[ni]=1; queue[qTail++]=ni; } }
    if (cyPos < h - 1) { const ni = curr + w; if (!visited[ni] && isMagentaPixel(d[ni*4], d[ni*4+1], d[ni*4+2])) { visited[ni]=1; queue[qTail++]=ni; } }
  }
  cx.putImageData(imgData, 0, 0);
  return c;
}

// Pure-CSS crisp icon cropper for Items_UI.png (4x8 grid, crops TOP 72% of cell to exclude printed text labels!)
// Works 100% natively on BOTH file:// and http:// with ZERO CORS canvas taint!
function getIconHTML(iconIdx, fallbackEmoji, size = 18) {
  const url = ASSET_URLS.Items_UI;
  if (!url || iconIdx === undefined || iconIdx === null) {
    return `<span style="font-size:${Math.max(12, size - 2)}px;line-height:1;">${fallbackEmoji}</span>`;
  }
  const col = iconIdx % 8;
  const row = Math.floor(iconIdx / 8);
  // Items_UI.png is 2752x1536 (cell = 344x384). Top icon art sits nicely in ~74% height of cell (344x284)
  // Scale sheet so each 344x284 icon art fits inside `size x size` cleanly!
  const sheetW = size * 8 * 1.08;
  const sheetH = size * 4 * 1.38;
  const cellW = sheetW / 8;
  const cellH = sheetH / 4;
  const ox = -(col * cellW + (cellW - size) * 0.5);
  const oy = -(row * cellH + cellH * 0.02);
  return `<span class="item-ico" style="width:${size}px;height:${size}px;background-image:url('${url}');background-size:${sheetW.toFixed(1)}px ${sheetH.toFixed(1)}px;background-position:${ox.toFixed(1)}px ${oy.toFixed(1)}px;"></span>`;
}

// Pure-CSS crisp 4x4 sprite icon helper for Relics_And_Secrets.png (11 Legendary Relics + 2 Secret Recipes + Tankard + Coin + Wax Dispatch)
function getRelicIconHTML(relicIdx, fallbackEmoji, size = 22) {
  const url = ASSET_URLS.Relics_And_Secrets || "Relics_And_Secrets.png";
  if (relicIdx === undefined || relicIdx === null) {
    return `<span style="font-size:${Math.max(12, size - 2)}px;line-height:1;">${fallbackEmoji || "✨"}</span>`;
  }
  const col = relicIdx % 4;
  const row = Math.floor(relicIdx / 4);
  const sheetW = size * 4;
  const sheetH = size * 4;
  const ox = -(col * size);
  const oy = -(row * size);
  return `<span class="relic-ico-img" style="width:${size}px;height:${size}px;background-image:url('${url}');background-size:${sheetW}px ${sheetH}px;background-position:${ox}px ${oy}px;"></span>`;
}

function updateAssetBadges() {
  const cnt = `${countLoadedAssets()}/${Object.keys(ASSET_MANIFEST).length}`;
  const el1 = document.getElementById("asset-count");
  if (el1) el1.textContent = cnt;
}

function handleLocalFilesUpload(fileList) {
  if (!fileList || !fileList.length) return;
  const stemLookup = {};
  Object.keys(ASSET_MANIFEST).forEach(key => {
    const def = ASSET_MANIFEST[key];
    [def.file].concat(def.fallbacks || []).forEach(fn => {
      stemLookup[fn.toLowerCase()] = key;
      const dot = fn.lastIndexOf(".");
      if (dot > 0) stemLookup[fn.slice(0, dot).toLowerCase()] = key;
    });
    stemLookup[key.toLowerCase()] = key;
  });

  Array.from(fileList).forEach(file => {
    const lower = file.name.toLowerCase();
    const stem = lower.includes(".") ? lower.slice(0, lower.lastIndexOf(".")) : lower;
    if (lower.endsWith(".mp3") || lower.endsWith(".ogg") || lower.endsWith(".wav")) {
      AUDIO_OVERRIDES[stem] = URL.createObjectURL(file);
      return;
    }
    const matchedKey = stemLookup[lower] || stemLookup[stem];
    if (!matchedKey) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const processed = processChromaKey(img, ASSET_MANIFEST[matchedKey].keyMode, file.name);
        LOADED_ASSETS[matchedKey] = processed;
        ASSET_URLS[matchedKey] = (processed instanceof HTMLCanvasElement) ? processed.toDataURL("image/png") : ev.target.result;
        ASSET_STATUS[matchedKey] = file.name;
        updateAssetBadges();
        if (typeof renderAssetModalGrid === "function") renderAssetModalGrid();
        if (typeof renderDeck === "function") renderDeck();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

const ASSET_LOADING = {};

// Core Day-1 / Title essentials loaded immediately on boot (~6x smaller & faster on mobile cellular!)
const CORE_BOOT_ASSETS = new Set([
  "intro_backdrop", "ui_intro_crest",
  "Items_UI", "Relics_And_Secrets", "Kingdom_Map", "Props_Taps_Memorials",
  "Master_Barkeep", "Vespera_Botanist", "Patron_Hooded_Stranger",
  "Taproom_Level_1", "Level_1-2_Chairs", "Level_1-2_ChairSeats", "Level_1-2_ChairBacks", "Level_1-2_Bar", "Level_1-2_Tables", "Railing",
  "Patron_1_Male", "Patron_1_Female", "Patron_1B_Male", "Patron_1B_Female", "Patron_1C_Male", "Patron_1C_Female",
  "Patron_2_Male", "Patron_2_Female", "Patron_2B_Male", "Patron_2B_Female",
  "Courtyard_BS0-S0"
]);

function ensureAssetLoaded(key) {
  if (!key || LOADED_ASSETS[key] || ASSET_LOADING[key]) return LOADED_ASSETS[key] || null;
  if (window.location.protocol === "blob:") return null;
  const def = ASSET_MANIFEST[key];
  if (!def) return null;
  ASSET_LOADING[key] = true;
  const candidates = [def.file].concat(def.fallbacks || []);
  let idx = 0;
  const tryNext = () => {
    if (idx >= candidates.length || LOADED_ASSETS[key]) { delete ASSET_LOADING[key]; return; }
    const path = candidates[idx++];
    const img = new Image();
    img.onload = () => {
      delete ASSET_LOADING[key];
      LOADED_ASSETS[key] = processChromaKey(img, def.keyMode, path);
      ASSET_URLS[key] = path;
      ASSET_STATUS[key] = path;
      updateAssetBadges();
      if (key === "Items_UI" && typeof renderDeck === "function") renderDeck();
      if ((def.category === "hero" || def.category === "hero_alt") && typeof isDashTabOpen === "function") {
        if (isDashTabOpen("guild") && typeof renderGuildModal === "function") renderGuildModal();
        if (isDashTabOpen("missions") && typeof renderMissionsModal === "function") renderMissionsModal();
      }
    };
    img.onerror = tryNext;
    img.src = path;
  };
  tryNext();
  return null;
}

function preloadCampaignAssets(st) {
  if (!st) return;
  const lv = st.taproomLv || 1;
  // Preload all 5 Taproom art shells for instant piece-by-piece modular renovation compositing!
  for (let i = 1; i <= 5; i++) ensureAssetLoaded(`Taproom_Level_${i}`);
  const rens = Array.isArray(st.renovations) ? st.renovations : [];
  if (lv >= 5 || rens.includes("marble_bar") || rens.includes("carved_tables")) {
    ensureAssetLoaded("Level_5_Chairs"); ensureAssetLoaded("Level_5_ChairSeats"); ensureAssetLoaded("Level_5_ChairBacks");
    ensureAssetLoaded("Level_5_Bar"); ensureAssetLoaded("Level_5_Tables");
  }
  if (lv >= 3 || rens.includes("timber_walls")) {
    ensureAssetLoaded("Level_3-4_Chairs"); ensureAssetLoaded("Level_3-4_ChairSeats"); ensureAssetLoaded("Level_3-4_ChairBacks");
    ensureAssetLoaded("Level_3-4_Bar"); ensureAssetLoaded("Level_3-4_Tables");
  }
  if (st.stageBuilt) {
    ensureAssetLoaded(lv >= 4 ? "Level_4-5_Stage" : "Level_1-3_Stage");
    if (st.bookedBand) ensureAssetLoaded(`Band_${st.bookedBand}`);
    else ensureAssetLoaded("Stage_Band");
  }
  if (st.barStaffHired) {
    const sf = lv >= 5 ? "_Lv5" : (lv <= 2 ? "_Lv1" : "");
    ensureAssetLoaded(`Barmaid_1${sf}`);
    ensureAssetLoaded(`Barmaid_2${sf}`);
    ensureAssetLoaded(`Barback_Male${sf}`);
  }
  if (st.guildUnlocked || st.blacksmithLv > 0 || st.stablesBuilt || (Array.isArray(st.courtyardRenovations) && st.courtyardRenovations.length)) {
    const bs = st.blacksmithLv || 0;
    ensureAssetLoaded(`Courtyard_BS${bs}-${st.stablesBuilt ? "S1" : "S0"}`);
    ensureAssetLoaded(`Courtyard_BS${bs}-${st.stablesBuilt ? "S2-5" : "S0-5"}`);
    ensureAssetLoaded("Courtyard_Estate_Master");
  }
  if (lv >= 3 || st.week >= FINALE_WEEK) {
    ensureAssetLoaded("Secret_Society_Room");
    ensureAssetLoaded("Secret_Society_Room_Upgraded");
    ensureAssetLoaded("Sanctum_Table");
    ensureAssetLoaded("Sanctum_Table_Upgraded");
    ensureAssetLoaded("Sanctum_ChairBacks");
  }
  // Load Patrons & Regime tiers reachable at this Taproom level (including early-round style variants!)
  for (let t = 1; t <= Math.min(5, lv + 1); t++) {
    ensureAssetLoaded(`Patron_${t}_Male`);
    ensureAssetLoaded(`Patron_${t}_Female`);
    if (t === 1) {
      ensureAssetLoaded("Patron_1B_Male"); ensureAssetLoaded("Patron_1B_Female");
      ensureAssetLoaded("Patron_1C_Male"); ensureAssetLoaded("Patron_1C_Female");
    } else if (t === 2) {
      ensureAssetLoaded("Patron_2B_Male"); ensureAssetLoaded("Patron_2B_Female");
    }
  }
  if (st.week >= 1) {
    ensureAssetLoaded("Regime_Soldier_Male"); ensureAssetLoaded("Regime_Soldier_Female");
    ensureAssetLoaded("Regime_Officer_Male"); ensureAssetLoaded("Regime_Officer_Female");
  }
  // Preload active Guild, Recruits, and Society hero sheets (+ fallback base keys)
  const heroes = [
    ...(st.guild || []),
    ...(st.recruits || []),
    ...((st.society && st.society.active) || []),
    ...((st.society && st.society.fallen) || [])
  ];
  heroes.forEach(h => {
    if (h && h.assetKey) {
      ensureAssetLoaded(h.assetKey);
      ensureAssetLoaded(h.assetKey.replace(/_(Alt|V2|V3)$/, ""));
    }
  });
}

function tryAutoLoadManifest() {
  if (window.location.protocol === "blob:") return;
  CORE_BOOT_ASSETS.forEach(key => ensureAssetLoaded(key));
}

// Gentle mobile haptic pulse helper (safe no-op on iOS / desktop)
function triggerHaptic(pattern) {
  try {
    if (!SPRITE_RENDER_CFG.reducedEffects && navigator && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch (e) {}
}

/* ============================================================================
   UPGRADED LAYERED WEB AUDIO TAVERN SOUNDTRACK & FOLEY SFX ENGINE
   ============================================================================ */
const SoundEngine = {
  ctx: null,
  masterGain: null,
  muted: false,
  audioUnlocked: false,
  beatTimer: 0,
  stepIdx: 0,
  hearthTimer: 0,
  breezeTimer: 0,
  extAudio: null,
  extKey: null,
  bgmPlayers: {},
  bgmFailed: {},
  bgmActiveKey: null,
  bgmVol: {},
  bgmTargetVol: 0.44,

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      try {
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.72 * (typeof META.sfxVol === "number" ? META.sfxVol : 0.85);
        this.masterGain.connect(this.ctx.destination);
      } catch (e) {}
    }
  },
  applyVolumeSettings() {
    if (this.masterGain) {
      this.masterGain.gain.value = 0.72 * (typeof META.sfxVol === "number" ? META.sfxVol : 0.85);
    }
    if (this.extAudio) {
      this.extAudio.volume = Math.max(0, Math.min(1, 0.44 * (typeof META.musicVol === "number" ? META.musicVol : 0.78)));
    }
  },
  resume() {
    this.audioUnlocked = true;
    this.init();
    if (this.ctx && this.ctx.state === "suspended") {
      try { this.ctx.resume(); } catch (e) {}
    }
    if (typeof this.startAmbience === "function") this.startAmbience();
    if (!this.muted && this.bgmActiveKey && this.bgmPlayers[this.bgmActiveKey]) {
      const a = this.bgmPlayers[this.bgmActiveKey];
      if (a.paused) a.play().catch(() => {});
    }
  },
  toggleMute() {
    this.muted = !this.muted;
    Object.values(this.bgmPlayers).forEach(a => {
      if (this.muted) a.pause();
    });
    if (this.muted && this.extAudio) this.extAudio.pause();
    else if (!this.muted) {
      if (this.extAudio) this.extAudio.play().catch(() => {});
      if (this.bgmActiveKey && this.bgmPlayers[this.bgmActiveKey]) {
        this.bgmPlayers[this.bgmActiveKey].play().catch(() => {});
      }
    }
    const b = document.getElementById("btn-audio");
    if (b) b.textContent = this.muted ? "🔇 Muted" : "🔊 Audio";
  },
  pauseAllStreams() {
    Object.values(this.bgmPlayers).forEach(a => { if (!a.paused) a.pause(); });
    if (this.extAudio && !this.extAudio.paused) this.extAudio.pause();
  },
  resumeActiveStream() {
    if (this.muted || !this.audioUnlocked) return;
    if (this.extAudio) { this.extAudio.play().catch(() => {}); return; }
    if (this.bgmActiveKey && this.bgmPlayers[this.bgmActiveKey]) {
      this.bgmPlayers[this.bgmActiveKey].play().catch(() => {});
    }
  },
  tone(freq, dur, type = "triangle", gainVal = 0.06, slideTo = null, delay = 0) {
    if (this.muted) return;
    this.resume();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  },
  // Filtered noise burst for liquid pouring, fireplace crackle, wood thuds & crowd texture
  noise(dur, filterFreq = 1200, q = 2.0, gainVal = 0.04, delay = 0) {
    if (this.muted) return;
    this.resume();
    if (!this.ctx || !this.masterGain) return;
    const sampleCount = Math.max(256, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) ch[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.value = filterFreq;
    flt.Q.value = q;
    const g = this.ctx.createGain();
    const now = this.ctx.currentTime + delay;
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  },
  // Plucked acoustic lute/harp/banjo/theorbo note with warm lowpass envelope
  pluck(freq, dur = 0.45, gainVal = 0.036, delay = 0, bright = 4.5) {
    if (this.muted || !this.ctx || !this.masterGain || !freq) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now);
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(Math.min(7200, freq * bright), now);
    flt.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 1.25), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.04);
  },
  // Warm bowed string voice (fiddle / viola / cello) with soft attack and gentle vibrato
  bowed(freq, dur = 0.42, gainVal = 0.030, delay = 0) {
    if (this.muted || !this.ctx || !this.masterGain || !freq) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now);
    lfo.frequency.value = 5.4;
    lfoGain.gain.value = freq * 0.007;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(Math.min(3200, freq * 3.1), now);
    flt.Q.value = 1.6;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.06, dur * 0.28));
    g.gain.setValueAtTime(gainVal * 0.88, now + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.04);
    lfo.stop(now + dur + 0.04);
  },
  // Warm reed / concertina / bagpipe / brass voice
  reed(freq, dur = 0.36, gainVal = 0.024, delay = 0, nasal = 1800) {
    if (this.muted || !this.ctx || !this.masterGain || !freq) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(freq, now);
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(Math.min(3400, Math.max(freq * 1.8, nasal)), now);
    flt.Q.value = 1.4;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.04);
  },
  // Airy wooden flute / fife / penny-whistle / soprano bell voice
  flute(freq, dur = 0.36, gainVal = 0.032, delay = 0) {
    if (this.muted || !this.ctx || !this.masterGain || !freq) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.032);
    g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.04);
    this.noise(0.03, Math.min(4800, freq * 2.5), 4.0, gainVal * 0.22, delay);
  },
  // Acoustic medieval percussion kit (bodhran, snare, brush, tambourine, cymbal)
  drum(kind, gainVal = 0.035, delay = 0) {
    if (this.muted || !this.ctx || !this.masterGain) return;
    if (kind === "kick" || kind === "bodhran") {
      this.tone(kind === "bodhran" ? 132 : 108, 0.14, "sine", gainVal * 1.6, 52, delay);
      this.noise(0.04, 280, 1.4, gainVal * 0.45, delay);
    } else if (kind === "snare") {
      this.tone(185, 0.07, "triangle", gainVal * 0.7, 110, delay);
      this.noise(0.085, 2200, 1.3, gainVal * 0.95, delay);
    } else if (kind === "brush") {
      this.noise(0.065, 1650, 1.8, gainVal * 0.55, delay);
    } else if (kind === "tambourine" || kind === "cymbal") {
      this.noise(kind === "cymbal" ? 0.22 : 0.075, kind === "cymbal" ? 5600 : 4600, 2.6, gainVal * 0.65, delay);
    }
  },
  playSFX(kind) {
    if (this.muted) return;
    switch (kind) {
      case "ui_click":
        this.tone(360, 0.035, "triangle", 0.04, 290);
        break;
      case "page_turn":
        this.noise(0.085, 2100, 1.4, 0.032);
        this.noise(0.06, 3400, 2.2, 0.018, 0.03);
        break;
      case "door_bell":
        this.tone(1174.66, 0.16, "sine", 0.034);
        this.tone(1567.98, 0.24, "sine", 0.030, null, 0.07);
        this.noise(0.05, 520, 1.5, 0.018);
        break;
      case "pour_tick": {
        const pct = (typeof holdState !== "undefined" ? holdState.pct : 50);
        this.noise(0.075, 650 + pct * 18, 2.8, 0.035);
        this.noise(0.045, 2200 + pct * 22, 4.2, 0.016, 0.015);
        this.tone(220 + pct * 4.4, 0.055, "sine", 0.026, 250 + pct * 4.8);
        break;
      }
      case "serve_good":
        // Wooden mug thud + warm glass clink + chord
        this.noise(0.055, 360, 1.4, 0.048);
        this.tone(1480, 0.05, "sine", 0.032, null, 0.01);
        this.tone(523.25, 0.13, "triangle", 0.068);
        this.tone(659.25, 0.19, "triangle", 0.074, null, 0.06);
        break;
      case "serve_perfect":
        // Crisp crystal clink + celebratory harp arpeggio
        this.noise(0.045, 420, 1.5, 0.040);
        this.tone(1760, 0.08, "sine", 0.055);
        this.tone(2349.3, 0.10, "sine", 0.035, null, 0.03);
        this.tone(587.33, 0.14, "triangle", 0.078, null, 0.02);
        this.tone(880.00, 0.18, "triangle", 0.084, null, 0.075);
        this.tone(1174.66, 0.26, "sine", 0.076, null, 0.13);
        break;
      case "serve_miss":
        this.noise(0.10, 320, 1.2, 0.04);
        this.tone(190, 0.20, "sawtooth", 0.055, 125);
        break;
      case "coin":
        this.tone(1318.5, 0.07, "sine", 0.06);
        this.tone(1760.0, 0.14, "sine", 0.065, null, 0.055);
        this.tone(2093.0, 0.12, "sine", 0.04, null, 0.10);
        break;
      case "cheap":
        this.tone(659, 0.09, "triangle", 0.06);
        this.tone(987, 0.15, "triangle", 0.065, null, 0.06);
        break;
      case "fair":
        this.tone(523.25, 0.13, "sine", 0.055);
        break;
      case "pricey":
        this.tone(311, 0.16, "triangle", 0.05, 255);
        break;
      case "outrageous":
        this.tone(175, 0.24, "sawtooth", 0.065, 105);
        this.noise(0.14, 240, 1.0, 0.05);
        break;
      case "anvil":
        // Metallic forge ring + harmonic overtone
        this.tone(987, 0.22, "square", 0.055, 940);
        this.tone(2460, 0.30, "sine", 0.05, 2400);
        this.noise(0.05, 3200, 4.0, 0.04);
        break;
      case "horse":
        this.tone(390, 0.09, "triangle", 0.05, 560);
        this.tone(540, 0.14, "triangle", 0.045, 340, 0.08);
        break;
      case "soldier_alert":
        // Heavy boots + brass warning horn
        this.noise(0.08, 180, 1.0, 0.06);
        this.tone(196, 0.18, "sawtooth", 0.065);
        this.tone(146.8, 0.28, "sawtooth", 0.07, null, 0.14);
        break;
      case "society":
        this.pluck(293.66, 0.55, 0.055);
        this.pluck(349.23, 0.65, 0.05, 0.11);
        this.pluck(440.00, 0.75, 0.045, 0.22);
        break;
      case "victory":
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
          this.tone(n, 0.30, "triangle", 0.08, null, i * 0.09);
        });
        break;
      case "last_call_bell":
        // Bright brass tavern last-call bell (double ring!)
        [0, 0.24].forEach(d => {
          this.tone(1046.5, 0.45, "sine", 0.068, null, d);
          this.tone(2093.0, 0.30, "sine", 0.036, null, d);
          this.tone(1567.98, 0.36, "triangle", 0.028, null, d + 0.01);
        });
        break;
      case "brawl_stop":
        // Heavy thump + crisp heroic chime
        this.noise(0.09, 260, 1.1, 0.065);
        this.tone(392.0, 0.12, "triangle", 0.07, 523.25, 0.04);
        this.tone(659.25, 0.20, "sine", 0.065, null, 0.10);
        break;
      case "achievement":
        // Shimmering royal medallion fanfare
        [587.33, 739.99, 880.0, 1174.66].forEach((n, i) => {
          this.tone(n, 0.32, "triangle", 0.065, null, i * 0.08);
          this.tone(n * 2, 0.18, "sine", 0.025, null, i * 0.08 + 0.02);
        });
        break;
      case "defeat":
        [329.63, 293.66, 261.63, 196.00].forEach((n, i) => {
          this.tone(n, 0.34, "sawtooth", 0.06, null, i * 0.12);
        });
        break;
      case "wax_seal":
        // Deep parchment wax stamp thud + mystic harmonic shimmer
        this.noise(0.07, 190, 1.1, 0.068);
        this.tone(146.83, 0.16, "triangle", 0.085, 98.0);
        this.tone(587.33, 0.24, "sine", 0.042, null, 0.06);
        this.tone(880.00, 0.32, "sine", 0.035, null, 0.12);
        break;
      case "door_creak":
        this.tone(245, 0.11, "triangle", 0.032, 310);
        this.noise(0.06, 520, 2.0, 0.018);
        break;
    }
  },
  // Pentatonic escalating musical chime on consecutive Good/Perfect Rush-Hour Streaks!
  playStreakChime(streak, isPerfect) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return;
    const pent = [587.33, 659.25, 739.99, 880.00, 987.77, 1174.66, 1318.51, 1479.98, 1760.00];
    const idx = Math.max(0, Math.min(pent.length - 1, (streak || 1) - 1));
    const freq = pent[idx];
    this.tone(freq, isPerfect ? 0.28 : 0.18, "triangle", isPerfect ? 0.065 : 0.042, null, 0.05);
    if (isPerfect && streak >= 3) {
      this.tone(freq * 1.5, 0.24, "sine", 0.038, null, 0.11);
    }
  },
  // Soft procedural room ambient soundscape (hearth crackle + crowd murmur / breeze / sanctum hum)
  _ambTimer: null,
  startAmbience() {
    if (this._ambTimer) return;
    this._ambTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      if (typeof S === "undefined" || !S || (typeof isTitleHidden === "function" && !isTitleHidden())) return;
      const room = S.room || "taproom";
      if (room === "taproom") {
        // Gentle hearth ember crackle
        if (Math.random() < 0.55) {
          this.noise(0.025 + Math.random() * 0.03, 1800 + Math.random() * 1400, 3.2, 0.009);
        }
        // Subtle warm tavern crowd murmur scaling with seated patrons!
        const seated = (S.patrons || []).filter(p => p.state === "waiting" || p.state === "drinking").length;
        if (seated >= 2 && Math.random() < Math.min(0.75, 0.18 + seated * 0.06)) {
          const vol = Math.min(0.015, 0.004 + seated * 0.0012);
          this.noise(0.22 + Math.random() * 0.18, 340 + Math.random() * 220, 1.4, vol);
        }
      } else if (room === "courtyard") {
        // Crisp outdoor breeze + occasional distant bird / cricket chirp
        if (Math.random() < 0.35) this.noise(0.35, 620 + Math.random() * 240, 1.8, 0.008);
        if (Math.random() < 0.25) {
          const f = 1950 + Math.random() * 800;
          this.tone(f, 0.06, "sine", 0.011, f * 1.12);
        }
      } else if (room === "sanctum") {
        // Hushed candlelight & attic air whisper
        if (Math.random() < 0.30) this.noise(0.32, 240, 2.2, 0.007);
      }
    }, 950);
  }
};

// 10 Original 32-Step (~6-8s) Multi-Instrument Medieval Tavern Compositions (1 per Weekend Band!)
// Each song drives BOTH live Taproom music AND BandGallery.html stage audio preview!
const BAND_SONGS = {
  caitlin: {
    title: "Raise Your Mugs High",
    bpm: 136, stepSec: 0.22,
    leadVoice: "reed", harmVoice: "pluck", bassVoice: "triangle",
    scale: [293.66, 329.63, 369.99, 392.00, 440.00, 493.88, 554.37, 587.33, 659.25], // D Major
    mel:  [0,2,4,7, 7,6,4,2, 3,5,7,8, 7,5,4,-1, 0,2,4,7, 8,7,5,4, 2,4,5,4, 2,1,0,-1],
    bass: [146.83,146.83,196.00,146.83, 196.00,196.00,110.00,110.00, 146.83,146.83,123.47,123.47, 98.00,110.00,146.83,146.83],
    drums:"K.S.K.ST K.S.KKST K.S.K.ST K.SSKKST".replace(/\s+/g, "")
  },
  velvet: {
    title: "Whisper Under Lavender",
    bpm: 110, stepSec: 0.27,
    leadVoice: "bowed", harmVoice: "pluck", bassVoice: "triangle",
    scale: [293.66, 329.63, 349.23, 392.00, 440.00, 466.16, 523.25, 587.33], // D Minor
    mel:  [0,-1,2,4, 5,4,2,-1, 3,-1,4,6, 5,4,2,1, 0,2,4,7, 6,5,4,2, 3,2,1,2, 0,-1,-1,-1],
    bass: [146.83,146.83,116.54,116.54, 98.00,98.00,110.00,110.00, 146.83,130.81,116.54,110.00, 98.00,110.00,146.83,146.83],
    drums:"K..B..B. K..B.BB. K..B..B. K..B.B.B".replace(/\s+/g, "")
  },
  crows: {
    title: "Raven's Lantern",
    bpm: 120, stepSec: 0.25,
    leadVoice: "pluck", harmVoice: "bowed", bassVoice: "sawtooth", drone: 110.00,
    scale: [220.00, 246.94, 261.63, 293.66, 329.63, 349.23, 392.00, 440.00], // A Minor Gothic
    mel:  [0,4,5,4, 2,4,1,-1, 0,2,4,7, 6,5,4,-1, 7,6,5,4, 5,4,2,1, 2,4,3,2, 1,0,0,-1],
    bass: [110.00,110.00,87.31,87.31, 98.00,98.00,82.41,82.41, 110.00,110.00,87.31,98.00, 110.00,98.00,82.41,110.00],
    drums:"K.K.S... K.K.S.K. K.K.S..K K.KKSSK.".replace(/\s+/g, "")
  },
  lateshift: {
    title: "Last Ember on the Road",
    bpm: 102, stepSec: 0.29,
    leadVoice: "flute", harmVoice: "pluck", bassVoice: "triangle",
    scale: [246.94, 293.66, 329.63, 369.99, 392.00, 440.00, 493.88, 587.33], // G Maj / E Min Folk
    mel:  [2,-1,4,5, 4,2,1,-1, 0,1,2,4, 2,-1,-1,-1, 4,5,6,7, 6,5,4,2, 4,2,1,0, 2,-1,-1,-1],
    bass: [164.81,164.81,123.47,123.47, 130.81,130.81,146.83,146.83, 98.00,98.00,146.83,146.83, 130.81,146.83,164.81,164.81],
    drums:"K..B..K. B..B.K.. K..B..K. B...K.B.".replace(/\s+/g, "")
  },
  lowtide: {
    title: "Saltwind Shanty",
    bpm: 130, stepSec: 0.23,
    leadVoice: "flute", harmVoice: "reed", bassVoice: "triangle",
    scale: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25], // C Major Sea Shanty
    mel:  [4,4,5,4, 2,0,2,4, 5,5,7,5, 4,2,4,-1, 7,7,5,4, 5,4,2,0, 1,2,4,2, 1,0,0,-1],
    bass: [130.81,130.81,98.00,130.81, 174.61,174.61,130.81,98.00, 130.81,110.00,174.61,130.81, 146.83,98.00,130.81,130.81],
    drums:"K.B.B.K. B.B.K.BT K.B.B.K. B.S.K.BT".replace(/\s+/g, "")
  },
  heavyhearts: {
    title: "Stout & Timber Jig",
    bpm: 125, stepSec: 0.24,
    leadVoice: "bowed", harmVoice: "pluck", bassVoice: "triangle",
    scale: [349.23, 392.00, 440.00, 466.16, 523.25, 587.33, 659.25, 698.46], // F Major Drinking Song
    mel:  [0,2,4,4, 5,4,2,0, 1,3,4,2, 1,0,-1,-1, 4,5,7,5, 4,2,4,2, 3,2,1,2, 0,0,-1,-1],
    bass: [174.61,174.61,130.81,174.61, 116.54,130.81,174.61,130.81, 174.61,146.83,116.54,130.81, 116.54,130.81,174.61,174.61],
    drums:"K.T.K.ST K.T.KKST K.T.K.ST K.TSK.TT".replace(/\s+/g, "")
  },
  coldfront: {
    title: "Frostpeak Highland March",
    bpm: 125, stepSec: 0.24,
    leadVoice: "reed", harmVoice: "pluck", bassVoice: "triangle", drone: 146.83,
    scale: [293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 587.33], // D Dorian Highland
    mel:  [0,0,4,5, 4,2,3,4, 6,5,4,2, 3,2,0,-1, 7,7,6,4, 5,4,2,3, 4,6,5,4, 2,1,0,-1],
    bass: [146.83,146.83,130.81,146.83, 130.81,130.81,146.83,110.00, 146.83,130.81,110.00,130.81, 146.83,130.81,146.83,146.83],
    drums:"K.KK.K.K K.KK.SK. K.KK.K.K K.KKSKK.".replace(/\s+/g, "")
  },
  highwater: {
    title: "Riverboat Reel",
    bpm: 158, stepSec: 0.19,
    leadVoice: "bowed", harmVoice: "pluck", bassVoice: "triangle",
    scale: [392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99], // G Major Fast Reel
    mel:  [0,2,4,2, 5,4,2,1, 0,2,4,7, 6,4,2,1, 4,5,7,5, 4,2,4,5, 7,6,4,2, 1,2,0,-1],
    bass: [196.00,146.83,196.00,146.83, 130.81,196.00,146.83,196.00, 196.00,130.81,146.83,196.00, 130.81,146.83,196.00,196.00],
    drums:"K.S.K.SC K.S.KSS. K.S.K.SC KSSCKSS.".replace(/\s+/g, "")
  },
  glassharbor: {
    title: "Minuet of the Blue Lantern",
    bpm: 115, stepSec: 0.26,
    leadVoice: "flute", harmVoice: "pluck", bassVoice: "bowed",
    scale: [329.63, 369.99, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25], // E Minor / G Major Baroque
    mel:  [4,2,0,2, 4,7,6,4, 5,4,2,3, 4,-1,-1,-1, 7,6,5,4, 3,4,5,2, 1,2,4,2, 0,-1,-1,-1],
    bass: [164.81,164.81,196.00,196.00, 130.81,146.83,164.81,123.47, 164.81,146.83,130.81,123.47, 146.83,123.47,164.81,164.81],
    drums:"................................"
  },
  silverline: {
    title: "Gilded Spire Fanfare",
    bpm: 130, stepSec: 0.23,
    leadVoice: "pluck", harmVoice: "reed", bassVoice: "triangle",
    scale: [233.08, 261.63, 293.66, 311.13, 349.23, 392.00, 440.00, 466.16, 523.25], // Bb Major Capital Fanfare
    mel:  [0,4,7,7, 8,7,5,4, 3,4,5,7, 6,4,2,-1, 7,7,8,7, 5,4,5,7, 4,5,6,7, 7,-1,-1,-1],
    bass: [116.54,116.54,174.61,116.54, 155.56,174.61,116.54,174.61, 116.54,130.81,155.56,174.61, 155.56,174.61,116.54,116.54],
    drums:"K.S.K.SC K.SSK.SC K.S.K.SC KSSCKSSC".replace(/\s+/g, "")
  },
  cobalt_choir: {
    title: "Anthem of the Cobalt Rose",
    bpm: 118, stepSec: 0.25,
    leadVoice: "bowed", harmVoice: "flute", bassVoice: "bowed",
    scale: [293.66, 329.63, 349.23, 392.00, 440.00, 466.16, 523.25, 587.33], // D Minor Heroic Rebellion Anthem
    mel:  [0,4,4,5, 4,3,2,0, 4,6,7,6, 5,4,-1,-1, 7,6,5,4, 3,4,5,2, 3,2,1,0, 0,-1,-1,-1],
    bass: [146.83,146.83,174.61,174.61, 130.81,130.81,146.83,110.00, 146.83,130.81,116.54,110.00, 130.81,110.00,146.83,146.83],
    drums:"K..SK.T. K..SK.TC K..SK.T. K.SSK.TC".replace(/\s+/g, "")
  }
};

// Helper to play a single step of any band's signature multi-instrument song (used by live game + BandGallery!)
SoundEngine.playBandStep = function(bandId, stepIdx) {
  const song = BAND_SONGS[bandId] || BAND_SONGS.caitlin;
  if (this.muted || !this.ctx || this.ctx.state !== "running") return song.stepSec;
  const idx = stepIdx % song.mel.length;
  const deg = song.mel[idx];
  const dur = song.stepSec * 1.45;

  // 1. Lead melody instrument
  if (deg >= 0 && deg < song.scale.length) {
    const f = song.scale[deg];
    if (song.leadVoice === "bowed") this.bowed(f, dur, 0.028);
    else if (song.leadVoice === "reed") this.reed(f, dur, 0.024);
    else if (song.leadVoice === "flute") this.flute(f, dur, 0.032);
    else this.pluck(f, dur, 0.034, 0, bandId === "highwater" ? 6.0 : 4.5);
  }
  // 2. Harmonic companion instrument (chord/arpeggio on alternating beats)
  if (idx % 2 === 0 && deg >= 0) {
    const hDeg = Math.max(0, (deg + 2) % song.scale.length);
    const hf = song.scale[hDeg] * (song.harmVoice === "reed" ? 0.5 : 1.0);
    if (song.harmVoice === "bowed") this.bowed(hf, song.stepSec * 1.8, 0.016);
    else if (song.harmVoice === "reed") this.reed(hf, song.stepSec * 1.8, 0.015);
    else this.pluck(hf, song.stepSec * 1.6, 0.020);
  }
  // 3. Bassline & optional Highland/Gothic Drone
  if (idx % 2 === 0) {
    const bFreq = song.bass[(idx / 2) % song.bass.length];
    if (song.bassVoice === "bowed") this.bowed(bFreq, song.stepSec * 2.1, 0.026);
    else this.tone(bFreq, song.stepSec * 1.9, song.bassVoice || "triangle", 0.024);
  }
  if (song.drone && idx % 4 === 0) {
    this.reed(song.drone, song.stepSec * 4.2, 0.014, 0, 720);
  }
  // 4. Percussion pattern
  const d = song.drums[idx % song.drums.length];
  if (d === "K") this.drum(bandId === "coldfront" || bandId === "caitlin" ? "bodhran" : "kick", 0.030);
  else if (d === "S") this.drum("snare", 0.024);
  else if (d === "B") this.drum("brush", 0.022);
  else if (d === "T") this.drum("tambourine", 0.024);
  else if (d === "C") this.drum("cymbal", 0.022);

  return song.stepSec;
};

// Mastered Acoustic SoundFont MP3 Soundtrack Registry (4 Scene Themes + 10 Unique Weekend Bands)
const SOUNDTRACK_FILES = {
  title:            "Audio/theme_title.mp3",
  taproom:          "Audio/theme_taproom.mp3",
  courtyard:        "Audio/theme_courtyard.mp3",
  sanctum:          "Audio/theme_sanctum.mp3",
  band_caitlin:     "Audio/band_caitlin.mp3",
  band_velvet:      "Audio/band_velvet.mp3",
  band_crows:       "Audio/band_crows.mp3",
  band_lateshift:   "Audio/band_lateshift.mp3",
  band_lowtide:     "Audio/band_lowtide.mp3",
  band_heavyhearts: "Audio/band_heavyhearts.mp3",
  band_coldfront:   "Audio/band_coldfront.mp3",
  band_highwater:   "Audio/band_highwater.mp3",
  band_glassharbor: "Audio/band_glassharbor.mp3",
  band_silverline:  "Audio/band_silverline.mp3",
  band_cobalt_choir:"Audio/band_cobalt_choir.mp3"
};

const SOUNDTRACK_TITLES = {
  title:            "♪ The Cobalt Chicken Overture",
  taproom:          "♪ Hearth & Tankard",
  courtyard:        "♪ Sunlit Outskirts",
  sanctum:          "♪ Council of the Lavender Cloak",
  band_caitlin:     "🎸 Caitlin & The Loud Sounds — Raise Your Mugs High",
  band_velvet:      "🎻 The Velvet Alibi — Whisper Under Lavender",
  band_crows:       "🪕 Three Crows & a Lantern — Raven's Lantern",
  band_lateshift:   "🎵 The Late Shift — Last Ember on the Road",
  band_lowtide:     "⚓ Low Tide Chorus — Saltwind Shanty",
  band_heavyhearts: "🎻 The Heavy Hearts — Stout & Timber Jig",
  band_coldfront:   "🎶 Cold Front Trio — Frostpeak Highland March",
  band_highwater:   "🪕 Highwater Reel — Riverboat Reel",
  band_glassharbor: "🎼 Glass Harbor Quartet — Minuet of the Blue Lantern",
  band_silverline:  "🎺 Silver Line Ensemble — Gilded Spire Fanfare",
  band_cobalt_choir:"🌹 The Cobalt Choir — Anthem of the Cobalt Rose"
};

SoundEngine.getOrCreateBgm = function(trackKey) {
  if (this.bgmFailed[trackKey] || !SOUNDTRACK_FILES[trackKey]) return null;
  if (window.location.protocol === "blob:") return null;
  if (!this.bgmPlayers[trackKey]) {
    const a = new Audio(SOUNDTRACK_FILES[trackKey]);
    a.loop = true;
    a.preload = "auto";
    a.volume = 0;
    a.addEventListener("error", () => {
      this.bgmFailed[trackKey] = true;
      delete this.bgmPlayers[trackKey];
      if (this.bgmActiveKey === trackKey) this.bgmActiveKey = null;
    });
    this.bgmPlayers[trackKey] = a;
    this.bgmVol[trackKey] = 0;
  }
  return this.bgmPlayers[trackKey];
};

// Crossfade smoothly between mastered acoustic MP3 themes (+ subtle live hearth/courtyard ambience + Web Audio fallback!)
SoundEngine.stepMusic = function(dt) {
  if (this.muted || (typeof tabPaused !== "undefined" && tabPaused)) return;

  const onTitle = (typeof isTitleHidden === "function") ? !isTitleHidden() : false;
  const paused = !onTitle && (typeof isSimulationPaused === "function") && isSimulationPaused();

  // Check user-uploaded custom audio overrides first (when in-game)
  if (!onTitle && S) {
    const roomKey = S.room === "sanctum" ? "sanctum_theme" : (S.room === "courtyard" ? "courtyard_theme" : "taproom_theme");
    if (AUDIO_OVERRIDES[roomKey]) {
      Object.values(this.bgmPlayers).forEach(a => { if (!a.paused) a.pause(); });
      if (this.extKey !== roomKey) {
        if (this.extAudio) this.extAudio.pause();
        this.extAudio = new Audio(AUDIO_OVERRIDES[roomKey]);
        this.extAudio.loop = true;
        this.extAudio.volume = 0.35;
        this.extAudio.play().catch(() => {});
        this.extKey = roomKey;
      }
      return;
    }
  }

  // Subtle live ambient foley layered beneath mastered music (Taproom hearth crackle / Courtyard breeze)
  if (!onTitle && !paused && S && this.ctx && this.ctx.state === "running") {
    if (S.room === "taproom") {
      this.hearthTimer -= dt;
      if (this.hearthTimer <= 0) {
        this.hearthTimer = 0.55 + Math.random() * 1.25;
        this.noise(0.032, 1750 + Math.random() * 1300, 4.6, 0.007);
      }
    } else if (S.room === "courtyard") {
      this.breezeTimer -= dt;
      if (this.breezeTimer <= 0) {
        this.breezeTimer = 2.4 + Math.random() * 2.8;
        this.noise(0.55, 520 + Math.random() * 240, 1.2, 0.0045);
      }
    }
  }

  // Determine desired mastered soundtrack key (live Band Audition overrides room theme cleanly!)
  let desiredKey = "title";
  let targetVol = 0.42;
  const isAuditioning = !!(this.auditionKey && SOUNDTRACK_FILES[this.auditionKey]);
  if (isAuditioning) {
    desiredKey = this.auditionKey;
    targetVol = 0.54;
  } else if (!onTitle && S) {
    if (S.room === "taproom" && typeof isWeekendBandActive === "function" && isWeekendBandActive() && S.bookedBand && SOUNDTRACK_FILES["band_" + S.bookedBand]) {
      desiredKey = "band_" + S.bookedBand;
      targetVol = paused ? 0.22 : 0.48;
    } else if (S.room === "sanctum" || (typeof isFinaleMode === "function" ? isFinaleMode() : (S.week >= FINALE_WEEK && !S.endlessMode))) {
      desiredKey = "sanctum";
      targetVol = paused ? 0.20 : 0.44;
    } else if (S.room === "courtyard") {
      desiredKey = "courtyard";
      targetVol = paused ? 0.20 : 0.42;
    } else {
      desiredKey = "taproom";
      targetVol = paused ? 0.20 : 0.42;
    }
  }

  // Scale target music volume by player's Music Volume slider (META.musicVol)
  const mVolMult = (typeof META.musicVol === "number") ? META.musicVol : 0.78;
  targetVol *= isAuditioning ? Math.max(0.45, mVolMult) : mVolMult;

  // Stream & crossfade mastered MP3 tracks once user has interacted (respecting browser autoplay rules!)
  const desiredPlayer = this.audioUnlocked ? this.getOrCreateBgm(desiredKey) : null;
  if (desiredPlayer) {
    if (this.bgmActiveKey !== desiredKey) {
      this.bgmActiveKey = desiredKey;
      if (desiredPlayer.paused) {
        desiredPlayer.play().catch(() => {});
      }
      if (mVolMult > 0.02 && typeof showNowPlayingToast === "function" && SOUNDTRACK_TITLES[desiredKey]) {
        showNowPlayingToast(SOUNDTRACK_TITLES[desiredKey]);
      }
    } else if (desiredPlayer.paused && this.audioUnlocked) {
      desiredPlayer.play().catch(() => {});
    }

    // Smooth ~1.1s crossfade across all active/fading audio tracks (faster fade when auditioning)
    const fadeSpeed = isAuditioning ? 1.6 : 0.42; // volume units per second
    Object.keys(this.bgmPlayers).forEach(k => {
      const a = this.bgmPlayers[k];
      if (!a) return;
      const goal = (k === desiredKey) ? targetVol : 0;
      let cur = this.bgmVol[k] || 0;
      if (cur < goal) cur = Math.min(goal, cur + fadeSpeed * dt);
      else if (cur > goal) cur = Math.max(goal, cur - fadeSpeed * 1.15 * dt);
      this.bgmVol[k] = cur;
      try { a.volume = Math.max(0, Math.min(1, cur)); } catch (e) {}
      if (goal === 0 && cur <= 0.002 && !a.paused) {
        a.pause();
        try { a.currentTime = 0; } catch (e) {}
      }
    });
    return;
  }

  // Automatic Web Audio fallback ONLY if MP3 track failed to load (e.g. offline) and actively unpaused in-game
  if (onTitle || paused || !S || !this.bgmFailed[desiredKey]) return;

  this.beatTimer -= dt;
  if (this.beatTimer > 0) return;

  if (S.room === "taproom" && isWeekendBandActive() && S.bookedBand && BAND_SONGS[S.bookedBand]) {
    const stepSec = this.playBandStep(S.bookedBand, this.stepIdx);
    this.beatTimer = stepSec;
    this.stepIdx++;
    return;
  }

  let tempo = 0.44;
  let melody = [293.66, 329.63, 369.99, 440.00, 493.88, 587.33];
  let bass   = [146.83, 146.83, 110.00, 110.00, 123.47, 98.00, 110.00, 146.83];
  if (S.room === "sanctum" || (typeof isFinaleMode === "function" ? isFinaleMode() : (S.week >= FINALE_WEEK && !S.endlessMode))) {
    tempo = 0.56;
    melody = [220.00, 261.63, 293.66, 329.63, 349.23, 440.00];
    bass   = [110.00, 110.00, 87.31, 87.31, 98.00, 98.00, 82.41, 110.00];
  } else if (S.room === "courtyard") {
    tempo = 0.52;
    melody = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
    bass   = [130.81, 130.81, 98.00, 98.00, 110.00, 87.31, 98.00, 130.81];
  }
  this.beatTimer = tempo;
  if (!this.ctx || this.ctx.state !== "running") return;
  const pat = [0, 2, 3, 5, 3, 4, 2, 1, 0, 3, 4, 5, 4, 2, 1, 0];
  const idx = this.stepIdx % pat.length;
  this.pluck(melody[pat[idx]], tempo * 1.15, 0.022);
  if (idx % 2 === 0) this.tone(bass[(idx / 2) % bass.length], tempo * 1.6, "triangle", 0.022);
  this.stepIdx++;
};
