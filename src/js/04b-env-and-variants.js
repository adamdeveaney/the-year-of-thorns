/* ============================================================================
   MODULE 4B: DYNAMIC SEASONS, TIME-OF-DAY SHADER, WEATHER & HERO VARIANT ENGINE
   - 4 Seasons (Spring, Summer, Autumn, Winter) via cached pixel-aware HSL shader
   - 6 Times of Day (Dawn, Morning, Noon, Golden Hour, Dusk, Night) + Window Glow
   - Dynamic Hero Outfit Dyes (7 palettes) & Natural Skin Tone Ramps (6 tones)
   ============================================================================ */

const SEASONS = [
  { id: "spring", name: "Spring", icon: "🌸", weeks: "Wks 1–3",  desc: "Fresh emerald leaves & drifting orchard blossoms" },
  { id: "summer", name: "Summer", icon: "☀️", weeks: "Wks 4–6",  desc: "Lush golden-green canopy, sunbeams & dusk fireflies" },
  { id: "autumn", name: "Autumn", icon: "🍂", weeks: "Wks 7–9",  desc: "Burnt amber, crimson & russet foliage with falling leaves" },
  { id: "winter", name: "Winter", icon: "❄️", weeks: "Wks 10–12",desc: "Frosted pines, snow-dusted turf & drifting snowflakes" }
];

const TIMES_OF_DAY = [
  { id: "dawn",    name: "Dawn",        icon: "🌅", hrLabel: "6:00 AM",  mult: "rgba(215, 145, 165, 0.28)", screen: "rgba(255, 175, 120, 0.16)", glow: 0.45, stars: 0.18, sunbeam: 0.30 },
  { id: "morning", name: "Morning",     icon: "🌤️", hrLabel: "9:30 AM",  mult: "rgba(245, 240, 220, 0.08)", screen: "rgba(255, 245, 210, 0.10)", glow: 0.05, stars: 0.00, sunbeam: 0.55 },
  { id: "noon",    name: "High Noon",   icon: "☀️", hrLabel: "1:00 PM",  mult: "rgba(255, 252, 238, 0.02)", screen: "rgba(255, 250, 225, 0.12)", glow: 0.00, stars: 0.00, sunbeam: 0.72 },
  { id: "golden",  name: "Golden Hour", icon: "🌇", hrLabel: "5:00 PM",  mult: "rgba(235, 142, 68, 0.26)",  screen: "rgba(255, 185, 92, 0.18)",  glow: 0.42, stars: 0.00, sunbeam: 0.60 },
  { id: "dusk",    name: "Blue Dusk",   icon: "🌆", hrLabel: "7:30 PM",  mult: "rgba(56, 62, 128, 0.44)",   screen: "rgba(180, 95, 120, 0.10)",  glow: 0.82, stars: 0.45, sunbeam: 0.00 },
  { id: "night",   name: "Starlit Night",icon:"🌙", hrLabel: "10:30 PM", mult: "rgba(14, 24, 62, 0.62)",    screen: "rgba(50, 82, 145, 0.08)",   glow: 1.00, stars: 0.92, sunbeam: 0.00 }
];

// Exact per-variant window, lantern & forge light positions (960x450 logical canvas — zero phantom glows!)
function getExteriorLightAnchors(cacheKey) {
  const k = String(cacheKey || "intro_backdrop");
  const isLv5 = /-5$/.test(k);
  const hasStables = /-S[12]/.test(k);
  const hasForge = /BS[123]/.test(k);
  if (isLv5) {
    const pts = [
      { x: 244, y: 224, r: 24 }, // Left cobblestone lamppost
      { x: 332, y: 162, r: 24 }, // Upper left gable window
      { x: 372, y: 240, r: 22 }, // Left porch lantern
      { x: 516, y: 162, r: 22 }, // Center dormer window
      { x: 518, y: 236, r: 26 }, // Front downstairs window
      { x: 602, y: 174, r: 22 }, // Upper right window
      { x: 662, y: 236, r: 24 }  // Right porch lantern
    ];
    if (hasStables) pts.push({ x: 801, y: 243, r: 24 }); // Stable lamppost
    if (hasForge)   pts.push({ x: 200, y: 258, r: 32 }); // Blacksmith forge hearth
    return pts;
  }
  const pts = [
    { x: 396, y: 152, r: 22 }, // Upper gable window
    { x: 516, y: 162, r: 22 }, // Dormer window
    { x: 518, y: 236, r: 26 }, // Main front window
    { x: 602, y: 236, r: 26 }  // Right wing downstairs window
  ];
  if (hasStables) {
    pts.push({ x: 602, y: 174, r: 20 }); // Right wing upper window (S1)
    pts.push({ x: 650, y: 224, r: 20 }); // Stable entrance lantern
  } else {
    pts.push({ x: 665, y: 228, r: 22 }); // Right wing wall lantern (S0)
  }
  if (hasForge) {
    pts.push({ x: 200, y: 258, r: 34 }); // Blazing Blacksmith forge fire
  }
  if (String(cacheKey || "").includes("ext_street_lamps")) {
    pts.push({ x: 248, y: 222, r: 30 }); // Left wrought-iron street lamp
    pts.push({ x: 808, y: 244, r: 30 }); // Right wrought-iron street lamp
  }
  if (String(cacheKey || "").includes("ext_grand_entry")) {
    pts.push({ x: 368, y: 244, r: 22 }); // Carved entry portico lantern
  }
  return pts;
}

const SEASONAL_IMG_CACHE = {};
const ENV_PARTICLES = Array.from({ length: 44 }, (_, i) => ({
  x: Math.random() * 960,
  y: Math.random() * 450,
  vx: -14 + Math.random() * 28,
  vy: 14 + Math.random() * 26,
  size: 2 + (i % 3),
  phase: i * 0.91,
  tone: i % 4
}));
const ENV_STARS = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 97 + 41) % 950,
  y: 8 + ((i * 53 + 17) % 132),
  phase: i * 1.17,
  size: (i % 3 === 0) ? 2 : 1.3
}));

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60)      { r = c; g = x; }
  else if (h < 120){ r = x; g = c; }
  else if (h < 180){ g = c; b = x; }
  else if (h < 240){ g = x; b = c; }
  else if (h < 300){ r = x; b = c; }
  else             { r = c; b = x; }
  return [
    Math.max(0, Math.min(255, Math.round((r + m) * 255))),
    Math.max(0, Math.min(255, Math.round((g + m) * 255))),
    Math.max(0, Math.min(255, Math.round((b + m) * 255)))
  ];
}

function getGameSeasonId(weekNum) {
  const w = (((Math.max(1, Number(weekNum) || 1) - 1) % 12) + 1);
  if (w <= 3) return "spring";
  if (w <= 6) return "summer";
  if (w <= 9) return "autumn";
  return "winter";
}

function getLocalSeasonId() {
  const mo = new Date().getMonth(); // 0..11
  if (mo >= 2 && mo <= 4) return "spring";
  if (mo >= 5 && mo <= 7) return "summer";
  if (mo >= 8 && mo <= 10) return "autumn";
  return "winter";
}

function getLocalTimeOfDayId(hr) {
  const h = (hr === undefined || hr === null) ? new Date().getHours() : hr;
  if (h >= 5 && h <= 7) return "dawn";
  if (h >= 8 && h <= 11) return "morning";
  if (h >= 12 && h <= 15) return "noon";
  if (h >= 16 && h <= 18) return "golden";
  if (h >= 19 && h <= 20) return "dusk";
  return "night";
}

function getGameTimeOfDayId() {
  if (!S) return "noon";
  if (S.phase === "setup") return "noon";
  if (S.phase === "eod") return "night";
  const pct = Math.max(0, Math.min(1, (S.shiftElapsed || 0) / Math.max(1, SHIFT_DURATION)));
  if (pct < 0.30) return "noon";
  if (pct < 0.55) return "golden";
  if (pct < 0.72) return "dusk";
  return "night";
}

// Build & cache pixel-level seasonal foliage/snow transformation for any Courtyard or Title backdrop
function getSeasonalCanvas(img, cacheKey, seasonId) {
  if (!img || seasonId === "summer") return img; // Summer is the lush native base art!
  const key = `${cacheKey}|${seasonId}`;
  if (SEASONAL_IMG_CACHE[key]) return SEASONAL_IMG_CACHE[key];

  const cw = Math.min(1376, img.naturalWidth || img.width || 1376);
  const ch = Math.min(768, img.naturalHeight || img.height || 768);
  const c = document.createElement("canvas");
  c.width = cw; c.height = ch;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, cw, ch);

  try {
    const id = ctx.getImageData(0, 0, cw, ch);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const [h, s, l] = rgbToHsl(r, g, b);

      // Identify foliage / grass greens cleanly (excluding tavern stone, brown timber & cobalt blue sign!)
      const isFoliage = (h >= 52 && h <= 165 && s >= 0.14 && g >= b + 4);

      if (seasonId === "spring") {
        if (isFoliage) {
          // Lively fresh spring meadow green + light blossom tint on bright leaf tips
          const nh = Math.min(138, h + 10);
          const ns = Math.min(0.75, s * 1.18);
          const nl = Math.min(0.86, l * 1.06 + 0.02);
          const [nr, ng, nb] = hslToRgb(nh, ns, nl);
          d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
        }
      } else if (seasonId === "autumn") {
        if (isFoliage) {
          // Map darker greens -> rich burnt rust/crimson, mid-greens -> warm amber/orange, bright highlights -> harvest gold!
          const t = Math.max(0, Math.min(1, (l - 0.14) / 0.45));
          const nh = 12 + t * 32; // 12° rust-crimson -> 44° harvest gold
          const ns = Math.min(0.82, s * 1.15 + 0.08);
          const nl = Math.min(0.78, l * 0.98 + 0.01);
          const [nr, ng, nb] = hslToRgb(nh, ns, nl);
          d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
        }
      } else if (seasonId === "winter") {
        const yNorm = Math.floor((i / 4) / cw) / ch;
        if (isFoliage) {
          if (l > 0.34 && yNorm > 0.422) {
            // Snow-blanketed meadow grass & bush tops!
            const snowL = Math.min(0.93, l * 1.38 + 0.24);
            const [nr, ng, nb] = hslToRgb(210, 0.18, snowL);
            d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
          } else {
            // Frosted evergreen blue-slate pines & icy shadow foliage
            const [nr, ng, nb] = hslToRgb(198, Math.min(0.26, s * 0.45), Math.min(0.82, l * 1.08 + 0.04));
            d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
          }
        } else if (l > 0.48 && h >= 25 && h <= 65 && yNorm < 0.556 && yNorm > 0.167) {
          // Subtle frost dusting on sunlit roof shingles & stone ledges
          d[i]     = Math.min(255, Math.round(r * 0.80 + 48));
          d[i + 1] = Math.min(255, Math.round(g * 0.84 + 46));
          d[i + 2] = Math.min(255, Math.round(b * 0.92 + 44));
        } else {
          // Cool crisp winter air tint on stone/road
          d[i]     = Math.max(0, Math.round(r * 0.92));
          d[i + 1] = Math.max(0, Math.round(g * 0.96));
          d[i + 2] = Math.min(255, Math.round(b * 1.07 + 6));
        }
      }
    }
    ctx.putImageData(id, 0, 0);
    SEASONAL_IMG_CACHE[key] = c;
    return c;
  } catch (e) {
    // Graceful file:// fallback using canvas filter if CORS blocks getImageData
    SEASONAL_IMG_CACHE[key] = img;
    return img;
  }
}

// Render complete Seasonal + Time-of-Day atmosphere, warm window glows & weather particles
function drawExteriorEnvironment(ctx, baseImg, cacheKey, seasonId, todId, nowSec, dt = 0.016, isTitle = false) {
  const tod = TIMES_OF_DAY.find(t => t.id === todId) || TIMES_OF_DAY[1];
  const seasonalImg = getSeasonalCanvas(baseImg, cacheKey, seasonId);

  if (seasonalImg) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    // Fallback filter when running under strict file:// origin without getImageData
    if (seasonalImg === baseImg && seasonId !== "summer") {
      if (seasonId === "autumn") ctx.filter = "hue-rotate(-46deg) saturate(1.25)";
      else if (seasonId === "winter") ctx.filter = "saturate(0.42) brightness(1.08) hue-rotate(15deg)";
      else if (seasonId === "spring") ctx.filter = "saturate(1.18) brightness(1.04)";
    }
    ctx.drawImage(seasonalImg, 0, 0, 960, 450);
    ctx.restore();
  }

  // 1. Diagonal sunlight rays in Morning / Noon / Golden Hour (Spring, Summer, Autumn)
  if (tod.sunbeam > 0 && seasonId !== "winter") {
    ctx.save();
    const beamCol = tod.id === "golden" ? "255, 190, 95" : (tod.id === "dawn" ? "255, 175, 150" : "255, 245, 195");
    const sway = Math.sin(nowSec * 0.45) * 14;
    const grd = ctx.createLinearGradient(680 + sway, 0, 460 + sway, 320);
    grd.addColorStop(0, `rgba(${beamCol}, ${(0.18 * tod.sunbeam).toFixed(3)})`);
    grd.addColorStop(1, `rgba(${beamCol}, 0)`);
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(570 + sway, 0); ctx.lineTo(790 + sway, 0);
    ctx.lineTo(560 + sway, 350); ctx.lineTo(350 + sway, 350);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 2. Time-of-Day atmospheric grading (Multiply shadow + Screen highlight)
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = tod.mult;
  ctx.fillRect(0, 0, 960, 450);
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = tod.screen;
  ctx.fillRect(0, 0, 960, 450);
  ctx.restore();

  // 3. Twinkling night / dusk stars peeking through top sky canopy
  if (tod.stars > 0) {
    ctx.save();
    ENV_STARS.forEach(st => {
      const tw = 0.45 + 0.55 * Math.sin(nowSec * 2.4 + st.phase);
      ctx.fillStyle = `rgba(235, 244, 255, ${(tod.stars * tw * 0.85).toFixed(3)})`;
      ctx.fillRect(st.x, st.y, st.size, st.size);
    });
    ctx.restore();
  }

  // 4. Warm flickering tavern windows & hanging lanterns (per-variant exact positions, intensify at Dusk & Night!)
  if (tod.glow > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const flick = 0.88 + Math.sin(nowSec * 8.3) * 0.07 + Math.sin(nowSec * 14.1) * 0.05;
    getExteriorLightAnchors(cacheKey).forEach((lt, idx) => {
      const r = lt.r * (0.9 + tod.glow * 0.55);
      const a = tod.glow * flick * (idx < 2 ? 0.44 : 0.56);
      const grad = ctx.createRadialGradient(lt.x, lt.y, 2, lt.x, lt.y, r);
      grad.addColorStop(0, `rgba(255, 212, 118, ${a.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(245, 138, 42, ${(a * 0.45).toFixed(3)})`);
      grad.addColorStop(1, "rgba(245, 120, 30, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(lt.x, lt.y, r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  // 5. Chimney smoke drift (extra cozy in Autumn & Winter!)
  if (!SPRITE_RENDER_CFG.reducedEffects) {
    const puffCount = seasonId === "winter" ? 7 : 4;
    ctx.save();
    for (let i = 0; i < puffCount; i++) {
      const prog = ((nowSec * 0.24) + i / puffCount) % 1;
      const sx = 322 + prog * 48 + Math.sin(nowSec * 1.4 + i) * 6;
      const sy = 62 - prog * 58;
      const sr = 5 + prog * 14;
      const sa = (1 - prog) * (seasonId === "winter" ? 0.34 : 0.18);
      ctx.fillStyle = `rgba(225, 222, 218, ${sa.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 6. Seasonal Weather Particles (Spring petals, Summer fireflies, Autumn leaves, Winter snowflakes)
  if (!SPRITE_RENDER_CFG.reducedEffects) {
    ctx.save();
    const leafColors = ["#d95b2b", "#e8942e", "#b53622", "#f2c144"];
    const petalColors = ["#fff3f7", "#ffd8e8", "#ffeef4", "#f8e2ef"];
    ENV_PARTICLES.forEach(pt => {
      if (seasonId === "winter") {
        pt.y += (24 + pt.size * 6) * dt;
        pt.x += (Math.sin(nowSec * 1.8 + pt.phase) * 18 - 10) * dt;
      } else if (seasonId === "autumn") {
        pt.y += (22 + pt.size * 5) * dt;
        pt.x += (Math.sin(nowSec * 2.5 + pt.phase) * 30 - 16) * dt;
      } else if (seasonId === "spring") {
        pt.y += (14 + pt.size * 3) * dt;
        pt.x += (18 + Math.sin(nowSec * 1.6 + pt.phase) * 16) * dt;
      } else {
        // Summer fireflies / golden pollen motes
        pt.y += Math.sin(nowSec * 1.4 + pt.phase) * 10 * dt;
        pt.x += Math.cos(nowSec * 1.1 + pt.phase) * 12 * dt;
      }
      if (pt.y > 456) { pt.y = -6; pt.x = Math.random() * 960; }
      if (pt.y < -8)  { pt.y = 448; }
      if (pt.x > 966) pt.x = -6;
      if (pt.x < -8)  pt.x = 958;

      if (seasonId === "winter") {
        ctx.fillStyle = `rgba(240, 248, 255, ${0.65 + (pt.tone * 0.08)})`;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      } else if (seasonId === "autumn") {
        ctx.fillStyle = leafColors[pt.tone];
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size + 1, pt.size);
      } else if (seasonId === "spring") {
        ctx.fillStyle = petalColors[pt.tone];
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, Math.max(1.5, pt.size - 0.5));
      } else if (tod.id === "dusk" || tod.id === "night" || tod.id === "golden") {
        const pulse = 0.35 + 0.65 * Math.sin(nowSec * 3.8 + pt.phase);
        ctx.fillStyle = `rgba(255, 232, 110, ${(pulse * 0.78).toFixed(3)})`;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2.2, 2.2);
      } else {
        ctx.fillStyle = "rgba(255, 245, 190, 0.24)";
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
      }
    });
    ctx.restore();
  }
}

/* ============================================================================
   BESPOKE 60-HERO VARIANT SYSTEM (OPTION 2 — 20 CLASSES × 3 HAND-CRAFTED SHEETS)
   - Every Guild Hero class x gender has 3 completely bespoke 32-Bit Hi-Bit 5x5
     sheets with curated medieval outfits AND diverse natural heritage/hairstyles.
   - Zero runtime HSL tinting or pixel-bleed artifacts — 100% pure pixel art!
   ============================================================================ */

const HERO_BESPOKE_VARIANTS = {
  Alchemist_Male: [
    { key: "Alchemist_Male",      label: "Sage Apothecary" },
    { key: "Alchemist_Male_V2",   label: "Amber Apothecary" },
    { key: "Alchemist_Male_V3",   label: "Crimson Herbalist" }
  ],
  Alchemist_Female: [
    { key: "Alchemist_Female",    label: "Teal Alchemist" },
    { key: "Alchemist_Female_V2", label: "Plum Mystic" },
    { key: "Alchemist_Female_V3", label: "Forest Botanist" }
  ],
  Archer_Male: [
    { key: "Archer_Male",         label: "Pine Ranger" },
    { key: "Archer_Male_Alt",     label: "Woodland Scout" },
    { key: "Archer_Male_V3",      label: "Autumn Woodsman" }
  ],
  Archer_Female: [
    { key: "Archer_Female",       label: "Pine Ranger" },
    { key: "Archer_Female_Alt",   label: "Verdant Tracker" },
    { key: "Archer_Female_V3",    label: "Cobalt Scout" }
  ],
  Assassin_Male: [
    { key: "Assassin_Male",       label: "Slate Shadow" },
    { key: "Assassin_Male_V2",    label: "Crimson Shadow" },
    { key: "Assassin_Male_V3",    label: "Pine Nightstalker" }
  ],
  Assassin_Female: [
    { key: "Assassin_Female",     label: "Slate Shadow" },
    { key: "Assassin_Female_V2",  label: "Cobalt Veil" },
    { key: "Assassin_Female_V3",  label: "Garnet Whisper" }
  ],
  Bard_Male: [
    { key: "Bard_Male",           label: "Plum Minstrel" },
    { key: "Bard_Male_V2",        label: "Cobalt Minstrel" },
    { key: "Bard_Male_V3",        label: "Forest Troubadour" }
  ],
  Bard_Female: [
    { key: "Bard_Female",         label: "Plum Balladeer" },
    { key: "Bard_Female_V2",      label: "Crimson Balladeer" },
    { key: "Bard_Female_V3",      label: "Teal Songstress" }
  ],
  Cavalier_Male: [
    { key: "Cavalier_Male",       label: "Ochre Outrider" },
    { key: "Cavalier_Male_Alt",   label: "Gilded Lancer" },
    { key: "Cavalier_Male_V3",    label: "Garnet Noble" }
  ],
  Cavalier_Female: [
    { key: "Cavalier_Female",     label: "Ochre Outrider" },
    { key: "Cavalier_Female_V2",  label: "Crimson Outrider" },
    { key: "Cavalier_Female_V3",  label: "Emerald Noble" }
  ],
  Fighter_Male: [
    { key: "Fighter_Male",        label: "Russet Brawler" },
    { key: "Fighter_Male_Alt",    label: "Iron Duelist" },
    { key: "Fighter_Male_V3",     label: "Cobalt Mercenary" }
  ],
  Fighter_Female: [
    { key: "Fighter_Female",      label: "Russet Brawler" },
    { key: "Fighter_Female_Alt",  label: "Crimson Vanguard" },
    { key: "Fighter_Female_V3",   label: "Forest Skirmisher" }
  ],
  Knight_Male: [
    { key: "Knight_Male",         label: "Cobalt Paladin" },
    { key: "Knight_Male_Alt",     label: "Azure Champion" },
    { key: "Knight_Male_V3",      label: "Crimson Crusader" }
  ],
  Knight_Female: [
    { key: "Knight_Female",       label: "Cobalt Paladin" },
    { key: "Knight_Female_Alt",   label: "Azure Sentinel" },
    { key: "Knight_Female_V3",    label: "Emerald Warden" }
  ],
  Nightwatch_Male: [
    { key: "Nightwatch_Male",     label: "Midnight Watch" },
    { key: "Nightwatch_Male_V2",  label: "Olive Watchman" },
    { key: "Nightwatch_Male_V3",  label: "Garnet Watchman" }
  ],
  Nightwatch_Female: [
    { key: "Nightwatch_Female",   label: "Midnight Watch" },
    { key: "Nightwatch_Female_V2",label: "Forest Sentinel" },
    { key: "Nightwatch_Female_V3",label: "Garnet Sentinel" }
  ],
  Professor_Male: [
    { key: "Professor_Male",      label: "Burgundy Scholar" },
    { key: "Professor_Male_V2",   label: "Cobalt Archivist" },
    { key: "Professor_Male_V3",   label: "Forest Sage" }
  ],
  Professor_Female: [
    { key: "Professor_Female",    label: "Burgundy Scholar" },
    { key: "Professor_Female_Alt",label: "Garnet Dean" },
    { key: "Professor_Female_V3", label: "Teal Scholar" }
  ],
  Smith_Male: [
    { key: "Smith_Male",          label: "Olive Forger" },
    { key: "Smith_Male_V2",       label: "Crimson Smith" },
    { key: "Smith_Male_V3",       label: "Cobalt Smith" }
  ],
  Smith_Female: [
    { key: "Smith_Female",        label: "Olive Forger" },
    { key: "Smith_Female_V2",     label: "Garnet Artificer" },
    { key: "Smith_Female_V3",     label: "Teal Artificer" }
  ]
};

const HERO_PORTRAIT_CACHE = {};

// Pure bespoke art pass-through (runtime HSL dyeing retired in favor of 60 hand-crafted sheets!)
function getVariantSprite(assetKey, baseImg) {
  return baseImg;
}

function getHeroVariantLabel(assetKey) {
  if (!assetKey || assetKey === "Vespera_Botanist") return "";
  const baseKey = assetKey.replace(/_(Alt|V2|V3)$/, "");
  const list = HERO_BESPOKE_VARIANTS[baseKey];
  if (!list) return "";
  const hit = list.find(v => v.key === assetKey);
  return hit ? hit.label : "";
}

// Render a crisp 48x48 pixel portrait DataURL for Guild Roster & Recruit cards
function getHeroPortraitDataUrl(hero) {
  if (!hero) return "";
  const aKey = hero.assetKey || (hero.isVespera ? "Vespera_Botanist" : `${hero.clsId}_${hero.gender || "Male"}`);
  if (typeof ensureAssetLoaded === "function" && !LOADED_ASSETS[aKey]) ensureAssetLoaded(aKey);
  const src = LOADED_ASSETS[aKey] || LOADED_ASSETS[aKey.replace(/_(Alt|V2|V3)$/, "")];
  if (!src) return "";
  if (HERO_PORTRAIT_CACHE[aKey]) return HERO_PORTRAIT_CACHE[aKey];
  try {
    const iw = src.width || src.naturalWidth;
    const ih = src.height || src.naturalHeight;
    const cw = iw / 5, ch = ih / 5;
    const c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, cw * 0.14, ch * 4 + ch * 0.04, cw * 0.72, ch * 0.72, 0, 0, 64, 64);
    const url = c.toDataURL("image/png");
    HERO_PORTRAIT_CACHE[aKey] = url;
    return url;
  } catch (e) {
    return "";
  }
}

function rollHeroAppearance(isVespera, existingGuild, baseAssetKey = "") {
  if (isVespera) {
    return { assetKey: "Vespera_Botanist", variantLabel: "Lavender Botanist", heritageStyle: "classic", skinId: "native", hairId: "native", outfitId: "default" };
  }
  const list = HERO_BESPOKE_VARIANTS[baseAssetKey];
  if (!list || !list.length) {
    return { assetKey: baseAssetKey, variantLabel: "", heritageStyle: "classic", skinId: "native", hairId: "native", outfitId: "default" };
  }
  // Prefer bespoke sheets not already present on the active Guild roster (or recruits) so duplicates NEVER look identical!
  const usedKeys = new Set((existingGuild || []).map(h => h.assetKey).filter(Boolean));
  const fresh = list.filter(v => !usedKeys.has(v.key));
  const pool = fresh.length ? fresh : list;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return {
    assetKey: pick.key,
    variantLabel: pick.label,
    heritageStyle: pick.key === baseAssetKey ? "classic" : "bespoke",
    skinId: "native",
    hairId: "native",
    outfitId: "default"
  };
}

/* ============================================================================
   DYNAMIC COURTYARD LIVING ROAD TRAFFIC ENGINE
   Horse-drawn Noble Carriage, Merchant Cargo Wagon & Strolling Road Travelers
   following the exact curved Courtyard road spline with dual-axle pitch sync,
   zero-slip rotating spoked wheels, 6-frame trotting horse, dust puffs & bush mask!
   ============================================================================ */
const COURTYARD_ROAD_KNOTS = [
  [-220, 322], [-100, 333], [0, 344], [160, 362], [320, 378],
  [480, 386], [640, 390], [800, 386], [960, 378], [1160, 368]
];

function getCourtyardRoadY(x) {
  const k = COURTYARD_ROAD_KNOTS;
  if (x <= k[0][0]) return k[0][1];
  if (x >= k[k.length - 1][0]) return k[k.length - 1][1];
  for (let i = 0; i < k.length - 1; i++) {
    const x0 = k[i][0], y0 = k[i][1], x1 = k[i + 1][0], y1 = k[i + 1][1];
    if (x >= x0 && x <= x1) {
      const t = (x - x0) / (x1 - x0);
      // Smooth Hermite blend across segment so pitch transitions gracefully with zero kinks!
      const s = t * t * (3 - 2 * t);
      return y0 + (y1 - y0) * s;
    }
  }
  return 384;
}

const ROAD_VEHICLE_CFG = {
  carriage: {
    bodyKey: "Road_Carriage", wheelKey: "Road_Carriage_Wheel",
    srcW: 512, srcH: 290, drawW: 128,
    rearWheel:  { x: 58,  y: 231, r: 58 },
    frontWheel: { x: 291, y: 240, r: 48 },
    hands:      { x: 352, y: 120 },
    lantern:    { x: 270, y: 102, radius: 40 },
    horseDist:  502 // local X of horse center along shafts (512-px space)
  },
  wagon: {
    bodyKey: "Road_CargoWagon", wheelKey: "Road_CargoWagon_Wheel",
    srcW: 512, srcH: 304, drawW: 130,
    rearWheel:  { x: 73,  y: 246, r: 57 },
    frontWheel: { x: 283, y: 252, r: 51 },
    hands:      { x: 362, y: 134 },
    lantern:    { x: 344, y: 118, radius: 28 },
    horseDist:  506
  }
};

const ROAD_TRAVELER_KEYS = [
  "Patron_1_Male", "Patron_1_Female", "Patron_1B_Male", "Patron_1B_Female",
  "Patron_1C_Male", "Patron_1C_Female", "Patron_2_Male", "Patron_2_Female",
  "Patron_2B_Male", "Patron_2B_Female", "Patron_3_Male", "Patron_3_Female",
  "Patron_4_Male", "Patron_4_Female", "Archer_Female", "Fighter_Male", "Bard_Female", "Alchemist_Male"
];

const ROAD_TRAFFIC = {
  vehicles: [],
  travelers: [],
  dust: [],
  nextVehicleTimer: 2.2, // First carriage/wagon enters shortly after viewing Courtyard!
  nextTravelerTimer: 1.0,
  lastVehicleDir: -1,
  lastVehicleKind: "wagon",
  assetsRequested: false
};

function ensureRoadTrafficAssets() {
  if (ROAD_TRAFFIC.assetsRequested || typeof ensureAssetLoaded !== "function") return;
  ROAD_TRAFFIC.assetsRequested = true;
  ["Road_Carriage", "Road_Carriage_Wheel", "Road_CargoWagon", "Road_CargoWagon_Wheel", "Road_DraftHorse", "Courtyard_RoadFoliage"].forEach(k => ensureAssetLoaded(k));
  ROAD_TRAVELER_KEYS.slice(0, 10).forEach(k => ensureAssetLoaded(k));
}

function spawnRoadVehicle(forceKind = null, forceDir = null, startX = null) {
  const dir = forceDir !== null ? forceDir : -ROAD_TRAFFIC.lastVehicleDir;
  const kind = forceKind || (ROAD_TRAFFIC.lastVehicleKind === "carriage" ? "wagon" : "carriage");
  // Prevent two vehicles from overlapping on the same lane
  if (ROAD_TRAFFIC.vehicles.some(v => v.dir === dir)) return false;
  ROAD_TRAFFIC.lastVehicleDir = dir;
  ROAD_TRAFFIC.lastVehicleKind = kind;
  const speed = kind === "carriage" ? (48 + Math.random() * 7) : (39 + Math.random() * 6);
  ROAD_TRAFFIC.vehicles.push({
    kind, dir, speed,
    x: startX !== null ? startX : (dir > 0 ? -245 : 1205),
    laneOffset: dir > 0 ? -16 : 14, // Far lane eastbound (L->R), Near lane westbound (R->L)
    scale: dir > 0 ? 1.38 : 1.58,   // 1.5x enlarged to match Courtyard tavern doorway & porch scale!
    dist: Math.random() * 40,
    dustTimer: 0
  });
  return true;
}

function spawnRoadTraveler(forceDir = null, startX = null) {
  if (ROAD_TRAFFIC.travelers.length >= 3) return false;
  const dir = forceDir !== null ? forceDir : (Math.random() < 0.5 ? 1 : -1);
  // Prefer already-loaded patron/hero sheets so travelers never pop in invisible
  const loadedPool = ROAD_TRAVELER_KEYS.filter(k => !!LOADED_ASSETS[k]);
  const pool = loadedPool.length ? loadedPool : ["Patron_1_Male", "Patron_1_Female"];
  const assetKey = pool[Math.floor(Math.random() * pool.length)];
  const farSide = Math.random() < 0.52;
  const willPause = Math.random() < 0.45;
  ROAD_TRAFFIC.travelers.push({
    assetKey, dir,
    x: startX !== null ? startX : (dir > 0 ? -42 : 1002),
    laneOffset: farSide ? (-20 - Math.random() * 6) : (14 + Math.random() * 5),
    scale: farSide ? 0.85 : 0.94, // Balanced against renderHeight=96 to preserve exact 1.5x Courtyard doorway scale!
    speed: 23 + Math.random() * 8,
    dist: Math.random() * 30,
    pauseX: willPause ? (365 + Math.random() * 95) : -999,
    pauseTimer: 0,
    pausedDone: false,
    seed: Math.floor(Math.random() * 100)
  });
  return true;
}

function drawRoadVehicle(ctx, v, now, todId) {
  const cfg = ROAD_VEHICLE_CFG[v.kind];
  const bodyImg  = LOADED_ASSETS[cfg.bodyKey];
  const wheelImg = LOADED_ASSETS[cfg.wheelKey];
  const horseImg = LOADED_ASSETS.Road_DraftHorse;
  if (!bodyImg || !horseImg) return;

  const s = (cfg.drawW / cfg.srcW) * v.scale;
  const drawW = cfg.srcW * s;
  const drawH = cfg.srcH * s;
  const rearLocalX  = cfg.rearWheel.x * s;
  const frontLocalX = cfg.frontWheel.x * s;
  const horseLocalX = cfg.horseDist * s;
  const midLocalX   = (rearLocalX + horseLocalX) * 0.5;

  // Dual-axle exact road surface contact points (tracks curved/angled Courtyard road cleanly!)
  const halfSpan = (horseLocalX - rearLocalX) * 0.5;
  const xBack  = v.x - v.dir * halfSpan;
  const xAhead = v.x + v.dir * halfSpan;
  const yBack  = getCourtyardRoadY(xBack)  + v.laneOffset;
  const yAhead = getCourtyardRoadY(xAhead) + v.laneOffset;
  const cx = (xBack + xAhead) * 0.5;
  const cy = (yBack + yAhead) * 0.5;
  // Local pitch angle when facing RIGHT (note: if mirrored dir=-1, flip pitch sign inside flipped space!)
  const worldSlope = Math.atan2(yAhead - yBack, Math.abs(xAhead - xBack));

  // Organic cobblestone chassis spring bounce (wheels stay glued to the ground!)
  const chassisBob = Math.sin(v.dist * 0.32) * 0.65 + Math.sin(v.dist * 0.71) * 0.30;
  const horseBob   = Math.abs(Math.sin(v.dist * 0.145)) * -1.1;

  ctx.save();
  ctx.translate(cx, cy);
  if (v.dir < 0) ctx.scale(-1, 1);
  ctx.rotate(worldSlope);

  // Origin (0,0) in local rotated space = exact ground contact midpoint between rear wheel & horse hooves!
  const xOff = -midLocalX;

  // 1. Soft grounded contact shadows on the road beneath wheels & trotting horse
  ctx.fillStyle = "rgba(18, 12, 6, 0.34)";
  ctx.beginPath();
  ctx.ellipse(xOff + (rearLocalX + frontLocalX) * 0.5, 1.5, (frontLocalX - rearLocalX) * 0.64, 5.5 * v.scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(xOff + horseLocalX, 1.5, 25 * v.scale, 4.8 * v.scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. 6-Frame Animated Trotting Draft Horse hitched cleanly between the shafts!
  const hCellW = (horseImg.width || horseImg.naturalWidth) / 6;
  const hCellH = (horseImg.height || horseImg.naturalHeight);
  const frameIdx = Math.floor(v.dist * 0.112) % 6;
  const hDraw = 76 * v.scale;
  // Grounded hoof baseline inside 256x256 cell planted cleanly on the wheel dirt line
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    horseImg,
    frameIdx * hCellW, 0, hCellW, hCellH,
    xOff + horseLocalX - hDraw * 0.50, -hDraw * 0.918 + horseBob, hDraw, hDraw
  );

  // 3. Vehicle Chassis Body (with gentle cobblestone spring suspension bob!)
  ctx.drawImage(bodyImg, xOff, -drawH + chassisBob, drawW, drawH);

  // 4. Crisp Leather Reins connecting Driver's Hands -> Horse's Bridle Bit!
  const hx0 = xOff + cfg.hands.x * s;
  const hy0 = -drawH + cfg.hands.y * s + chassisBob;
  const hx1 = xOff + horseLocalX + 23 * v.scale;
  const hy1 = -44 * v.scale + horseBob;
  ctx.strokeStyle = "#2c1408";
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(hx0, hy0);
  ctx.quadraticCurveTo((hx0 + hx1) * 0.5, Math.max(hy0, hy1) + 4.5 * v.scale, hx1, hy1);
  ctx.stroke();

  // 5. Mathematically-Synced Rotating Pixel-Art Spoked Wheels (ZERO slip: angle = dist / radius!)
  if (wheelImg) {
    const drawWheel = (wCfg) => {
      const wx = xOff + wCfg.x * s;
      const wy = -drawH + wCfg.y * s;
      const wr = wCfg.r * s;
      const angle = v.dist / Math.max(6, wr);
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(angle);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(wheelImg, -wr * 1.07, -wr * 1.07, wr * 2.14, wr * 2.14);
      ctx.restore();
    };
    drawWheel(cfg.rearWheel);
    drawWheel(cfg.frontWheel);
  }

  // Record world lantern position so warm halos glow cleanly ON TOP of night/dusk ambient tint!
  if (cfg.lantern) {
    const lx = xOff + cfg.lantern.x * s;
    const ly = -drawH + cfg.lantern.y * s + chassisBob;
    const cosA = Math.cos(worldSlope), sinA = Math.sin(worldSlope);
    const rx = lx * cosA - ly * sinA;
    const ry = lx * sinA + ly * cosA;
    v._lanternWorld = {
      x: cx + (v.dir < 0 ? -rx : rx),
      y: cy + ry,
      r: (cfg.lantern.radius || 36) * v.scale
    };
  } else {
    v._lanternWorld = null;
  }

  ctx.restore();
}

function stepAndDrawCourtyardTraffic(ctx, dt, now, isTitle = false, todId = "morning") {
  ensureRoadTrafficAssets();
  const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));

  // Spawn 1-2 passing horse-drawn wagons/carriages per minute (28-44s cadence)
  ROAD_TRAFFIC.nextVehicleTimer -= safeDt;
  if (ROAD_TRAFFIC.nextVehicleTimer <= 0) {
    spawnRoadVehicle();
    ROAD_TRAFFIC.nextVehicleTimer = 28 + Math.random() * 16;
  }

  // Spawn occasional walking patrons/heroes strolling along the road verge (10-18s cadence)
  ROAD_TRAFFIC.nextTravelerTimer -= safeDt;
  if (ROAD_TRAFFIC.nextTravelerTimer <= 0) {
    spawnRoadTraveler();
    ROAD_TRAFFIC.nextTravelerTimer = 10 + Math.random() * 8;
  }

  // Advance vehicles & emit soft road dust puffs behind hooves and rear wheel
  for (let i = ROAD_TRAFFIC.vehicles.length - 1; i >= 0; i--) {
    const v = ROAD_TRAFFIC.vehicles[i];
    const step = v.speed * safeDt;
    v.x += v.dir * step;
    v.dist += step;
    v.dustTimer -= safeDt;
    if (v.dustTimer <= 0 && !SPRITE_RENDER_CFG.reducedEffects && v.x > -40 && v.x < 1000) {
      v.dustTimer = 0.24 + Math.random() * 0.18;
      const rearX = v.x - v.dir * 46 * v.scale;
      const rearY = getCourtyardRoadY(rearX) + v.laneOffset;
      ROAD_TRAFFIC.dust.push({
        x: rearX + (Math.random() - 0.5) * 8,
        y: rearY - 1,
        vx: -v.dir * (6 + Math.random() * 8),
        vy: -(5 + Math.random() * 7),
        r: 2.5 + Math.random() * 2.5,
        life: 0.75 + Math.random() * 0.45,
        maxLife: 1.2
      });
    }
    if ((v.dir > 0 && v.x > 1245) || (v.dir < 0 && v.x < -285)) {
      ROAD_TRAFFIC.vehicles.splice(i, 1);
    }
  }

  // Advance walking road travelers (with natural occasional pause to admire The Cobalt Chicken!)
  for (let i = ROAD_TRAFFIC.travelers.length - 1; i >= 0; i--) {
    const tr = ROAD_TRAFFIC.travelers[i];
    if (tr.pauseTimer > 0) {
      tr.pauseTimer -= safeDt;
    } else {
      const step = tr.speed * safeDt;
      tr.x += tr.dir * step;
      tr.dist = (tr.dist || 0) + step;
      if (!tr.pausedDone && Math.abs(tr.x - tr.pauseX) < 4) {
        tr.pausedDone = true;
        tr.pauseTimer = 1.8 + Math.random() * 1.4;
      }
    }
    if ((tr.dir > 0 && tr.x > 1025) || (tr.dir < 0 && tr.x < -65)) {
      ROAD_TRAFFIC.travelers.splice(i, 1);
    }
  }

  // Draw soft rising dust puffs behind wheels & hooves
  for (let i = ROAD_TRAFFIC.dust.length - 1; i >= 0; i--) {
    const d = ROAD_TRAFFIC.dust[i];
    d.life -= safeDt;
    if (d.life <= 0) { ROAD_TRAFFIC.dust.splice(i, 1); continue; }
    d.x += d.vx * safeDt;
    d.y += d.vy * safeDt;
    d.r += 4.2 * safeDt;
    const a = Math.max(0, (d.life / d.maxLife) * 0.28);
    ctx.save();
    ctx.fillStyle = `rgba(218, 196, 158, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Y-Sort ALL road vehicles & pedestrians cleanly so Near Lane overlaps Far Lane naturally!
  const roadQueue = [];
  ROAD_TRAFFIC.vehicles.forEach(v => {
    const fy = getCourtyardRoadY(v.x) + v.laneOffset;
    roadQueue.push({ footY: fy, draw: () => drawRoadVehicle(ctx, v, now, todId) });
  });
  ROAD_TRAFFIC.travelers.forEach(tr => {
    const fy = getCourtyardRoadY(tr.x) + tr.laneOffset;
    const clk = tr.pauseTimer > 0 ? 12 : (tr.dir > 0 ? 3 : 9);
    const pose = tr.pauseTimer > 0 ? "idle" : "strolling";
    roadQueue.push({
      footY: fy,
      draw: () => {
        if (typeof drawCharacterSprite === "function") {
          drawCharacterSprite(ctx, tr.assetKey, tr.x, fy, clk, pose, tr.dist || tr.seed, tr.scale, false);
        }
      }
    });
  });
  roadQueue.sort((a, b) => a.footY - b.footY);
  roadQueue.forEach(item => item.draw());

  // Foreground Roadside Bushes & Ferns Overlay (vehicles & travelers emerge seamlessly from behind hedges!)
  const folImg = LOADED_ASSETS.Courtyard_RoadFoliage;
  if (folImg) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(folImg, 0, 0, 960, 450);
  }

  // Subtle atmospheric TOD integration so traffic & bushes sit naturally inside Dusk/Night/Dawn lighting
  const roadTint = todId === "night"  ? "rgba(10, 18, 48, 0.36)"
                 : todId === "dusk"   ? "rgba(56, 24, 58, 0.24)"
                 : todId === "golden" ? "rgba(180, 98, 28, 0.12)"
                 : todId === "dawn"   ? "rgba(120, 74, 96, 0.14)"
                 : null;
  if (roadTint) {
    ctx.save();
    const fadeG = ctx.createLinearGradient(0, 275, 0, 325);
    fadeG.addColorStop(0, "rgba(0,0,0,0)");
    fadeG.addColorStop(1, roadTint);
    ctx.fillStyle = fadeG;
    ctx.fillRect(0, 275, 960, 50);
    ctx.fillStyle = roadTint;
    ctx.fillRect(0, 325, 960, 125);
    ctx.restore();
  }

  // Warm Glowing Carriage & Wagon Lantern Halos shining cleanly THROUGH Dusk/Night atmosphere!
  if (todId === "dusk" || todId === "night" || todId === "dawn" || todId === "golden") {
    const intensity = todId === "night" ? 0.62 : (todId === "dusk" ? 0.44 : 0.24);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ROAD_TRAFFIC.vehicles.forEach(v => {
      if (!v._lanternWorld) return;
      const { x: lx, y: ly, r } = v._lanternWorld;
      const flicker = 0.94 + 0.06 * Math.sin(now * 9.5 + v.dist * 0.2);
      const lGlow = ctx.createRadialGradient(lx, ly, 2, lx, ly, r * flicker);
      lGlow.addColorStop(0, `rgba(255, 232, 148, ${(intensity * flicker).toFixed(3)})`);
      lGlow.addColorStop(0.45, `rgba(255, 174, 62, ${(intensity * 0.45 * flicker).toFixed(3)})`);
      lGlow.addColorStop(1, "rgba(255, 130, 24, 0)");
      ctx.fillStyle = lGlow;
      ctx.beginPath();
      ctx.arc(lx, ly, r * flicker, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
}
