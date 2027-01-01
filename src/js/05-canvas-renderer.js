/* ============================================================================
   MODULE 5: DUAL-MODE HI-BIT CANVAS RENDERER (TAPROOM, COURTYARD, SANCTUM)
   ============================================================================ */

let hoveredEntity = null;
let inspectedEntity = null;
const ambientEmbers = Array.from({ length: 18 }, (_, i) => ({
  x: 118 + Math.random() * 48,
  y: 265 + Math.random() * 55,
  vy: 14 + Math.random() * 20,
  vx: -6 + Math.random() * 14,
  phase: i * 0.7,
  size: 1.5 + Math.random() * 1.8
}));
const dustMotes = Array.from({ length: 22 }, (_, i) => ({
  x: Math.random() * 960,
  y: 80 + Math.random() * 340,
  vx: 4 + Math.random() * 8,
  phase: i * 1.3
}));

// One-time GPU texture downscale cache for massive 2752x1536 Lv3-5 overlays (cuts VRAM & GPU sampling ~4.3x!)
const _fastLayerCache = new WeakMap();
function getFastLayer(img) {
  if (!img) return null;
  const iw = img.width || img.naturalWidth;
  const ih = img.height || img.naturalHeight;
  if (!iw || !ih || iw <= 1500) return img;
  const cached = _fastLayerCache.get(img);
  if (cached) return cached;
  const c = document.createElement("canvas");
  c.width = 1440; c.height = 675;
  const cctx = c.getContext("2d");
  cctx.imageSmoothingEnabled = true;
  cctx.imageSmoothingQuality = "high";
  cctx.drawImage(img, 0, 0, 1440, 675);
  _fastLayerCache.set(img, c);
  return c;
}

// Draw only the tight non-transparent bounding box of a full-frame overlay (avoids sampling 80-94% empty alpha!)
function drawCroppedLayer(ctx, img, lx, ly, lw, lh) {
  if (!img) return;
  const fast = getFastLayer(img);
  const iw = fast.width || fast.naturalWidth;
  const ih = fast.height || fast.naturalHeight;
  if (!iw || !ih) return;
  ctx.drawImage(fast, (lx / 960) * iw, (ly / 450) * ih, (lw / 960) * iw, (lh / 450) * ih, lx, ly, lw, lh);
}

// Adaptive HiDPI canvas backing size (crisp up to 1.5x DPR / 1536x720, eliminates 2x-4x wasted GPU fillrate!)
let _lastCanvasCssW = 0;
function syncCanvasBackingSize(canvas) {
  if (!canvas) return;
  const cssW = canvas.clientWidth || 960;
  if (cssW === _lastCanvasCssW && canvas.width >= 960 && canvas.width <= 1536) return;
  _lastCanvasCssW = cssW;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const targetW = Math.min(1536, Math.max(960, Math.round((cssW * dpr) / 32) * 32));
  const targetH = Math.round(targetW * (450 / 960));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
}

// Pre-baked offscreen glow & medallion sprite cache (eliminates 25–40 per-frame createRadialGradient allocations!)
let _perfSprites = null;
function getPerfSprites() {
  if (_perfSprites) return _perfSprites;
  const makeRadial = (sz, stops) => {
    const c = document.createElement("canvas");
    c.width = sz; c.height = sz;
    const gctx = c.getContext("2d");
    const r = sz / 2;
    const g = gctx.createRadialGradient(r, r, r * 0.04, r, r, r);
    stops.forEach(([off, col]) => g.addColorStop(off, col));
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, sz, sz);
    return c;
  };
  const makeMedallionBg = (c0, c1) => {
    const sz = 64, r = 24, cx = 32, cy = 30;
    const c = document.createElement("canvas");
    c.width = sz; c.height = sz;
    const mctx = c.getContext("2d");
    mctx.fillStyle = "rgba(8, 4, 2, 0.55)";
    mctx.beginPath(); mctx.arc(cx, cy + 3, r + 3, 0, Math.PI * 2); mctx.fill();
    const g = mctx.createRadialGradient(cx - 5, cy - 6, 3, cx, cy, r);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    mctx.fillStyle = g;
    mctx.beginPath(); mctx.arc(cx, cy, r, 0, Math.PI * 2); mctx.fill();
    return c;
  };
  _perfSprites = {
    warmGlow: makeRadial(128, [[0, "rgba(255, 206, 112, 1)"], [0.5, "rgba(245, 148, 52, 0.40)"], [1, "rgba(245, 130, 36, 0)"]]),
    hearthGlow: makeRadial(128, [[0, "rgba(255, 168, 62, 1)"], [0.5, "rgba(245, 118, 34, 0.42)"], [1, "rgba(255, 100, 20, 0)"]]),
    goldAura: makeRadial(64, [[0, "rgba(255, 224, 110, 1)"], [0.55, "rgba(243, 190, 62, 0.68)"], [1, "rgba(243, 190, 62, 0)"]]),
    medNormal: makeMedallionBg("#fdf5df", "#dfc696"),
    medVip: makeMedallionBg("#fff8db", "#e8c87a"),
    medSoldier: makeMedallionBg("#6e1b22", "#2f090d")
  };
  return _perfSprites;
}

// Fast O(1) lookup caches for Menu Items & Seats (avoids repeated .find() scans across 30 patrons x 60fps!)
let _menuByIdCache = null;
function getMenuItemFast(id) {
  if (!id) return null;
  if (!_menuByIdCache && typeof MENU_ITEMS !== "undefined") {
    _menuByIdCache = {};
    for (let i = 0; i < MENU_ITEMS.length; i++) _menuByIdCache[MENU_ITEMS[i].id] = MENU_ITEMS[i];
  }
  return _menuByIdCache ? (_menuByIdCache[id] || null) : null;
}
let _seatMapRef = null;
let _seatByIdCache = null;
function getSeatFast(id) {
  if (!id || typeof MAP_COORDS === "undefined" || !MAP_COORDS.seats) return null;
  if (_seatMapRef !== MAP_COORDS.seats) {
    _seatMapRef = MAP_COORDS.seats;
    _seatByIdCache = {};
    for (let i = 0; i < _seatMapRef.length; i++) _seatByIdCache[_seatMapRef[i].id] = _seatMapRef[i];
  }
  return _seatByIdCache[id] || null;
}

// Cached DOM refs & GPU-composited transform state for silky 60fps pour needle (zero layout thrash!)
let _pourFillEl = null;
let _pourNeedleEl = null;
let _pourTrackEl = null;
let _pourTrackW = 0;
let _lastPourPct = -1;
if (typeof window !== "undefined") {
  window.addEventListener("resize", () => { _pourTrackW = 0; _lastPourPct = -1; }, { passive: true });
}

// Draw a normalized slice from any loaded sprite/prop sheet with pixel-crisp scaling
function drawNormSlice(ctx, img, normRect, dx, dy, dw, dh) {
  if (!img || !normRect) return false;
  const iw = img.width || img.naturalWidth;
  const ih = img.height || img.naturalHeight;
  if (!iw || !ih) return false;
  ctx.imageSmoothingEnabled = (dw < normRect.w * iw * 0.92);
  ctx.drawImage(
    img,
    normRect.x * iw, normRect.y * ih, normRect.w * iw, normRect.h * ih,
    Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh)
  );
  return true;
}

// Draw a crisp icon from Items_UI.png (top 72% of cell only, zero text labels!)
function drawItemIconCanvas(ctx, iconIdx, cx, cy, size) {
  const sheet = LOADED_ASSETS.Items_UI;
  if (!sheet || iconIdx === undefined || iconIdx === null) return false;
  const iw = sheet.width || sheet.naturalWidth;
  const ih = sheet.height || sheet.naturalHeight;
  if (!iw || !ih) return false;
  const col = iconIdx % 8;
  const row = Math.floor(iconIdx / 8);
  const cw = iw / 8;
  const ch = ih / 4;
  ctx.drawImage(
    sheet,
    col * cw + cw * 0.04, row * ch + ch * 0.02, cw * 0.92, ch * 0.72,
    Math.round(cx - size / 2), Math.round(cy - size / 2), Math.round(size), Math.round(size)
  );
  return true;
}

// Draw a crisp hand-painted 32-bit relic / secret drink / coin icon from Relics_And_Secrets.png (4x4 grid)
function drawRelicIconCanvas(ctx, relicIdx, cx, cy, size) {
  if (typeof ensureAssetLoaded === "function" && !LOADED_ASSETS.Relics_And_Secrets) ensureAssetLoaded("Relics_And_Secrets");
  const sheet = LOADED_ASSETS.Relics_And_Secrets;
  if (!sheet || relicIdx === undefined || relicIdx === null) return false;
  const iw = sheet.width || sheet.naturalWidth;
  const ih = sheet.height || sheet.naturalHeight;
  if (!iw || !ih) return false;
  const col = relicIdx % 4;
  const row = Math.floor(relicIdx / 4);
  const cw = iw / 4;
  const ch = ih / 4;
  ctx.drawImage(
    sheet,
    col * cw + 2, row * ch + 2, cw - 4, ch - 4,
    Math.round(cx - size / 2), Math.round(cy - size / 2), Math.round(size), Math.round(size)
  );
  return true;
}

const serveBursts = [];
let roomFadeTimer = 0;
let lastRenderedRoom = null;
let canvasPulseTimer = 0;

function spawnServeBurst(x, y, isPerfect, streak = 0) {
  if (SPRITE_RENDER_CFG.reducedEffects) return;
  serveBursts.push({ x, y, t: 0, dur: isPerfect ? 0.55 : 0.35, isPerfect: !!isPerfect, streak });
  if (isPerfect) canvasPulseTimer = 0.14;
}

function triggerRoomCrossfade() {
  if (!SPRITE_RENDER_CFG.reducedEffects) roomFadeTimer = 0.22;
}

function drawCharacterSprite(ctx, assetKey, x, y, clock, state = "idle", animSeed = 0, scaleMult = 1.0, highlight = false, variant = null) {
  const now = performance.now() * 0.001;
  if (typeof ensureAssetLoaded === "function" && assetKey && !LOADED_ASSETS[assetKey]) ensureAssetLoaded(assetKey);
  const baseFallbackKey = /^Barkeep_(Male|Female)_Lv\d+$/.test(assetKey || "")
    ? `Barkeep_${RegExp.$1}_Lv1`
    : (/^Patron_(\d+)[A-Z]_(Male|Female)$/.test(assetKey || "")
      ? `Patron_${RegExp.$1}_${RegExp.$2}`
      : (assetKey || "").replace(/_(Alt|V2|V3)$/, ""));
  if (typeof ensureAssetLoaded === "function") {
    if (assetKey && !LOADED_ASSETS[assetKey]) ensureAssetLoaded(assetKey);
    if (baseFallbackKey && baseFallbackKey !== assetKey && !LOADED_ASSETS[baseFallbackKey]) ensureAssetLoaded(baseFallbackKey);
  }
  const resolvedKey = LOADED_ASSETS[assetKey] ? assetKey : baseFallbackKey;
  const rawImg = LOADED_ASSETS[resolvedKey];
  const img = (rawImg && variant && typeof getVariantSprite === "function") ? getVariantSprite(resolvedKey, rawImg, variant) : rawImg;
  const { row, flip } = clockToRowAndFlip(clock);
  const targetH = SPRITE_RENDER_CFG.renderHeight * scaleMult;

  if (img) {
    const layout = getSheetLayout(assetKey);
    const iw = img.width || img.naturalWidth;
    const ih = img.height || img.naturalHeight;
    let sx = 0, sy = 0, sw = 1, sh = 1;

    if (layout.customRowY) {
      // Special precision mapper for irregular Regime_Officer_Male.png
      const cfg = layout.customRowY[Math.max(0, Math.min(4, row))] || layout.customRowY[4];
      const cellW = iw / layout.cols;
      let col = cfg.idleCols[0];
      if (state === "strolling") {
        // Distance-synced leisurely country-road walk (animSeed carries distance px; ~2 footsteps/sec!)
        const stepUnit = cfg.walkCols.length >= 4 ? 10 : 18;
        col = cfg.walkCols[Math.floor((animSeed / stepUnit) % cfg.walkCols.length)];
      } else if (state === "walking" || state === "entering" || state === "leaving") {
        const wFps = cfg.walkCols.length >= 4 ? 6.0 : 3.6;
        col = cfg.walkCols[Math.floor((now * wFps + animSeed) % cfg.walkCols.length)];
      } else if (state === "waiting" || state === "seated") {
        col = cfg.waitCol;
      } else if (state === "drinking") {
        col = cfg.drinkCol;
      } else {
        const cyc = (now + animSeed * 1.7) % 3.4;
        col = (cyc > 2.85 && cfg.idleCols.length > 1) ? cfg.idleCols[1] : cfg.idleCols[0];
      }
      sx = col * cellW + 4;
      sy = cfg.y * ih;
      sw = cellW - 8;
      sh = cfg.h * ih;
    } else {
      const cellW = iw / layout.cols;
      const cellH = ih / layout.rows;
      let col = 0;
      if (state === "strolling") {
        // Distance-synced leisurely woodland-road stroll (zero foot-sliding & calm ~2 footsteps/sec cadence!)
        const wArr = layout.walk || [2, 3];
        const stepUnit = wArr.length >= 4 ? 9.5 : 17.5;
        col = wArr[Math.floor((Math.max(0, animSeed) / stepUnit) % wArr.length)];
      } else if (state === "walking" || state === "entering" || state === "leaving") {
        const wArr = layout.walk || [2, 3];
        const wFps = wArr.length >= 4 ? 6.0 : 3.6;
        col = wArr[Math.floor((now * wFps + animSeed) % wArr.length)];
      } else if (state === "waiting") {
        col = (layout.waiting || [0])[0];
      } else if (state === "drinking") {
        col = (layout.drinking || [0])[0];
      } else if (state === "seated") {
        col = (layout.seated || [0])[0];
      } else if (state === "pouring" || state === "action") {
        const aArr = layout.action || [0];
        col = aArr[Math.floor((now * 3.2 + animSeed) % aArr.length)];
      } else {
        const cyc = (now + animSeed * 1.7) % 3.4;
        col = (cyc > 2.85 && layout.idle && layout.idle.length > 1) ? layout.idle[1] : (layout.idle ? layout.idle[0] : 0);
      }

      col = Math.max(0, Math.min(layout.cols - 1, col));
      const mappedRow = layout.rowMap ? layout.rowMap[Math.max(0, Math.min(4, row))] : row;
      const rClamped = Math.max(0, Math.min(layout.rows - 1, mappedRow));
      // Small 1px inset prevents neighbor frame bleed
      sx = col * cellW + 1;
      sy = rClamped * cellH + 1;
      sw = Math.max(1, cellW - 2);
      sh = Math.max(1, cellH - 2);
    }

    const dw = targetH * (sw / sh);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));

    // Selection / hover golden ground ring
    if (highlight) {
      ctx.strokeStyle = "#f3c852";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -2, Math.max(14, dw * 0.34), 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Soft isometric ground shadow (subtle when perched on a bench/chair/barstool so sitting swaps seamlessly)
    const isSeatedPose = (state === "seated" || state === "waiting" || state === "drinking");
    ctx.fillStyle = isSeatedPose ? "rgba(0, 0, 0, 0.16)" : "rgba(0, 0, 0, 0.44)";
    ctx.beginPath();
    ctx.ellipse(0, -2, Math.max(8, dw * (isSeatedPose ? 0.18 : 0.24)), isSeatedPose ? 3.2 : 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (flip) ctx.scale(-1, 1);
    if (isSeatedPose && !SPRITE_RENDER_CFG.reducedEffects) {
      // Plant hips & legs firmly on the chair/stool (zero bouncing!), and animate ONLY a subtle
      // upper-torso breathing + relaxed sway pivoted right at the waist!
      const splitRatio = 0.56;
      const topSh = Math.round(sh * splitRatio);
      const botSh = sh - topSh;
      const topDh = targetH * splitRatio;
      const botDh = targetH - topDh;
      const dx = Math.round(-dw / 2);

      // 1. Lower half (hips & legs): 100% anchored to the seat surface
      ctx.drawImage(
        img,
        sx, sy + topSh, sw, botSh,
        dx, Math.round(-botDh), Math.round(dw), Math.ceil(botDh)
      );

      // 2. Upper half (head, shoulders & torso): subtle breathing + gentle tavern sway from the waist
      const isDrink = (state === "drinking");
      const swayRad = Math.sin(now * (isDrink ? 1.55 : 1.15) + animSeed * 1.7) * (isDrink ? 0.024 : 0.011);
      const breathY = 1.0 + Math.sin(now * (isDrink ? 2.15 : 1.75) + animSeed * 1.3) * (isDrink ? 0.018 : 0.010);
      ctx.save();
      ctx.translate(0, Math.round(-botDh) + 1);
      ctx.rotate(swayRad);
      ctx.scale(1, breathY);
      ctx.drawImage(
        img,
        sx, sy, sw, topSh + 1,
        dx, Math.round(-topDh) - 1, Math.round(dw), Math.ceil(topDh) + 2
      );
      ctx.restore();
    } else {
      // Subtle, organic vertical stride weight-transfer when strolling/walking (zero stiff gliding!)
      let strideBob = 0;
      if (state === "strolling") {
        strideBob = -Math.abs(Math.sin((Math.max(0, animSeed) / 17.5) * Math.PI)) * 1.4;
      } else if (state === "walking" || state === "entering" || state === "leaving") {
        strideBob = -Math.abs(Math.sin(now * 6.0 + animSeed)) * 1.2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, Math.round(-dw / 2), Math.round(-targetH + strideBob), Math.round(dw), Math.round(targetH));
    }
    ctx.restore();
    return;
  }

  // --- PROCEDURAL HI-BIT PIXEL FALLBACK ---
  const bob = (state === "walking" || state === "entering" || state === "leaving")
    ? Math.abs(Math.sin(now * 9 + animSeed)) * 3
    : 0;

  let cloak = "#3a5f42", tunic = "#5c3b24", trim = "#d9b359", hair = "#3b2314";
  if (assetKey.includes("Vespera")) { cloak = "#8c74b8"; tunic = "#2d262b"; trim = "#d9b359"; hair = "#3b2314"; }
  else if (assetKey.includes("Barkeep")) { cloak = "#4a2d1b"; tunic = "#d8cbb8"; trim = "#c89b3c"; hair = "#4a2e1b"; }
  else if (assetKey.includes("Regime")) { cloak = "#7a1c1c"; tunic = "#2b2d34"; trim = "#d4af37"; hair = "#1d1d1d"; }
  else if (assetKey.includes("Patron_5") || assetKey.includes("Bard")) { cloak = "#582a72"; tunic = "#8a3348"; trim = "#f3c852"; }
  else if (assetKey.includes("Patron_4") || assetKey.includes("Cavalier")) { cloak = "#8c6222"; tunic = "#27496d"; trim = "#f3c852"; }
  else if (assetKey.includes("Knight") || assetKey.includes("Smith")) { cloak = "#2c4c7e"; tunic = "#6d7682"; trim = "#c89b3c"; }
  else if (assetKey.includes("Alchemist") || assetKey.includes("Professor")) { cloak = "#235952"; tunic = "#3b2e26"; trim = "#72e698"; }

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - bob));
  if (highlight) {
    ctx.strokeStyle = "#f3c852"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 2 + bob, 14, 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath(); ctx.ellipse(0, 2 + bob, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = "#1c110b"; ctx.fillRect(-6, -10, 5, 10); ctx.fillRect(1, -10, 5, 10);
  ctx.fillStyle = cloak; ctx.fillRect(-9, -30, 18, 21);
  ctx.fillStyle = tunic; ctx.fillRect(-6, -28, 12, 16);
  ctx.fillStyle = trim;  ctx.fillRect(-6, -16, 12, 2);
  ctx.fillStyle = "#e6b894"; ctx.fillRect(-6, -41, 12, 11);
  ctx.fillStyle = row === 0 ? cloak : hair; ctx.fillRect(-7, -43, 14, row === 0 ? 12 : 5);
  if (row !== 0) {
    ctx.fillStyle = "#140b07";
    ctx.fillRect(row === 2 ? 2 : -3, -37, 2, 2);
    if (row >= 3) ctx.fillRect(2, -37, 2, 2);
  }
  ctx.restore();
}

function getStageBookButtonRect() {
  if (!S || S.room !== "taproom" || !S.stageBuilt) return null;
  if (isWeekendBandActive()) return null;
  if (typeof isFinaleMode === "function" && isFinaleMode()) return null;
  return { x: 774, y: 318, w: 132, h: 36 };
}

// Cached high-res modular Taproom canvas compositing owned piece-by-piece renovations seamlessly from Taproom_Level_1..5!
let _taproomCompCanvas = null;
let _taproomMaskCanvas = null;
let _taproomPatchCanvas = null;
window._taproomCompKey = "";

function getModularTaproomCanvas() {
  if (!S) return LOADED_ASSETS.Taproom_Level_1 || null;
  const rens = Array.isArray(S.renovations) ? S.renovations : [];
  if (typeof ensureAssetLoaded === "function") {
    for (let i = 1; i <= 5; i++) ensureAssetLoaded(`Taproom_Level_${i}`);
  }
  const baseImg = LOADED_ASSETS.Taproom_Level_1;
  if (!baseImg) return LOADED_ASSETS[`Taproom_Level_${S.taproomLv || 1}`] || null;
  if (rens.length === 0) return baseImg;
  if (typeof TAPROOM_RENOVATIONS !== "undefined" && rens.length >= TAPROOM_RENOVATIONS.length && LOADED_ASSETS.Taproom_Level_5) {
    return LOADED_ASSETS.Taproom_Level_5;
  }

  const loadedFlags = [1, 2, 3, 4, 5].map(i => LOADED_ASSETS[`Taproom_Level_${i}`] ? "1" : "0").join("");
  const key = rens.slice().sort().join(",") + "|" + loadedFlags;
  if (_taproomCompCanvas && window._taproomCompKey === key) return _taproomCompCanvas;

  const CW = 1440, CH = 675, sx = CW / 960, sy = CH / 450;
  if (!_taproomCompCanvas) { _taproomCompCanvas = document.createElement("canvas"); _taproomCompCanvas.width = CW; _taproomCompCanvas.height = CH; }
  if (!_taproomMaskCanvas) { _taproomMaskCanvas = document.createElement("canvas"); _taproomMaskCanvas.width = CW; _taproomMaskCanvas.height = CH; }
  if (!_taproomPatchCanvas) { _taproomPatchCanvas = document.createElement("canvas"); _taproomPatchCanvas.width = CW; _taproomPatchCanvas.height = CH; }

  const cctx = _taproomCompCanvas.getContext("2d");
  const mctx = _taproomMaskCanvas.getContext("2d");
  const pctx = _taproomPatchCanvas.getContext("2d");
  cctx.imageSmoothingEnabled = true; cctx.imageSmoothingQuality = "high";
  cctx.clearRect(0, 0, CW, CH);
  cctx.drawImage(baseImg, 0, 0, CW, CH);

  const ownedSet = new Set(rens);
  const drawOrder = (typeof TAPROOM_RENOVATION_DRAW_ORDER !== "undefined") ? TAPROOM_RENOVATION_DRAW_ORDER : rens;

  drawOrder.forEach(pid => {
    if (!ownedSet.has(pid)) return;
    if ((pid === "patch_hearth_wall" || pid === "patch_stair_wall" || pid === "patch_back_walls") && ownedSet.has("timber_walls")) return;
    const def = (typeof TAPROOM_RENOVATIONS !== "undefined") ? TAPROOM_RENOVATIONS.find(r => r.id === pid) : null;
    if (!def || !Array.isArray(def.regions)) return;

    def.regions.forEach(reg => {
      const srcImg = LOADED_ASSETS[`Taproom_Level_${reg.lv}`];
      if (!srcImg) return;
      const blurPx = Math.max(2, Math.round((reg.f || 10) * 0.9));

      // 1. Build feathered alpha mask for this renovation patch
      mctx.save();
      mctx.clearRect(0, 0, CW, CH);
      mctx.filter = `blur(${blurPx}px)`;
      mctx.fillStyle = "#ffffff";
      if (reg.kind === "poly" && Array.isArray(reg.pts) && reg.pts.length >= 3) {
        mctx.beginPath();
        reg.pts.forEach((pt, idx) => {
          if (idx === 0) mctx.moveTo(pt[0] * sx, pt[1] * sy);
          else mctx.lineTo(pt[0] * sx, pt[1] * sy);
        });
        mctx.closePath();
        mctx.fill();
      } else {
        const pad = Math.max(3, Math.round((reg.f || 10) * 0.5));
        const rx = (reg.x + pad) * sx, ry = (reg.y + pad) * sy;
        const rw = Math.max(4, (reg.w - pad * 2) * sx), rh = Math.max(4, (reg.h - pad * 2) * sy);
        const rad = Math.max(6, (reg.f || 10) * 1.4);
        mctx.beginPath();
        if (mctx.roundRect) mctx.roundRect(rx, ry, rw, rh, rad);
        else mctx.rect(rx, ry, rw, rh);
        mctx.fill();
      }
      mctx.restore();

      // 2. Cut feathered patch from source Taproom level artwork
      pctx.save();
      pctx.globalCompositeOperation = "source-over";
      pctx.clearRect(0, 0, CW, CH);
      pctx.drawImage(_taproomMaskCanvas, 0, 0);
      pctx.globalCompositeOperation = "source-in";
      pctx.imageSmoothingEnabled = true; pctx.imageSmoothingQuality = "high";
      pctx.drawImage(srcImg, 0, 0, CW, CH);
      pctx.restore();

      // 3. Composite smoothly onto Taproom hall
      cctx.drawImage(_taproomPatchCanvas, 0, 0);
    });
  });

  window._taproomCompKey = key;
  return _taproomCompCanvas;
}

function drawTaproomScene(ctx, dt) {
  const lv = S.taproomLv;
  const hasMarbleBar = (typeof hasRenovation === "function") ? hasRenovation("marble_bar") : (lv >= 5);
  const hasCarvedTables = (typeof hasRenovation === "function") ? hasRenovation("carved_tables") : (lv >= 5);
  const hasTimberWalls = (typeof hasRenovation === "function") ? hasRenovation("timber_walls") : (lv >= 3);
  if (typeof ensureAssetLoaded === "function") {
    if (hasMarbleBar || hasCarvedTables || lv >= 5) {
      ensureAssetLoaded("Level_5_Chairs"); ensureAssetLoaded("Level_5_ChairSeats"); ensureAssetLoaded("Level_5_ChairBacks");
      ensureAssetLoaded("Level_5_Bar"); ensureAssetLoaded("Level_5_Tables");
    }
    if (S.stageBuilt) {
      ensureAssetLoaded(lv >= 4 ? "Level_4-5_Stage" : "Level_1-3_Stage");
      if (S.bookedBand) ensureAssetLoaded(`Band_${S.bookedBand}`);
      else ensureAssetLoaded("Stage_Band");
    }
  }
  const bgImg = getModularTaproomCanvas();
  const now = performance.now() * 0.001;

  if (bgImg) {
    ctx.drawImage(getFastLayer(bgImg), 0, 0, 960, 450);
  } else {
    ctx.fillStyle = lv >= 4 ? "#261710" : "#1d110b";
    ctx.fillRect(0, 0, 960, 155);
    ctx.fillStyle = lv >= 3 ? "#3b2316" : "#301c11";
    ctx.fillRect(0, 155, 960, 295);
  }

  // Living Taproom Trophy Wall (subtle NG+ Liberator's Cobalt Rose Pennant on Upstairs Balcony)
  if (S) {
    ctx.save();
    const totalWins = META && META.victories ? Object.values(META.victories).reduce((a, b) => a + (b || 0), 0) : 0;
    const relicCount = META && META.artifacts ? Object.keys(META.artifacts).length : 0;
    if (totalWins > 0 || relicCount >= 10) {
      ctx.fillStyle = relicCount >= 10 ? "#7a4e10" : "#1b3a78";
      ctx.strokeStyle = "#f3c852"; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(426, 128); ctx.lineTo(446, 128); ctx.lineTo(446, 156);
      ctx.lineTo(436, 164); ctx.lineTo(426, 156); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd966"; ctx.font = "bold 10px serif"; ctx.textAlign = "center";
      ctx.fillText(relicCount >= 10 ? "★" : "🌹", 436, 148);
    }
    ctx.restore();
  }

  // Warm flickering hearth firelight overlay (pre-baked radial sprite — zero per-frame gradient allocation!)
  const perfSpr = getPerfSprites();
  if (!SPRITE_RENDER_CFG.reducedEffects) {
    const flick = 0.85 + Math.sin(now * 9.5) * 0.09 + Math.sin(now * 17.3) * 0.05;
    ctx.save();
    ctx.globalAlpha = +(0.25 * flick).toFixed(3);
    ctx.drawImage(perfSpr.hearthGlow, 145 - 195, 298 - 195, 390, 390);
    ctx.restore();
  }

  // 1. Upstairs Balcony Secret Society Members (SS_01..SS_05) behind Railing.png
  (S.society.active || []).slice(0, 5).forEach((hero, i) => {
    const slot = (MAP_COORDS.societySlots || [])[i];
    if (!slot || hero.missionId) return;
    const isSel = (inspectedEntity && inspectedEntity.id === hero.id) || (hoveredEntity && hoveredEntity.id === hero.id);
    drawCharacterSprite(ctx, hero.assetKey, slot.x, slot.y, slot.clock || 6, "idle", i + 20, 0.78, isSel, hero);
  });
  if (LOADED_ASSETS.Railing) {
    drawCroppedLayer(ctx, LOADED_ASSETS.Railing, 208, 79, 534, 220);
  }

  // 2. Animated Master Barkeep gliding smoothly behind the Bar Counter -> Bar Layer -> Draft Tap Prop
  const bkHome = MAP_COORDS.barkeepHome || { x: 536, y: 252, clock: 6 };
  if (barkeepAnim.targetX === undefined) barkeepAnim.targetX = bkHome.x;
  barkeepAnim.y = bkHome.y;
  const bkDx = barkeepAnim.targetX - barkeepAnim.x;
  let bkPose = barkeepAnim.pose;
  let bkClock = barkeepAnim.clock;
  if (Math.abs(bkDx) > 2.5) {
    const step = Math.min(Math.abs(bkDx), 145 * Math.max(0.016, dt || 0.016));
    barkeepAnim.x += Math.sign(bkDx) * step;
    bkPose = "walking";
    bkClock = bkDx > 0 ? 3 : 9;
  } else {
    barkeepAnim.x = barkeepAnim.targetX;
  }
  const bkKey = (typeof getActiveBarkeepAssetKey === "function") ? getActiveBarkeepAssetKey() : "Barkeep_Male_Lv1";
  if (typeof ensureAssetLoaded === "function") ensureAssetLoaded(bkKey);
  drawCharacterSprite(ctx, bkKey, barkeepAnim.x, barkeepAnim.y, bkClock, bkPose, 0, 0.96);

  // 3. Per-piece foreground furniture & bar layers (marble bar/stools & carved marble tables upgrade independently!)
  const barFurnTier = hasMarbleBar ? "Level_5" : (hasTimberWalls ? "Level_3-4" : "Level_1-2");
  const tableFurnTier = hasCarvedTables ? "Level_5" : (hasTimberWalls ? "Level_3-4" : "Level_1-2");
  if (typeof ensureAssetLoaded === "function") {
    if (barFurnTier !== "Level_1-2") { ensureAssetLoaded(`${barFurnTier}_Bar`); ensureAssetLoaded(`${barFurnTier}_Chairs`); }
    if (tableFurnTier !== "Level_1-2") {
      ensureAssetLoaded(`${tableFurnTier}_Chairs`);
      ensureAssetLoaded(`${tableFurnTier}_ChairSeats`);
      ensureAssetLoaded(`${tableFurnTier}_ChairBacks`);
      ensureAssetLoaded(`${tableFurnTier}_Tables`);
    }
  }

  const barImg = LOADED_ASSETS[`${barFurnTier}_Bar`] || LOADED_ASSETS["Level_1-2_Bar"];
  if (barImg) {
    drawCroppedLayer(ctx, barImg, 414, 209, 296, 89);
  }

  // Render actual bar-angled Draft Tap Prop from Props_Taps_Memorials.png on the bar counter!
  const tapPos = MAP_COORDS.barTap || { x: 576, y: 238 };
  const propsImg = LOADED_ASSETS.Props_Taps_Memorials;
  if (propsImg) {
    const rl = getDiff().realLifeRules;
    const tapRect = (S.tapTier === 3 && !rl)
      ? UI_SLICE_DEFAULTS.props.tapAlch
      : (S.tapTier >= 2 ? UI_SLICE_DEFAULTS.props.tapBrass : UI_SLICE_DEFAULTS.props.tapWood);
    const tapH = S.tapTier === 3 && !rl ? 44 : (S.tapTier >= 2 ? 39 : 33);
    const tapW = tapH * (tapRect.w * 2400) / (tapRect.h * 1792);
    // Subtle perspective-tilted grounding shadow flush on the +6 deg wood/marble bar top
    ctx.save();
    ctx.translate(tapPos.x, tapPos.y + 3);
    ctx.rotate(0.105);
    ctx.fillStyle = "rgba(18, 8, 3, 0.34)";
    ctx.beginPath();
    ctx.ellipse(0, 0, tapW * 0.48, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawNormSlice(ctx, propsImg, tapRect, tapPos.x - tapW / 2, tapPos.y - tapH + 6, tapW, tapH);

    // Live animated golden ale pour stream & crisp frothy foam crown (or arcane shimmer on Tier 3 back-spigot Alchemist Tower!)
    if (holdState && holdState.active && !SPRITE_RENDER_CFG.reducedEffects) {
      const pct = holdState.pct || 0;
      const inGold = pct >= 75 && pct <= 92;
      const inGreen = pct >= 50 && pct < 75;
      const streamCol = inGold ? "#ffe97a" : (inGreen ? "#f5c84c" : "#d9922b");
      ctx.save();
      if (S.tapTier === 3 && !rl) {
        // Arcane bubbling shimmer rising from the emerald & cobalt glass flasks while pouring behind the cabinet!
        const fx = tapPos.x;
        const fy = tapPos.y - tapH + 14;
        const glowA = 0.35 + 0.25 * Math.sin(now * 14);
        ctx.fillStyle = `rgba(110, 255, 195, ${glowA.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(fx - 7, fy + 4, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(110, 185, 255, ${glowA.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(fx + 6, fy + 5, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff4a8";
        for (let i = 0; i < 4; i++) {
          const ph = (now * 2.2 + i * 0.25) % 1;
          ctx.fillRect(fx - 10 + i * 6 + Math.sin(now * 8 + i) * 2, fy + 4 - ph * 14, 2, 2);
        }
      } else {
        const sx = tapPos.x + (S.tapTier >= 2 ? -tapW * 0.12 : tapW * 0.36);
        const sy = tapPos.y - (S.tapTier >= 2 ? 15 : 13);
        ctx.strokeStyle = streamCol;
        ctx.lineWidth = inGold ? 2.4 : 1.8;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.sin(now * 28) * 1.1, sy + 10);
        ctx.stroke();
        // Crisp frothy foam crown rising at the mug
        ctx.fillStyle = inGold ? "#fff9d6" : "#f7ebd0";
        const foamR = 2.4 + Math.sin(now * 24) * 0.7 + (pct / 100) * 1.4;
        ctx.beginPath();
        ctx.arc(sx, sy + 10, foamR, 0, Math.PI * 2);
        ctx.fill();
        if (inGold) {
          ctx.fillStyle = "#fff4a8";
          ctx.fillRect(sx - 5 + Math.sin(now * 19) * 2.5, sy + 2, 1.8, 1.8);
          ctx.fillRect(sx + 4 + Math.cos(now * 23) * 2.5, sy + 5, 1.8, 1.8);
        }
      }
      ctx.restore();
    }
  }

  // 4. Right-Wall Live Music Stage (1b-5b) + Animated 3-Piece Weekend Band
  if (S.stageBuilt) {
    const stgImg = lv >= 4 ? LOADED_ASSETS["Level_4-5_Stage"] : LOADED_ASSETS["Level_1-3_Stage"];
    if (stgImg) {
      if (lv >= 4) drawCroppedLayer(ctx, stgImg, 716, 134, 244, 316);
      else drawCroppedLayer(ctx, stgImg, 730, 282, 230, 142);
    }
    if (isWeekendBandActive()) {
      const bandKey = S.bookedBand ? `Band_${S.bookedBand}` : "Stage_Band";
      const bandSheet = LOADED_ASSETS[bandKey] || LOADED_ASSETS.Stage_Band;
      const sheetW = bandSheet ? (bandSheet.width || bandSheet.naturalWidth) : 1;
      const sheetH = bandSheet ? (bandSheet.height || bandSheet.naturalHeight) : 1;
      const cols = sheetW > sheetH * 3.2 ? 12 : (sheetW > sheetH * 1.65 ? 6 : 4);
      const songCfg = (typeof BAND_SONGS !== "undefined" && S.bookedBand && BAND_SONGS[S.bookedBand]) ? BAND_SONGS[S.bookedBand] : { stepSec: 0.24 };
      // 64-substep (~6.1s to 8.6s) smooth ±1 adjacent-frame choreography across 12 frames (zero pose jumps!)
      const PHRASES_12 = [
        // Row 0 (Lead Vocalist / Frontperson): Verse sway -> Chorus rise -> Expressive climax -> Smooth return
        [0,1,2,3,2,1,0,1, 2,3,4,3,2,1,2,3, 4,5,6,7,6,5,6,7, 8,7,6,7,8,9,8,7, 8,9,10,11,10,9,10,11, 10,9,8,9,10,11,0,1, 2,3,2,1,0,11,10,11, 0,1,2,1,0,1,0,0],
        // Row 1 (Melody / Strings / Pipes): Steady rhythm -> Building phrase -> Solo flourish -> Pocket resolve
        [0,1,2,1,0,1,2,3, 2,1,2,3,4,3,2,1, 2,3,4,5,4,3,4,5, 6,7,6,5,6,7,8,7, 8,9,10,11,10,9,8,9, 10,11,10,9,8,7,6,5, 4,3,2,1,2,3,2,1, 0,1,2,1,0,11,0,0],
        // Row 2 (Drums / Rhythm): Tight groove -> Chorus drive -> Cymbal/tambourine peak -> Smooth settle
        [0,1,2,1,0,1,2,3, 2,1,0,1,2,3,4,3, 4,5,6,7,6,5,4,5, 6,7,8,7,6,5,6,7, 8,9,10,11,10,9,8,9, 10,11,0,11,10,9,8,7, 6,5,4,3,2,1,0,1, 2,1,0,1,0,1,0,0]
      ];
      // 2 animation subframes per musical step (~8-10 fps smooth playback synced to song tempo!)
      const subStep = Math.floor(now / ((songCfg.stepSec || 0.24) * 0.5)) % 64;
      const phraseStep = Math.floor(subStep / 2);
      const bandPos = MAP_COORDS.bandPerformers || DEFAULT_MAP_COORDS.bandPerformers;
      if (bandSheet) {
        const sw = sheetW / cols;
        const sh = sheetH / 3;
        const ordered = bandPos.map((pos, rIdx) => ({ pos, rIdx })).sort((a, b) => a.pos.y - b.pos.y);
        ordered.forEach(({ pos, rIdx }) => {
          const f12 = PHRASES_12[rIdx % 3][subStep];
          const col = cols === 12 ? f12 : (cols === 6 ? Math.floor(f12 / 2) : (phraseStep % 4));
          // Full foreground character scale matching upscaled standing heroes & patrons beside the stage!
          const dh = 108;
          const dw = dh * (sw / sh);
          ctx.fillStyle = "rgba(0,0,0,0.34)";
          ctx.beginPath();
          ctx.ellipse(Math.round(pos.x), Math.round(pos.y + 1), 15, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(bandSheet, col * sw + 1, rIdx * sh + 1, sw - 2, sh - 2, Math.round(pos.x - dw / 2), Math.round(pos.y - dh + 4), Math.round(dw), Math.round(dh));
        });
      }
      // Floating music notes synced to band tempo (only once bandSheet is loaded!)
      if (bandSheet && !SPRITE_RENDER_CFG.reducedEffects) {
        ctx.fillStyle = "#ffe58f";
        ctx.font = "bold 14px sans-serif";
        ctx.textAlign = "center";
        const noteY = 252 - ((now * 16) % 24);
        ctx.globalAlpha = 1 - ((now * 16) % 24) / 24;
        ctx.fillText(phraseStep % 2 === 0 ? "♪" : "♫", 808 + Math.sin(now * 3.5) * 10, noteY);
        ctx.fillText(phraseStep % 2 === 1 ? "♪" : "♬", 876 + Math.cos(now * 2.8) * 9, noteY + 10);
        ctx.globalAlpha = 1;
      }
    } else {
      // Dedicated On-Stage Band Booking Button (visible when stage is built & no band is currently performing!)
      const sBtn = getStageBookButtonRect();
      if (sBtn) {
        const isHov = hoveredEntity && hoveredEntity.kind === "stage_book_btn";
        const isBooked = !!S.bookedBand;
        const pulse = 0.65 + 0.35 * Math.sin(now * 4.2);
        const bookedObj = isBooked ? BANDS.find(x => x.id === S.bookedBand) : null;
        ctx.save();
        // Warm spotlight halo on empty stage deck inviting band booking
        if (!isBooked || isHov) {
          ctx.fillStyle = isHov
            ? "rgba(255, 224, 118, 0.30)"
            : `rgba(243, 198, 78, ${(0.14 + 0.10 * pulse).toFixed(3)})`;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(sBtn.x - 4, sBtn.y - 4, sBtn.w + 8, sBtn.h + 8, 10);
          else ctx.rect(sBtn.x - 4, sBtn.y - 4, sBtn.w + 8, sBtn.h + 8);
          ctx.fill();
        }
        // Carved emerald/gold (unbooked) or warm oak/gold (booked) stage button
        const bgGrad = ctx.createLinearGradient(sBtn.x, sBtn.y, sBtn.x, sBtn.y + sBtn.h);
        if (isBooked) {
          bgGrad.addColorStop(0, isHov ? "#5a3418" : "#442510");
          bgGrad.addColorStop(1, isHov ? "#361d0c" : "#241207");
        } else {
          bgGrad.addColorStop(0, isHov ? "#2d7c46" : "#1f5f34");
          bgGrad.addColorStop(1, isHov ? "#184d2a" : "#11361e");
        }
        ctx.fillStyle = bgGrad;
        ctx.strokeStyle = isHov ? "#fff1a8" : (isBooked ? "#d4a644" : `rgba(248, 214, 104, ${(0.78 + 0.22 * pulse).toFixed(2)})`);
        ctx.lineWidth = isHov ? 2.4 : 1.9;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(sBtn.x, sBtn.y, sBtn.w, sBtn.h, 7);
        else ctx.rect(sBtn.x, sBtn.y, sBtn.w, sBtn.h);
        ctx.fill(); ctx.stroke();
        // Inner antique trim
        ctx.strokeStyle = "rgba(255, 238, 175, 0.28)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(sBtn.x + 2.5, sBtn.y + 2.5, sBtn.w - 5, sBtn.h - 5, 5);
        else ctx.rect(sBtn.x + 2.5, sBtn.y + 2.5, sBtn.w - 5, sBtn.h - 5);
        ctx.stroke();
        // Corner brass rivets
        ctx.fillStyle = "#ffe58f";
        [[sBtn.x + 6, sBtn.y + 6], [sBtn.x + sBtn.w - 6, sBtn.y + 6], [sBtn.x + 6, sBtn.y + sBtn.h - 6], [sBtn.x + sBtn.w - 6, sBtn.y + sBtn.h - 6]].forEach(([rx, ry]) => {
          ctx.beginPath(); ctx.arc(rx, ry, 1.3, 0, Math.PI * 2); ctx.fill();
        });
        ctx.textAlign = "center";
        ctx.fillStyle = "#fff8df";
        ctx.font = "bold 12px 'Bitter', Georgia, serif";
        ctx.fillText(isBooked ? "🎶 Band Booked" : "🎸 Book Band", sBtn.x + sBtn.w / 2, sBtn.y + 15.5);
        ctx.fillStyle = isBooked ? "#ffe184" : "#a8f2be";
        ctx.font = "bold 9px 'Bitter', Georgia, serif";
        const shortBandName = bookedObj ? bookedObj.name.replace(/^The\s+/i, "").slice(0, 14) : "";
        const subLbl = isBooked
          ? (shortBandName ? `Thu–Sat · ${shortBandName}` : "Thu–Sat Live")
          : (S.dayIdx <= 4 ? "Tap for Thu–Sat Show" : "Next Booking Sun");
        ctx.fillText(subLbl, sBtn.x + sBtn.w / 2, sBtn.y + 28.5);
        ctx.restore();
      }
    }
  }

  // 5. Y-Sorted Render Queue: Exact 4 Split Tabletops + 22 Depth-Split Chairs/Stools/Backrests + Guild Floor Heroes + Patrons
  const renderQueue = [];
  const stoolImg = getFastLayer(LOADED_ASSETS[`${barFurnTier}_Chairs`] || LOADED_ASSETS["Level_1-2_Chairs"]);
  const chairLayerImgs = {
    chairs: getFastLayer(LOADED_ASSETS[`${tableFurnTier}_Chairs`]     || LOADED_ASSETS["Level_1-2_Chairs"]),
    seats:  getFastLayer(LOADED_ASSETS[`${tableFurnTier}_ChairSeats`] || LOADED_ASSETS["Level_1-2_ChairSeats"]),
    backs:  getFastLayer(LOADED_ASSETS[`${tableFurnTier}_ChairBacks`] || LOADED_ASSETS["Level_1-2_ChairBacks"])
  };
  if (typeof CHAIR_SLICES !== "undefined") {
    CHAIR_SLICES.forEach(cs => {
      const img = cs.stoolFrontDrop ? stoolImg : chairLayerImgs[cs.layer];
      if (!img) return;
      const cw = img.width || img.naturalWidth;
      const ch = img.height || img.naturalHeight;
      if (!cw || !ch) return;
      renderQueue.push({
        footY: cs.footY,
        draw: () => {
          if (cs.clipPoly && cs.clipPoly.length >= 3) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(cs.clipPoly[0][0], cs.clipPoly[0][1]);
            for (let i = 1; i < cs.clipPoly.length; i++) ctx.lineTo(cs.clipPoly[i][0], cs.clipPoly[i][1]);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(
              img,
              (cs.x / 960) * cw, (cs.y / 450) * ch, (cs.w / 960) * cw, (cs.h / 450) * ch,
              cs.x, cs.y, cs.w, cs.h
            );
            ctx.restore();
          } else {
            ctx.drawImage(
              img,
              (cs.x / 960) * cw, (cs.y / 450) * ch, (cs.w / 960) * cw, (cs.h / 450) * ch,
              cs.x, cs.y, cs.w, cs.h
            );
          }
        }
      });
      // Barstool Foreground Rim + Legs Occlusion: draws front cushion lip & wooden stool legs IN FRONT OF seated patron's dangling legs (never floating!)
      if (cs.stoolFrontDrop) {
        const drop = cs.stoolFrontDrop;
        const fy = cs.y + drop;
        const fh = Math.max(4, cs.h - drop);
        renderQueue.push({
          footY: cs.footY + 4,
          draw: () => {
            ctx.drawImage(
              img,
              (cs.x / 960) * cw, (fy / 450) * ch, (cs.w / 960) * cw, (fh / 450) * ch,
              cs.x, fy, cs.w, fh
            );
          }
        });
      }
    });
  }
  const tablesImg = getFastLayer(LOADED_ASSETS[`${tableFurnTier}_Tables`] || LOADED_ASSETS["Level_1-2_Tables"]);
  if (tablesImg) {
    const tw = tablesImg.width || tablesImg.naturalWidth;
    const th = tablesImg.height || tablesImg.naturalHeight;
    TABLE_SLICES.forEach(tb => {
      renderQueue.push({
        footY: tb.footY,
        draw: () => {
          ctx.drawImage(
            tablesImg,
            (tb.x / 960) * tw, (tb.y / 450) * th, (tb.w / 960) * tw, (tb.h / 450) * th,
            tb.x, tb.y, tb.w, tb.h
          );
        }
      });
    });
  }

  // Guild Floor Operatives (Vespera in G_01 Guild Booth + remaining floor/stage heroes)
  const bandPlaying = isWeekendBandActive() || S.guild.some(h => !h.missionId && h.station === "stage");
  let floorSlotIdx = 0;
  S.guild.forEach((h, idx) => {
    if (h.missionId || h.injuredDays > 0) return;
    if (h.station === "forge" || h.station === "stables" || h.station === "garden") return; // Rendered outdoors in Courtyard!
    let slot;
    if (h.station === "stage" && S.stageBuilt) {
      slot = { x: MAP_COORDS.stageCenter.x, y: MAP_COORDS.stageCenter.y, clock: 8, lookMode: "fixed", seated: false };
    } else if (h.isVespera) {
      slot = (MAP_COORDS.guildSlots || [])[0];
    } else {
      floorSlotIdx++;
      slot = (MAP_COORDS.guildSlots || [])[floorSlotIdx % 20];
    }
    if (!slot) return;

    let clk = slot.clock || 6;
    if (slot.lookMode === "stage_when_active" && bandPlaying) {
      clk = getClockAngle(slot.x, slot.y, MAP_COORDS.stageCenter.x, MAP_COORDS.stageCenter.y);
    } else if (slot.lookMode === "center") {
      clk = getClockAngle(slot.x, slot.y, MAP_COORDS.roomCenter.x, MAP_COORDS.roomCenter.y);
    }
    const pose = h.station === "stage" ? "action" : (slot.seated ? "seated" : "idle");
    const isSel = (inspectedEntity && inspectedEntity.id === h.id) || (hoveredEntity && hoveredEntity.id === h.id);
    const scale = h.isVespera ? 0.90 : 0.94;
    renderQueue.push({
      footY: slot.y,
      draw: () => {
        // Keep balcony silhouettes properly scaled in the background & booth heroes grounded!
        drawCharacterSprite(ctx, h.assetKey, slot.x, slot.y, clk, pose, idx + 1, scale, isSel, h);
        if (isSel) {
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#ffe58f";
          ctx.fillText(`${h.isVespera ? "Vespera" : h.name} (Lv.${h.lv})`, slot.x, slot.y - SPRITE_RENDER_CFG.renderHeight * scale - 4);
        }
      }
    });
  });

  // Identify whichever waiting patron SPACE / Hold-to-Serve will target next for the single unified reticle!
  const nextAutoTarget = (typeof getNextWaitingPatron === "function") ? getNextWaitingPatron() : null;
  const activeTargetId = holdState.active ? holdState.targetPatronId : (nextAutoTarget ? nextAutoTarget.id : null);

  // Walking, Seated & Standing Patrons (seamless swap into seated/drinking sprites on stools & chairs, upright on standing spots!)
  S.patrons.forEach((p, idx) => {
    const isAtSpot = p.state === "waiting" || p.state === "drinking";
    const seatObj = isAtSpot ? getSeatFast(p.seatId) : null;
    const isStandingSpot = !!(seatObj && seatObj.type === "standing");
    const isSeated = isAtSpot && !isStandingSpot;
    const isFrontChair = !!(seatObj && (seatObj.frontChair || /^(T1_BR|T2_BR|T3_BL|T3_BR|C17)$/.test(seatObj.id)));
    const seatHip = seatObj && seatObj.type === "chair"
      ? ((isFrontChair ? (SPRITE_RENDER_CFG.frontChairHipOffset ?? 13) : (SPRITE_RENDER_CFG.chairHipOffset ?? 25)) + (seatObj.hipAdj || 0))
      : (SPRITE_RENDER_CFG.stoolHipOffset ?? SPRITE_RENDER_CFG.hipOffset);
    const drawY = isSeated ? p.y + seatHip : p.y;
    const isTarget = holdState.active && holdState.targetPatronId === p.id;
    const isPriority = !!(holdState.priorityPatronId && holdState.priorityPatronId === p.id && (p.state === "waiting" || p.state === "entering"));
    const isNextTarget = !holdState.active && p.state === "waiting" && activeTargetId === p.id;
    const isSel = isTarget || isPriority || (inspectedEntity && inspectedEntity.id === p.id) || (hoveredEntity && hoveredEntity.id === p.id);

    renderQueue.push({
      footY: p.y,
      draw: () => {
        // Soft radial golden floor aura beneath VIP Regulars (pre-baked sprite stamp — zero per-frame gradient!)
        if (p.vipId && !SPRITE_RENDER_CFG.reducedEffects) {
          ctx.save();
          ctx.globalAlpha = +(0.34 + 0.14 * Math.sin(now * 4 + idx)).toFixed(3);
          ctx.drawImage(perfSpr.goldAura, p.x - 28, drawY - 10, 56, 22);
          ctx.restore();
        }
        const hasReticle = isTarget || isPriority || isNextTarget;
        // SINGLE unified ground target reticle under active-pour, priority-pinned, or next-to-serve patron!
        if (hasReticle) {
          const pulse = 0.68 + 0.32 * Math.sin(now * (isTarget ? 11 : 6));
          ctx.save();
          ctx.strokeStyle = p.isSoldier
            ? `rgba(255, 100, 100, ${pulse.toFixed(2)})`
            : (isTarget
              ? `rgba(255, 232, 118, ${pulse.toFixed(2)})`
              : (isPriority
                ? `rgba(123, 224, 255, ${pulse.toFixed(2)})`
                : `rgba(243, 200, 82, ${(pulse * 0.72).toFixed(2)})`));
          ctx.lineWidth = isTarget ? 2.6 : (isPriority ? 2.2 : 1.6);
          ctx.beginPath();
          ctx.ellipse(p.x, drawY + 2, isTarget ? 21 : (isPriority ? 20 : 18), isTarget ? 7.8 : 6.8, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        const sprPose = (isStandingSpot && isAtSpot) ? "idle" : p.state;
        drawCharacterSprite(ctx, p.assetKey, p.x, drawY, p.clock, sprPose, idx + 40, 0.96, !hasReticle && isSel);
        // Subtle rising golden starlight sparkles around VIP Regulars!
        if (p.vipId && !SPRITE_RENDER_CFG.reducedEffects) {
          ctx.save();
          for (let sp = 0; sp < 3; sp++) {
            const ph = (now * 0.75 + idx * 0.37 + sp * 0.33) % 1;
            const sx = p.x + Math.sin(now * 2.5 + sp * 2.1 + idx) * 16;
            const sy = drawY - 12 - ph * 64;
            const sa = Math.sin(ph * Math.PI) * 0.85;
            ctx.fillStyle = `rgba(255, 238, 150, ${sa.toFixed(2)})`;
            ctx.font = "bold 9px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("✦", sx, sy);
          }
          ctx.restore();
        }
        // Served Frothy Tankard: seated patrons have it in front of them; standing patrons
        // only show a hand-held mug when facing generally toward the camera (clock 3–9) so
        // glasses never appear behind them on the floor!
        if (p.state === "drinking" && !p.isSwill) {
          if (isStandingSpot) {
            if (p.clock >= 3 && p.clock <= 9) {
              const mOffX = (p.clock === 3 || p.clock === 4) ? 10 : ((p.clock === 8 || p.clock === 9) ? -10 : 7);
              const mOffY = -36;
              const itD = getMenuItemFast(p.orderId);
              if (itD && typeof itD.relicIdx === "number") drawRelicIconCanvas(ctx, itD.relicIdx, p.x + mOffX, drawY + mOffY, 14);
              else drawRelicIconCanvas(ctx, 14, p.x + mOffX, drawY + mOffY, 13);
            }
          } else {
            const mOffX = (p.clock === 3 || p.clock === 4) ? 14 : ((p.clock === 8 || p.clock === 9) ? -14 : 11);
            const mOffY = (p.clock === 12) ? -34 : -24;
            const itD = getMenuItemFast(p.orderId);
            if (itD && typeof itD.relicIdx === "number") drawRelicIconCanvas(ctx, itD.relicIdx, p.x + mOffX, drawY + mOffY, 16);
            else drawRelicIconCanvas(ctx, 14, p.x + mOffX, drawY + mOffY, 15);
          }
        }
        if (p.state === "waiting") {
          const ratio = Math.max(0, Math.min(1, p.patience / p.maxPatience));
          const medR = p.isSoldier ? 16 : 14.5;
          const bob = Math.sin(now * 3.8 + idx) * 1.3;
          const mx = Math.round(p.x);
          const my = Math.round(drawY - SPRITE_RENDER_CFG.renderHeight - 17 + bob);
          const pCol = ratio >= 0.50 ? "#4ce07a" : (ratio >= 0.25 ? "#f5cb52" : "#ff4444");

          ctx.save();
          // Small pointer tail below medallion + pre-baked shadowed parchment/crimson medallion disc (zero per-frame gradient!)
          ctx.fillStyle = p.isSoldier ? "#4a1016" : (p.vipId ? "#3e2709" : "#5c361d");
          ctx.beginPath();
          ctx.moveTo(mx - 4, my + medR - 1);
          ctx.lineTo(mx, my + medR + 5);
          ctx.lineTo(mx + 4, my + medR - 1);
          ctx.closePath();
          ctx.fill();

          const medSpr = p.isSoldier ? perfSpr.medSoldier : (p.vipId ? perfSpr.medVip : perfSpr.medNormal);
          const sprSz = (medR / 24) * 64;
          ctx.drawImage(medSpr, mx - sprSz * 0.5, my - sprSz * (30 / 64), sprSz, sprSz);

          // Integrated Circular Patience Track & Color-Shifting Rim Arc!
          ctx.strokeStyle = "rgba(18, 9, 4, 0.85)";
          ctx.lineWidth = 3.6;
          ctx.beginPath();
          ctx.arc(mx, my, medR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = pCol;
          ctx.lineWidth = 2.6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(mx, my, medR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
          ctx.stroke();

          // Crisp Drink/Food Icon centered inside medallion (supports bespoke Relics_And_Secrets icons!)
          const it = getMenuItemFast(p.orderId);
          const icoIdx = p.isSwill ? UI_ICON_IDX.swill : (it ? it.iconIdx : UI_ICON_IDX.swill);
          const drewRelic = (!p.isSwill && it && typeof it.relicIdx === "number") && drawRelicIconCanvas(ctx, it.relicIdx, mx, my + 0.5, 20);
          if (!drewRelic && !drawItemIconCanvas(ctx, icoIdx, mx, my + 0.5, 19)) {
            ctx.font = "bold 12px sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = p.isSoldier ? "#ffe8a3" : "#1b0f0a";
            ctx.fillText(it ? it.emoji : "🪣", mx, my + 4);
          }

          // Pulsing Crimson Swill Warning Ring & "SWILL 1g" Tag when out of beer/stock!
          if (p.isSwill) {
            const swPulse = 0.55 + 0.45 * Math.sin(now * 9 + idx);
            ctx.save();
            ctx.strokeStyle = `rgba(255, 78, 56, ${swPulse.toFixed(2)})`;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(mx, my, medR + 3.2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = "rgba(130, 22, 16, 0.94)";
            ctx.strokeStyle = "#ffae54";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(mx - 24, my + medR + 2, 48, 13, 4);
            else ctx.rect(mx - 24, my + medR + 2, 48, 13);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#fff1c7";
            ctx.font = "bold 8.5px Bitter, Georgia, serif";
            ctx.textAlign = "center";
            ctx.fillText("SWILL 1g", mx, my + medR + 11.5);
            ctx.restore();
          }

          // Gentle rising steam wisps above hot food & cider orders!
          if (!SPRITE_RENDER_CFG.reducedEffects && it && (it.cat === "food" || it.id === "spiced_cider")) {
            const stPhase = (now * 1.8 + idx) % 1;
            ctx.strokeStyle = `rgba(255, 248, 232, ${((1 - stPhase) * 0.55).toFixed(2)})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(mx - 3, my - medR - 1 - stPhase * 7);
            ctx.quadraticCurveTo(mx - 5, my - medR - 5 - stPhase * 7, mx - 2, my - medR - 9 - stPhase * 7);
            ctx.stroke();
          }

          // Angry impatience puff when patience < 25%!
          if (ratio < 0.25 && !SPRITE_RENDER_CFG.reducedEffects) {
            const puffA = 0.55 + 0.45 * Math.sin(now * 12 + idx);
            ctx.fillStyle = `rgba(255, 86, 86, ${puffA.toFixed(2)})`;
            ctx.font = "bold 10px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("💢", mx + medR + 4, my - medR + 4);
          }

          // Prominent VIP Gold Star & Name Ribbon OR Pulsing Crimson Soldier Shield Crest perched cleanly on top rim
          if (p.vipId) {
            const vPulse = 0.86 + 0.14 * Math.sin(now * 5.5);
            // Outer warm golden shimmer ring around VIP order medallion
            ctx.strokeStyle = `rgba(255, 228, 108, ${(vPulse * 0.85).toFixed(2)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(mx, my, medR + 3.2, 0, Math.PI * 2);
            ctx.stroke();

            const shortName = (p.roleLabel || "VIP").replace(/^★\s*/, "").trim().split(/\s+/).slice(-1)[0];
            const tagTxt = `★ VIP · ${shortName}`;
            ctx.font = "800 9.8px Bitter, Georgia, serif";
            const tw = Math.max(48, Math.ceil(ctx.measureText(tagTxt).width) + 14);
            const rx = Math.round(mx - tw / 2);
            const ry = Math.round(my - medR - 18);
            ctx.save();
            ctx.fillStyle = "rgba(0, 0, 0, 0.60)";
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(rx, ry + 2, tw, 15, 5);
            else ctx.rect(rx, ry + 2, tw, 15);
            ctx.fill();
            ctx.fillStyle = "rgba(38, 19, 4, 0.95)";
            ctx.strokeStyle = "#ffe57a";
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(rx, ry, tw, 15, 5);
            else ctx.rect(rx, ry, tw, 15);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#fff4b5";
            ctx.textAlign = "center";
            ctx.fillText(tagTxt, mx, ry + 10.8);
            ctx.restore();
          } else if (p.isSoldier) {
            const pulse = 0.70 + 0.30 * Math.sin(now * 8);
            ctx.fillStyle = `rgba(220, 32, 48, ${pulse.toFixed(2)})`;
            ctx.beginPath();
            ctx.moveTo(mx, my - medR - 11);
            ctx.lineTo(mx + 6.5, my - medR - 7);
            ctx.lineTo(mx + 4.8, my - medR - 1);
            ctx.lineTo(mx, my - medR + 2);
            ctx.lineTo(mx - 4.8, my - medR - 1);
            ctx.lineTo(mx - 6.5, my - medR - 7);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#ffe08a";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          // Compact "NEXT" priority pill below medallion when manually targeted to serve first!
          if (isPriority && !isTarget) {
            ctx.save();
            ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(mx - 19, my + medR + 6.5, 38, 12, 4);
            else ctx.rect(mx - 19, my + medR + 6.5, 38, 12);
            ctx.fill();
            ctx.fillStyle = "rgba(10, 32, 46, 0.95)";
            ctx.strokeStyle = "#7be0ff";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(mx - 19, my + medR + 5, 38, 12, 4);
            else ctx.rect(mx - 19, my + medR + 5, 38, 12);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#c8f5ff";
            ctx.font = "800 8.2px Bitter, Georgia, serif";
            ctx.textAlign = "center";
            ctx.fillText("NEXT", mx, my + medR + 13.6);
            ctx.restore();
          }
          ctx.restore();
        } else {
          // Always show bobbing Golden VIP Star & Nameplate while entering or drinking so VIPs stand out immediately!
          if (p.vipId) {
            const bob = Math.sin(now * 4 + idx) * 1.6;
            const shortName = (p.roleLabel || "VIP").replace(/^★\s*/, "").trim().split(/\s+/).slice(-1)[0];
            const tagTxt = `★ VIP · ${shortName}`;
            ctx.save();
            ctx.font = "bold 9.5px Bitter, Georgia, serif";
            const tw = Math.max(46, Math.ceil(ctx.measureText(tagTxt).width) + 12);
            const rx = Math.round(p.x - tw / 2);
            const ry = Math.round(drawY - SPRITE_RENDER_CFG.renderHeight - 16 + bob);
            ctx.fillStyle = "rgba(42, 22, 5, 0.90)";
            ctx.strokeStyle = "#ffe57a";
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(rx, ry, tw, 14, 5);
            else ctx.rect(rx, ry, tw, 14);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#fff09e";
            ctx.textAlign = "center";
            ctx.fillText(tagTxt, p.x, ry + 10.2);
            ctx.restore();
          }
          if (p.bubbleText) {
            const bAlpha = (typeof p.bubbleTimer === "number" && p.bubbleTimer < 0.35) ? Math.max(0, p.bubbleTimer / 0.35) : 1;
            if (bAlpha > 0.02) {
              ctx.save();
              ctx.globalAlpha = bAlpha;
              ctx.font = "bold 11px sans-serif";
              ctx.textAlign = "center";
              const bOff = p.vipId ? 24 : 5;
              ctx.fillStyle = "rgba(0,0,0,0.82)";
              ctx.fillText(p.bubbleText, p.x + 1, drawY - SPRITE_RENDER_CFG.renderHeight - bOff);
              ctx.fillStyle = "#ffe58f";
              ctx.fillText(p.bubbleText, p.x, drawY - SPRITE_RENDER_CFG.renderHeight - bOff - 1);
              ctx.restore();
            }
          }
        }
      }
    });
  });

  // Hired Full Bar Staff (2 Barmaids + 1 Barback weaving trays through the Taproom — outfits upgrade at Renown I–II, III–IV & V!)
  if (S.barStaffHired && typeof barStaffEntities !== "undefined" && barStaffEntities.length) {
    barStaffEntities.forEach((st, sIdx) => {
      const staffKey = (typeof getBarStaffAssetKey === "function") ? getBarStaffAssetKey(st.assetKey) : st.assetKey;
      if (typeof ensureAssetLoaded === "function" && !LOADED_ASSETS[staffKey]) ensureAssetLoaded(staffKey);
      renderQueue.push({
        footY: st.y,
        draw: () => {
          const pose = st.state === "serving" ? "action" : ((st.state === "fetching" || st.state === "delivering" || st.state === "returning") ? "entering" : "idle");
          drawCharacterSprite(ctx, LOADED_ASSETS[staffKey] ? staffKey : st.assetKey, st.x, st.y, st.clock || 6, pose, 90 + sIdx * 7, 0.86, false);
        }
      });
    });
  }

  renderQueue.sort((a, b) => a.footY - b.footY);
  renderQueue.forEach(item => item.draw());

  // Dynamic Taproom 12:00 PM -> 12:00 AM Lighting & Flickering Hearth Firelight Glow
  if (!SPRITE_RENDER_CFG.reducedEffects && S) {
    const dayFrac = S.phase === "service"
      ? Math.max(0, Math.min(1, (S.shiftElapsed || 0) / SHIFT_DURATION))
      : (S.phase === "eod" ? 1 : 0);
    ctx.save();
    if (dayFrac < 0.30) {
      // Crisp 12:00 PM Midday Sunbeams slanting gently from upper-left rafters
      const mAlpha = (1 - dayFrac / 0.30) * 0.085;
      const sunGrad = ctx.createLinearGradient(120, 0, 620, 420);
      sunGrad.addColorStop(0, `rgba(255, 244, 205, ${mAlpha.toFixed(3)})`);
      sunGrad.addColorStop(1, "rgba(255, 244, 205, 0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, 960, 450);
    } else if (dayFrac >= 0.55) {
      // Golden Afternoon -> Warm Candlelit Evening Twilight shift
      const eve = (dayFrac - 0.55) / 0.45;
      const amberA = Math.sin(eve * Math.PI) * 0.085;
      const duskA  = Math.max(0, (eve - 0.32) / 0.68) * 0.17;
      if (amberA > 0.005) {
        ctx.fillStyle = `rgba(255, 162, 68, ${amberA.toFixed(3)})`;
        ctx.fillRect(0, 0, 960, 450);
      }
      if (duskA > 0.005) {
        ctx.fillStyle = `rgba(14, 10, 32, ${duskA.toFixed(3)})`;
        ctx.fillRect(0, 0, 960, 450);
      }
    }
    // Warm flickering hearth firelight bloom radiating across the left tables (pre-baked sprite stamp!)
    const hearthPulse = 0.09 + 0.03 * Math.sin(now * 6.5) + 0.015 * Math.cos(now * 11.3) + dayFrac * 0.07;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = +Math.min(0.45, hearthPulse * 1.45).toFixed(3);
    ctx.drawImage(perfSpr.hearthGlow, 136 - 235, 304 - 235, 470, 470);
    ctx.restore();

    // Dynamic Danger Crimson Vignette (Suspicion >= 7) or Warm Golden Last-Call Vignette!
    const effSusp = (typeof getEffectiveSuspicion === "function") ? getEffectiveSuspicion() : (S.suspicion || 0);
    if (effSusp >= 7) {
      const dPulse = 0.14 + 0.09 * Math.sin(now * 5.5);
      const vg = ctx.createRadialGradient(480, 225, 260, 480, 225, 560);
      vg.addColorStop(0, "rgba(180, 14, 24, 0)");
      vg.addColorStop(1, `rgba(185, 16, 28, ${dPulse.toFixed(3)})`);
      ctx.save(); ctx.fillStyle = vg; ctx.fillRect(0, 0, 960, 450); ctx.restore();
    } else if (S.phase === "service" && S.lastCallRung) {
      const gPulse = 0.11 + 0.05 * Math.sin(now * 4.5);
      const vg = ctx.createRadialGradient(480, 225, 280, 480, 225, 560);
      vg.addColorStop(0, "rgba(255, 196, 62, 0)");
      vg.addColorStop(1, `rgba(240, 162, 34, ${gPulse.toFixed(3)})`);
      ctx.save(); ctx.fillStyle = vg; ctx.fillRect(0, 0, 960, 450); ctx.restore();
    }
  }

  const isMobTap = !!(typeof document !== "undefined" && ((document.documentElement && document.documentElement.classList.contains("mobile-edition")) || (document.body && document.body.classList.contains("mobile-edition"))));

  // Animated Shift-Start Cinematic Ribbon (sweeps cleanly across top of canvas on Open Tavern!)
  if (typeof window._shiftBannerTimer === "number" && window._shiftBannerTimer > 0) {
    window._shiftBannerTimer = Math.max(0, window._shiftBannerTimer - dt);
    const t = window._shiftBannerTimer;
    const alpha = t > 2.2 ? (2.6 - t) / 0.4 : (t < 0.55 ? t / 0.55 : 1);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const bw = 420, bh = 34, bx = 270, by = isMobTap ? 54 : 42;
    const rg = ctx.createLinearGradient(bx, by, bx + bw, by);
    rg.addColorStop(0, "rgba(24, 13, 7, 0)");
    rg.addColorStop(0.15, "rgba(24, 13, 7, 0.90)");
    rg.addColorStop(0.85, "rgba(24, 13, 7, 0.90)");
    rg.addColorStop(1, "rgba(24, 13, 7, 0)");
    ctx.fillStyle = rg;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = "rgba(243, 200, 82, 0.72)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(bx + 36, by); ctx.lineTo(bx + bw - 36, by); ctx.moveTo(bx + 36, by + bh); ctx.lineTo(bx + bw - 36, by + bh); ctx.stroke();
    ctx.font = "bold 13px 'Cinzel', Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe9a6";
    ctx.fillText(window._shiftBannerText || "Doors Open — 12:00 PM", 480, by + 22);
    ctx.restore();
  }

  // HD-2D Octopath-Style Flickering Wall Sconces & Subtle Doorway Light Shafts (pre-baked glow stamps — zero per-frame gradients!)
  if (!SPRITE_RENDER_CFG.reducedEffects) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // 1. Piece-accurate dynamic lantern, booth & chandelier glows (ZERO phantom glows on unbought fixtures!)
    const hasIronLanterns = (typeof hasRenovation === "function") ? hasRenovation("iron_lanterns") : (lv >= 3);
    const hasBoothLantern = (typeof hasRenovation === "function") ? hasRenovation("booth_lantern") : (lv >= 3);
    const hasChandeliers  = (typeof hasRenovation === "function") ? hasRenovation("twin_chandeliers") : (lv >= 5);
    const hasSecretPanel  = (typeof hasRenovation === "function") ? hasRenovation("secret_panel") : (lv >= 5);
    const sconces = [
      { x: 25,  y: 206, r: hasIronLanterns ? 40 : 34, a: hasIronLanterns ? 0.18 : 0.15, ph: 0.3 },
      { x: 186, y: 173, r: hasIronLanterns ? 42 : 36, a: hasIronLanterns ? 0.18 : 0.16, ph: 1.7 },
      { x: 396, y: 51,  r: hasChandeliers ? 56 : (hasIronLanterns ? 48 : 42), a: hasChandeliers ? 0.18 : (hasIronLanterns ? 0.17 : 0.14), ph: 2.3 },
      { x: 528, y: 53,  r: hasIronLanterns ? 48 : 42, a: hasIronLanterns ? 0.17 : 0.14, ph: 3.1 },
      { x: 603, y: 162, r: 30, a: 0.14, ph: 4.5 },
      { x: 466, y: 205, r: 56, a: 0.13, ph: 0.9 }
    ];
    if (hasIronLanterns) sconces.push({ x: 894, y: 190, r: 42, a: 0.17, ph: 5.2 });
    if (hasBoothLantern) sconces.push({ x: 814, y: 144, r: 48, a: 0.18, ph: 3.9 });
    if (hasSecretPanel)  sconces.push({ x: 468, y: 66,  r: 40, a: 0.15, ph: 1.4 });
    if (hasChandeliers) {
      sconces.push({ x: 668, y: 56,  r: 56, a: 0.18, ph: 3.8 });
      sconces.push({ x: 938, y: 224, r: 34, a: 0.15, ph: 5.7 });
    }
    for (let si = 0; si < sconces.length; si++) {
      const sc = sconces[si];
      const flk = 0.86 + 0.14 * Math.sin(now * 5.2 + sc.ph) + 0.05 * Math.cos(now * 11.7 + sc.ph);
      ctx.globalAlpha = +(sc.a * flk).toFixed(3);
      ctx.drawImage(perfSpr.warmGlow, sc.x - sc.r, sc.y - sc.r, sc.r * 2, sc.r * 2);
    }
    ctx.globalAlpha = 1;

    // 2. Subtle Time-of-Day doorway threshold light shaft at the south tavern entrance
    const todNow = (typeof getGameTimeOfDayId === "function") ? getGameTimeOfDayId() : "morning";
    const isCool = (todNow === "night" || todNow === "dusk");
    const dg = ctx.createLinearGradient(375, 450, 392, 358);
    dg.addColorStop(0, isCool ? "rgba(150, 188, 255, 0.14)" : "rgba(255, 224, 150, 0.15)");
    dg.addColorStop(1, "rgba(255, 220, 150, 0)");
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.moveTo(322, 450); ctx.lineTo(430, 450); ctx.lineTo(408, 362); ctx.lineTo(352, 362);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Ambient hearth embers, golden dust motes & subtle seasonal doorway snow/rain!
  if (!SPRITE_RENDER_CFG.reducedEffects) {
    const tSeason = (typeof getGameSeasonId === "function" && S) ? getGameSeasonId(S.week) : "summer";
    if (tSeason === "winter" || tSeason === "autumn") {
      ctx.save();
      for (let i = 0; i < 10; i++) {
        const ph = ((now * (tSeason === "winter" ? 0.25 : 0.75)) + i * 0.11) % 1;
        const wx = 310 + ((i * 23) % 120) + Math.sin(now * 2 + i) * 4;
        const wy = 400 + ph * 46;
        if (tSeason === "winter") {
          ctx.fillStyle = `rgba(225, 240, 255, ${(0.35 * (1 - ph)).toFixed(2)})`;
          ctx.beginPath(); ctx.arc(wx, wy, 1.8, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.strokeStyle = `rgba(180, 210, 240, ${(0.22 * (1 - ph)).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx - 2, wy + 7); ctx.stroke();
        }
      }
      ctx.restore();
    }
    const fever = (S && S.pourStreak >= 5) ? 1.65 : 1.0;
    ambientEmbers.forEach(em => {
      em.y -= em.vy * fever * dt;
      em.x += (em.vx + Math.sin(now * 4 + em.phase) * 8) * dt;
      if (em.y < 210) { em.y = 315 + Math.random() * 14; em.x = 115 + Math.random() * 44; }
      const alpha = Math.max(0, Math.min(0.92, (em.y - 210) / 95));
      ctx.fillStyle = `rgba(255, ${145 + Math.floor(alpha * 90)}, 40, ${alpha})`;
      ctx.fillRect(Math.round(em.x), Math.round(em.y), em.size * (fever > 1 ? 1.25 : 1), em.size * (fever > 1 ? 1.25 : 1));
    });
    dustMotes.forEach(dm => {
      dm.x += dm.vx * dt;
      if (dm.x > 965) dm.x = -5;
      const my = dm.y + Math.sin(now * 1.1 + dm.phase) * 7;
      ctx.fillStyle = `rgba(255, 228, 165, ${0.14 + Math.sin(now * 2 + dm.phase) * 0.08})`;
      ctx.fillRect(Math.round(dm.x), Math.round(my), 2, 2);
    });
  }

  // Live Last Call Banner (11:30 PM - 12:00 AM Final Wave Bonus — shifted below Mobile HUD!)
  if (S && S.phase === "service" && S.lastCallRung) {
    const pulse = 0.80 + 0.20 * Math.sin(now * 7);
    const ly = isMobTap ? 56 : 10;
    ctx.save();
    ctx.fillStyle = "rgba(68, 34, 8, 0.92)";
    ctx.strokeStyle = `rgba(255, 224, 102, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(340, ly, 280, 24, 6);
    else ctx.rect(340, ly, 280, 24);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff4be";
    ctx.font = "bold 11.5px 'Bitter', Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("🔔 LAST CALL! +30% FINAL-WAVE TIPS!", 480, ly + 16);
    ctx.restore();
  }

  // Interactive Mid-Shift Rowdy Brawl / Pickpocket: 8-Frame Real-Patron Fight Sequence + Ornate Tap-to-Quell Crest!
  if (S && S.phase === "service" && S.tavernIncident) {
    const inc = S.tavernIncident;
    const pulse = 0.78 + 0.22 * Math.sin(now * 10);
    const frac = Math.max(0, inc.timer / inc.maxTimer);
    if (typeof ensureAssetLoaded === "function") ensureAssetLoaded("Brawl_Fight_Sheet");
    const brawlImg = LOADED_ASSETS.Brawl_Fight_Sheet;
    const frame8 = Math.floor(now * 5.2) % 8;
    const isImpact = (frame8 === 2 || frame8 === 5 || frame8 === 6);

    ctx.save();
    // 1. Grounded isometric shadow beneath the two brawling patrons
    ctx.fillStyle = "rgba(18, 8, 4, 0.40)";
    ctx.beginPath();
    ctx.ellipse(inc.x - 20, inc.y + 1, 18, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(inc.x + 20, inc.y + 1, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle floor scuff sparks on punch/grapple frames
    if (isImpact && !SPRITE_RENDER_CFG.reducedEffects) {
      for (let d = 0; d < 3; d++) {
        const ph = (now * 3.0 + d * 0.33) % 1;
        const dx = inc.x + (d - 1) * 16 + Math.sin(now * 8 + d) * 4;
        const dy = inc.y - 2 - ph * 10;
        ctx.fillStyle = `rgba(232, 210, 174, ${((1 - ph) * 0.34).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dx, dy, 2.2 + ph * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (brawlImg) {
      const bw = brawlImg.width || brawlImg.naturalWidth;
      const bh = brawlImg.height || brawlImg.naturalHeight;
      const cw = bw / 4;
      const ch = bh / 4;
      const pairIdx = (typeof inc.variant === "number" ? inc.variant : (inc.kind === "pickpocket" ? 1 : 0)) % 2;
      const row = pairIdx * 2 + Math.floor(frame8 / 4);
      const col = frame8 % 4;
      const dh = 96;
      const dw = dh * (cw / ch);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        brawlImg,
        col * cw + 1, row * ch + 1, cw - 2, ch - 2,
        Math.round(inc.x - dw / 2), Math.round(inc.y - dh + 6),
        Math.round(dw), Math.round(dh)
      );
    }

    // 2. Ornate Tap-to-Quell Alert Crest floating cleanly above the fighting patrons
    const ix = inc.x;
    const iy = Math.max(58, inc.y - 108);
    // Soft outer urgency halo
    ctx.fillStyle = `rgba(210, 34, 46, ${(pulse * 0.26).toFixed(2)})`;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(ix - 74, iy - 24, 148, 48, 10);
    else ctx.rect(ix - 74, iy - 24, 148, 48);
    ctx.fill();
    // Carved dark-crimson & antique-gold double-bordered crest
    const cg = ctx.createLinearGradient(ix, iy - 20, ix, iy + 22);
    cg.addColorStop(0, "#7c141d");
    cg.addColorStop(1, "#38080c");
    ctx.fillStyle = cg;
    ctx.strokeStyle = "#f5d068";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(ix - 69, iy - 20, 138, 40, 7);
    else ctx.rect(ix - 69, iy - 20, 138, 40);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(255, 232, 148, 0.42)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(ix - 66, iy - 17, 132, 34, 5);
    else ctx.rect(ix - 66, iy - 17, 132, 34);
    ctx.stroke();
    // Brass corner rivets
    ctx.fillStyle = "#ffe58f";
    [[-63,-14],[63,-14],[-63,14],[63,14]].forEach(([rx, ry]) => {
      ctx.beginPath(); ctx.arc(ix + rx, iy + ry, 1.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = "#fff6db";
    ctx.font = "bold 11.5px Bitter, Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(`⚔ ${inc.title.toUpperCase()}`, ix, iy - 4);
    ctx.fillStyle = "#ffe285";
    ctx.font = "bold 9.5px Bitter, Georgia, serif";
    ctx.fillText(`TAP TO QUELL · ${Math.ceil(inc.timer)}s`, ix, iy + 8);
    // Recessed brass countdown bar
    ctx.fillStyle = "rgba(12, 4, 4, 0.85)";
    ctx.fillRect(ix - 56, iy + 13, 112, 4.5);
    ctx.fillStyle = frac < 0.35 ? "#ff5e5e" : "#f5cb52";
    ctx.fillRect(ix - 56, iy + 13, Math.round(112 * frac), 4.5);
    ctx.restore();
  }

  // Live Glowing Pour Combo Streak Pill (bottom-center — completely clear of bottom-left buttons & bottom-right Pour dock!)
  if (S && S.phase === "service" && (S.pourStreak || 0) >= 3) {
    const st = S.pourStreak;
    const isFever = st >= 8;
    const bonusPct = isFever ? 20 : (st >= 5 ? 12 : 6);
    const label = isFever ? `🔥 FEVER ×${st} (+${bonusPct}% TIPS!)` : `🔥 STREAK ×${st} (+${bonusPct}% TIPS)`;
    ctx.save();
    ctx.font = "bold 11.5px 'Bitter', Georgia, serif";
    const w = Math.max(isFever ? 216 : 196, Math.ceil(ctx.measureText(label).width) + 26);
    const x = Math.round((960 - w) / 2);
    const y = 414;
    const pulse = 0.82 + 0.18 * Math.sin(now * 8);
    ctx.fillStyle = isFever ? "rgba(92, 22, 10, 0.93)" : "rgba(38, 20, 8, 0.92)";
    ctx.strokeStyle = isFever ? `rgba(255, 224, 96, ${pulse})` : "#e5a93c";
    ctx.lineWidth = isFever ? 2.2 : 1.6;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, 25, 6);
    else ctx.rect(x, y, w, 25);
    ctx.fill(); ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = isFever ? "#fff2a8" : "#ffd670";
    ctx.fillText(label, x + w / 2, y + 16.5);
    ctx.restore();
  }
}

let _courtyardCompCanvas = null;
let _courtyardMaskCanvas = null;
let _courtyardPatchCanvas = null;
window._courtyardCompKey = "";

function getModularCourtyardCanvas(bs, stablesBuilt, ownedList) {
  const bLv = bs || 0;
  const baseKey = `Courtyard_BS${bLv}-${stablesBuilt ? "S1" : "S0"}`;
  const v5Key   = `Courtyard_BS${bLv}-${stablesBuilt ? "S2-5" : "S0-5"}`;
  if (typeof ensureAssetLoaded === "function") {
    ensureAssetLoaded(baseKey);
    if (ownedList && ownedList.length) {
      ensureAssetLoaded(v5Key);
      ensureAssetLoaded("Courtyard_Estate_Master");
    }
  }
  const baseImg = LOADED_ASSETS[baseKey] || LOADED_ASSETS[`Courtyard_BS${bLv}-S0`] || LOADED_ASSETS["Courtyard_BS0-S0"];
  if (!baseImg) return { img: null, cacheKey: baseKey };
  const owned = Array.isArray(ownedList) ? ownedList : [];
  if (!owned.length || typeof COURTYARD_RENOVATIONS === "undefined") {
    return { img: baseImg, cacheKey: baseKey };
  }
  const v5Img = LOADED_ASSETS[v5Key] || baseImg;
  const estImg = LOADED_ASSETS.Courtyard_Estate_Master || v5Img;
  const compKey = `${baseKey}|${owned.slice().sort().join(",")}|${v5Img === baseImg ? 0 : 1}|${estImg === v5Img ? 0 : 1}`;
  if (_courtyardCompCanvas && window._courtyardCompKey === compKey) {
    return { img: _courtyardCompCanvas, cacheKey: compKey };
  }

  const CW = 1376, CH = 768;
  if (!_courtyardCompCanvas) {
    _courtyardCompCanvas = document.createElement("canvas");
    _courtyardCompCanvas.width = CW; _courtyardCompCanvas.height = CH;
    _courtyardMaskCanvas = document.createElement("canvas");
    _courtyardMaskCanvas.width = CW; _courtyardMaskCanvas.height = CH;
    _courtyardPatchCanvas = document.createElement("canvas");
    _courtyardPatchCanvas.width = CW; _courtyardPatchCanvas.height = CH;
  }
  const cctx = _courtyardCompCanvas.getContext("2d");
  const mctx = _courtyardMaskCanvas.getContext("2d");
  const pctx = _courtyardPatchCanvas.getContext("2d");

  cctx.imageSmoothingEnabled = true; cctx.imageSmoothingQuality = "high";
  cctx.clearRect(0, 0, CW, CH);
  cctx.drawImage(baseImg, 0, 0, CW, CH);

  const sx = CW / 960, sy = CH / 450;
  // Draw order ensures road & lawn sit underneath planter, hedges, and street lamps!
  const order = [
    "ext_cobble_road", "ext_manicured_lawn", "ext_copper_roof",
    "ext_window_boxes", "ext_grand_entry", "ext_flower_planter",
    "ext_cobalt_garden", "ext_street_lamps"
  ];
  order.forEach(id => {
    if (!owned.includes(id)) return;
    const ren = COURTYARD_RENOVATIONS.find(x => x.id === id);
    if (!ren) return;
    (ren.regions || []).forEach((reg, rIdx) => {
      if (reg.reqForge && bLv <= 0) return;
      if (reg.reqStables && !stablesBuilt) return;
      if (reg.noStables && stablesBuilt) return;
      const useEstateForLeftLamp = (id === "ext_street_lamps" && rIdx === 0 && owned.includes("ext_manicured_lawn"));
      const srcImg = (ren.src === "estate" || useEstateForLeftLamp) ? estImg : v5Img;
      if (!srcImg) return;
      mctx.save();
      mctx.clearRect(0, 0, CW, CH);
      mctx.fillStyle = "#ffffff";
      mctx.filter = `blur(${Math.max(3, Math.round((reg.f || 8) * 0.85))}px)`;
      if (reg.kind === "poly" && Array.isArray(reg.pts)) {
        mctx.beginPath();
        reg.pts.forEach((pt, idx) => {
          if (idx === 0) mctx.moveTo(pt[0] * sx, pt[1] * sy);
          else mctx.lineTo(pt[0] * sx, pt[1] * sy);
        });
        mctx.closePath();
        mctx.fill();
      } else {
        const pad = Math.max(2, Math.round((reg.f || 8) * 0.45));
        const rx = (reg.x + pad) * sx, ry = (reg.y + pad) * sy;
        const rw = Math.max(4, (reg.w - pad * 2) * sx), rh = Math.max(4, (reg.h - pad * 2) * sy);
        const rad = Math.max(5, (reg.f || 8) * 1.2);
        mctx.beginPath();
        if (mctx.roundRect) mctx.roundRect(rx, ry, rw, rh, rad);
        else mctx.rect(rx, ry, rw, rh);
        mctx.fill();
      }
      mctx.restore();

      pctx.save();
      pctx.globalCompositeOperation = "source-over";
      pctx.clearRect(0, 0, CW, CH);
      pctx.drawImage(_courtyardMaskCanvas, 0, 0);
      pctx.globalCompositeOperation = "source-in";
      pctx.imageSmoothingEnabled = true; pctx.imageSmoothingQuality = "high";
      pctx.drawImage(srcImg, 0, 0, CW, CH);
      pctx.restore();

      cctx.drawImage(_courtyardPatchCanvas, 0, 0);
    });
  });

  window._courtyardCompKey = compKey;
  return { img: _courtyardCompCanvas, cacheKey: compKey };
}

function drawCourtyardScene(ctx, dt = 0.016) {
  const bs = S.blacksmithLv || 0;
  const cRens = Array.isArray(S.courtyardRenovations) ? S.courtyardRenovations : [];
  if (typeof ensureAssetLoaded === "function" && S.stablesBuilt) ensureAssetLoaded("Horses");
  const modRes = getModularCourtyardCanvas(bs, !!S.stablesBuilt, cRens);
  const bg = modRes.img;
  const key = modRes.cacheKey;
  const now = performance.now() * 0.001;
  const cy = MAP_COORDS.courtyard || DEFAULT_MAP_COORDS.courtyard;
  const seasonId = typeof getGameSeasonId === "function" ? getGameSeasonId(S.week) : "summer";
  const todId = typeof getGameTimeOfDayId === "function" ? getGameTimeOfDayId() : "morning";

  if (bg && typeof drawExteriorEnvironment === "function") {
    drawExteriorEnvironment(ctx, bg, key, seasonId, todId, now, dt, false);
  } else if (bg) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bg, 0, 0, 960, 450);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, 180);
    sky.addColorStop(0, "#1c2c3b"); sky.addColorStop(1, "#3b5249");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 960, 180);
    ctx.fillStyle = "#2b4228"; ctx.fillRect(0, 180, 960, 270);
  }

  const queue = [];

  // Vespera's Courtyard Memorial Statue (rendered from Props_Taps_Memorials.png when fallen at Lv.4-5!)
  if (S.vesperaDead && S.taproomLv >= 4) {
    const st = cy.vesperaStatue || { x: 588, y: 320 };
    queue.push({
      footY: st.y,
      draw: () => {
        const propsImg = LOADED_ASSETS.Props_Taps_Memorials;
        if (propsImg) {
          const r = UI_SLICE_DEFAULTS.props.vesperaStatue;
          const dh = 92;
          const dw = dh * (r.w * 2400) / (r.h * 1792);
          drawNormSlice(ctx, propsImg, r, st.x - dw / 2, st.y - dh + 8, dw, dh);
        } else {
          ctx.fillStyle = "#8d969e"; ctx.fillRect(st.x - 18, st.y - 68, 36, 68);
        }
        ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = "#ffe58f";
        ctx.fillText("🕯️ Vespera Memorial", st.x, st.y + 14);
      }
    });
  }

  // Outdoor Campus Operatives: Herb Garden (HERB_1..3), Blacksmith Forge (FORGE_1), Stables (STABLE_1..2)
  let gardenIdx = 0, stableIdx = 0;
  S.guild.forEach((h, idx) => {
    if (h.missionId || h.injuredDays > 0) return;
    let slot = null, pose = "idle";
    if (h.station === "garden") {
      slot = (cy.gardenSlots || DEFAULT_MAP_COORDS.courtyard.gardenSlots)[gardenIdx++ % 3];
      pose = "action";
    } else if (h.station === "forge" && S.blacksmithLv >= 1) {
      slot = cy.forgeSlot || DEFAULT_MAP_COORDS.courtyard.forgeSlot;
      pose = "action";
    } else if (h.station === "stables" && S.stablesBuilt) {
      slot = (cy.stableSlots || DEFAULT_MAP_COORDS.courtyard.stableSlots)[stableIdx++ % 2];
      pose = "idle";
    }
    if (!slot) return;
    const isSel = (inspectedEntity && inspectedEntity.id === h.id) || (hoveredEntity && hoveredEntity.id === h.id);
    queue.push({
      footY: slot.y,
      draw: () => {
        drawCharacterSprite(ctx, h.assetKey, slot.x, slot.y, slot.clock || 4, pose, idx, 0.90, isSel, h);
        ctx.font = "bold 9.5px sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = "#bfeaff";
        ctx.fillText(`${h.isVespera ? "Vespera" : h.name} (${h.station})`, slot.x, slot.y + 12);
      }
    });
  });

  queue.sort((a, b) => a.footY - b.footY);
  queue.forEach(item => item.draw());

  // Dynamic Living Courtyard Road Traffic (horse-drawn carriage, cargo wagon & strolling travelers + bush mask!)
  if (typeof stepAndDrawCourtyardTraffic === "function") {
    stepAndDrawCourtyardTraffic(ctx, dt, now, false, todId);
  }

  // Living Courtyard Micro-Atmosphere: Rising Chimney Smoke, Blacksmith Forge Sparks & Dawn/Dusk Fireflies!
  if (!SPRITE_RENDER_CFG.reducedEffects) {
    ctx.save();
    // 1. Soft Chimney Smoke Puffs drifting gently from the Cobalt Chicken stone chimney
    for (let i = 0; i < 5; i++) {
      const ph = ((now * 0.24) + i * 0.2) % 1;
      const sx = 286 + ph * 34 + Math.sin(now * 1.4 + i * 2) * 5;
      const sy = 86 - ph * 64;
      const sr = 6 + ph * 14;
      const sa = Math.sin(ph * Math.PI) * 0.22;
      ctx.fillStyle = `rgba(224, 218, 206, ${sa.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    // 2. Flickering Blacksmith Forge Sparks when Blacksmith Lv.1+ is built
    if (S.blacksmithLv >= 1) {
      for (let i = 0; i < 6; i++) {
        const sp = ((now * 1.15) + i * 0.17) % 1;
        const fx = 668 + Math.sin(now * 4 + i * 3.1) * 14;
        const fy = 264 - sp * 42;
        const fa = (1 - sp) * 0.85;
        ctx.fillStyle = `rgba(255, ${165 + Math.floor(sp * 65)}, 52, ${fa.toFixed(2)})`;
        ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
      }
    }
    // 3. Soft Golden Fireflies hovering above the Courtyard grass & hedges at Golden/Dusk/Night/Dawn
    if (todId === "dusk" || todId === "night" || todId === "dawn" || todId === "golden") {
      for (let i = 0; i < 9; i++) {
        const fx = 120 + ((i * 97) % 740) + Math.sin(now * 0.9 + i * 1.7) * 26;
        const fy = 280 + ((i * 43) % 105) + Math.cos(now * 1.3 + i * 2.3) * 14;
        const fa = Math.max(0, Math.sin(now * 3.2 + i * 2.1)) * 0.72;
        if (fa > 0.08) {
          ctx.fillStyle = `rgba(255, 240, 128, ${fa.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // Clickable Courtyard Idle Station hotspots & subtle oak-and-gold station nameplates!
  if (S && S.guildUnlocked) {
    const cyStations = getCourtyardStationHotspots();
    cyStations.forEach(hs => {
      const isHov = hoveredEntity && hoveredEntity.kind === "station" && hoveredEntity.id === hs.stationId;
      const built = hs.built;
      const assignedCnt = built ? S.guild.filter(h => !h.missionId && h.injuredDays === 0 && h.station === hs.stationId).length : 0;
      const cap = built ? getStationCap(hs.stationId) : 0;
      const lbl = built ? `${hs.icon} ${hs.shortName} (${assignedCnt}/${cap})` : `${hs.icon} Build ${hs.shortName}`;
      ctx.save();
      if (isHov) {
        ctx.strokeStyle = built ? "rgba(255, 226, 122, 0.85)" : "rgba(123, 224, 255, 0.78)";
        ctx.fillStyle = built ? "rgba(255, 215, 96, 0.12)" : "rgba(100, 200, 255, 0.10)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(hs.x, hs.y, hs.w, hs.h, 8);
        else ctx.rect(hs.x, hs.y, hs.w, hs.h);
        ctx.fill(); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.font = "bold 9.8px Bitter, Georgia, serif";
      const tw = Math.max(76, Math.ceil(ctx.measureText(lbl).width) + 14);
      const bx = Math.round(hs.pillX - tw / 2);
      const by = Math.round(hs.pillY - 10);
      ctx.fillStyle = isHov ? "rgba(58, 34, 14, 0.96)" : "rgba(24, 13, 7, 0.84)";
      ctx.strokeStyle = isHov ? "#ffe98f" : (built ? (assignedCnt < cap ? "#f3c852" : "#66d684") : "rgba(140, 195, 235, 0.65)");
      ctx.lineWidth = isHov ? 1.8 : 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, tw, 19, 5);
      else ctx.rect(bx, by, tw, 19);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = isHov ? "#ffffff" : (built ? (assignedCnt < cap ? "#ffe89e" : "#a8f2be") : "#b8e6ff");
      ctx.textAlign = "center";
      ctx.fillText(lbl, hs.pillX, by + 13);
      ctx.restore();
    });
  }

  // Ornate carved-oak & gilded-brass Courtyard status plaque (shifted cleanly below HUD on Mobile!)
  const sObj = (typeof SEASONS !== "undefined" ? SEASONS.find(x => x.id === seasonId) : null) || { icon: "☀️", name: "Summer" };
  const tObj = (typeof TIMES_OF_DAY !== "undefined" ? TIMES_OF_DAY.find(x => x.id === todId) : null) || { icon: "🌤️", name: "Morning" };
  const stLv = S.stablesLv || (S.stablesBuilt ? 1 : 0);
  const plaqueTxt = `${sObj.name} · ${tObj.name}   ✦   Forge: ${S.blacksmithLv > 0 ? `Lv.${S.blacksmithLv}` : "Unbuilt"}   ✦   Stables: ${stLv > 0 ? `Lv.${stLv}` : "Unbuilt"}`;
  const isMobLayout = !!(typeof document !== "undefined" && ((document.documentElement && document.documentElement.classList.contains("mobile-edition")) || (document.body && document.body.classList.contains("mobile-edition"))));
  const mobPrepOpen = isMobLayout && S.phase === "setup" && !window._prepChecklistCollapsed;
  const px = mobPrepOpen ? 232 : (isMobLayout ? 18 : 10);
  const py = isMobLayout ? 56 : 10;
  ctx.save();
  ctx.font = "bold 11.5px Bitter, Georgia, serif";
  const pw = Math.max(330, Math.ceil(ctx.measureText(plaqueTxt).width) + 28);
  const pg = ctx.createLinearGradient(px, py, px, py + 27);
  pg.addColorStop(0, "rgba(42, 23, 12, 0.92)");
  pg.addColorStop(1, "rgba(20, 11, 6, 0.94)");
  ctx.fillStyle = pg;
  ctx.strokeStyle = "#d4a644";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(px, py, pw, 27, 6);
  else ctx.rect(px, py, pw, 27);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(255, 224, 130, 0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(px + 2.5, py + 2.5, pw - 5, 22, 4);
  else ctx.rect(px + 2.5, py + 2.5, pw - 5, 22);
  ctx.stroke();
  ctx.fillStyle = "#ffe8a3";
  ctx.textAlign = "left";
  ctx.shadowColor = "rgba(0,0,0,0.9)";
  ctx.shadowBlur = 3;
  ctx.fillText(plaqueTxt, px + 14, py + 17.5);
  ctx.restore();
}

let _sanctumCompCanvas = null;
let _sanctumMaskCanvas = null;
let _sanctumPatchCanvas = null;
window._sanctumCompKey = "";

function getModularSanctumCanvas() {
  const baseImg = LOADED_ASSETS.Secret_Society_Room;
  if (!baseImg) return null;
  const owned = (S && Array.isArray(S.sanctumRenovations)) ? S.sanctumRenovations : [];
  if (!owned.length || typeof SANCTUM_RENOVATIONS === "undefined") return baseImg;
  const upgImg = LOADED_ASSETS.Secret_Society_Room_Upgraded;
  if (!upgImg) return baseImg;

  const key = owned.slice().sort().join(",") + "|1";
  if (_sanctumCompCanvas && window._sanctumCompKey === key) return _sanctumCompCanvas;

  const CW = 1920, CH = 900;
  if (!_sanctumCompCanvas) {
    _sanctumCompCanvas = document.createElement("canvas");
    _sanctumCompCanvas.width = CW; _sanctumCompCanvas.height = CH;
    _sanctumMaskCanvas = document.createElement("canvas");
    _sanctumMaskCanvas.width = CW; _sanctumMaskCanvas.height = CH;
    _sanctumPatchCanvas = document.createElement("canvas");
    _sanctumPatchCanvas.width = CW; _sanctumPatchCanvas.height = CH;
  }

  const cctx = _sanctumCompCanvas.getContext("2d");
  const mctx = _sanctumMaskCanvas.getContext("2d");
  const pctx = _sanctumPatchCanvas.getContext("2d");

  cctx.imageSmoothingEnabled = true; cctx.imageSmoothingQuality = "high";
  cctx.clearRect(0, 0, CW, CH);
  cctx.drawImage(baseImg, 0, 0, CW, CH);

  const sx = CW / 960, sy = CH / 450;
  SANCTUM_RENOVATIONS.forEach(ren => {
    if (!owned.includes(ren.id)) return;
    (ren.regions || []).forEach(reg => {
      mctx.save();
      mctx.clearRect(0, 0, CW, CH);
      mctx.fillStyle = "#ffffff";
      mctx.filter = `blur(${Math.max(4, Math.round((reg.f || 10) * 0.9))}px)`;
      if (reg.kind === "poly" && Array.isArray(reg.pts)) {
        mctx.beginPath();
        reg.pts.forEach((pt, idx) => {
          if (idx === 0) mctx.moveTo(pt[0] * sx, pt[1] * sy);
          else mctx.lineTo(pt[0] * sx, pt[1] * sy);
        });
        mctx.closePath();
        mctx.fill();
      } else {
        const pad = Math.max(3, Math.round((reg.f || 10) * 0.5));
        const rx = (reg.x + pad) * sx, ry = (reg.y + pad) * sy;
        const rw = Math.max(4, (reg.w - pad * 2) * sx), rh = Math.max(4, (reg.h - pad * 2) * sy);
        const rad = Math.max(6, (reg.f || 10) * 1.4);
        mctx.beginPath();
        if (mctx.roundRect) mctx.roundRect(rx, ry, rw, rh, rad);
        else mctx.rect(rx, ry, rw, rh);
        mctx.fill();
      }
      mctx.restore();

      pctx.save();
      pctx.globalCompositeOperation = "source-over";
      pctx.clearRect(0, 0, CW, CH);
      pctx.drawImage(_sanctumMaskCanvas, 0, 0);
      pctx.globalCompositeOperation = "source-in";
      pctx.imageSmoothingEnabled = true; pctx.imageSmoothingQuality = "high";
      pctx.drawImage(upgImg, 0, 0, CW, CH);
      pctx.restore();

      cctx.drawImage(_sanctumPatchCanvas, 0, 0);
    });
  });

  window._sanctumCompKey = key;
  return _sanctumCompCanvas;
}

function drawSanctumScene(ctx) {
  if (typeof ensureAssetLoaded === "function") {
    ensureAssetLoaded("Secret_Society_Room");
    ensureAssetLoaded("Secret_Society_Room_Upgraded");
    ensureAssetLoaded("Sanctum_Table");
    ensureAssetLoaded("Sanctum_Table_Upgraded");
    ensureAssetLoaded("Sanctum_ChairBacks");
    // Ensure ALL seated Inner Circle Council hero sprite sheets load immediately (zero fallback boxes!)
    if (S && S.society && Array.isArray(S.society.active)) {
      S.society.active.forEach(h => {
        if (!h) return;
        if (h.assetKey) ensureAssetLoaded(h.assetKey);
        if (h.baseAssetKey) ensureAssetLoaded(h.baseAssetKey);
      });
    }
  }
  const bg = getModularSanctumCanvas();
  const now = performance.now() * 0.001;

  if (bg) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bg, 0, 0, 960, 450);
  } else {
    ctx.fillStyle = "#12080d"; ctx.fillRect(0, 0, 960, 450);
  }

  // Memorial Candles on the Bench of the Fallen (clickable memorial plaques!)
  const candles = MAP_COORDS.fallenCandles || DEFAULT_MAP_COORDS.fallenCandles;
  const propsImg = LOADED_ASSETS.Props_Taps_Memorials;
  const fallenList = S.society.fallen || [];
  fallenList.forEach((f, i) => {
    const pos = candles[i % candles.length];
    const isHov = (hoveredEntity && hoveredEntity.kind === "fallen" && hoveredEntity.id === f.id) ||
                  (inspectedEntity && inspectedEntity.kind === "fallen" && inspectedEntity.id === f.id);
    if (isHov) {
      ctx.save();
      ctx.strokeStyle = "#ffe58f";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(pos.x, pos.y - 12, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (propsImg) {
      const cRect = UI_SLICE_DEFAULTS.props.candles[i % 3];
      const ch = 28;
      const cw = ch * (cRect.w * 2400) / (cRect.h * 1792);
      drawNormSlice(ctx, propsImg, cRect, pos.x - cw / 2, pos.y - ch + 4, cw, ch);
      // Soft flickering candle glow halo
      const glow = ctx.createRadialGradient(pos.x, pos.y - ch + 6, 1, pos.x, pos.y - ch + 6, 14 + Math.sin(now * 9 + i) * 3);
      glow.addColorStop(0, "rgba(255, 210, 95, 0.55)");
      glow.addColorStop(1, "rgba(255, 130, 30, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(pos.x, pos.y - ch + 6, 16, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "#f2e6d0"; ctx.fillRect(pos.x - 2, pos.y - 10, 5, 10);
      ctx.fillStyle = "#ffae34"; ctx.beginPath(); ctx.arc(pos.x, pos.y - 13, 3, 0, Math.PI * 2); ctx.fill();
    }
  });

  // 5 Inner Circle Council Operatives around the Rose War Table (properly zoomed & depth-sorted with Sanctum_Table.png!)
  const seats = MAP_COORDS.sanctumCouncil || DEFAULT_MAP_COORDS.sanctumCouncil;
  const q = [];
  const activeTableImg = (typeof hasSanctumRenovation === "function" && hasSanctumRenovation("sanctum_war_table") && LOADED_ASSETS.Sanctum_Table_Upgraded)
    ? LOADED_ASSETS.Sanctum_Table_Upgraded
    : LOADED_ASSETS.Sanctum_Table;
  if (activeTableImg) {
    q.push({
      footY: 342,
      draw: () => {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(activeTableImg, 0, 0, 960, 450);
      }
    });
  }
  // Foreground Sanctum Chair Backrests & Outer Legs (drawn IN FRONT OF COUNCIL_4 & COUNCIL_5 so they sit inside the chairs!)
  if (LOADED_ASSETS.Sanctum_ChairBacks) {
    q.push({
      footY: 432,
      draw: () => {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(LOADED_ASSETS.Sanctum_ChairBacks, 0, 0, 960, 450);
      }
    });
  }
  seats.forEach((st, idx) => {
    const hero = S.society.active[idx];
    const seatScale = st.scale || (st.y > 340 ? 1.62 : 1.48);
    q.push({
      footY: st.y,
      draw: () => {
        if (!hero) {
          ctx.strokeStyle = "rgba(243, 200, 82, 0.25)";
          ctx.beginPath(); ctx.ellipse(st.x, st.y - 16, 18, 8, 0, 0, Math.PI * 2); ctx.stroke();
          return;
        }
        if (hero.missionId) return;
        const isSel = (inspectedEntity && inspectedEntity.id === hero.id) || (hoveredEntity && hoveredEntity.id === hero.id);
        drawCharacterSprite(ctx, hero.assetKey, st.x, st.y, st.clock, "seated", idx + 10, seatScale, isSel, hero);
        ctx.font = "bold 10.5px sans-serif";
        ctx.textAlign = "center";
        const lblY = st.y > 340 ? st.y + 12 : st.y - SPRITE_RENDER_CFG.renderHeight * seatScale + 4;
        ctx.fillStyle = "rgba(0,0,0,0.88)";
        ctx.fillText(`Lv.${hero.lv} ${hero.isVespera ? "Vespera" : hero.name}`, st.x + 1, lblY + 1);
        ctx.fillStyle = "#ffd4ec";
        ctx.fillText(`Lv.${hero.lv} ${hero.isVespera ? "Vespera" : hero.name}`, st.x, lblY);
      }
    });
  });
  q.sort((a, b) => a.footY - b.footY);
  q.forEach(item => item.draw());

  // Physical Gleaming Legendary Artifacts Displayed on the Sanctum Rose War Table!
  if (S && S.legendary && S.legendary.completed && S.legendary.completed.length && typeof LEGENDARY_QUESTS !== "undefined") {
    const relicSpots = [[432, 266], [528, 266], [480, 294]];
    S.legendary.completed.slice(0, 3).forEach((artId, ri) => {
      const qDef = LEGENDARY_QUESTS.find(x => x.artifactId === artId);
      if (!qDef) return;
      const [rx, ry] = relicSpots[ri % relicSpots.length];
      ctx.save();
      const pulse = 0.65 + 0.35 * Math.sin(now * 3.5 + ri * 1.4);
      const gg = ctx.createRadialGradient(rx, ry, 2, rx, ry, 18);
      gg.addColorStop(0, `rgba(255, 232, 140, ${(0.55 * pulse).toFixed(2)})`);
      gg.addColorStop(1, "rgba(255, 200, 80, 0)");
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.arc(rx, ry, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(26, 14, 22, 0.90)";
      ctx.strokeStyle = qDef.artifactColor || "#f3c852";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(rx, ry, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (typeof qDef.relicIdx !== "number" || !drawRelicIconCanvas(ctx, qDef.relicIdx, rx, ry, 20)) {
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(qDef.artifactIcon, rx, ry + 0.5);
      }
      ctx.restore();
    });
  }

  // Sanctum Atmospheric Polish: Sconce Candlelight Halos, Attic Moonlight Dust & Cobalt Rose Table Shimmer!
  if (!SPRITE_RENDER_CFG.reducedEffects) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    // Warm flickering wall sconce, chandelier & green banker's lamp halos (piece-accurate!)
    const hasChandelier = (typeof hasSanctumRenovation === "function") && hasSanctumRenovation("sanctum_drapes_chandelier");
    const hasPress      = (typeof hasSanctumRenovation === "function") && hasSanctumRenovation("sanctum_cipher_press");
    const hasBanner     = (typeof hasSanctumRenovation === "function") && hasSanctumRenovation("sanctum_banner_altar");
    const sLights = [
      [232, 186, 62, "255, 198, 92"],
      [486, hasChandelier ? 114 : 110, hasChandelier ? 98 : 66, "255, 206, 108"],
      [684, 158, hasBanner ? 68 : 52, "255, 198, 92"],
      [826, 166, hasBanner ? 68 : 52, "255, 198, 92"],
      [44,  302, 58, "255, 148, 52"]
    ];
    if (hasPress) sLights.push([110, 234, 48, "104, 240, 152"]);
    sLights.forEach(([lx, ly, lr, rgb], li) => {
      const fl = 0.14 + 0.04 * Math.sin(now * 6.8 + li * 2.3) + 0.02 * Math.cos(now * 11.4 + li);
      const g = ctx.createRadialGradient(lx, ly, 3, lx, ly, lr);
      g.addColorStop(0, `rgba(${rgb}, ${fl.toFixed(3)})`);
      g.addColorStop(0.5, `rgba(${rgb}, ${(fl * 0.42).toFixed(3)})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
    });
    // Subtle pulsing Cobalt-Rose shimmer over the carved center table medallion
    const rPulse = 0.10 + 0.06 * Math.sin(now * 2.4);
    const rg = ctx.createRadialGradient(480, 268, 4, 480, 268, 56);
    rg.addColorStop(0, `rgba(148, 186, 255, ${rPulse.toFixed(3)})`);
    rg.addColorStop(0.6, `rgba(182, 128, 245, ${(rPulse * 0.45).toFixed(3)})`);
    rg.addColorStop(1, "rgba(120, 80, 210, 0)");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(480, 268, 56, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Soft floating attic dust motes catching moonlight near the left windows
    ctx.save();
    for (let i = 0; i < 12; i++) {
      const mx = 140 + ((i * 61 + now * 7) % 340);
      const my = 120 + ((i * 37) % 210) + Math.sin(now * 1.1 + i) * 10;
      const ma = 0.12 + 0.10 * Math.sin(now * 2.2 + i * 1.9);
      ctx.fillStyle = `rgba(218, 228, 255, ${ma.toFixed(3)})`;
      ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
    }
    ctx.restore();
  }

  if (typeof isFinaleMode === "function" ? isFinaleMode() : (S.week >= FINALE_WEEK && !S.endlessMode)) {
    ctx.fillStyle = "rgba(22, 6, 15, 0.88)";
    ctx.fillRect(270, 396, 420, 38);
    ctx.strokeStyle = "#d14f6e"; ctx.lineWidth = 2;
    ctx.strokeRect(270, 396, 420, 38);
    ctx.fillStyle = "#ffe58f";
    ctx.font = "bold 13.5px Bitter, Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(`⚔️ COUP OVERTHROW PROBABILITY: ${S.endgame.overthrowProb}%`, 480, 420);
  } else if (S.endlessMode) {
    ctx.fillStyle = "rgba(18, 28, 52, 0.86)";
    ctx.fillRect(270, 396, 420, 34);
    ctx.strokeStyle = "#f3c852"; ctx.lineWidth = 1.8;
    ctx.strokeRect(270, 396, 420, 34);
    ctx.fillStyle = "#ffe89e";
    ctx.font = "bold 12.5px Bitter, Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(`👑 REALM LIBERATED · PEACEFUL ENDLESS MODE (WEEK ${S.week})`, 480, 417);
  }
}

const TAVERN_WALL_SIGN_IMG = new Image();
TAVERN_WALL_SIGN_IMG.src = "src/ui/tavern_wall_sign.png?v=3";
const TITLE_BANNER_THORNS_IMG = new Image();
TITLE_BANNER_THORNS_IMG.src = "src/ui/title_banner_thorns.png?v=1";

function renderTitleCanvas(dt = 0.016) {
  const c = document.getElementById("title-canvas");
  if (!c || isTitleHidden()) return;
  const ctx = c.getContext("2d");
  // 2x HiDPI transform: draw in logical 960x450 space onto crisp 1920x900 backing store!
  ctx.setTransform(c.width / 960, 0, 0, c.height / 450, 0, 0);
  const now = performance.now() * 0.001;
  const hr = new Date().getHours();
  // Match saved campaign's current week season when an active run exists (Wk 1 = Spring!), else local real-world season
  const activeWeek = (typeof window._titleSavedWeek === "number" && window._titleSavedWeek >= 1)
    ? window._titleSavedWeek
    : (S && typeof S.week === "number" ? S.week : null);
  const seasonId = (activeWeek !== null && typeof getGameSeasonId === "function")
    ? getGameSeasonId(activeWeek)
    : (typeof getLocalSeasonId === "function" ? getLocalSeasonId() : "spring");
  const todId = typeof getLocalTimeOfDayId === "function" ? getLocalTimeOfDayId(hr) : "golden";
  const sObj = (typeof SEASONS !== "undefined" ? SEASONS.find(x => x.id === seasonId) : null) || { icon: "🌸", name: "Spring" };
  const tObj = (typeof TIMES_OF_DAY !== "undefined" ? TIMES_OF_DAY.find(x => x.id === todId) : null) || { icon: "🌅", name: "Dawn" };

  const badge = document.getElementById("title-time-badge");
  if (badge) {
    const wkTag = activeWeek !== null ? ` (Wk ${activeWeek})` : "";
    badge.textContent = `${sObj.icon} ${sObj.name}${wkTag} · ${tObj.icon} ${tObj.name}`;
  }

  let titleBgImg = LOADED_ASSETS.intro_backdrop;
  let titleBgKey = "intro_backdrop";
  if (window._titleSavedCourtyardMeta) {
    const m = window._titleSavedCourtyardMeta;
    const mod = getModularCourtyardCanvas(m.bs, m.stables, m.rens);
    if (mod && mod.img) { titleBgImg = mod.img; titleBgKey = mod.cacheKey; }
  } else {
    const savedBgKey = (typeof window._titleSavedCourtyardKey === "string" && window._titleSavedCourtyardKey) ? window._titleSavedCourtyardKey : "intro_backdrop";
    if (savedBgKey !== "intro_backdrop" && typeof ensureAssetLoaded === "function") ensureAssetLoaded(savedBgKey);
    if (LOADED_ASSETS[savedBgKey]) { titleBgImg = LOADED_ASSETS[savedBgKey]; titleBgKey = savedBgKey; }
  }

  if (titleBgImg) {
    if (typeof drawExteriorEnvironment === "function") {
      drawExteriorEnvironment(ctx, titleBgImg, titleBgKey, seasonId, todId, now, dt, true);
    } else {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(titleBgImg, 0, 0, 960, 450);
    }

    // Animated swinging Cobalt Chicken wall sign anchored directly to the building's angled iron bracket!
    if (typeof stepAndDrawCourtyardTraffic === "function") {
      stepAndDrawCourtyardTraffic(ctx, dt, now, true, todId);
    }
    if (TAVERN_WALL_SIGN_IMG.complete && TAVERN_WALL_SIGN_IMG.naturalWidth > 0) {
      const sx = 960 / 1376;
      const sy = 450 / 768;
      const pivotX = 661 * sx;
      const pivotY = 411 * sy;
      const ox = (641 - 661) * sx;
      const oy = (406 - 411) * sy;
      const dw = 40 * sx;
      const dh = 61 * sy;
      const swing = Math.sin(now * 1.55) * 0.11 + Math.sin(now * 2.9) * 0.025;

      // Subtle dynamic shadow cast onto the stone wall behind the swinging sign
      ctx.save();
      ctx.translate(pivotX + 2.2, pivotY + 1.8);
      ctx.rotate(swing * 0.85);
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = "#080504";
      ctx.beginPath();
      ctx.moveTo(ox + 2, oy + 6);
      ctx.lineTo(ox + dw - 1, oy + 2);
      ctx.lineTo(ox + dw - 1, oy + dh - 9);
      ctx.quadraticCurveTo(ox + dw / 2, oy + dh + 1, ox + 2, oy + dh - 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // The actual angled Cobalt Chicken tavern sign swinging from its iron rings
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.translate(pivotX, pivotY);
      ctx.rotate(swing);
      ctx.drawImage(TAVERN_WALL_SIGN_IMG, ox, oy, dw, dh);
      ctx.restore();
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, 450);
    g.addColorStop(0, "#101829"); g.addColorStop(1, "#241914");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 450);
  }

  // Render ornate "THE YEAR OF THORNS" Title Banner (& Petal & Thorn Rose Crest ONLY once Secret Society is unlocked!)
  if (TITLE_BANNER_THORNS_IMG.complete && TITLE_BANNER_THORNS_IMG.naturalWidth > 0) {
    const bw = 432;
    const bh = Math.round(bw * (TITLE_BANNER_THORNS_IMG.naturalHeight / TITLE_BANNER_THORNS_IMG.naturalWidth));
    const bx = 468;
    const by = 16;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.shadowColor = "rgba(0, 0, 0, 0.78)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(TITLE_BANNER_THORNS_IMG, bx, by, bw, bh);
    ctx.restore();
  }
  const crestImg = LOADED_ASSETS.ui_intro_crest;
  if (crestImg) {
    const cr = UI_SLICE_DEFAULTS.ui_intro_crest;
    if (!(TITLE_BANNER_THORNS_IMG.complete && TITLE_BANNER_THORNS_IMG.naturalWidth > 0)) {
      drawNormSlice(ctx, crestImg, cr.titlePlaque, 492, 16, 376, 118);
    }
    const showSocietyRose = !!(window._titleSocietyUnlocked || (S && ((S.taproomLv || 1) >= 3 || (S.week || 1) >= FINALE_WEEK || S.endlessMode)));
    if (showSocietyRose) {
      ctx.save();
      ctx.globalAlpha = 0.88 + Math.sin(now * 2.2) * 0.08;
      drawNormSlice(ctx, crestImg, cr.medallion, 868, 342, 74, 92);
      ctx.restore();
    }
  }
}

function renderGameCanvas(dt) {
  const canvas = document.getElementById("game-canvas");
  if (!canvas || !S) return;
  syncCanvasBackingSize(canvas);
  const ctx = canvas.getContext("2d");
  // Adaptive HiDPI transform + hardware bilinear filtering set ONCE per frame!
  ctx.setTransform(canvas.width / 960, 0, 0, canvas.height / 450, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "medium";
  if (lastRenderedRoom && lastRenderedRoom !== S.room) triggerRoomCrossfade();
  lastRenderedRoom = S.room;
  ctx.clearRect(0, 0, 960, 450);

  // Subtle vertical micro-pulse on PERFECT pours
  ctx.save();
  if (canvasPulseTimer > 0 && !SPRITE_RENDER_CFG.reducedEffects) {
    canvasPulseTimer = Math.max(0, canvasPulseTimer - dt);
    const dy = Math.sin((canvasPulseTimer / 0.14) * Math.PI) * -2.2;
    ctx.translate(0, dy);
  }

  if (S.room === "courtyard") drawCourtyardScene(ctx, dt);
  else if (S.room === "sanctum") drawSanctumScene(ctx);
  else drawTaproomScene(ctx, dt);

  // Golden radial burst rings on PERFECT pours & Streak milestones!
  for (let i = serveBursts.length - 1; i >= 0; i--) {
    const sb = serveBursts[i];
    sb.t += dt;
    if (sb.t >= sb.dur) { serveBursts.splice(i, 1); continue; }
    const u = sb.t / sb.dur;
    const rad = 10 + u * (sb.isPerfect ? 38 : 24);
    ctx.save();
    ctx.globalAlpha = (1 - u) * (sb.isPerfect ? 0.85 : 0.55);
    ctx.strokeStyle = sb.streak >= 5 ? "#fff4a8" : (sb.isPerfect ? "#f5cb42" : "#72e698");
    ctx.lineWidth = sb.isPerfect ? 2.6 : 1.6;
    ctx.beginPath(); ctx.arc(sb.x, sb.y, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // Serve splash / gold sparkle particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 95 * dt;
    if (pt.life <= 0) { particles.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    ctx.restore();
  }

  // Floating Gold / Intel / Reaction Popups (Crisp 2x HiDPI outlined Bitter serif!)
  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const ft = floatTexts[i];
    ft.life -= dt;
    ft.y -= 24 * dt;
    if (ft.life <= 0) { floatTexts.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.font = "800 12.8px 'Bitter', Georgia, serif";
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = "rgba(18, 8, 2, 0.94)";
    ctx.strokeText(ft.text, Math.round(ft.x), Math.round(ft.y));
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    ctx.restore();
  }

  // Floating Gold Coin Arcs soaring from served patrons toward the Gold counter!
  if (typeof coinArcs !== "undefined") {
    for (let i = coinArcs.length - 1; i >= 0; i--) {
      const ca = coinArcs[i];
      ca.t += dt / ca.dur;
      if (ca.t >= 1) { coinArcs.splice(i, 1); continue; }
      const u = ca.t;
      const omt = 1 - u;
      const px = omt * omt * ca.x0 + 2 * omt * u * ca.cx + u * u * ca.x1;
      const py = omt * omt * ca.y0 + 2 * omt * u * ca.cy + u * u * ca.y1;
      ctx.save();
      ctx.globalAlpha = u > 0.8 ? (1 - u) * 5 : 1;
      if (!drawRelicIconCanvas(ctx, 15, px, py, 13)) {
        ctx.fillStyle = "#2b1605";
        ctx.beginPath(); ctx.arc(Math.round(px), Math.round(py), 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffd85a";
        ctx.beginPath(); ctx.arc(Math.round(px), Math.round(py), 3.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  // Flying Served Drink / Meal Delivery Arcs (bar tap -> served guest!)
  if (typeof deliveryArcs !== "undefined") {
    for (let i = deliveryArcs.length - 1; i >= 0; i--) {
      const da = deliveryArcs[i];
      da.t += dt / da.dur;
      if (da.t >= 1) { deliveryArcs.splice(i, 1); continue; }
      const u = da.t;
      const omt = 1 - u;
      const px = omt * omt * da.x0 + 2 * omt * u * da.cx + u * u * da.x1;
      const py = omt * omt * da.y0 + 2 * omt * u * da.cy + u * u * da.y1;
      ctx.save();
      ctx.globalAlpha = u > 0.8 ? (1 - u) * 5 : 0.96;
      ctx.fillStyle = "rgba(255, 232, 150, 0.25)";
      ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.fill();
      if (!drawItemIconCanvas(ctx, da.iconIdx, px, py, 18)) {
        ctx.font = "14px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(da.emoji || "🍺", px, py + 5);
      }
      ctx.restore();
    }
  }

  // Living Hero & Tavern Speech-Bubble Quips
  if (typeof activeQuips !== "undefined" && S && S.room === "taproom") {
    for (let i = activeQuips.length - 1; i >= 0; i--) {
      const q = activeQuips[i];
      q.life -= dt;
      if (q.life <= 0) { activeQuips.splice(i, 1); continue; }
      const fadeIn = Math.min(1, (q.maxLife - q.life) * 7 + 0.15);
      const fadeOut = Math.min(1, q.life * 2.2);
      ctx.save();
      ctx.globalAlpha = Math.min(fadeIn, fadeOut);
      ctx.font = "700 10.8px 'Bitter', Georgia, serif";
      const tw = ctx.measureText(q.text).width;
      const bw = Math.min(256, tw + 18);
      const bh = 22;
      const bx = Math.max(10, Math.min(950 - bw, Math.round(q.x - bw / 2)));
      const by = Math.max(12, Math.round(q.y));
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by + 2, bw, bh, 6);
      else ctx.rect(bx, by + 2, bw, bh);
      ctx.fill();
      ctx.fillStyle = "rgba(250, 240, 218, 0.97)";
      ctx.strokeStyle = "#6e441e";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 6);
      else ctx.rect(bx, by, bw, bh);
      ctx.fill();
      ctx.stroke();
      // Little parchment speech-bubble tail pointing toward the speaker
      const tx = Math.max(bx + 12, Math.min(bx + bw - 12, Math.round(q.x)));
      ctx.beginPath();
      ctx.moveTo(tx - 5, by + bh - 1);
      ctx.lineTo(tx, by + bh + 6);
      ctx.lineTo(tx + 5, by + bh - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = q.color || "#1e0f06";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(q.text, bx + bw / 2, by + bh / 2 + 0.5, bw - 10);
      ctx.restore();
    }
  }

  ctx.restore();

  // Smooth 180ms Warm Lantern Crossfade between Taproom <-> Courtyard <-> Sanctum
  if (roomFadeTimer > 0 && !SPRITE_RENDER_CFG.reducedEffects) {
    roomFadeTimer = Math.max(0, roomFadeTimer - dt);
    const a = Math.sin((roomFadeTimer / 0.22) * Math.PI) * 0.58;
    ctx.save();
    ctx.fillStyle = `rgba(18, 9, 4, ${a.toFixed(3)})`;
    ctx.fillRect(0, 0, 960, 450);
    ctx.restore();
  }

  // Silky 60 FPS GPU-composited Pour Needle update (cached refs + transform only — ZERO layout/paint thrash!)
  if (!_pourFillEl) _pourFillEl = document.getElementById("pour-fill");
  if (!_pourNeedleEl) _pourNeedleEl = document.getElementById("pour-needle");
  if (!_pourTrackEl && _pourNeedleEl) _pourTrackEl = _pourNeedleEl.parentElement;
  if (_pourFillEl && _pourNeedleEl) {
    const p = holdState.active ? holdState.pct : 0;
    if (p !== _lastPourPct) {
      _lastPourPct = p;
      if (_pourTrackW <= 0 && _pourTrackEl) _pourTrackW = _pourTrackEl.clientWidth || 0;
      const frac = Math.max(0, Math.min(1, p * 0.01));
      _pourFillEl.style.transform = `scaleX(${frac.toFixed(4)})`;
      if (_pourTrackW > 0) {
        _pourNeedleEl.style.transform = `translate3d(${(frac * _pourTrackW).toFixed(1)}px, 0, 0)`;
      } else {
        _pourNeedleEl.style.left = `${p.toFixed(2)}%`;
      }
    }
  }
}

// Clickable Idle Station Hitboxes on the Courtyard (Herb Garden, Blacksmith Forge, Stables)
function getCourtyardStationHotspots() {
  if (!S) return [];
  return [
    {
      stationId: "forge", icon: "⚒️", shortName: "Forge",
      built: (S.blacksmithLv || 0) >= 1,
      x: 112, y: 184, w: 140, h: 120,
      pillX: 182, pillY: 182
    },
    {
      stationId: "garden", icon: "🌿", shortName: "Garden",
      built: true,
      x: 215, y: 304, w: 150, h: 58,
      pillX: 290, pillY: 354
    },
    {
      stationId: "stables", icon: "🐎", shortName: "Stables",
      built: !!S.stablesBuilt,
      x: 642, y: 155, w: 248, h: 178,
      pillX: 766, pillY: 154
    }
  ];
}

// Find clickable/hoverable hero or patron at canvas coordinates (cx, cy)
function findEntityAtCanvas(cx, cy) {
  if (!S) return null;
  if (S.room === "taproom") {
    // Check interactive Rowdy Brawl / Pickpocket Incident FIRST (covers both fighting sprites AND overhead alert crest!)
    if (S.phase === "service" && S.tavernIncident) {
      const inc = S.tavernIncident;
      if (Math.abs(cx - inc.x) <= 74 && cy >= Math.max(32, inc.y - 134) && cy <= inc.y + 14) {
        return { kind: "incident", id: "tavern_incident", data: inc };
      }
    }
    // Check Dedicated On-Stage Band Booking Button (visible when stage is built & no band is performing!)
    const sBtn = getStageBookButtonRect();
    if (sBtn && cx >= sBtn.x - 4 && cx <= sBtn.x + sBtn.w + 4 && cy >= sBtn.y - 4 && cy <= sBtn.y + sBtn.h + 4) {
      return { kind: "stage_book_btn", id: "stage_book_btn" };
    }
    for (let i = S.patrons.length - 1; i >= 0; i--) {
      const p = S.patrons[i];
      // Covers full 96px tall sprite + circular order medallion & VIP star overhead!
      if (Math.abs(p.x - cx) < 36 && cy >= p.y - 122 && cy <= p.y + 22) {
        return { kind: "patron", id: p.id, data: p };
      }
    }
    if (S.barStaffHired && typeof barStaffEntities !== "undefined" && barStaffEntities.length) {
      for (let i = barStaffEntities.length - 1; i >= 0; i--) {
        const st = barStaffEntities[i];
        if (Math.abs(st.x - cx) < 28 && cy >= st.y - 88 && cy <= st.y + 12) {
          return { kind: "staff", id: st.id, data: st };
        }
      }
    }
    let floorSlotIdx = 0;
    for (let i = 0; i < S.guild.length; i++) {
      const h = S.guild[i];
      if (h.missionId || h.injuredDays > 0 || h.station === "forge" || h.station === "stables" || h.station === "garden") continue;
      let slot = h.station === "stage" && S.stageBuilt
        ? MAP_COORDS.stageCenter
        : (h.isVespera ? MAP_COORDS.guildSlots[0] : MAP_COORDS.guildSlots[++floorSlotIdx % 20]);
      if (slot && Math.abs(slot.x - cx) < 30 && cy >= slot.y - 92 && cy <= slot.y + 10) {
        return { kind: "hero", id: h.id, data: h };
      }
    }
    for (let i = 0; i < Math.min(5, S.society.active.length); i++) {
      const h = S.society.active[i];
      const sl = MAP_COORDS.societySlots[i];
      if (!h.missionId && sl && Math.abs(sl.x - cx) < 28 && cy >= sl.y - 76 && cy <= sl.y + 8) {
        return { kind: "society", id: h.id, data: h };
      }
    }
    // Hidden Taproom Easter Egg: Loose Hearthstone beside the fireplace!
    if (cx >= 94 && cx <= 144 && cy >= 306 && cy <= 350) {
      return { kind: "egg_hearth", id: "egg_hearth" };
    }
    // Clickable Taproom Idle Stations during Setup (Live Stage deck outside Book Band button + Guild Booth)
    if (S.guildUnlocked && S.phase !== "service") {
      if (S.stageBuilt && cx >= 722 && cx <= 948 && cy >= 280 && cy <= 425) {
        return { kind: "station", id: "stage", data: { stationId: "stage", built: true } };
      }
      if (cx >= 764 && cx <= 890 && cy >= 166 && cy <= 268) {
        return { kind: "station", id: "floor", data: { stationId: "floor", built: true } };
      }
    }
  } else if (S.room === "courtyard") {
    const cyM = MAP_COORDS.courtyard || DEFAULT_MAP_COORDS.courtyard;
    let gI = 0, sI = 0;
    for (const h of S.guild) {
      if (h.missionId || h.injuredDays > 0) continue;
      let sl = null;
      if (h.station === "garden") sl = cyM.gardenSlots[gI++ % 3];
      else if (h.station === "forge" && S.blacksmithLv >= 1) sl = cyM.forgeSlot;
      else if (h.station === "stables" && S.stablesBuilt) sl = cyM.stableSlots[sI++ % 2];
      if (sl && Math.abs(sl.x - cx) < 30 && cy >= sl.y - 86 && cy <= sl.y + 10) return { kind: "hero", id: h.id, data: h };
    }
    // Hidden Courtyard Easter Egg: Swinging Cobalt Chicken Tavern Sign!
    if (cx >= 435 && cx <= 482 && cy >= 225 && cy <= 280) {
      return { kind: "egg_sign", id: "egg_sign" };
    }
    // Clickable Courtyard Idle Stations (Forge, Herb Garden, Stables — including their floating nameplates!)
    if (S.guildUnlocked) {
      const cyStations = getCourtyardStationHotspots();
      for (let i = 0; i < cyStations.length; i++) {
        const hs = cyStations[i];
        const inBox = cx >= hs.x && cx <= hs.x + hs.w && cy >= hs.y && cy <= hs.y + hs.h;
        const inPill = Math.abs(cx - hs.pillX) <= 68 && Math.abs(cy - hs.pillY) <= 14;
        if (inBox || inPill) {
          return { kind: "station", id: hs.stationId, data: hs };
        }
      }
      // Also catch the far-left herb patch around HERB_1 (x: 40..112, y: 242..340)
      if (cx >= 40 && cx <= 112 && cy >= 242 && cy <= 340) {
        return { kind: "station", id: "garden", data: { stationId: "garden", built: true } };
      }
    }
  } else if (S.room === "sanctum") {
    const seats = MAP_COORDS.sanctumCouncil || DEFAULT_MAP_COORDS.sanctumCouncil;
    for (let i = 0; i < seats.length; i++) {
      const h = S.society.active[i];
      if (h && !h.missionId && Math.abs(seats[i].x - cx) < 42 && cy >= seats[i].y - 135 && cy <= seats[i].y + 14) {
        return { kind: "society", id: h.id, data: h };
      }
    }
    const candles = MAP_COORDS.fallenCandles || DEFAULT_MAP_COORDS.fallenCandles;
    const fallenList = S.society.fallen || [];
    for (let i = 0; i < fallenList.length; i++) {
      const pos = candles[i % candles.length];
      if (pos && Math.hypot(pos.x - cx, (pos.y - 14) - cy) < 26) {
        return { kind: "fallen", id: fallenList[i].id, data: fallenList[i] };
      }
    }
  }
  return null;
}

/* ============================================================================
   FULL-PAGE FIELD GUIDE: 9 LIVE 60 FPS ANIMATED IN-GAME CANVAS DIORAMAS
   Uses real loaded game backgrounds, furniture layers, taps, horses, bands &
   32-bit hero/patron sprites so every tutorial shows genuine live gameplay!
   ============================================================================ */
const TUT_UI_IMGS = {};
const TUT_UI_SRCS = {
  oak:       "src/ui/btn_oak_n.png",
  oak_h:     "src/ui/btn_oak_h.png",
  emerald:   "src/ui/btn_emerald_n.png",
  emerald_h: "src/ui/btn_emerald_h.png",
  gold:      "src/ui/btn_gold_n.png",
  gold_h:    "src/ui/btn_gold_h.png",
  cyan:      "src/ui/btn_cyan_n.png",
  cyan_h:    "src/ui/btn_cyan_h.png",
  crimson:   "src/ui/btn_crimson_n.png",
  crimson_h: "src/ui/btn_crimson_h.png",
  tap_wood:  "src/ui/hud_tap_wood.png",
  tap_brass: "src/ui/hud_tap_brass.png",
  tap_alch:  "src/ui/hud_tap_alch.png",
  susp_trk:  "src/ui/hud_susp_track.png",
  susp_ruby: "src/ui/hud_susp_ruby.png",
  oak_panel: "src/ui/menu_oak.png"
};
function ensureTutorialUiImgs() {
  for (const [k, src] of Object.entries(TUT_UI_SRCS)) {
    if (!TUT_UI_IMGS[k]) {
      const im = new Image();
      im.src = src;
      TUT_UI_IMGS[k] = im;
    }
  }
}

function getDemoBarkeepKey(forceTier) {
  const g = (S && S.barkeepGender === "female") ? "Female" : "Male";
  if (forceTier) return `Barkeep_${g}_${forceTier}`;
  return (typeof getActiveBarkeepAssetKey === "function") ? getActiveBarkeepAssetKey() : `Barkeep_${g}_Lv1`;
}

function ensureTutorialDemoAssets(tutId) {
  ensureTutorialUiImgs();
  if (typeof ensureAssetLoaded !== "function") return;
  const g = (S && S.barkeepGender === "female") ? "Female" : "Male";
  const bk = getDemoBarkeepKey();
  const req = {
    controls_tour:    ["Taproom_Level_1", "Level_1-2_Bar", "Level_1-2_Chairs", "Courtyard_BS0-S0", "Props_Taps_Memorials", bk, "Patron_1_Male", "Items_UI"],
    setting_prices:   ["Taproom_Level_1", "Level_1-2_Tables", "Level_1-2_Chairs", "Level_1-2_ChairSeats", "Level_1-2_ChairBacks", "Patron_1_Female", "Patron_2_Male", "Patron_2_Female", "Items_UI"],
    pantry_brewing:   ["Taproom_Level_1", "Level_1-2_Bar", "Level_1-2_Chairs", "Props_Taps_Memorials", bk, "Items_UI"],
    pouring_streaks:  ["Taproom_Level_1", "Level_1-2_Bar", "Level_1-2_Chairs", "Props_Taps_Memorials", bk, "Patron_1_Male", "Patron_2_Female", "Items_UI"],
    vips_brawls:      ["Taproom_Level_2", "Level_1-2_Tables", "Level_1-2_Chairs", "Patron_3_Male", "Brawl_Fight_Sheet", "Items_UI"],
    guild_missions:   ["Taproom_Level_1", "Level_1-2_Tables", "Courtyard_BS0-S0", "Vespera_Botanist", "Knight_Male", "Archer_Female", "Alchemist_Male", "Items_UI"],
    campus_upgrades:  ["Taproom_Level_3", "Taproom_Level_5", "Level_3-4_Bar", "Level_5_Bar", "Level_3-4_Tables", "Level_5_Tables", "Level_3-4_Chairs", "Level_5_Chairs", "Level_3-4_ChairSeats", "Level_5_ChairSeats", "Level_3-4_ChairBacks", "Level_5_ChairBacks", `Barkeep_${g}_Lv3`, `Barkeep_${g}_Lv5`, "Barmaid_1", "Barback_Male", "Barmaid_1_Lv5", "Courtyard_Estate_Master", "Props_Taps_Memorials"],
    suspicion_patrols:["Taproom_Level_2", "Level_1-2_Bar", "Level_1-2_Chairs", "Props_Taps_Memorials", "Regime_Soldier_Male", bk, "Items_UI"],
    stage_bands:      ["Taproom_Level_3", "Level_1-3_Stage", "Band_caitlin", "Stage_Band"],
    forge_blacksmith: ["Courtyard_BS1-S0", "Courtyard_BS2-S0", "Courtyard_BS3-S0", "Smith_Male", "Fighter_Female"],
    stables_breeding: ["Courtyard_BS1-S1", "Cavalier_Female", "Knight_Male"],
    secret_society:   ["Secret_Society_Room", "Secret_Society_Room_Upgraded", "Sanctum_Table", "Sanctum_Table_Upgraded", "Sanctum_ChairBacks", "Kingdom_Map", "Vespera_Botanist", "Knight_Male", "Assassin_Female", "Professor_Male", "Bard_Female"],
    recon_finale:     ["Kingdom_Map", "Secret_Society_Room", "Items_UI"],
    legendary_quests: ["Secret_Society_Room", "Relics_And_Secrets", "Knight_Male", "Alchemist_Female", "Assassin_Male", "Items_UI"]
  };
  (req[tutId] || []).forEach(k => ensureAssetLoaded(k));
}

function drawDemoCrop(ctx, key, sx960, sy450, sw960, sh450, dx = 0, dy = 0, dw = 480, dh = 270) {
  const img = LOADED_ASSETS[key];
  if (!img) return false;
  const iw = img.width || img.naturalWidth;
  const ih = img.height || img.naturalHeight;
  if (!iw || !ih) return false;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (sx960 / 960) * iw, (sy450 / 450) * ih, (sw960 / 960) * iw, (sh450 / 450) * ih, dx, dy, dw, dh);
  return true;
}

// Draw a genuine textured in-game UI button (btn_emerald / btn_gold / btn_oak / btn_cyan / btn_crimson)
function drawDemoUiButton(ctx, skin, x, y, w, h, label, active = false, fontSize = 11) {
  ctx.save();
  const imgKey = active ? `${skin}_h` : skin;
  const im = TUT_UI_IMGS[imgKey] || TUT_UI_IMGS[skin];
  if (im && im.complete && im.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (active) {
      ctx.shadowColor = skin === "emerald" ? "rgba(104, 240, 152, 0.72)" : "rgba(255, 224, 118, 0.78)";
      ctx.shadowBlur = 10;
    }
    ctx.drawImage(im, x, y, w, h);
    ctx.shadowBlur = 0;
  } else {
    const fills = { emerald: "#1f6b3c", gold: "#9e6b1a", oak: "#432817", cyan: "#1b4b68", crimson: "#6e1b2f" };
    ctx.fillStyle = fills[skin] || "#432817";
    ctx.strokeStyle = active ? "#ffe896" : "#b88a44";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 5);
    else ctx.rect(x, y, w, h);
    ctx.fill(); ctx.stroke();
  }
  ctx.font = `800 ${fontSize}px 'Bitter', Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(12, 6, 3, 0.85)";
  ctx.fillText(label, x + w / 2 + 0.8, y + h / 2 + 1.2);
  ctx.fillStyle = active ? "#ffffff" : "#fff4dc";
  ctx.fillText(label, x + w / 2, y + h / 2 + 0.3);
  ctx.restore();
}

// Draw the exact circular parchment order medallion + integrated circular patience rim + Red Shield Crest
function drawDemoOrderMedallion(ctx, mx, my, iconIdx, ratio = 0.85, isRegime = false, t = 0) {
  ctx.save();
  const medR = 16;
  const pCol = ratio > 0.5 ? "#57d97a" : (ratio > 0.25 ? "#f5c542" : "#ff4d4d");

  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  const bgG = ctx.createRadialGradient(mx - 3, my - 3, 2, mx, my, medR);
  if (isRegime) {
    bgG.addColorStop(0, "#4a171c");
    bgG.addColorStop(1, "#250a0d");
  } else {
    bgG.addColorStop(0, "#fdf5df");
    bgG.addColorStop(1, "#dfc696");
  }
  ctx.fillStyle = bgG;
  ctx.beginPath(); ctx.arc(mx, my, medR, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

  ctx.strokeStyle = "rgba(18, 9, 4, 0.88)";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(mx, my, medR, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = pCol;
  ctx.lineWidth = 2.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(mx, my, medR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, ratio));
  ctx.stroke();

  drawItemIconCanvas(ctx, iconIdx, mx, my + 0.5, 20);

  if (isRegime) {
    const pulse = 0.72 + 0.28 * Math.sin(t * 8);
    ctx.fillStyle = `rgba(225, 32, 48, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(mx, my - medR - 12);
    ctx.lineTo(mx + 7.5, my - medR - 7.5);
    ctx.lineTo(mx + 5.5, my - medR - 1);
    ctx.lineTo(mx, my - medR + 2.5);
    ctx.lineTo(mx - 5.5, my - medR - 1);
    ctx.lineTo(mx - 7.5, my - medR - 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#ffe08a";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();
}

// Draw the exact carved oak/brass Pour Gauge with live zone colors & needle
function drawDemoPourGauge(ctx, x, y, w, h, pct, skin = "tap_wood") {
  ctx.save();
  const innerX = x + 6, innerY = y + 5, innerW = w - 12, innerH = h - 10;
  ctx.fillStyle = "#160c07";
  ctx.fillRect(innerX, innerY, innerW, innerH);
  ctx.fillStyle = "#5b3922"; ctx.fillRect(innerX, innerY, innerW * 0.50, innerH);
  ctx.fillStyle = "#2d8a4b"; ctx.fillRect(innerX + innerW * 0.50, innerY, innerW * 0.25, innerH);
  ctx.fillStyle = "#e0a928"; ctx.fillRect(innerX + innerW * 0.75, innerY, innerW * 0.17, innerH);
  ctx.fillStyle = "#a32626"; ctx.fillRect(innerX + innerW * 0.92, innerY, innerW * 0.08, innerH);

  if (innerW >= 135) {
    ctx.font = "800 8.5px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff4d6";
    ctx.fillText("OK", innerX + innerW * 0.25, innerY + innerH / 2 + 0.5);
    ctx.fillText("GOOD", innerX + innerW * 0.625, innerY + innerH / 2 + 0.5);
    ctx.fillStyle = "#1b0e04";
    ctx.fillText("GOLD", innerX + innerW * 0.835, innerY + innerH / 2 + 0.5);
  }

  // Carved bezel frame from hud_tap_wood / hud_tap_brass
  const frameIm = TUT_UI_IMGS[skin];
  if (frameIm && frameIm.complete && frameIm.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.globalAlpha = 0.82;
    ctx.drawImage(frameIm, x, y, w, h);
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = "#d4a24c";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

  // Glowing fill needle
  const nx = innerX + (Math.max(0, Math.min(100, pct)) / 100) * innerW;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#1b0c04";
  ctx.lineWidth = 1.2;
  ctx.fillRect(nx - 2.2, y - 2, 4.4, h + 4);
  ctx.strokeRect(nx - 2.2, y - 2, 4.4, h + 4);
  ctx.restore();
}

// Draw the exact Ruby Eye Suspicion Meter (hud_susp_track + glowing hud_susp_ruby gems)
function drawDemoSuspicionBar(ctx, x, y, w, h, filledCount) {
  ctx.save();
  const trk = TUT_UI_IMGS.susp_trk;
  const gem = TUT_UI_IMGS.susp_ruby;
  if (trk && trk.complete && trk.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(trk, x, y, w, h);
  } else {
    ctx.fillStyle = "#220c10";
    ctx.strokeStyle = "#9c323e";
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
  }
  const slotLeft = x + w * 0.195;
  const slotW = (w * 0.775) / 10;
  const slotY = y + h * 0.24;
  const slotH = h * 0.52;
  for (let i = 0; i < 10; i++) {
    const sx = slotLeft + i * slotW + 1;
    if (i < filledCount) {
      if (gem && gem.complete && gem.naturalWidth > 0) {
        ctx.drawImage(gem, sx, slotY, slotW - 2, slotH);
      } else {
        ctx.fillStyle = "#e02838";
        ctx.fillRect(sx, slotY, slotW - 2, slotH);
      }
    }
  }
  ctx.restore();
}

function drawDemoPill(ctx, cx, cy, text, bg = "rgba(18,10,6,0.92)", border = "#d4a24c", fg = "#fff2d0", fontSize = 10.5) {
  ctx.save();
  ctx.font = `700 ${fontSize}px 'Bitter', 'Segoe UI', system-ui, sans-serif`;
  const tw = ctx.measureText(text).width;
  const pw = tw + 16;
  const ph = fontSize + 9;
  const rx = Math.round(cx - pw / 2);
  const ry = Math.round(cy - ph / 2);
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(rx, ry, pw, ph, 5);
  else ctx.rect(rx, ry, pw, ph);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

function drawDemoPointer(ctx, x, y, pressed, label) {
  ctx.save();
  if (pressed) {
    ctx.strokeStyle = "rgba(255, 224, 110, 0.9)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 224, 110, 0.30)";
    ctx.fill();
  }
  ctx.translate(x, y);
  ctx.fillStyle = pressed ? "#ffe58f" : "#ffffff";
  ctx.strokeStyle = "#1b0e06";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 16);
  ctx.lineTo(4.2, 12.2);
  ctx.lineTo(7.6, 19);
  ctx.lineTo(10.5, 17.5);
  ctx.lineTo(7.2, 11);
  ctx.lineTo(12.5, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  if (label) {
    drawDemoPill(ctx, Math.min(404, Math.max(76, x + 44)), Math.min(252, y + 24), label, pressed ? "rgba(95,62,12,0.95)" : "rgba(22,12,7,0.94)", pressed ? "#ffe58f" : "#c79a4b", "#fff4d6", 9.5);
  }
}

function renderTutorialDemoCanvas(ctx, tutId, t) {
  const cvs = ctx.canvas;
  const W = 480, H = 270;
  ctx.save();
  ctx.setTransform(cvs.width / W, 0, 0, cvs.height / H, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#140b07";
  ctx.fillRect(0, 0, W, H);
  ensureTutorialDemoAssets(tutId);

  const safeT = Math.max(0, t || 0);
  const cyc = safeT % 6.0;
  const bkKey = getDemoBarkeepKey();
  const propsImg = LOADED_ASSETS.Props_Taps_Memorials;

  if (tutId === "controls_tour") {
    // 1. Live Taproom <-> Courtyard Toggle showing actual current HUD buttons!
    const showYard = cyc >= 3.0;
    if (!showYard) {
      drawDemoCrop(ctx, "Taproom_Level_1", 0, 0, 960, 450);
      drawCharacterSprite(ctx, bkKey, 272, 134, 6, "idle", 1, 0.56, false);
      drawDemoCrop(ctx, "Level_1-2_Bar", 0, 0, 960, 450);
      drawDemoCrop(ctx, "Level_1-2_Chairs", 0, 0, 960, 450);
    } else {
      drawDemoCrop(ctx, "Courtyard_BS0-S0", 0, 0, 960, 450);
      drawDemoPill(ctx, 132, 54, "Spring · Dawn ✦ Forge: Unbuilt ✦ Stables: Unbuilt", "rgba(22,13,7,0.92)", "#c89b3c", "#ffe6a8", 8.2);
    }

    // Top-left Chalkboard + HUD bar + Top-right Open Bar & Menu
    drawDemoUiButton(ctx, "oak", 8, 8, 88, 24, "🍺 Chalkboard", cyc < 1.5, 9.0);
    drawDemoPill(ctx, 200, 20, "Wk 1/12 · Sun | 12:00 PM | 💰 100g", "rgba(20,12,7,0.92)", "#9e7736", "#f7e7c5", 8.0);
    drawDemoUiButton(ctx, "emerald", 316, 8, 84, 24, "🚪 Open Bar", cyc >= 4.5, 9.0);
    drawDemoUiButton(ctx, "oak", 404, 8, 68, 24, "☰ Menu", cyc >= 1.5 && cyc < 3.0, 9.2);

    // Bottom-left Room stack (no Open Bar down here — safe from accidental clicks!)
    drawDemoUiButton(ctx, "oak", 8, 196, 84, 24, "🍺 Tavern", !showYard, 9);
    drawDemoUiButton(ctx, "oak", 8, 224, 84, 24, "🌲 Yard", showYard, 9);

    // Bottom-right Pour Dock
    ctx.fillStyle = "rgba(18, 10, 6, 0.90)";
    ctx.strokeStyle = "#b88a44"; ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(272, 224, 200, 38, 6);
    else ctx.rect(272, 224, 200, 38);
    ctx.fill(); ctx.stroke();
    drawDemoPourGauge(ctx, 278, 234, 106, 20, 58, "tap_wood");
    drawDemoUiButton(ctx, "gold", 390, 232, 76, 24, "POUR", false, 9.2);

    if (cyc < 1.5) drawDemoPointer(ctx, 52, 20, true, "PRICES & BREWING");
    else if (cyc < 3.0) drawDemoPointer(ctx, 438, 20, true, "GUILD · UPGRADES · MAP");
    else if (cyc < 4.5) drawDemoPointer(ctx, 50, 236, true, "VIEW COURTYARD");
    else drawDemoPointer(ctx, 358, 20, true, "OPEN BAR (30s SHIFT)");
    ctx.restore();
    return;
  }

  if (tutId === "setting_prices") {
    // 2. Unpriced ??g -> Dial Price -> Live Guest Reaction Discovery + Mid-Shift Chalkboard Fix
    drawDemoCrop(ctx, "Taproom_Level_1", 120, 220, 440, 248);
    drawDemoCrop(ctx, "Level_1-2_Chairs", 120, 220, 440, 248);
    drawDemoCrop(ctx, "Level_1-2_Tables", 120, 220, 440, 248);
    drawDemoCrop(ctx, "Level_1-2_ChairSeats", 120, 220, 440, 248);
    drawDemoCrop(ctx, "Level_1-2_ChairBacks", 120, 220, 440, 248);

    const patrons = [
      { k: "Patron_1_Female", x: 88,  y: 196, clk: 4, lbl: "🤩 4g: CHEAP",        sub: "Nudge price up",    col: "#66d9ff", bg: "rgba(14,42,60,0.95)" },
      { k: "Patron_2_Male",   x: 240, y: 192, clk: 6, lbl: "😊 6g: FAIR SWEET!",  sub: "+15% Bonus Tips!",  col: "#72e698", bg: "rgba(18,58,32,0.96)" },
      { k: "Patron_2_Female", x: 392, y: 196, clk: 8, lbl: "😡 12g: OUTRAGEOUS!", sub: "Drop price fast!",  col: "#ff7878", bg: "rgba(74,16,18,0.96)" }
    ];
    const activeIdx = Math.floor(cyc / 2.0) % 3;
    patrons.forEach((p, idx) => {
      const lit = idx === activeIdx;
      drawCharacterSprite(ctx, p.k, p.x, p.y, p.clk, "drinking", idx + 1, lit ? 1.14 : 1.0, lit);
      drawDemoPill(ctx, p.x, 86 + (lit ? -5 : 0), p.lbl, p.bg, lit ? p.col : "#6c4b2b", lit ? "#ffffff" : "#d8c4a0", lit ? 10.6 : 9.4);
      if (lit) drawDemoPill(ctx, p.x, 111, p.sub, "rgba(18,10,6,0.94)", p.col, p.col, 9.4);
    });

    // Top unpriced ??g -> set price bar
    ctx.fillStyle = "rgba(20, 12, 7, 0.94)";
    ctx.fillRect(0, 0, W, 46);
    ctx.strokeStyle = "#c89b3c"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(W, 46); ctx.stroke();
    drawItemIconCanvas(ctx, 0, 22, 23, 22);
    ctx.fillStyle = "#ffe6a3"; ctx.font = "800 10.5px 'Bitter', Georgia, serif"; ctx.textAlign = "left";
    ctx.fillText("New Recipe Price:", 38, 26);
    const priceLabel = cyc < 1.6 ? "??g (Unpriced)" : (cyc < 3.8 ? "6g ✓ Set!" : "12g → [-5] 7g");
    const boxCol = cyc < 1.6 ? "#ff9494" : (cyc < 3.8 ? "#72e698" : "#ffe58f");
    drawDemoPill(ctx, 214, 23, priceLabel, "rgba(38,22,12,0.98)", boxCol, boxCol, 10.2);
    drawDemoUiButton(ctx, "oak", 294, 11, 34, 24, "-5", cyc >= 4.2, 9.5);
    drawDemoUiButton(ctx, "oak", 332, 11, 34, 24, "-1", false, 9.5);
    drawDemoUiButton(ctx, "oak", 370, 11, 34, 24, "+1", cyc >= 1.2 && cyc < 2.2, 9.5);
    drawDemoUiButton(ctx, "oak", 408, 11, 34, 24, "+5", false, 9.5);

    ctx.fillStyle = "rgba(16, 9, 5, 0.92)";
    ctx.fillRect(0, 226, W, 44);
    ctx.strokeStyle = "#b88a44"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, 226); ctx.lineTo(W, 226); ctx.stroke();
    drawDemoUiButton(ctx, "oak", 12, 234, 116, 28, "🍺 Chalkboard", activeIdx === 2, 10);
    ctx.fillStyle = "#ffe8a3"; ctx.font = "700 10px 'Bitter', Georgia, serif"; ctx.textAlign = "left";
    ctx.fillText("Pause & adjust prices live mid-shift whenever a price runs too hot!", 138, 251);
    ctx.restore();
    return;
  }

  if (tutId === "pantry_brewing") {
    // 3. Redesigned Chalkboard & Pantry Card: Buy +1/+5, Brew +8 (+8 per Hops), Auto-Brew + Swill Alert
    drawDemoCrop(ctx, "Taproom_Level_1", 340, 120, 440, 248);
    drawCharacterSprite(ctx, bkKey, 118, 154, 6, "idle", 1, 0.96, false);
    drawDemoCrop(ctx, "Level_1-2_Bar", 340, 120, 440, 248);
    drawDemoCrop(ctx, "Level_1-2_Chairs", 340, 120, 440, 248);

    // Pantry & Brewing Card on right
    ctx.save();
    ctx.fillStyle = "rgba(24, 14, 9, 0.96)";
    ctx.strokeStyle = "#c89b3c"; ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(202, 12, 268, 246, 7);
    else ctx.rect(202, 12, 268, 246);
    ctx.fill(); ctx.stroke();

    const step = cyc < 1.8 ? 0 : (cyc < 3.8 ? 1 : 2);
    const hopsCnt = step === 0 ? 1 : (step === 1 ? 6 : 5);
    const readyCnt = step < 2 ? 0 : 8;

    drawItemIconCanvas(ctx, 0, 224, 38, 22);
    ctx.fillStyle = "#fff2d0"; ctx.font = "800 12px 'Bitter', Georgia, serif"; ctx.textAlign = "left";
    ctx.fillText("Cobalt Ale", 242, 36);
    drawDemoPill(ctx, 412, 34, "+8 per Hops", "rgba(26,56,36,0.95)", "#57d982", "#b8ffd0", 8.8);

    // Ingredient row (Regime Embargo — Forage instead of Buying!)
    ctx.fillStyle = "rgba(38, 22, 12, 0.92)";
    ctx.fillRect(214, 56, 244, 34);
    ctx.strokeStyle = "#7a5429"; ctx.lineWidth = 1;
    ctx.strokeRect(214, 56, 244, 34);
    ctx.fillStyle = "#f5e3be"; ctx.font = "700 10.5px 'Segoe UI', sans-serif";
    ctx.fillText(`🌿 Hops: ${hopsCnt}`, 222, 77);
    drawDemoUiButton(ctx, "cyan", 342, 61, 110, 24, "🗡️ Forage (+3)", step === 0, 9.2);

    // Ready stock + Brew +8 row
    ctx.fillStyle = "rgba(38, 22, 12, 0.92)";
    ctx.fillRect(214, 98, 244, 36);
    ctx.strokeStyle = readyCnt > 0 ? "#57d982" : "#d9534f"; ctx.lineWidth = 1.2;
    ctx.strokeRect(214, 98, 244, 36);
    ctx.fillStyle = readyCnt > 0 ? "#8ae6a5" : "#ff9494"; ctx.font = "800 11px 'Segoe UI', sans-serif";
    ctx.fillText(`🍺 Ready: ${readyCnt} mugs`, 222, 120);
    drawDemoUiButton(ctx, "gold", 358, 104, 94, 24, "Brew +8", step === 1, 9.6);

    // Auto-brew toggle
    ctx.fillStyle = "#ffe58f"; ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.fillText("☑ Auto-Brew on Empty · 🚫 No Buying (Embargo)", 218, 155);

    // Swill alert preview at bottom
    const pulse = 0.65 + 0.35 * Math.sin(safeT * 8);
    ctx.fillStyle = `rgba(130, 18, 24, ${pulse.toFixed(2)})`;
    ctx.strokeStyle = "#ff6b6b"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(214, 174, 244, 68, 6);
    else ctx.rect(214, 174, 244, 68);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff2f2"; ctx.font = "800 10.5px 'Bitter', Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("⚠️ OUT OF STOCK → SERVING SWILL!", 336, 196);
    ctx.fillStyle = "#ffd1d1"; ctx.font = "600 9.5px 'Segoe UI', sans-serif";
    ctx.fillText("Swill pays only 1g with 0 tips & 0 Intel.", 336, 214);
    ctx.fillText("Send Foragers & Raiders to beat the Embargo!", 336, 230);
    ctx.restore();

    if (step === 0) {
      drawDemoPointer(ctx, 397, 73, true);
      drawDemoPill(ctx, 102, 232, "1. FORAGE & RAID (EMBARGO)", "rgba(20,52,66,0.96)", "#6bd4ff", "#e8f9ff", 8.8);
    } else if (step === 1) {
      drawDemoPointer(ctx, 405, 116, true);
      drawDemoPill(ctx, 102, 232, "2. BREW +8 READY MUGS!", "rgba(74,48,12,0.96)", "#ffe58f", "#fff6d6", 9.0);
    } else {
      drawDemoPointer(ctx, 224, 151, false);
      drawDemoPill(ctx, 102, 232, "3. AUTO-BREW KEEPS KEGS FULL!", "rgba(24,48,68,0.96)", "#6bd4ff", "#e2f7ff", 8.8);
    }
    ctx.restore();
    return;
  }

  if (tutId === "pouring_streaks") {
    // 4. Hold-to-Pour, Target Clicking a Specific Patron & Fever Streaks!
    drawDemoCrop(ctx, "Taproom_Level_1", 345, 135, 380, 214);
    const pouring = cyc >= 1.1 && cyc < 3.4;
    const served = cyc >= 3.4;
    const pct = pouring ? Math.min(84, ((cyc - 1.1) / 2.3) * 84) : (served ? 84 : 0);

    drawCharacterSprite(ctx, bkKey, 250, 146, 6, pouring ? "action" : "idle", 1, 1.04, false);
    drawDemoCrop(ctx, "Level_1-2_Bar", 345, 135, 380, 214);
    if (propsImg) {
      const r = UI_SLICE_DEFAULTS.props.tapWood;
      const th = 34, tw = th * (r.w * 2400) / (r.h * 1792);
      drawNormSlice(ctx, propsImg, r, 292 - tw / 2, 132 - th, tw, th);
    }
    drawDemoCrop(ctx, "Level_1-2_Chairs", 345, 135, 380, 214);

    // Two seated patrons cleanly aligned on barstools S1 & S3 — click left patron to target first!
    drawCharacterSprite(ctx, "Patron_2_Female", 346, 174, 12, "waiting", 3, 1.08, false);
    drawDemoOrderMedallion(ctx, 346, 82, 0, 0.80, false, t);
    drawCharacterSprite(ctx, "Patron_1_Male", 174, 170, 12, served ? "drinking" : "waiting", 2, 1.12, true);
    if (!served) {
      drawDemoOrderMedallion(ctx, 174, 78, 0, Math.max(0.28, 0.90 - (cyc / 6.0) * 0.35), false, t);
      ctx.strokeStyle = "#ffe58f"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(174, 172, 24, 8, 0, 0, Math.PI * 2); ctx.stroke();
    }

    // Bottom Dock: Pour Gauge + Pour Button + Fever Banner
    ctx.fillStyle = "rgba(16, 9, 5, 0.92)";
    ctx.fillRect(0, 206, W, 64);
    ctx.strokeStyle = "#b88a44"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, 206); ctx.lineTo(W, 206); ctx.stroke();
    const isMobTut = (typeof isMobileEdition === "function") && isMobileEdition();
    drawDemoPourGauge(ctx, 16, 224, 272, 30, pct, "tap_wood");
    drawDemoUiButton(ctx, "gold", 298, 221, 166, 36, isMobTut ? "HOLD TO POUR" : "HOLD TO POUR [SPACE]", pouring, 9.8);

    if (cyc < 1.1) {
      drawDemoPointer(ctx, 164, 136, true, isMobTut ? "TAP GUEST TO TARGET FIRST!" : "CLICK GUEST TO TARGET FIRST!");
    } else if (pouring) {
      drawDemoPill(ctx, 240, 194, "RELEASE IN GREEN (GOOD) OR GOLD (PERFECT + INTEL)!", "rgba(24,14,8,0.95)", "#f3c852", "#ffe8a3", 9.8);
      drawDemoPointer(ctx, 381, 239, true);
    } else {
      const rise = Math.min(1, (cyc - 3.4) / 1.3);
      drawDemoPill(ctx, 164, 78 - rise * 22, "✨ PERFECT! +10g (+5g tip)", "rgba(54,34,10,0.96)", "#ffe58f", "#ffe58f", 10);
      drawDemoPill(ctx, 240, 194, "🔥 FEVER ×5 (+12% TIPS!) — CHAIN 3+ GOOD/PERFECT!", "rgba(96,24,12,0.96)", "#ff9c42", "#ffe68f", 10);
    }
    ctx.restore();
    return;
  }

  if (tutId === "vips_brawls") {
    // 5. Split Scene: Left = Glowing ★ VIP Regular + Top Gift Banner | Right = Real-Patron Brawl + Click to Stop!
    drawDemoCrop(ctx, "Taproom_Level_2", 140, 180, 320, 225, 0, 0, 238, 270);
    drawDemoCrop(ctx, "Taproom_Level_2", 340, 210, 320, 225, 242, 0, 238, 270);
    ctx.fillStyle = "#c89b3c"; ctx.fillRect(238, 0, 4, 270);

    // Left: Glowing VIP Patron + Top Gift Banner
    const glow = ctx.createRadialGradient(118, 178, 6, 118, 178, 48);
    glow.addColorStop(0, "rgba(255,220,96,0.55)");
    glow.addColorStop(1, "rgba(255,200,60,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(118, 178, 48, 0, Math.PI * 2); ctx.fill();
    drawCharacterSprite(ctx, "Patron_3_Male", 118, 198, 6, "drinking", 1, 1.18, true);
    drawDemoPill(ctx, 118, 92, "★ VIP · Aldric", "rgba(54,34,8,0.96)", "#ffe58f", "#ffe58f", 10.5);
    drawDemoPill(ctx, 119, 28, "🎁 VIP GIFT: +25g & +2 Herbs!", "rgba(62,38,10,0.98)", "#ffd866", "#fff6cc", 9.6);
    drawDemoPill(ctx, 119, 246, "Serve Fair/Cheap → Loyalty Gifts!", "rgba(18,10,6,0.94)", "#f3c852", "#ffe8a3", 9.4);

    // Right: Real-Patron Brawl Sprite Sheet animation + Click Ring
    const bImg = LOADED_ASSETS.Brawl_Fight_Sheet;
    const bx = 360, by = 166;
    if (bImg) {
      const bw = (bImg.width || bImg.naturalWidth) / 4;
      const bh = (bImg.height || bImg.naturalHeight) / 4;
      const bf = Math.floor(safeT * 8) % 8;
      const col = bf % 4, row = Math.floor(bf / 4);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bImg, col * bw + 1, row * bh + 1, bw - 2, bh - 2, bx - 54, by - 56, 108, 108);
    }
    const pulseR = 44 + Math.sin(safeT * 10) * 5;
    ctx.strokeStyle = "#ff5e5e"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(bx, by - 4, pulseR, 0, Math.PI * 2); ctx.stroke();
    drawDemoPill(ctx, 360, 28, "🥊 BARROOM BRAWL!", "rgba(104,18,22,0.96)", "#ff6b6b", "#ffe3e3", 10.2);
    const isMobBrawl = (typeof isMobileEdition === "function") && isMobileEdition();
    drawDemoPointer(ctx, bx + 14, by + 10, cyc % 1.4 < 0.7, isMobBrawl ? "TAP TO BREAK UP!" : "CLICK TO BREAK UP!");
    drawDemoPill(ctx, 360, 246, "Stop fast: +Gold & -1 Suspicion!", "rgba(18,10,6,0.94)", "#ff8a8a", "#ffd6d6", 9.2);
    ctx.restore();
    return;
  }

  if (tutId === "guild_missions") {
    // 6. Vespera / Guild Booth + Courtyard + Missions Trait Match & Prep
    const vespDead = !!(typeof S !== "undefined" && S && S.vesperaDead);
    drawDemoCrop(ctx, "Taproom_Level_1", 690, 145, 250, 225, 0, 0, 186, 270);
    drawCharacterSprite(ctx, vespDead ? "Archer_Female" : "Vespera_Botanist", 78, 122, 6, "seated", 1, 1.02, false);
    drawDemoCrop(ctx, "Level_1-2_Tables", 690, 145, 250, 225, 0, 0, 186, 270);

    drawDemoCrop(ctx, "Courtyard_BS0-S0", 140, 110, 560, 315, 189, 0, 291, 270);
    ctx.fillStyle = "#c89b3c"; ctx.fillRect(186, 0, 3, 270);

    const isMobTut = (typeof isMobileEdition === "function") && isMobileEdition();
    drawDemoUiButton(ctx, "cyan", 12, 12, 162, 28, isMobTut ? "☰ Menu → Guild" : "☰ Menu → Guild [G]", cyc < 3.0, 9.8);
    drawDemoUiButton(ctx, "cyan", 202, 12, 264, 28, "Missions · Trait Match +15%", cyc >= 3.0, 9.8);

    const marchDir = cyc < 3.0 ? 3 : 9;
    const hx = cyc < 3.0 ? (245 + (cyc / 3.0) * 165) : (410 - ((cyc - 3.0) / 3.0) * 165);
    drawCharacterSprite(ctx, "Archer_Female", 264, 176, 4, "idle", 3, 0.98, false);
    drawCharacterSprite(ctx, "Alchemist_Male", 402, 172, 8, "action", 4, 0.98, false);
    drawCharacterSprite(ctx, "Knight_Male", hx, 218, marchDir, "walking", 2, 1.04, false);

    drawDemoPill(ctx, 93, 242, vespDead ? "Guild Booth · Recruits" : "Vespera · Guild Master", "rgba(42,18,58,0.95)", "#c995f5", "#eed6ff", 9.8);
    drawDemoPill(ctx, 334, 242, cyc < 3.0 ? "⚔️ Forge & Stables Passives · Veteran Epithets!" : "✓ +4 Herbs · +Gold · +XP & Camaraderie!", "rgba(20,12,7,0.96)", "#72e698", "#ffe89e", 9.2);
    ctx.restore();
    return;
  }

  if (tutId === "campus_upgrades") {
    // 7. Live 3-Slide Showcase: (0) Taproom Pieces + Brass Tap & Full Bar Staff (Renown II),
    //    (1) Modular Exterior Courtyard Estate (8 Pieces), (2) Renown V Grand Hall + Royal Outfits + Alchemist Tap!
    const slide = Math.floor(cyc / 2.0) % 3;
    if (slide === 0) {
      drawDemoCrop(ctx, "Taproom_Level_3", 120, 150, 560, 315);
      drawCharacterSprite(ctx, getDemoBarkeepKey("Lv3"), 344, 102, 6, "idle", 1, 0.72, false);
      drawDemoCrop(ctx, "Level_3-4_Bar", 120, 150, 560, 315);
      drawDemoCrop(ctx, "Level_3-4_Chairs", 120, 150, 560, 315);
      drawDemoCrop(ctx, "Level_3-4_Tables", 120, 150, 560, 315);
      drawDemoCrop(ctx, "Level_3-4_ChairSeats", 120, 150, 560, 315);
      drawDemoCrop(ctx, "Level_3-4_ChairBacks", 120, 150, 560, 315);
      drawCharacterSprite(ctx, "Barmaid_1", 198, 212, 3, "walking", 2, 0.76, true);
      drawCharacterSprite(ctx, "Barback_Male", 312, 194, 9, "walking", 3, 0.76, false);
      drawDemoPill(ctx, 320, 26, "Renown II–III: Brass (2×) & Alchemist (100% Green) Taps!", "rgba(24,13,7,0.96)", "#72e698", "#d8ffe6", 8.8);
    } else if (slide === 1) {
      drawDemoCrop(ctx, "Courtyard_Estate_Master", 40, 40, 880, 410);
      drawDemoPill(ctx, 320, 26, "🏡 Exterior Tab: 8 Courtyard Estate Upgrades!", "rgba(22,42,24,0.96)", "#8ae6a5", "#e8ffef", 9.4);
      drawDemoPill(ctx, 134, 246, "Cobble Road · Street Lamps · Slate Roof · +Tip %!", "rgba(18,10,6,0.95)", "#f3c852", "#ffe8a3", 8.8);
    } else {
      drawDemoCrop(ctx, "Taproom_Level_5", 120, 150, 560, 315);
      drawCharacterSprite(ctx, getDemoBarkeepKey("Lv5"), 344, 102, 6, "idle", 1, 0.72, false);
      drawDemoCrop(ctx, "Level_5_Bar", 120, 150, 560, 315);
      drawDemoCrop(ctx, "Level_5_Chairs", 120, 150, 560, 315);
      drawDemoCrop(ctx, "Level_5_Tables", 120, 150, 560, 315);
      drawDemoCrop(ctx, "Level_5_ChairSeats", 120, 150, 560, 315);
      drawDemoCrop(ctx, "Level_5_ChairBacks", 120, 150, 560, 315);
      drawCharacterSprite(ctx, "Barmaid_1_Lv5", 210, 212, 4, "idle", 2, 0.76, true);
      drawDemoPill(ctx, 320, 26, "Late Game (Renown IV+): Grand Hall & Full Bar Staff!", "rgba(42,16,48,0.96)", "#e6a8ff", "#fff0ff", 9.0);
    }

    drawDemoUiButton(ctx, "gold", 12, 12, 152, 28, "☰ Menu → Upgrades", true, 9.6);

    if (propsImg) {
      const taps = [
        { rect: UI_SLICE_DEFAULTS.props.tapWood,  name: "Oak (I)",    active: slide === 1 },
        { rect: UI_SLICE_DEFAULTS.props.tapBrass, name: "Brass (II)", active: slide === 0 },
        { rect: UI_SLICE_DEFAULTS.props.tapAlch,  name: "Alch (III)", active: slide === 2 }
      ];
      taps.forEach((tp, i) => {
        const bx = 256 + i * 72, by = 186;
        ctx.save();
        ctx.fillStyle = tp.active ? "rgba(62, 38, 14, 0.96)" : "rgba(18, 10, 6, 0.88)";
        ctx.strokeStyle = tp.active ? "#ffe58f" : "#78532a";
        ctx.lineWidth = tp.active ? 2 : 1.2;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, by, 66, 74, 6);
        else ctx.rect(bx, by, 66, 74);
        ctx.fill(); ctx.stroke();
        drawNormSlice(ctx, propsImg, tp.rect, bx + 13, by + 6, 40, 44);
        ctx.fillStyle = tp.active ? "#ffe58f" : "#c8b28d";
        ctx.font = "800 8.5px 'Bitter', Georgia, serif"; ctx.textAlign = "center";
        ctx.fillText(tp.name, bx + 33, by + 64);
        ctx.restore();
      });
    }
    ctx.restore();
    return;
  }

  if (tutId === "suspicion_patrols") {
    // 8. Suspicion (Renown II+) & Red Banner Soldiers (Renown III+) + Ruby Eye Gauge!
    drawDemoCrop(ctx, "Taproom_Level_2", 340, 145, 420, 236);
    drawCharacterSprite(ctx, bkKey, 238, 134, 6, "idle", 1, 0.96, false);
    drawDemoCrop(ctx, "Level_1-2_Bar", 340, 145, 420, 236);
    if (propsImg) {
      const r = UI_SLICE_DEFAULTS.props.tapBrass;
      const th = 32, tw = th * (r.w * 2400) / (r.h * 1792);
      drawNormSlice(ctx, propsImg, r, 272 - tw / 2, 124 - th, tw, th);
    }
    drawDemoCrop(ctx, "Level_1-2_Chairs", 340, 145, 420, 236);

    const sx = 124, sy = 172;
    drawCharacterSprite(ctx, "Regime_Soldier_Male", sx, sy, 12, "waiting", 2, 1.12, true);
    const ratio = Math.max(0.15, 1 - ((cyc % 3.2) / 3.2) * 0.82);
    drawDemoOrderMedallion(ctx, sx, 78, 0, ratio, true, t);
    drawDemoPill(ctx, 148, 28, "🛡️ SOLDIERS AT RENOWN III — SERVE FIRST!", "rgba(92,16,20,0.95)", "#ff6b6b", "#ffe3e3", 9.0);

    ctx.save();
    ctx.fillStyle = "rgba(24, 9, 12, 0.96)";
    ctx.strokeStyle = "#d9434e"; ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(256, 108, 214, 148, 7);
    else ctx.rect(256, 108, 214, 148);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#ffadb3"; ctx.font = "800 10px 'Cinzel', Georgia, serif"; ctx.textAlign = "left";
    ctx.fillText("RUBY EYE (RENOWN II+)", 266, 128);
    const filled = 2 + Math.floor((cyc / 6.0) * 7);
    drawDemoSuspicionBar(ctx, 266, 136, 194, 30, filled);
    ctx.fillStyle = "#ffe58f"; ctx.font = "800 10px sans-serif"; ctx.textAlign = "right";
    ctx.fillText(`${filled}/10`, 460, 128);

    ctx.textAlign = "left";
    ctx.fillStyle = "#f5e6c8"; ctx.font = "600 10px 'Segoe UI', sans-serif";
    ctx.fillText("• Outrageous price = +1 Ruby", 268, 186);
    ctx.fillText("• Soldier walkout (III+) = +1 Ruby", 268, 203);
    ctx.fillStyle = "#8ae6a5";
    ctx.fillText("• Counter-Intel / Hearth / Brawls = -Ruby", 268, 220);
    ctx.fillStyle = "#ff7878"; ctx.font = "800 10.2px 'Segoe UI', sans-serif";
    ctx.fillText("• 10/10 = GARRISON RAID!", 268, 240);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (tutId === "stage_bands") {
    // 9. On-Stage Dedicated "Book Band" Button -> Live Band Performing Thu-Sat (using real Level_1-3_Stage!)
    drawDemoCrop(ctx, "Taproom_Level_3", 580, 170, 380, 214);
    drawDemoCrop(ctx, "Level_1-3_Stage", 580, 170, 380, 214);
    const performing = cyc >= 2.8;
    if (!performing) {
      const isMobTut = (typeof isMobileEdition === "function") && isMobileEdition();
      drawDemoUiButton(ctx, "gold", 238, 172, 152, 34, "🎸 Book Band", true, 11);
      drawDemoPointer(ctx, 314, 189, cyc > 1.3 && cyc < 2.4, isMobTut ? "TAP STAGE BUTTON (SUN–THU)" : "CLICK STAGE BUTTON (SUN–THU)");
      drawDemoPill(ctx, 240, 26, "TAP THE STAGE TO AUDITION & BOOK WEEKLY BANDS!", "rgba(38,18,52,0.95)", "#f3c852", "#ffe8a3", 9.6);
    } else {
      const sheet = LOADED_ASSETS.Band_caitlin || LOADED_ASSETS.Stage_Band;
      if (sheet) {
        const sw = sheet.width || sheet.naturalWidth;
        const sh = sheet.height || sheet.naturalHeight;
        const cols = sw > sh * 3.2 ? 12 : (sw > sh * 1.65 ? 6 : 4);
        const cw = sw / cols, ch = sh / 3;
        const frame = Math.floor(safeT * 8) % cols;
        const spots = [{ x: 256, y: 186, r: 0 }, { x: 326, y: 170, r: 1 }, { x: 392, y: 194, r: 2 }];
        spots.forEach(sp => {
          const dh = 96, dw = dh * (cw / ch);
          ctx.fillStyle = "rgba(0,0,0,0.38)";
          ctx.beginPath(); ctx.ellipse(sp.x, sp.y + 2, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(sheet, frame * cw + 1, sp.r * ch + 1, cw - 2, ch - 2, Math.round(sp.x - dw / 2), Math.round(sp.y - dh + 5), Math.round(dw), Math.round(dh));
        });
      }
      const ny = 92 - ((safeT * 28) % 32);
      ctx.fillStyle = "#ffe58f"; ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("♪", 264 + Math.sin(safeT * 4) * 10, ny);
      ctx.fillText("♫", 334 + Math.cos(safeT * 3.2) * 10, ny + 12);
      ctx.fillText("♬", 392 + Math.sin(safeT * 3.8) * 10, ny + 6);
      drawDemoPill(ctx, 240, 26, "LIVE THU · FRI · SAT — UNIQUE MUSIC + SHIFT BUFFS!", "rgba(38,18,52,0.95)", "#72e698", "#e8ffef", 9.8);
    }
    ctx.restore();
    return;
  }

  if (tutId === "forge_blacksmith") {
    // 10. Courtyard Blacksmith Forge Progression (Lv.1 -> Lv.2 -> Lv.3) + Global Mission Odds Boost
    const fTier = Math.floor(cyc / 2.0) % 3;
    const fKey = fTier === 0 ? "Courtyard_BS1-S0" : (fTier === 1 ? "Courtyard_BS2-S0" : "Courtyard_BS3-S0");
    drawDemoCrop(ctx, fKey, 0, 110, 560, 315);
    drawCharacterSprite(ctx, "Smith_Male", 174, 194, 6, "action", 1, 1.08, true);
    drawCharacterSprite(ctx, "Fighter_Female", 296, 206, 9, "idle", 2, 1.02, false);

    // Anvil sparks!
    for (let i = 0; i < 6; i++) {
      const spT = ((safeT * 3.5 + i * 0.27) % 1.0);
      const sx = 176 + Math.cos(i * 1.1) * spT * 34;
      const sy = 158 - Math.sin(spT * Math.PI) * 26 + spT * 18;
      ctx.fillStyle = i % 2 === 0 ? "#ffe58f" : "#ff8c42";
      ctx.beginPath(); ctx.arc(sx, sy, 2.2 * (1 - spT * 0.5), 0, Math.PI * 2); ctx.fill();
    }

    const tierLabels = ["⚒️ Stage 1 Forge: +5% All Missions", "🔥 Stage 2 Forge: +10% All Missions", "👑 Stage 3 Foundry: +15% All Missions!"];
    drawDemoPill(ctx, 240, 26, tierLabels[fTier], "rgba(42,20,10,0.96)", "#ffaa44", "#ffe8a3", 10.5);
    drawDemoPill(ctx, 240, 246, "Complete Weekly Forge Contracts at Renown III & V to Upgrade!", "rgba(18,10,6,0.95)", "#d4a24c", "#f5e6c8", 9.4);
    ctx.restore();
    return;
  }

  if (tutId === "stables_breeding") {
    // 11. Tiered Courtyard Stables (Stage 1 -> Stage 2 -> Stage 3) Passive Bonuses!
    const sTier = Math.floor(cyc / 2.0) % 3;
    drawDemoCrop(ctx, "Courtyard_BS1-S1", 430, 140, 480, 270);
    drawCharacterSprite(ctx, "Cavalier_Female", 156, 204, 3, "idle", 1, 1.04, true);
    drawCharacterSprite(ctx, "Knight_Male", 312, 206, 9, "idle", 2, 1.04, false);
    const sLabels = [
      "🐎 Stage 1 Stables: -15% Casualty Risk & +5% Mounted Bond",
      "⚡ Stage 2 Relay Post: -1 Day Mission Travel & -25% Risk!",
      "👑 Stage 3 Royal Post-House: -35% Risk & 2× Injury Recovery!"
    ];
    drawDemoPill(ctx, 240, 26, sLabels[sTier], "rgba(34,20,10,0.96)", "#f3c852", "#ffe8a3", 9.4);
    drawDemoPill(ctx, 240, 246, "Global Passive Wing · Unlocks Knights, Cavaliers & Stables Station!", "rgba(16,48,62,0.95)", "#6bd4ff", "#dff6ff", 9.2);
    ctx.restore();
    return;
  }

  if (tutId === "secret_society") {
    // 12. Upstairs Sanctum (cycles Base -> Upgraded Grand Sanctum & respects Vespera dead/alive!) + Kingdom Influence
    const vespDead = !!(typeof S !== "undefined" && S && S.vesperaDead);
    const showUpg = cyc >= 3.0 && !!LOADED_ASSETS.Secret_Society_Room_Upgraded;
    drawDemoCrop(ctx, showUpg ? "Secret_Society_Room_Upgraded" : "Secret_Society_Room", 160, 80, 640, 360);
    const seats = [
      ...(vespDead ? [] : [{ k: "Vespera_Botanist", x: 240, y: 158, clk: 6 }]),
      { k: "Knight_Male",      x: 152, y: 168, clk: 4 },
      { k: "Assassin_Female",  x: 328, y: 168, clk: 8 }
    ];
    seats.forEach((st, i) => drawCharacterSprite(ctx, st.k, st.x, st.y, st.clk, "seated", i + 1, 1.08, !vespDead && i === 0));
    drawDemoCrop(ctx, showUpg && LOADED_ASSETS.Sanctum_Table_Upgraded ? "Sanctum_Table_Upgraded" : "Sanctum_Table", 160, 80, 640, 360);
    if (vespDead) {
      const glow = ctx.createRadialGradient(240, 152, 2, 240, 152, 26);
      glow.addColorStop(0, "rgba(210,165,255,0.68)");
      glow.addColorStop(0.5, "rgba(255,205,110,0.34)");
      glow.addColorStop(1, "rgba(255,180,80,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(240, 152, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f4ebd4"; ctx.fillRect(238, 152, 4, 8);
      ctx.fillStyle = "#ffdf6b"; ctx.beginPath(); ctx.arc(240, 150 + Math.sin(t * 9) * 0.7, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    drawCharacterSprite(ctx, "Professor_Male", 132, 224, 2, "seated", 4, 1.12, false);
    drawCharacterSprite(ctx, "Bard_Female",    348, 224, 10, "seated", 5, 1.12, false);
    drawDemoCrop(ctx, "Sanctum_ChairBacks", 160, 80, 640, 360);

    const isMobTut = (typeof isMobileEdition === "function") && isMobileEdition();
    drawDemoUiButton(ctx, "crimson", 12, 12, 146, 28, isMobTut ? "🌹 Sanctum" : "🌹 Sanctum [3]", !showUpg, 10);
    drawDemoUiButton(ctx, "oak", 336, 12, 132, 28, showUpg ? "🌹 8 Upgrades!" : "🗺️ Kingdom Map", showUpg, 9.8);
    drawDemoPill(ctx, 240, 248, showUpg ? "Upgrades → 🌹 Sanctum: +20% Coup Odds, Intel & Heat Cooling!" : "🚩 Regime Fear  →  🔥 Restless Whispers  →  🌹 Ready to Rise!", "rgba(28,10,24,0.96)", "#d4a24c", "#ffe58f", 9.3);
    ctx.restore();
    return;
  }

  if (tutId === "recon_finale") {
    // 13. Parchment Kingdom Map + Week 7 / Week 9 Recon Seals + Week 12 85%+ Coup Meter
    const mapImg = LOADED_ASSETS.Kingdom_Map;
    if (mapImg) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(mapImg, 0, 0, W, H);
      ctx.fillStyle = "rgba(18, 10, 6, 0.34)";
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = "#2b1c12"; ctx.fillRect(0, 0, W, H);
    }

    // Two Recon milestone cards
    const r30Done = cyc >= 1.5;
    const r40Done = cyc >= 3.2;
    drawDemoPill(ctx, 132, 46, r30Done ? "✓ WK 7 RECON: +15% Strength Trait!" : "🕵️ WK 7 RECON (6 Intel)", r30Done ? "rgba(22,68,36,0.96)" : "rgba(24,16,10,0.94)", r30Done ? "#72e698" : "#6bd4ff", "#fff4dc", 9.5);
    drawDemoPill(ctx, 348, 46, r40Done ? "✓ WK 9 RECON: Hazard Exposed!" : "🕵️ WK 9 RECON (6 Intel)", r40Done ? "rgba(22,68,36,0.96)" : "rgba(24,16,10,0.94)", r40Done ? "#72e698" : "#ffaa44", "#fff4dc", 9.5);

    // Rising Coup Probability gauge
    const prob = Math.round(32 + (cyc / 6.0) * 58);
    ctx.fillStyle = "rgba(22, 10, 16, 0.94)";
    ctx.strokeStyle = prob >= 85 ? "#72e698" : "#d4a24c"; ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(42, 128, 396, 82, 8);
    else ctx.rect(42, 128, 396, 82);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#ffe58f"; ctx.font = "800 11.5px 'Cinzel', Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(`WEEK 12 OVERTHROW PROBABILITY: ${prob}%`, 240, 150);
    ctx.fillStyle = "#160a0d"; ctx.fillRect(62, 162, 356, 18);
    ctx.fillStyle = prob >= 85 ? "#57d982" : "#d9434e";
    ctx.fillRect(62, 162, 356 * (prob / 100), 18);
    // 85% decisive threshold tick
    ctx.fillStyle = "#ffe58f"; ctx.fillRect(62 + 356 * 0.85, 158, 2.5, 26);
    ctx.fillStyle = "#f5e6c8"; ctx.font = "700 9.5px 'Segoe UI', sans-serif";
    ctx.fillText("14 Coup Ops (2/Day · 1-Day Hero Cooldown) — Hit 85%+ for Decisive Victory!", 240, 198);

    drawDemoPill(ctx, 240, 244, "🌹 THE NIGHT OF THE COBALT ROSE — FREE THE REALM!", "rgba(68,14,28,0.96)", "#ff9ebb", "#ffe6ef", 10);
    ctx.restore();
    return;
  }

  if (tutId === "legendary_quests") {
    // 14. Rare 5-Part Legendary Class Quest Showcase + Real Relics_And_Secrets Icons!
    drawDemoCrop(ctx, "Secret_Society_Room", 160, 80, 640, 360);
    ctx.fillStyle = "rgba(16, 8, 22, 0.62)";
    ctx.fillRect(0, 0, W, H);

    drawDemoPill(ctx, 240, 26, "✨ RARE 5-PART LEGENDARY QUEST DISCOVERED! (MAX 1/RUN)", "rgba(56,28,10,0.96)", "#ffe58f", "#ffe58f", 9.6);

    // 5 escalating stage nodes I -> V
    const curStage = Math.floor(cyc / 1.2) % 5;
    for (let i = 0; i < 5; i++) {
      const nx = 68 + i * 86, ny = 84;
      if (i < 4) {
        ctx.strokeStyle = i < curStage ? "#ffe58f" : "#6c4b2b";
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(nx + 22, ny); ctx.lineTo(nx + 64, ny); ctx.stroke();
      }
      const lit = i <= curStage;
      ctx.fillStyle = lit ? "rgba(92,56,14,0.98)" : "rgba(24,14,10,0.92)";
      ctx.strokeStyle = lit ? "#ffe58f" : "#78532a";
      ctx.lineWidth = i === curStage ? 2.4 : 1.5;
      ctx.beginPath(); ctx.arc(nx, ny, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = lit ? "#fff4d0" : "#9c8260";
      ctx.font = "800 11px 'Cinzel', Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(["I", "II", "III", "IV", "V"][i], nx, ny + 1);
    }

    // Relic preview row from Relics_And_Secrets.png (4x4 grid)
    const relImg = LOADED_ASSETS.Relics_And_Secrets;
    const relicSlots = [0, 2, 3, 5, 10];
    relicSlots.forEach((rIdx, idx) => {
      const rx = 104 + idx * 68, ry = 166;
      const hi = idx === curStage;
      ctx.fillStyle = hi ? "rgba(72,44,14,0.96)" : "rgba(22,12,18,0.88)";
      ctx.strokeStyle = hi ? "#ffe58f" : "#78532a"; ctx.lineWidth = hi ? 2 : 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(rx - 24, ry - 24, 48, 48, 8);
      else ctx.rect(rx - 24, ry - 24, 48, 48);
      ctx.fill(); ctx.stroke();
      if (relImg) {
        const rw = (relImg.width || relImg.naturalWidth) / 4;
        const rh = (relImg.height || relImg.naturalHeight) / 4;
        const col = rIdx % 4, row = Math.floor(rIdx / 4);
        ctx.drawImage(relImg, col * rw + 2, row * rh + 2, rw - 4, rh - 4, rx - 18, ry - 18, 36, 36);
      }
    });

    drawDemoPill(ctx, 240, 238, "Complete Part V → Permanent Legendary Relic + Huge Endgame Bonus!", "rgba(38,16,52,0.96)", "#e6a8ff", "#fff0ff", 9.6);
  }
  ctx.restore();
}

/* ============================================================================
   INTERACTIVE HAND-PAINTED PARCHMENT KINGDOM REBELLION MAP (620 x 340)
   ============================================================================ */
function renderKingdomMapCanvas(ctx, selectedId, overrideStatuses = null) {
  const W = 620, H = 340;
  ctx.clearRect(0, 0, W, H);
  if (typeof ensureAssetLoaded === "function") ensureAssetLoaded("Kingdom_Map");
  const mapImg = LOADED_ASSETS.Kingdom_Map;
  const districts = (typeof KINGDOM_DISTRICTS !== "undefined") ? KINGDOM_DISTRICTS : [];

  ctx.save();
  if (mapImg) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(mapImg, 0, 0, W, H);
  } else {
    // Offline fallback parchment backdrop
    const bg = ctx.createRadialGradient(310, 170, 40, 310, 170, 380);
    bg.addColorStop(0, "#f2dfb6");
    bg.addColorStop(0.7, "#dfc189");
    bg.addColorStop(1, "#b48a52");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(92, 54, 22, 0.45)";
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, W - 16, H - 16);
    const roads = [[0,1],[1,2],[1,3],[2,4],[3,4],[4,5]];
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = "rgba(96, 56, 24, 0.72)";
    ctx.lineWidth = 2.4;
    roads.forEach(([a, b]) => {
      if (!districts[a] || !districts[b]) return;
      ctx.beginPath(); ctx.moveTo(districts[a].x, districts[a].y); ctx.lineTo(districts[b].x, districts[b].y); ctx.stroke();
    });
    ctx.setLineDash([]);
  }

  // Draw all 6 District Wax-Seal Medallions colored by live Influence (Regime Fear vs. Ready to Rise)!
  const st = S || { week: 1, taproomLv: 1, endgame: {}, society: { active: [] } };
  districts.forEach(d => {
    const rawStatus = (overrideStatuses && overrideStatuses[d.id])
      ? overrideStatuses[d.id]
      : (typeof getDistrictInfluenceStatus === "function" ? getDistrictInfluenceStatus(d, st) : (d.statusFn ? d.statusFn(st) : "fear"));
    // Support both new ("ready"/"stirring"/"fear"/"free") and legacy ("liberated"/"contested"/"regime") override tokens
    const status = rawStatus === "liberated" ? "free" : (rawStatus === "contested" ? "stirring" : (rawStatus === "regime" ? "fear" : rawStatus));
    const isSel = selectedId === d.id;
    const isRev = status === "ready" || status === "free";
    const fillCol = isRev ? "#1e4fa3" : (status === "stirring" ? "#c27416" : "#961b24");
    const rimCol  = isSel ? "#fff6b8" : (isRev ? "#f5d064" : (status === "stirring" ? "#ffe099" : "#ff9494"));
    const glyph   = status === "free" ? "👑" : (status === "ready" ? "✦" : (status === "stirring" ? "🔥" : "⚑"));

    if (isSel || d.id === "outskirts" || (overrideStatuses && isRev)) {
      ctx.fillStyle = isRev ? "rgba(62, 134, 245, 0.34)" : "rgba(243, 200, 82, 0.32)";
      ctx.beginPath(); ctx.arc(d.x, d.y, isSel ? 23 : 20, 0, Math.PI * 2); ctx.fill();
    }
    // Subtle drop shadow + stamped wax-seal pin
    ctx.fillStyle = "rgba(18, 9, 4, 0.52)";
    ctx.beginPath(); ctx.arc(d.x, d.y + 2, 14.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = fillCol;
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = isSel ? 2.8 : 2;
    ctx.beginPath(); ctx.arc(d.x, d.y, 13.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#fff8dc";
    ctx.font = "bold 12px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(glyph, d.x, d.y + 0.5);

    ctx.font = "bold 10px Bitter, Georgia, serif";
    const tw = ctx.measureText(d.name).width;
    ctx.fillStyle = "rgba(26, 14, 7, 0.90)";
    ctx.strokeStyle = rimCol; ctx.lineWidth = 1.1;
    const px = Math.max(24, Math.min(W - tw - 32, d.x - tw / 2 - 6));
    const py = d.y + 17;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(px, py, tw + 12, 16, 4);
    else ctx.rect(px, py, tw + 12, 16);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff3d1";
    ctx.textAlign = "left";
    ctx.fillText(d.name, px + 6, py + 8.5);
  });
  ctx.restore();
}
