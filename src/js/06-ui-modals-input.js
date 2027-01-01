/* ============================================================================
   MODULE 6: PROGRESSIVE UI, MODALS, ONBOARDING, SHORTCUTS & 60FPS BOOT LOOP
   ============================================================================ */

let lastHudHash = "";
let bandAuditionTimer = null;
let bandAuditionId = null;
let bandAuditionStep = 0;

function stopBandAudition() {
  if (bandAuditionTimer) { clearInterval(bandAuditionTimer); bandAuditionTimer = null; }
  if (typeof SoundEngine !== "undefined" && SoundEngine.auditionKey) {
    const prevKey = SoundEngine.auditionKey;
    SoundEngine.auditionKey = null;
    const prevPlayer = SoundEngine.bgmPlayers && SoundEngine.bgmPlayers[prevKey];
    if (prevPlayer) {
      try { prevPlayer.pause(); prevPlayer.currentTime = 0; } catch (e) {}
      if (SoundEngine.bgmVol) SoundEngine.bgmVol[prevKey] = 0;
    }
    if (SoundEngine.bgmActiveKey === prevKey) SoundEngine.bgmActiveKey = null;
  }
  bandAuditionId = null;
  bandAuditionStep = 0;
}

function toggleBandAudition(bandId) {
  if (bandAuditionId === bandId) {
    stopBandAudition();
    if (isDashTabOpen("bands")) renderBandModal();
    return;
  }
  stopBandAudition();
  const trackKey = "band_" + bandId;
  const hasMp3 = (typeof SOUNDTRACK_FILES !== "undefined" && !!SOUNDTRACK_FILES[trackKey]);
  const song = (typeof BAND_SONGS !== "undefined" && BAND_SONGS[bandId]) ? BAND_SONGS[bandId] : null;
  if (!hasMp3 && !song) return;

  bandAuditionId = bandId;
  bandAuditionStep = 0;
  SoundEngine.muted = false;
  SoundEngine.audioUnlocked = true;
  SoundEngine.resume();

  const startSynthFallback = () => {
    if (!song || bandAuditionId !== bandId) return;
    SoundEngine.auditionKey = null;
    SoundEngine.playBandStep(bandId, bandAuditionStep++);
    bandAuditionTimer = setInterval(() => {
      if (!bandAuditionId || !isDashTabOpen("bands")) {
        stopBandAudition();
        return;
      }
      SoundEngine.playBandStep(bandAuditionId, bandAuditionStep++);
    }, Math.round(song.stepSec * 1000));
  };

  if (hasMp3 && typeof SoundEngine.getOrCreateBgm === "function") {
    const player = SoundEngine.getOrCreateBgm(trackKey);
    if (player) {
      // Immediately pause other BGM tracks so the auditioned band plays crystal-clear
      Object.keys(SoundEngine.bgmPlayers || {}).forEach(k => {
        if (k !== trackKey && SoundEngine.bgmPlayers[k]) {
          try { SoundEngine.bgmPlayers[k].pause(); } catch (e) {}
          if (SoundEngine.bgmVol) SoundEngine.bgmVol[k] = 0;
        }
      });
      const mVolMult = (typeof META !== "undefined" && typeof META.musicVol === "number") ? META.musicVol : 0.78;
      const audVol = Math.max(0.25, Math.min(1, 0.54 * Math.max(0.45, mVolMult)));
      SoundEngine.auditionKey = trackKey;
      SoundEngine.bgmActiveKey = trackKey;
      if (SoundEngine.bgmVol) SoundEngine.bgmVol[trackKey] = audVol;
      try {
        player.currentTime = 0;
        player.volume = audVol;
      } catch (e) {}
      const p = player.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          if (bandAuditionId === bandId) startSynthFallback();
        });
      }
      if (typeof showNowPlayingToast === "function" && typeof SOUNDTRACK_TITLES !== "undefined" && SOUNDTRACK_TITLES[trackKey]) {
        showNowPlayingToast(SOUNDTRACK_TITLES[trackKey]);
      }
    } else {
      startSynthFallback();
    }
  } else {
    startSynthFallback();
  }

  if (isDashTabOpen("bands")) renderBandModal();
}

let pendingConfirmAction = null;
function openConfirmModal(opts) {
  const modal = document.getElementById("modal-confirm");
  if (!modal) {
    if (opts && typeof opts.onConfirm === "function") opts.onConfirm();
    return;
  }
  const titleEl = document.getElementById("confirm-title");
  const bodyEl = document.getElementById("confirm-body");
  const okBtn = document.getElementById("btn-confirm-ok");
  const cancelBtn = document.getElementById("btn-confirm-cancel");
  if (titleEl) titleEl.textContent = (opts && opts.title) || "⚠️ Are You Sure?";
  if (bodyEl) bodyEl.innerHTML = (opts && opts.body) || "Confirm this action?";
  if (okBtn) okBtn.textContent = (opts && opts.confirmLabel) || "Confirm";
  if (cancelBtn) cancelBtn.textContent = (opts && opts.cancelLabel) || "Cancel";
  pendingConfirmAction = (opts && typeof opts.onConfirm === "function") ? opts.onConfirm : null;
  SoundEngine.playSFX("click");
  modal.classList.add("open");
}
function closeConfirmModal() {
  pendingConfirmAction = null;
  const modal = document.getElementById("modal-confirm");
  if (modal) modal.classList.remove("open");
}

const TUTORIAL_ORDER = [
  "controls_tour",
  "setting_prices",
  "pantry_brewing",
  "pouring_streaks",
  "vips_brawls",
  "guild_missions",
  "campus_upgrades",
  "suspicion_patrols",
  "stage_bands",
  "forge_blacksmith",
  "stables_breeding",
  "secret_society",
  "recon_finale",
  "legendary_quests"
];

const TUTORIAL_POPUPS = {
  controls_tour: {
    kicker: "DAY 1 · TAVERN & COURTYARD CONTROLS",
    title: "Your Bar & Courtyard Buttons",
    caption: "Live Demo: Switch between Taproom & Courtyard, open Chalkboard or Menu, and launch crisp 30s shifts!",
    body: "Everything at <b>The Cobalt Chicken</b> lives around the edges of the scene so the room stays wide open. Each day starts in calm <b>12:00 PM Setup</b> until you open the doors for a crisp <b>30-second shift</b> (running until <b>Midnight</b>).",
    steps: [
      "<b>📋 Dashboard [D] &amp; 🍺 Chalkboard [M]:</b> Open your unified <b>Dashboard</b> for your Daily &amp; Weekly Checklist, Chalkboard pricing/brewing, Guild, Missions, Upgrades, Bands, Society &amp; Map all in one tabbed view!",
      "<b>Bottom-Left Room Stack:</b> Switch cleanly between <b>Tavern [1]</b>, <b>Yard [2]</b> (Courtyard), and later <b>Sanctum [3]</b>.",
      "<b>Top-Right Open Bar &amp; ☰ Menu:</b> Tap the green <b>Open Bar</b> / red <b>End Shift</b> button up top (safe from accidental room taps!) and keep an eye on your left-side <b>Morning Prep Checklist</b> during 12:00 PM Setup."
    ],
    tip: "<b>Pro Tip:</b> Click any hero, guest, Bar Staff member, or memorial candle right on the canvas to inspect their stats and status live."
  },
  setting_prices: {
    kicker: "DAY 1 · PRICE DISCOVERY",
    title: "How to Set Prices",
    caption: "Live Demo: New items arrive unpriced (??g) — dial in a price, then watch guest reactions to find the Fair Sweet Spot!",
    body: "Every new drink and food recipe arrives <b>unpriced (??g)</b> so you can discover its hidden fair market value yourself. You must set an initial price before brewing or adding it to your board.",
    steps: [
      "Open <b>🍺 Chalkboard [M]</b> and type a number directly into the <b>??g</b> box — or tap <b>-5 / -1 / +1 / +5</b> — to set your starting price.",
      "Serve patrons and watch the reaction above their head: <b>🤩 Cheap</b> (raise it), <b>😊 Fair Sweet Spot</b> (best profit + <b>+15% Bonus Tip</b>!), <b>😒 Pricey</b>, or <b>😡 Outrageous</b>.",
      "Too high? Open <b>🍺 Chalkboard [M]</b> <b>mid-shift</b> — the shift pauses automatically so you can drop prices immediately!"
    ],
    tip: "<b>Pro Tip:</b> Every price you test is pinned automatically on the recipe's <b>Price Discovery Bar</b> so you never lose track."
  },
  pantry_brewing: {
    kicker: "DAY 1 · REGIME TRADE EMBARGO & BREWING",
    title: "Foraging & Brewing Under the Embargo",
    caption: "Live Demo: Gather ingredients via Missions & Herb Garden, brew +8 ready batches, toggle Auto-Brew & avoid Swill!",
    body: "Under High Marshal Varek's <b>Regime Trade Embargo</b>, wholesale ingredient wagons are banned — you <b>cannot buy ingredients with gold</b>. Keep your pantry stocked through <b>Forage Missions</b>, <b>Supply Raids</b>, and your <b>Herb Garden</b>! Both <b>🌸 Spring</b> &amp; <b>🍂 Autumn</b> add <b>+1 Forage Yield</b>.",
    steps: [
      "Inside <b>🍺 Chalkboard [M]</b>, each recipe shows your raw Pantry count, ready servings, and yield (e.g., <b>+8 per Hops</b>).",
      "Once the Guild opens on Day 2, send heroes on <b>Forage Contracts</b> (<b>1–3+ units</b> by Trait Match), <b>Risky Dailies (+1)</b>, and <b>Weekly Expeditions (+3–4)</b>, or station a hero in the <b>Herb Garden</b>!",
      "Tap <b>Brew +8</b> / <b>Prep +8</b> (once priced!) or check <b>Auto-Brew on Empty</b> to auto-brew mid-shift whenever raw ingredients are on hand."
    ],
    tip: "<b>Warning:</b> If you run out of both ready stock and Pantry ingredients, the bar flashes red and serves <b>⚠️ Swill (1g, 0 tips)</b> — send Foragers every morning!"
  },
  pouring_streaks: {
    kicker: "LIVE SERVICE · POURING & STREAKS",
    title: "Hold to Pour, Targeting & Fever",
    caption: "Live Demo: Hold SPACE or the Pour button, release in Green/Gold, click any guest to serve them first, and build Fever!",
    body: "When guests arrive at a barstool, table, or standing spot, their circular order medallion pops up with a draining patience ring. Serve them cleanly before patience runs out!",
    steps: [
      "<b>Hold to Pour:</b> Press &amp; hold <b>SPACE</b>, the bottom-right <b>Pour</b> button, or directly on a waiting patron — release in <b>Green (GOOD +10%)</b> or <b>Gold (PERFECT +25% + Intel!)</b>.",
      "<b>Pick Who Goes First:</b> Click or tap any waiting guest (seated or standing) to lock onto them and serve them ahead of the queue — essential for patrols &amp; impatient guests.",
      "<b>🔥 Fever Streaks &amp; Tap Upgrades:</b> Chain <b>3+ Good/Perfect</b> pours for rising tip multipliers! Upgrade to the <b>Brass Tap</b> (2× Green, +50% Gold) and <b>Alchemist Tap</b> (100% Green, +50% more Gold) — and unlock luxury <b>Full Bar Staff</b> late game."
    ],
    tip: "<b>Pro Tip:</b> Releasing too early gives an OK pour; holding past 92% overflows the mug and resets your Fever streak."
  },
  vips_brawls: {
    kicker: "TAVERN EVENTS · VIPS & BRAWLS",
    title: "VIP Regulars & Barroom Brawls",
    caption: "Live Demo: Serve glowing ★ VIP guests for loyalty gifts & click barroom brawls immediately to restore order!",
    body: "As word of The Cobalt Chicken spreads, recurring <b>★ VIP Regulars</b> drop in with generous gifts — and rowdy drunks occasionally spark a <b>Barroom Brawl</b>.",
    steps: [
      "<b>★ VIP Regulars:</b> Look for the golden glow and <b>★ VIP</b> badge above their head. Serving them at a Fair or Cheap price builds loyalty and triggers top-banner <b>VIP Gifts</b> (gold, herbs, or Intel).",
      "<b>🥊 Barroom Brawls:</b> When two patrons start throwing punches on the floor, <b>click or tap the fight</b> right away to break it up!",
      "<b>Keep the Peace:</b> Stopping a brawl earns bonus gold and cools <b>-1 Suspicion</b> (once per week on Easy–Hard); ignoring it drives nearby patrons out the door."
    ],
    tip: "<b>Pro Tip:</b> Click a ★ VIP guest to prioritize serving them before their patience ring runs low!"
  },
  guild_missions: {
    kicker: "DAY 2 · THE ADVENTURERS GUILD",
    title: "Recruiting & Sending Missions",
    caption: "Live Demo: Hire recruits, match Hero Traits & Synergies on contracts, and staff Courtyard stations!",
    body: "<b>The Adventurers Guild</b> operates from your back booth — hiring heroes to forage free Pantry stock, earn gold &amp; Intel, and train for the rebellion.",
    steps: [
      "Open <b>☰ Menu → Guild [G] → Recruits</b> to interview and hire adventurers across 10 classes (1 hire per day; fresh board every Sunday).",
      "Open <b>Missions</b>, pick a <b>Daily</b> or <b>Weekly</b> contract, tap hero chips to pick your best match (<b>✓ Trait Match +15%</b>, avoid <b>🚨 Hazard Clash -25%</b>), and hit <b>Dispatch</b> — Forge &amp; Stables upgrades boost every mission automatically!",
      "Assign idle heroes to <b>Taproom Floor</b>, <b>Herb Garden</b>, <b>Forge</b>, or <b>Stables</b> stations for nightly XP, gold, and free ingredients!"
    ],
    tip: "<b>Pro Tip:</b> Heroes gain permanent <b>Veteran Epithets</b> (+3% at 3 wins, <b>★ Legend +6%</b> at 6+ wins/Lv.8+) and <b>+5% Squad Camaraderie</b> on 2-hero ops!"
  },
  campus_upgrades: {
    kicker: "MODULAR RENOVATIONS & CAMPUS WINGS",
    title: "Renovating Piece-by-Piece & Campus Wings",
    caption: "Live Demo: Upgrade Taproom & Exterior pieces, widen your pour zones with Brass/Alchemist Taps & unlock endgame Bar Staff!",
    body: "Reinvest tavern profits during <b>12:00 PM Setup</b> to transform every corner of The Cobalt Chicken piece by piece — every renovation visibly upgrades the art and adds permanent bonuses!",
    steps: [
      "<b>🍺 Taproom (18 Pieces) &amp; 🏡 Exterior (8 Pieces):</b> Open <b>☰ Menu → Upgrades [U]</b> to patch walls, hang lanterns, lay cobalt carpet, pave the cobblestone road, raise street lamps &amp; install a slate-copper roof — each adds permanent <b>Tip %</b> and builds <b>Tavern Renown (I → V)</b>.",
      "<b>Draft Taps &amp; Endgame Bar Staff:</b> At <b>Renown II</b>, install the <b>Brass Tap</b> (<b>2× Green</b>, <b>+50% Gold</b> pour zones). At <b>Renown III</b>, upgrade to the <b>Alchemist Tap</b> (<b>100% Green bar</b> &amp; <b>+50% wider Gold</b>). Late-game at <b>Renown IV+</b>, save up for luxury <b>Full Bar Staff</b> to fully automate service!",
      "<b>Wings &amp; 🌹 Sanctum:</b> Build the <b>Music Stage</b> (Week 2+), <b>Blacksmith Forge</b>, and <b>Warhorse Stables</b> (Renown II+). At Renown III (or unbolting the <b>Secret Upstairs Panel</b> at 7+ pieces), unlock <b>8 Sanctum Renovations</b> for massive endgame Coup &amp; Cover perks!"
    ],
    tip: "<b>Visual Polish:</b> Both your Barkeep and Full Bar Staff upgrade into finer tavern attire automatically as your Tavern Renown climbs (I–II → III–IV → V)!"
  },
  suspicion_patrols: {
    kicker: "TAVERN RENOWN II (4 PIECES) · COVERT HEAT",
    title: "How Suspicion & Patrols Work",
    caption: "Live Demo: Watch the 0–10 Ruby Eye gauge, keep prices fair, and prioritize Red Banner Soldiers once they arrive at Renown III!",
    body: "Now that your tavern has reached <b>Tavern Renown II (4 Renovations)</b>, High Marshal Varek's informers have started watching your road. Keep the <b>Ruby Eye</b> below 10/10 or face a Garrison Raid!",
    steps: [
      "<b>What Raises Suspicion:</b> Gouging guests with <b>😡 Outrageous prices</b>, launching high-heat covert missions, or letting uniformed patrols walk out unserved.",
      "<b>Red Banner Soldiers (Tavern Renown III+):</b> Uniformed soldiers appear with a pulsing <b>Red Shield Crest</b>. Click them to serve them first (or let your Bar Staff prioritize them) — letting a soldier walk out adds <b>+1 Suspicion</b>!",
      "<b>Cooling Heat:</b> Run <b>Counter-Intel</b> missions, keep prices Fair, stop brawls, build the upstairs <b>Smokeless Signal Hearth</b> (-1/week), and pick cover-preserving options in weekly events."
    ],
    tip: "<b>Warning:</b> Hitting <b>10/10 Suspicion</b> triggers a devastating Regime Raid that ends your campaign — never leave overpriced items up mid-shift!"
  },
  stage_bands: {
    kicker: "LIVE MUSIC STAGE BUILT",
    title: "Booking Weekend Bands",
    caption: "Live Demo: Tap the carved 🎸 Book Band button right on your Stage to audition & hire Thu–Sat performers!",
    body: "Your right-wall <b>Music Stage</b> is open! Each week brings 3 touring bands with their own original music and shift-wide tavern buffs.",
    steps: [
      "Tap the <b>🎸 Book Band</b> button directly on your empty stage (Sun–Thu) to preview each act and hit <b>▶ Audition</b> to hear their theme.",
      "Booked bands perform automatically every <b>Thursday, Friday &amp; Saturday</b> shift — the button hides while they play and returns Sunday!",
      "Check the band's buff (extra <b>Tips</b>, <b>Intel</b>, or <b>Price Tolerance</b>) to plan big weekend rushes."
    ],
    tip: "<b>Pro Tip:</b> Building the Music Stage also unlocks the <b>Bard</b> class on your Sunday Recruit board!"
  },
  forge_blacksmith: {
    kicker: "COURTYARD BLACKSMITH BUILT",
    title: "Blacksmith Forge & Hero Gear",
    caption: "Live Demo: Upgrade your Courtyard Forge (Lv.1 → Lv.3) for permanent +5% / +10% / +15% mission odds across every hero!",
    body: "Your <b>Courtyard Blacksmith</b> arms every Guild and Secret Society operative with stronger steel, permanently raising mission success odds.",
    steps: [
      "<b>Stage 1 (+5%):</b> Active immediately on every Daily, Weekly, Recon, and Finale mission!",
      "<b>Stage 2 (+10%) &amp; Stage 3 (+15%):</b> Unlock higher Forge tiers by completing special <b>Forge Unlock Contracts</b> on your Weekly Mission Board at Tavern Renown III and V.",
      "Assign an idle hero (especially a <b>Smith</b>) to the <b>Forge Station</b> for extra gold and XP while watching sparks fly in the Courtyard!"
    ],
    tip: "<b>Pro Tip:</b> Reaching Forge Lv.3 (+15% to all ops) is one of the strongest late-game multipliers for the Week 12 Coup Finale."
  },
  stables_breeding: {
    kicker: "COURTYARD STABLES BUILT",
    title: "Courtyard Stables & Faster, Safer Ops",
    caption: "Live Demo: Upgrade Courtyard Stables (Stage 1 → Stage 3) to slash Casualty Risk, speed up Missions & heal Heroes faster!",
    body: "Your <b>Courtyard Stables</b> are a permanent global passive wing — like the Forge, but built for speed, survival, and mounted operatives (no horse micromanagement!).",
    steps: [
      "<b>Stage 1 — Courtyard Stables (Renown II):</b> Permanently cuts global Mission Casualty Risk by <b>-15%</b>, grants Knights &amp; Cavaliers an automatic <b>+5% Mounted Bond</b>, and unlocks the <b>Stables Station</b>.",
      "<b>Stage 2 — Relay Post (Renown III):</b> Cuts all multi-day Weekly, Chain, Recon &amp; Legendary Mission travel times by <b>-1 Day</b> (min 1d) and deepens Casualty protection to <b>-25%</b> (<b>+7% Mounted Bond</b>).",
      "<b>Stage 3 — Royal Post-House (Renown V):</b> Cuts Casualty Risk by <b>-35%</b>, heals injured heroes <b>2× faster</b> (2 days recovered per night!), and raises Mounted Bond to <b>+10%</b>!"
    ],
    tip: "<b>Pro Tip:</b> Building Stables also unlocks elite mounted classes — <b>Knights &amp; Cavaliers</b> — on your Sunday Recruit board!"
  },
  secret_society: {
    kicker: "TAVERN RENOWN III · UPSTAIRS SANCTUM",
    title: "Petal & Thorn — The Thornbound",
    caption: "Live Demo: Swear 5 Lv.6+ heroes in as Thornbound, renovate the Sanctum war room & rally Kingdom Influence!",
    body: "Vespera has unbolted the upstairs war room. The Guild was always a cover — now you must swear in 5 elite <b>Thornbound</b>, upgrade the Sanctum, and stir the realm toward revolution.",
    deadVesperaBody: "Following the hidden key and sealed plans Vespera left behind, you have unbolted the upstairs war room. Swear in 5 elite <b>Thornbound</b>, upgrade the Sanctum, and stir the realm to finish what she began.",
    steps: [
      "Switch to <b>Sanctum [3]</b> or open <b>☰ Menu → Society [S]</b> to swear <b>Lv.6+ operatives</b> in as <b>Thornbound</b> (5 seats, up to 2 initiations per week) — unlocking lucrative Society Weeklies &amp; +10% on Capital Recon!",
      "Open <b>Upgrades [U] → 🌹 Sanctum</b> to build <b>8 modular war-room upgrades</b> (Smokeless Hearth, Cipher Ledger, War Map &amp; Obsidian Table) for up to <b>+20% Starting Coup Odds</b>, passive Intel, and weekly heat cooling!",
      "Open the <b>Kingdom Map [K]</b> to track regional sentiment — shifting districts from <b>🚩 Regime Fear</b> → <b>🔥 Restless Whispers</b> → <b>🌹 Ready to Rise</b> directly raises your Coup Probability!"
    ],
    tip: "<b>Note:</b> Fallen Thornbound are honored with clickable memorial candles along the Sanctum bench — and grant surviving squadmates a <b>🕯️ For the Fallen</b> morale boost."
  },
  recon_finale: {
    kicker: "ENDGAME · RECON & WEEK 12 COUP",
    title: "Capital Recon & Coup Finale",
    caption: "Live Demo: Complete Week 4 & Week 6 Recon (4 Intel each) to expose the Regime, then push Coup Odds to 85%+!",
    body: "The final stretch of your 12-week campaign is decided by intelligence, Sanctum upgrades, Kingdom Influence, and your 5 sworn <b>Thornbound</b> during the <b>Night of the Cobalt Rose</b>.",
    steps: [
      "<b>Week 4 Recon (4 Intel):</b> Reveals the Regime's <b>Key Strength Trait</b> (+15% odds across all Finale Coup Ops). Thornbound operatives gain <b>+10%</b>!",
      "<b>Week 6 Recon (4 Intel):</b> Exposes the Regime's <b>Finale Hazard Weakness</b> so you can build &amp; train a clash-free Thornbound roster in time for Week 12.",
      "<b>Week 12 Finale:</b> The taproom bars its doors for 7 days of <b>14 Coup Ops</b> (2 per day, 1-day rest cooldown per hero). Push <b>Overthrow Probability to 85%+</b> to topple Varek decisively!"
    ],
    tip: "<b>Pro Tip:</b> Keep at least 5 healthy Thornbound rotating — and stack Sanctum Renovations &amp; Forge Lv.3 for maximum Coup odds."
  },
  legendary_quests: {
    kicker: "RARE DISCOVERY · 5-PART LEGENDARY CHAIN",
    title: "Rare Legendary Class Quests",
    caption: "Live Demo: Complete all 5 escalating stages with your veteran hero to forge a legendary endgame Relic!",
    body: "A rare <b>5-Part Legendary Quest</b> has appeared on your Mission Board! Clean-trait veteran heroes (Lv.5+ with 2+ wins, Renown III+, Weeks 4–10) can uncover one — and at most <b>one relic</b> can be earned per 12-week run.",
    steps: [
      "Look for the gilded <b>Legendary Quest Banner</b> at the top of <b>Missions</b> — only a matching class hero (or Vespera for her hidden chain) can lead each stage.",
      "Complete <b>Parts I through V</b> in order. Later stages unlock campus requirements and an optional <b>Part IV Tactical Boost</b> (gold + Intel) to slash risk.",
      "Finishing Part V permanently awards a <b>Legendary Relic</b> granting massive Finale Coup bonuses and unique tactical passives!"
    ],
    tip: "<b>Warning:</b> These quests are rare and dangerous — heal injuries, upgrade your Forge, and bring your best veteran!"
  }
};

let activeTutorialId = null;
let tutBrowseMode = false;
let tutDemoRaf = null;
let tutDemoStart = 0;
let lastStoryDispatchKey = null;
const tutorialQueue = [];

function isLegendaryTutorialUnlocked() {
  if (S && S.legendary && (S.legendary.active || (S.legendary.completed && S.legendary.completed.length > 0))) return true;
  if (S && S.seenTutorials && S.seenTutorials.legendary_quests) return true;
  if (META && META.artifacts && Object.keys(META.artifacts).length > 0) return true;
  return false;
}

function getBrowsableTutorialOrder() {
  return TUTORIAL_ORDER.filter(id => id !== "legendary_quests" || isLegendaryTutorialUnlocked());
}

function stopTutorialDemoLoop() {
  if (tutDemoRaf) { cancelAnimationFrame(tutDemoRaf); tutDemoRaf = null; }
}

function startTutorialDemoLoop() {
  stopTutorialDemoLoop();
  tutDemoStart = performance.now();
  const tick = (now) => {
    const modal = document.getElementById("modal-tutorial");
    if (!modal || !modal.classList.contains("open") || !activeTutorialId) {
      tutDemoRaf = null;
      return;
    }
    const cvs = document.getElementById("tut-demo-canvas");
    if (cvs && typeof renderTutorialDemoCanvas === "function") {
      const ctx = cvs.getContext("2d");
      renderTutorialDemoCanvas(ctx, activeTutorialId, (now - tutDemoStart) * 0.001);
    }
    tutDemoRaf = requestAnimationFrame(tick);
  };
  tutDemoRaf = requestAnimationFrame(tick);
}

function queueTutorialPopup(tutId) {
  if (!tutId || !TUTORIAL_POPUPS[tutId]) return;
  if (!S || META.onboardingDismissed) return;
  if (S.seenTutorials && S.seenTutorials[tutId]) return;
  if (activeTutorialId === tutId || tutorialQueue.includes(tutId)) return;
  tutorialQueue.push(tutId);
}

function flushTutorialQueue() {
  if (!S || META.onboardingDismissed || !tutorialQueue.length) return false;
  if (!isTitleHidden()) return false;
  if (document.querySelector(".modal-backdrop.open")) return false;
  while (tutorialQueue.length) {
    const nextId = tutorialQueue.shift();
    if (TUTORIAL_POPUPS[nextId] && !(S.seenTutorials && S.seenTutorials[nextId])) {
      showTutorialPopup(nextId);
      return true;
    }
  }
  return false;
}

function isMobileEdition() {
  return !!(typeof document !== "undefined" && ((document.documentElement && document.documentElement.classList.contains("mobile-edition")) || /mobile\.html$/i.test((typeof location !== "undefined" && location.pathname) || "")));
}
function mobileizeCopy(str) {
  if (!str || !isMobileEdition()) return str;
  return String(str)
    .replace(/\s*\[(?:SPACE|Space|D|M|G|U|S|H|K|P|1|2|3|F9)\]/g, "")
    .replace(/Hold\s+<b>SPACE<\/b>,\s+the\s+gold\s+Serve\s+button,\s+or\s+click\s+a\s+seated\s+patron/gi, "Press &amp; hold the gold Pour button or a seated patron")
    .replace(/Press\s+&amp;\s+hold\s+<b>SPACE<\/b>,\s+the\s+bottom-right\s+<b>Pour<\/b>\s+button,\s+or\s+directly\s+on\s+a\s+(?:seated|waiting)\s+patron/gi, "Press &amp; hold the bottom-right <b>Pour</b> button or directly on a waiting patron")
    .replace(/Hold\s+<b>SPACE<\/b>\s+or\s+press\s+&amp;\s+hold\s+the\s+Pour\s+button/gi, "Press &amp; hold the Pour button")
    .replace(/Hold\s+SPACE\s+or\s+the\s+Pour\s+button/gi, "Press &amp; hold the Pour button")
    .replace(/Hold\s+SPACE\s+or\s+click\s+patrons/gi, "Press &amp; hold the Pour button or tap patrons")
    .replace(/Open\s+<b>Stables<\/b>\s*\(bottom-left button on Mobile or <b>Stables<\/b> on PC\)/gi, "Tap <b>Stables</b> in the bottom-left corner")
    .replace(/Switch to Room 3 \[Sanctum\]/gi, "Tap <b>Sanctum</b> in the bottom-left corner")
    .replace(/<b>🚪 Open Tavern \(30s Shift\)<\/b>/gi, "<b>🚪 Open Bar</b>")
    .replace(/<b>🚪 Open Tavern<\/b>/gi, "<b>🚪 Open Bar</b>")
    .replace(/<b>Open Tavern<\/b>/gi, "<b>Open Bar</b>")
    .replace(/\bClick or tap\b/g, "Tap")
    .replace(/\bclick or tap\b/g, "tap")
    .replace(/\bClicking\b/g, "Tapping")
    .replace(/\bclicking\b/g, "tapping")
    .replace(/\bClick\b/g, "Tap")
    .replace(/\bclick\b/g, "tap");
}

function resetModalScrollTop(modalEl) {
  if (!modalEl) return;
  const resetNow = () => {
    modalEl.scrollTop = 0;
    modalEl.querySelectorAll(".modal, .story-modal, .tut-full-modal, .tut-info-col, .fallen-hero-body, #story-modal-inner, #event-modal-inner, #gameover-body").forEach(el => {
      el.scrollTop = 0;
    });
  };
  resetNow();
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(resetNow);
}

function showTutorialPopup(tutId, forceOpen = false, browseMode = false) {
  const cfg = TUTORIAL_POPUPS[tutId];
  if (!cfg) return;
  if (!forceOpen) {
    if (!S || META.onboardingDismissed) return;
    if (!S.seenTutorials) S.seenTutorials = {};
    if (S.seenTutorials[tutId]) return;
    // Never interrupt another open tutorial, story dispatch, EOD ledger, fallen memorial, or gameover screen — queue cleanly instead!
    const blockingIds = ["modal-tutorial", "modal-story", "modal-eod", "modal-fallen-hero", "modal-gameover", "modal-event"];
    const blocked = !isTitleHidden() || blockingIds.some(id => {
      const el = document.getElementById(id);
      return el && el.classList.contains("open");
    });
    if (blocked) {
      queueTutorialPopup(tutId);
      return;
    }
    S.seenTutorials[tutId] = true;
    saveActiveRun();
  }
  activeTutorialId = tutId;
  tutBrowseMode = !!browseMode;

  const modal = document.getElementById("modal-tutorial");
  if (!modal) return;
  const visOrder = getBrowsableTutorialOrder();
  const idx = visOrder.indexOf(tutId);
  const totalCount = visOrder.length || TUTORIAL_ORDER.length;
  document.getElementById("tut-kicker").textContent = mobileizeCopy(cfg.kicker);
  document.getElementById("tut-title").textContent = mobileizeCopy(cfg.title);
  document.getElementById("tut-caption").textContent = mobileizeCopy(cfg.caption || "");
  document.getElementById("tut-body").innerHTML = mobileizeCopy((S && S.vesperaDead && cfg.deadVesperaBody) ? cfg.deadVesperaBody : cfg.body);
  document.getElementById("tut-index-pill").textContent = `${idx >= 0 ? idx + 1 : totalCount} / ${totalCount}`;
  document.getElementById("tut-steps").innerHTML = (cfg.steps || []).map((st, i) => `
    <div class="tut-step-card">
      <div class="tut-step-num">${i + 1}</div>
      <div class="tut-step-text">${mobileizeCopy(st)}</div>
    </div>`).join("");
  document.getElementById("tut-tip").innerHTML = mobileizeCopy(cfg.tip || "");

  const skipBtn = document.getElementById("btn-tut-skip");
  const prevBtn = document.getElementById("btn-tut-prev");
  const nextBtn = document.getElementById("btn-tut-next");
  const doneBtn = document.getElementById("btn-tut-done");
  if (skipBtn) skipBtn.style.display = tutBrowseMode ? "none" : "inline-flex";
  if (prevBtn) prevBtn.style.display = tutBrowseMode ? "inline-flex" : "none";
  if (nextBtn) nextBtn.style.display = tutBrowseMode ? "inline-flex" : "none";
  if (doneBtn) {
    doneBtn.textContent = tutBrowseMode
      ? "Close Guide ✓"
      : (tutorialQueue.length > 0 ? `Next Guide (${tutorialQueue.length} more) →` : "Got It — Let's Go! ✓");
  }

  // Release any active hold-pour cleanly when a live shift tutorial pops up!
  if (holdState && (holdState.active || holdState.latched) && typeof releaseHoldServe === "function") {
    releaseHoldServe();
  }
  modal.classList.add("open");
  modalPaused = true;
  resetModalScrollTop(modal);
  if (typeof ensureTutorialDemoAssets === "function") ensureTutorialDemoAssets(tutId);
  startTutorialDemoLoop();
}

function navigateTutorialGuide(dir) {
  const visOrder = getBrowsableTutorialOrder();
  if (!visOrder.length) return;
  const curIdx = Math.max(0, visOrder.indexOf(activeTutorialId));
  const nextIdx = (curIdx + dir + visOrder.length) % visOrder.length;
  showTutorialPopup(visOrder[nextIdx], true, true);
}

function showSystemToast(kicker, title, bodyHtml) {
  const toast = document.getElementById("tutorial-toast");
  if (!toast) return;
  const k = document.getElementById("toast-kicker");
  const t = document.getElementById("toast-title");
  const b = document.getElementById("toast-body");
  if (k) k.textContent = mobileizeCopy(kicker);
  if (t) t.textContent = mobileizeCopy(title);
  if (b) b.innerHTML = mobileizeCopy(bodyHtml);
  toast.classList.remove("hidden");
}

const ANDROID_APK_URL = "https://github.com/adamdeveaney/the-year-of-thorns/releases/latest/download/YearOfThorns-Android.apk";
let deferredPwaPrompt = null;

function isNativeApk() {
  return !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform());
}

function isStandaloneApp() {
  return isNativeApk() ||
         window.matchMedia("(display-mode: fullscreen)").matches ||
         window.matchMedia("(display-mode: standalone)").matches ||
         window.navigator.standalone === true;
}

function updateInstallButtons() {
  const native = isNativeApk();
  const standalone = isStandaloneApp();
  const dlRow = document.getElementById("title-download-row");
  const pwaBtn = document.getElementById("btn-install-pwa");
  const apkBtn = document.getElementById("btn-download-apk");
  const altBtn = document.getElementById("btn-alt-edition");
  const mobRow = document.getElementById("title-mobile-row");
  if (native) {
    if (dlRow) dlRow.style.display = "none";
    if (mobRow) mobRow.style.display = "none";
    if (altBtn) altBtn.style.display = "none";
    return;
  }
  if (pwaBtn) pwaBtn.style.display = standalone ? "none" : "inline-flex";
  if (apkBtn) apkBtn.style.display = "inline-flex";
  if (dlRow) dlRow.style.display = "flex";
}

function updateFullscreenButtons() {
  const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
  document.body.classList.toggle("is-fullscreen", isFs || isStandaloneApp());
  const lbl = isFs ? "✕ Exit Full" : "⛶ Full";
  const b1 = document.getElementById("btn-fullscreen");
  const b2 = document.getElementById("btn-title-fullscreen");
  if (b1) {
    b1.textContent = lbl;
    b1.style.display = isStandaloneApp() ? "none" : "inline-flex";
  }
  if (b2) {
    b2.textContent = isFs ? "✕ Exit Fullscreen" : "⛶ Fullscreen";
    b2.style.display = isStandaloneApp() ? "none" : "inline-flex";
  }
  updateInstallButtons();
}

async function toggleMobileFullscreen() {
  const doc = document;
  const el = document.documentElement;
  const isFs = !!(doc.fullscreenElement || doc.webkitFullscreenElement);
  if (isFs) {
    try {
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    } catch (e) {}
    updateFullscreenButtons();
    return;
  }

  const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  if (req) {
    try {
      await req.call(el, { navigationUI: "hide" });
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock("landscape").catch(() => {});
      }
      updateFullscreenButtons();
      return;
    } catch (e) {
      // Fall through to iOS / manual Home Screen fullscreen instructions
    }
  }

  // iOS Safari fallback (Apple only hides browser bars when launched from Home Screen)
  showSystemToast(
    "📱 FULLSCREEN ON IPHONE / MOBILE",
    "Add to Home Screen for True Fullscreen",
    "On iPhone Safari, tap the <b>Share</b> button (<b>⎋</b>) → <b>Add to Home Screen</b>, then open <b>The Year of Thorns</b> from your Home Screen.<br><br>On Android Chrome, tap <b>⋮ Menu → Install App</b> to hide all browser bars permanently!"
  );
}

function registerPwaSupport() {
  if (!isNativeApk() && "serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "127.0.0.1" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPwaPrompt = e;
    updateInstallButtons();
  });
  window.addEventListener("appinstalled", () => {
    deferredPwaPrompt = null;
    updateFullscreenButtons();
  });
  document.addEventListener("fullscreenchange", updateFullscreenButtons);
  document.addEventListener("webkitfullscreenchange", updateFullscreenButtons);
  updateFullscreenButtons();
}

function dismissTutorialPopup() {
  stopTutorialDemoLoop();
  const wasBrowse = tutBrowseMode;
  activeTutorialId = null;
  tutBrowseMode = false;
  const modal = document.getElementById("modal-tutorial");
  if (modal) modal.classList.remove("open");
  modalPaused = !!document.querySelector(".modal-backdrop.open");
  if (!wasBrowse && !modalPaused) {
    flushTutorialQueue();
  }
}
let nowPlayingTimer = null;
function showNowPlayingToast(label) {
  const el = document.getElementById("now-playing-pill");
  if (!el || !label) return;
  el.textContent = label;
  el.classList.add("show");
  if (nowPlayingTimer) clearTimeout(nowPlayingTimer);
  nowPlayingTimer = setTimeout(() => { el.classList.remove("show"); }, 4200);
}

let overpriceAlertTimer = null;
function showOverpriceAlert(itemName, price) {
  const el = document.getElementById("overprice-alert");
  if (!el) return;
  el.textContent = mobileizeCopy(`⚠️ ${itemName} overpriced (${price}g)! Tap to Fix [M]`);
  el.classList.add("show");
  if (overpriceAlertTimer) clearTimeout(overpriceAlertTimer);
  overpriceAlertTimer = setTimeout(() => { el.classList.remove("show"); }, 5500);
}

let achToastTimer = null;
function showAchievementToast(def) {
  const el = document.getElementById("achievement-toast");
  if (!el || !def) return;
  el.innerHTML = `<span style="font-size:22px;">${def.ico}</span><div><div style="font-size:10px;color:#f3c852;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">🏆 MEDALLION UNLOCKED</div><div style="font-weight:800;font-size:13px;">${def.name}</div><div style="font-size:10.5px;color:#dcc7a2;">${def.desc}</div></div>`;
  el.classList.add("show");
  if (achToastTimer) clearTimeout(achToastTimer);
  achToastTimer = setTimeout(() => { el.classList.remove("show"); }, 4800);
}

let vipGiftTimer = null;
function showVipGiftBanner(vipName, loyLv, msg) {
  const el = document.getElementById("vip-gift-banner");
  if (!el) return;
  el.textContent = `🎁 VIP GIFT (${vipName} ★${loyLv}): ${msg}`;
  el.classList.add("show");
  if (vipGiftTimer) clearTimeout(vipGiftTimer);
  vipGiftTimer = setTimeout(() => { el.classList.remove("show"); }, 5200);
}

function showNextFallenHeroModal(thenOpenEod = false) {
  if (!S || !Array.isArray(S.pendingFallenNotices) || !S.pendingFallenNotices.length) {
    if (thenOpenEod) openModal("modal-eod");
    return false;
  }
  const f = S.pendingFallenNotices.shift();
  saveActiveRun();
  const modal = document.getElementById("modal-fallen-hero");
  const body = document.getElementById("fallen-hero-body");
  if (!modal || !body) {
    if (thenOpenEod) openModal("modal-eod");
    return false;
  }
  window._fallenThenEod = !!thenOpenEod;
  const orderName = f.fromSociety ? "Petal & Thorn · The Thornbound" : "The Adventurers Guild";
  const tribute = f.isVespera
    ? `Vespera, founder of the Cobalt Chicken Guild, gave her life for a free realm. Her statue will stand forever in the courtyard.`
    : (f.fromSociety
      ? `A memorial candle now burns in their honor along the Upstairs Sanctum bench.`
      : `Their courage along the outskirts will not be forgotten by The Cobalt Chicken.`);
  const remCnt = S.pendingFallenNotices.length;
  body.innerHTML = `
    <canvas class="fallen-hero-portrait" id="fallen-hero-canvas" width="192" height="192"></canvas>
    <div class="fallen-hero-name">${f.isVespera ? "🌹 " : ""}${f.name}</div>
    <div class="fallen-hero-sub">Lv.${f.lv} ${f.clsId} · ${orderName}</div>
    <div class="fallen-hero-epitaph">
      Fell in <b>${f.region}</b> during <b>"${f.missionTitle}"</b> (Week ${f.week}) after completing <b>${f.missionsCompleted}</b> operation${f.missionsCompleted === 1 ? "" : "s"}.<br><br>
      <i>${tribute}</i>
    </div>`;
  const ackBtn = document.getElementById("btn-ack-fallen");
  if (ackBtn) ackBtn.textContent = remCnt > 0 ? `🕯️ Next Fallen (${remCnt} more)` : "🕯️ Honor Their Memory";
  document.querySelectorAll(".modal-backdrop").forEach(m => m.classList.remove("open"));
  modal.classList.add("open");
  modalPaused = true;
  resetModalScrollTop(modal);
  if (typeof ensureAssetLoaded === "function" && f.assetKey) ensureAssetLoaded(f.assetKey);
  let tries = 0;
  const paintFallenPortrait = () => {
    const cvs = document.getElementById("fallen-hero-canvas");
    if (!cvs || !modal.classList.contains("open")) return;
    if (f.assetKey && !LOADED_ASSETS[f.assetKey] && tries++ < 20) {
      setTimeout(paintFallenPortrait, 80);
      return;
    }
    if (typeof drawCharacterSprite === "function") {
      const c2 = cvs.getContext("2d");
      c2.clearRect(0, 0, 192, 192);
      drawCharacterSprite(c2, f.assetKey, 96, 174, 6, "idle", 1, 1.55, false, f);
    }
  };
  paintFallenPortrait();
  return true;
}

function dismissSystemToast() {
  const el = document.getElementById("tutorial-toast");
  if (el) el.classList.add("hidden");
}

let activeDashboardTab = "checklist";

function isDashboardOpen() {
  const el = document.getElementById("modal-dashboard");
  return !!(el && el.classList.contains("open"));
}
function isDashTabOpen(tabName) {
  return isDashboardOpen() && activeDashboardTab === tabName;
}

function computeDashboardChecklistData() {
  if (!S) return { daily: [], weekly: [], dailyTodo: 0, weeklyTodo: 0, urgentMenu: false, idleTotal: 0, pantryTotal: 0 };
  const finMode = (typeof isFinaleMode === "function") ? isFinaleMode() : (S.week >= FINALE_WEEK && !S.endlessMode);
  const daily = [];
  const weekly = [];
  const idleGuild = (S.guild || []).filter(h => !h.missionId && h.injuredDays === 0);
  const idleSoc = (S.society && Array.isArray(S.society.active)) ? S.society.active.filter(h => !h.missionId && h.injuredDays === 0) : [];
  const idleTotal = idleGuild.length + idleSoc.length;
  const pantryTotal = INGREDIENTS.reduce((sum, g) => sum + ((S.pantry && S.pantry[g.id]) || 0), 0);
  let urgentMenu = false;

  if (finMode) {
    const ops = (S.endgame && Array.isArray(S.endgame.finaleMissionsToday)) ? S.endgame.finaleMissionsToday : [];
    const assigned = ops.filter(o => o && o.heroId).length;
    daily.push({
      done: assigned >= Math.min(2, ops.length || 2),
      urgent: assigned === 0,
      label: `Assign Daily Coup Ops (${assigned}/2)`,
      sub: assigned >= 2 ? "Both Finale ops assigned — ready to resolve!" : `${idleSoc.length} Thornbound ready for today's infiltration.`,
      go: "Society →",
      attrs: `data-action="dash-tab" data-tab="society"`
    });
    weekly.push({
      done: (S.endgame.overthrowProb || 0) >= 85,
      urgent: (S.endgame.overthrowProb || 0) < 40,
      label: `Coup Uprising Readiness (${S.endgame.overthrowProb || 0}%)`,
      sub: `Day ${S.dayIdx + 1}/7 of Week 12 Finale. Push past 85% for guaranteed liberation!`,
      go: "Map →",
      attrs: `data-action="dash-tab" data-tab="map"`
    });
  } else {
    // --- DAILY CHECKLIST (BEFORE END OF SHIFT) ---
    // 1. Menu Prices
    const unlockedMenu = MENU_ITEMS.filter(m => (typeof isRecipeUnlocked === "function") ? isRecipeUnlocked(m) : (!m.secret && m.reqTapLv <= S.taproomLv));
    const unpriced = unlockedMenu.filter(m => !isItemPriced(m.id));
    if (unpriced.length > 0) urgentMenu = true;
    daily.push({
      done: unpriced.length === 0,
      urgent: unpriced.length > 0,
      label: unpriced.length > 0 ? `Set Initial Prices (${unpriced.length} Unpriced)` : `Menu Prices Set (${unlockedMenu.length}/${unlockedMenu.length})`,
      sub: unpriced.length > 0
        ? `Locked until priced: ${unpriced.slice(0, 3).map(m => m.name).join(", ")}`
        : `Active Chalkboard items ready for fair-price discovery.`,
      go: "Chalkboard →",
      attrs: `data-action="dash-tab" data-tab="menu"`
    });

    // 2. Food & Drink Stock (Regime Embargo aware)
    const activeMenu = (S.chalkboard || []).filter(Boolean).map(id => MENU_ITEMS.find(m => m.id === id)).filter(Boolean);
    const outItems = activeMenu.filter(m => !canStockItem(m));
    const lowItems = activeMenu.filter(m => ((S.servings && S.servings[m.id]) || 0) < 6);
    const totalServings = activeMenu.reduce((acc, m) => acc + ((S.servings && S.servings[m.id]) || 0), 0);
    if (outItems.length > 0) {
      urgentMenu = true;
      const missingIng = outItems.some(m => !m.ing.every(id => (S.pantry[id] || 0) >= 1));
      daily.push({
        done: false,
        urgent: true,
        label: (missingIng && S.guildUnlocked) ? `Forage Missing Ingredients!` : `Brew & Prep Empty Menu Items`,
        sub: (missingIng && S.guildUnlocked)
          ? `0 Pantry stock for ${outItems.map(m => m.name).join(", ")} (Regime Embargo).`
          : `Out of ready stock: ${outItems.map(m => m.name).join(", ")}.`,
        go: (missingIng && S.guildUnlocked) ? "Missions →" : "Chalkboard →",
        attrs: (missingIng && S.guildUnlocked) ? `data-action="dash-tab" data-tab="missions"` : `data-action="dash-tab" data-tab="menu"`
      });
    } else if (lowItems.length > 0) {
      daily.push({
        done: false,
        urgent: false,
        label: `Brew / Prep Low Stock (${totalServings} Ready)`,
        sub: `${lowItems.map(m => m.name).join(", ")} under 6 servings (Auto-Brew: ${S.autoStock ? "ON" : "OFF"}).`,
        go: "Chalkboard →",
        attrs: `data-action="dash-tab" data-tab="menu"`
      });
    } else {
      daily.push({
        done: true,
        urgent: false,
        label: `Food & Drink Prepped (${totalServings} Ready)`,
        sub: `${pantryTotal} raw Pantry units stored (${S.autoStock ? "Auto-Brew ON" : "Manual Brew"}).`,
        go: "Chalkboard →",
        attrs: `data-action="dash-tab" data-tab="menu"`
      });
    }

    // 3. Daily Guild Recruit (1/day)
    if (S.guildUnlocked) {
      const cap = (TAPROOM_TIERS[S.taproomLv] && TAPROOM_TIERS[S.taproomLv].guildCap) || 3;
      const openSlots = Math.max(0, cap - S.guild.length);
      const recs = Array.isArray(S.recruits) ? S.recruits : [];
      const cheapest = recs.length ? Math.min(...recs.map(r => r.cost || 999)) : 999;
      const canHire = openSlots > 0 && !S.hiredToday && recs.length > 0;
      daily.push({
        done: !canHire,
        urgent: false,
        label: canHire ? `Hire Daily Recruit (${S.guild.length}/${cap})` : `Guild Roster (${S.guild.length}/${cap})`,
        sub: canHire
          ? (S.gold >= cheapest ? `1 hire available today (from ${cheapest}g).` : `Slot open — need ${cheapest}g for cheapest recruit.`)
          : (S.hiredToday ? `Daily hire already used today.` : `Roster at full Renown capacity.`),
        go: canHire ? "Recruits →" : "Roster →",
        attrs: canHire ? `data-action="open-guild" data-tab="recruits"` : `data-action="open-guild" data-tab="roster"`
      });

      // 4. Dispatch Idle Heroes on Daily Forage / Contracts
      const dailyOpen = (S.dailyBoard || []).length;
      const weeklyOpen = (S.weeklyBoard || []).length;
      const legReady = !!(S.legendary && S.legendary.active && !S.legendary.active.inProgress);
      const canSendDaily = (idleGuild.length > 0 && (dailyOpen > 0 || weeklyOpen > 0)) || legReady;
      daily.push({
        done: !canSendDaily,
        urgent: idleGuild.length > 0 && pantryTotal <= 2 && dailyOpen > 0,
        label: idleTotal > 0 ? `Dispatch Idle Heroes (${idleTotal} Idle)` : `All Operatives Deployed`,
        sub: canSendDaily
          ? `${dailyOpen} Daily & ${weeklyOpen} Weekly contracts open${legReady ? " + ✨ Legendary Stage!" : ""}.`
          : `${(S.activeMissions || []).length} active ops currently in the field.`,
        go: "Missions →",
        attrs: `data-action="dash-tab" data-tab="missions"`
      });

      // 5. Campus Idle Stations (especially Herb Garden under Embargo!)
      const inGarden = idleGuild.filter(h => h.station === "garden").length;
      const gardenCap = (typeof getStationCap === "function") ? getStationCap("garden") : 1;
      const gardenOpen = idleGuild.length > 0 && inGarden < gardenCap;
      daily.push({
        done: !gardenOpen,
        urgent: false,
        label: gardenOpen ? `Staff Herb Garden (${inGarden}/${gardenCap})` : `Campus Stations Covered`,
        sub: gardenOpen
          ? `Assign an idle hero to Herb Garden for free nightly Embargo ingredients + 18 XP.`
          : `${inGarden} in Garden · ${idleGuild.length - inGarden} on Floor/Forge/Stables.`,
        go: "Stations →",
        attrs: `data-action="open-guild" data-tab="stations"`
      });
    }

    // --- WEEKLY CHECKLIST (BEFORE SATURDAY MIDNIGHT) ---
    // 1. Weekly Expeditions, Forge Blueprints & Recon Milestones
    if (S.guildUnlocked) {
      const wkBoard = S.weeklyBoard || [];
      const hasRecon = wkBoard.some(m => m.kind === "recon_30" || m.kind === "recon_40");
      const hasForgeBp = wkBoard.some(m => m.kind === "bs_unlock_1" || m.kind === "bs_unlock_2a" || m.kind === "bs_unlock_2b");
      weekly.push({
        done: wkBoard.length === 0,
        urgent: hasRecon,
        label: wkBoard.length > 0 ? `Weekly Expeditions (${wkBoard.length} Left)` : `All Weekly Ops Dispatched`,
        sub: hasRecon
          ? `🎯 Priority Recon Milestone available — reveals Week 12 Coup Intel!`
          : (hasForgeBp ? `⚒️ Forge Upgrade Blueprint contract available this week!` : (wkBoard.length > 0 ? `Smuggle +3–4 Pantry stock, big gold & XP before Sunday.` : `Fresh Weekly Expeditions arrive Sunday morning.`)),
        go: "Missions →",
        attrs: `data-action="dash-tab" data-tab="missions"`
      });
    }

    // 2. Weekend Band Booking (Thu–Sat)
    if (S.stageBuilt) {
      const bandObj = S.bookedBand && (typeof BANDS !== "undefined") ? BANDS.find(b => b.id === S.bookedBand) : null;
      const canBookBand = !S.bookedBand && S.dayIdx <= 4;
      weekly.push({
        done: !!S.bookedBand || S.dayIdx > 4,
        urgent: canBookBand && S.dayIdx === 4,
        label: S.bookedBand ? `Weekend Band Booked` : (canBookBand ? `Book Weekend Band (Thu–Sat)` : `Band Window Closed`),
        sub: bandObj
          ? `${bandObj.name} performing Thu–Sat for boosted crowd tips!`
          : (canBookBand ? `Book before Thursday shift ends for massive Thu–Sat tips!` : `New bands arrive for audition Sunday morning.`),
        go: "Bands →",
        attrs: `data-action="dash-tab" data-tab="bands"`
      });
    } else if (S.week >= 2) {
      const stageCost = getUpgradePrice(240);
      weekly.push({
        done: false,
        urgent: false,
        label: `Build Live Music Stage (${stageCost}g)`,
        sub: `Unlocks Thu–Sat bands, slower patience drain & Bard recruits.`,
        go: "Upgrades →",
        attrs: `data-action="dash-tab" data-tab="upgrade"`
      });
    }

    // 3. Renovations & Campus Upgrades
    const ownedRen = (S.renovations || []).length;
    const nextTier = (typeof getNextRenownTierInfo === "function") ? getNextRenownTierInfo() : null;
    const hasAffRen = (typeof TAPROOM_RENOVATIONS !== "undefined") && TAPROOM_RENOVATIONS.some(r => !(S.renovations || []).includes(r.id) && ownedRen >= (r.reqPieces || 0) && S.gold >= getUpgradePrice(r.cost));
    const hasAffExt = (typeof COURTYARD_RENOVATIONS !== "undefined") && COURTYARD_RENOVATIONS.some(r => !(S.courtyardRenovations || []).includes(r.id) && (S.courtyardRenovations || []).length >= (r.reqPieces || 0) && S.gold >= getUpgradePrice(r.cost));
    const hasAffSan = S.taproomLv >= 3 && (typeof SANCTUM_RENOVATIONS !== "undefined") && SANCTUM_RENOVATIONS.some(r => !(S.sanctumRenovations || []).includes(r.id) && (S.sanctumRenovations || []).length >= (r.reqPieces || 0) && S.gold >= getUpgradePrice(r.cost));
    const hasAffWing = (S.tapTier === 1 && S.taproomLv >= 2 && S.gold >= getUpgradePrice(220))
      || (S.tapTier === 2 && S.taproomLv >= 3 && S.gold >= getUpgradePrice(750))
      || (!S.stageBuilt && S.week >= 2 && S.gold >= getUpgradePrice(240))
      || (S.blacksmithLv === 0 && S.week >= 2 && S.gold >= getUpgradePrice(320))
      || ((S.stablesLv || 0) === 0 && S.taproomLv >= 2 && S.gold >= getUpgradePrice(400));
    const anyAffUpg = hasAffRen || hasAffExt || hasAffSan || hasAffWing;
    weekly.push({
      done: !anyAffUpg,
      urgent: false,
      label: anyAffUpg ? `Renovate / Upgrade Ready (${Math.round(S.gold)}g)` : `Tavern Renown ${S.taproomLv} (${ownedRen}/18)`,
      sub: nextTier
        ? `${nextTier.remaining} more piece${nextTier.remaining === 1 ? "" : "s"} to unlock Renown ${nextTier.nextLv} (${nextTier.title}).`
        : `Grand Cobalt Hall unlocked — finish Exterior, Sanctum & Bar Staff!`,
      go: "Upgrades →",
      attrs: `data-action="dash-tab" data-tab="upgrade"`
    });

    // 4. Thornbound Initiations (Renown III+, up to 2/week)
    if (S.taproomLv >= 3 && S.society) {
      const initCnt = S.society.initiatedCountThisWeek || (S.society.initiatedThisWeek ? 1 : 0);
      const elig = S.guild.filter(h => h.lv >= 6 && !h.missionId && h.injuredDays === 0).length;
      const needMore = S.society.active.length < 5 && initCnt < 2 && elig > 0;
      weekly.push({
        done: !needMore,
        urgent: needMore && S.week >= 6,
        label: `Thornbound Roster (${S.society.active.length}/5 · ${initCnt}/2 This Wk)`,
        sub: needMore
          ? `${elig} Lv.6+ operative${elig === 1 ? "" : "s"} ready to swear the oath this week!`
          : (S.society.active.length >= 5 ? `All 5 Thornbound seats filled for Week 12!` : `Level Guild heroes to Lv.6+ to unlock Society Weeklies & +10% Recon.`),
        go: "Society →",
        attrs: `data-action="dash-tab" data-tab="society"`
      });
    }

    // 5. Suspicion & Patrol Cover Watch (Renown II+)
    if (S.taproomLv >= 2 || S.suspicion > 0) {
      const highSusp = S.suspicion >= 5;
      weekly.push({
        done: S.suspicion <= 2,
        urgent: highSusp,
        label: `Regime Suspicion Watch (${S.suspicion}/10)`,
        sub: highSusp
          ? `🚨 Danger! Run Daily Cover or Counter-Ops before a 10/10 Raid ends the run!`
          : (S.suspicion > 2 ? `Moderate patrol scrutiny — run a Cover Op to stay cool.` : `Cover is clean — patrols are off your scent.`),
        go: "Missions →",
        attrs: `data-action="dash-tab" data-tab="missions"`
      });
    }

    // 6. Week 12 Uprising Countdown & Map
    if (S.guildUnlocked) {
      const wksLeft = Math.max(0, FINALE_WEEK - S.week);
      const r30 = S.endgame && S.endgame.recon30Revealed ? `✓ ${S.endgame.strengthTrait}` : (S.week >= 4 ? "Pending (Wk 4)" : "Unlocks Wk 4");
      const r40 = S.endgame && S.endgame.recon40Revealed ? `✓ ${S.endgame.hazardWeakness}` : (S.week >= 6 ? "Pending (Wk 6)" : "Unlocks Wk 6");
      weekly.push({
        done: S.endlessMode || (S.endgame && S.endgame.recon30Revealed && S.endgame.recon40Revealed),
        urgent: false,
        label: S.endlessMode ? `Realm Liberated (Freeplay)` : `Week 12 Coup (${wksLeft} Wk${wksLeft === 1 ? "" : "s"} Left)`,
        sub: `Recon Strength: ${r30} · Hazard: ${r40}`,
        go: "Map →",
        attrs: `data-action="dash-tab" data-tab="map"`
      });
    }
  }

  return {
    daily,
    weekly,
    dailyTodo: daily.filter(x => !x.done).length,
    weeklyTodo: weekly.filter(x => !x.done).length,
    urgentMenu,
    idleTotal,
    pantryTotal
  };
}

function renderDashboardHeaderAndTabs() {
  if (!S) return;
  const data = computeDashboardChecklistData();
  const totalTodo = data.dailyTodo + data.weeklyTodo;
  const finMode = (typeof isFinaleMode === "function") ? isFinaleMode() : (S.week >= FINALE_WEEK && !S.endlessMode);

  const shell = document.getElementById("dashboard-modal-shell");
  if (shell) {
    shell.classList.remove("skin-oak", "skin-slate", "skin-parchment", "skin-society");
    const skinMap = {
      checklist: "skin-oak",
      menu: "skin-slate",
      guild: "skin-oak",
      missions: "skin-oak",
      upgrade: "skin-parchment",
      bands: "skin-parchment",
      society: "skin-society",
      map: "skin-parchment"
    };
    shell.classList.add(skinMap[activeDashboardTab] || "skin-oak");
  }

  const titleEl = document.getElementById("dash-title");
  const titleMap = {
    checklist: "📋 Daily & Weekly Checklist",
    menu: "🍺 Chalkboard & Brewing",
    guild: "🛡️ Adventurers Guild",
    missions: "📜 Mission Board & Active Ops",
    upgrade: "🔨 Renovations & Campus Wings",
    bands: "🎸 Stage — Weekend Bands",
    society: "🌹 Petal and Thorn",
    map: "🗺️ Kingdom Influence Map"
  };
  if (titleEl) titleEl.textContent = titleMap[activeDashboardTab] || "📋 Tavern Command Dashboard";

  const resMini = document.getElementById("dash-res-mini");
  if (resMini) {
    resMini.innerHTML = `
      <span>📅 Wk ${S.week}/${CAMPAIGN_WEEKS} · ${DAYS_OF_WEEK[S.dayIdx]}</span>
      <span style="color:#ffe285;">🪙 ${Math.round(S.gold)}g</span>
      ${(S.guildUnlocked || S.intel > 0) ? `<span style="color:#8fe2ff;">🕵️ ${S.intel}</span>` : ""}
      ${(!finMode && !S.endlessMode && (S.taproomLv >= 2 || S.suspicion > 0)) ? `<span style="color:${S.suspicion >= 5 ? "#ff8a8a" : "#e5d4b5"};">👁️ ${S.suspicion}/10</span>` : ""}
    `;
  }

  const openBtn = document.getElementById("dash-open-tavern-btn");
  if (openBtn) {
    openBtn.style.display = (S.phase === "setup" && !finMode) ? "inline-flex" : "none";
  }

  const tabsEl = document.getElementById("dashboard-tabs");
  if (!tabsEl) return;
  const socUnlocked = S.taproomLv >= 3 || finMode;
  const openContracts = (S.dailyBoard ? S.dailyBoard.length : 0) + (S.weeklyBoard ? S.weeklyBoard.length : 0);

  const tabDefs = [
    { id: "checklist", label: "📋 Checklist", show: true, badge: totalTodo > 0 ? `${totalTodo}` : "✓", badgeCls: totalTodo === 0 ? "done" : (data.urgentMenu ? "urgent" : "") },
    { id: "menu",      label: "🍺 Chalkboard", show: !finMode, badge: data.urgentMenu ? "!" : "", badgeCls: "urgent" },
    { id: "guild",     label: "🛡️ Guild",      show: !!S.guildUnlocked, badge: `${S.guild.length}/${TAPROOM_TIERS[S.taproomLv].guildCap}`, badgeCls: "" },
    { id: "missions",  label: "📜 Missions",   show: !!S.guildUnlocked && !finMode, badge: (data.idleTotal > 0 && openContracts > 0) ? `${data.idleTotal} idle` : ((S.activeMissions && S.activeMissions.length) ? `${S.activeMissions.length}⏳` : ""), badgeCls: "" },
    { id: "upgrade",   label: "🔨 Upgrades",   show: true, badge: "", badgeCls: "" },
    { id: "bands",     label: "🎸 Bands",      show: !!S.stageBuilt && !finMode, badge: (!S.bookedBand && S.dayIdx <= 4) ? "!" : "", badgeCls: "" },
    { id: "society",   label: "🌹 Society",    show: socUnlocked, badge: `${S.society.active.length}/5`, badgeCls: "", extraCls: "soc-tab" },
    { id: "map",       label: "🗺️ Map",        show: !!S.guildUnlocked, badge: "", badgeCls: "" }
  ];

  tabsEl.innerHTML = tabDefs.filter(t => t.show).map(t => `
    <button type="button" role="tab" class="dash-tab ${t.extraCls || ""} ${activeDashboardTab === t.id ? "active" : ""}" data-action="dash-tab" data-tab="${t.id}">
      <span>${t.label}</span>
      ${t.badge ? `<span class="dash-tab-badge ${t.badgeCls}">${t.badge}</span>` : ""}
    </button>`).join("");
}

function renderDashboardChecklist() {
  const body = document.getElementById("dashboard-checklist-body");
  if (!body || !S) return;
  const data = computeDashboardChecklistData();
  const sMod = (typeof getCurrentSeasonMod === "function") ? getCurrentSeasonMod() : { icon: "🌸", name: "Spring", shortDesc: "" };
  const shMod = (typeof getActiveShiftMod === "function") ? getActiveShiftMod() : null;
  const daysUntilSat = Math.max(0, 6 - (S.dayIdx || 0));

  const renderRows = (rows) => rows.map(it => `
    <button type="button" class="dash-check-item ${it.done ? "done" : (it.urgent ? "urgent" : "todo")}" ${it.attrs}>
      <span class="dash-check-ico">${it.done ? "✅" : (it.urgent ? "⚠️" : "☐")}</span>
      <span class="dash-check-txt">
        <div class="dash-check-lbl">${it.label}</div>
        <div class="dash-check-sub">${it.sub}</div>
      </span>
      <span class="dash-check-go">${it.go}</span>
    </button>`).join("");

  body.innerHTML = `
    <div class="dash-summary-strip">
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px;color:#f5e4c2;">
        <b>${sMod.icon} ${sMod.name}</b>
        ${sMod.shortDesc ? `<span style="color:#9ad8ff;">(${sMod.shortDesc})</span>` : ""}
        ${shMod ? `<span style="color:#ffe58f;">• ${shMod.icon} <b>${shMod.name}:</b> ${shMod.shortDesc}</span>` : ""}
      </div>
      <div style="font-size:11.5px;font-weight:800;color:${(data.dailyTodo + data.weeklyTodo) === 0 ? "#8cf0ad" : "#ffe285"};">
        ${data.dailyTodo} Daily · ${data.weeklyTodo} Weekly Remaining
      </div>
    </div>

    <div class="dash-check-grid">
      <div class="dash-check-col">
        <div class="dash-check-col-hd">
          ☀️ Daily Checklist
          <span>Before 12:00 AM Midnight</span>
        </div>
        ${renderRows(data.daily)}
      </div>

      <div class="dash-check-col">
        <div class="dash-check-col-hd">
          📅 Weekly Objectives
          <span>${daysUntilSat === 0 ? "Final Night of Week!" : `${daysUntilSat} day${daysUntilSat === 1 ? "" : "s"} until Sunday`}</span>
        </div>
        ${renderRows(data.weekly)}
      </div>
    </div>

    <div class="dash-check-footer">
      <span style="font-size:11.5px;color:#cbb594;">Tip: Click any checklist item to jump straight to that tab — switch tabs freely at the top!</span>
      ${S.phase === "setup"
        ? `<button class="btn primary" data-action="dash-open-tavern">🚪 Close Dashboard &amp; Open Tavern (30s Shift)</button>`
        : `<button class="btn gold" data-action="close-modals">▶ Return to Live Shift</button>`}
    </div>`;
}

function openDashboard(tab = "checklist", guildSubTab = null) {
  if (!S) return;
  const md = document.getElementById("mobile-more-drawer");
  if (md) md.classList.add("hidden");

  if (activeDashboardTab === "bands" && tab !== "bands") stopBandAudition();

  const finMode = (typeof isFinaleMode === "function") ? isFinaleMode() : (S.week >= FINALE_WEEK && !S.endlessMode);
  if ((tab === "menu" || tab === "missions" || tab === "bands") && finMode) tab = "society";
  if ((tab === "guild" || tab === "missions" || tab === "map") && !S.guildUnlocked) tab = "checklist";
  if (tab === "bands" && !S.stageBuilt) tab = "checklist";
  if (tab === "society" && !(S.taproomLv >= 3 || finMode)) tab = "checklist";

  if (tab === "guild" && guildSubTab) {
    activeGuildTab = guildSubTab === "missions" ? "roster" : guildSubTab;
  }
  activeDashboardTab = tab;

  const dash = document.getElementById("modal-dashboard");
  if (!dash) return;
  const wasOpen = dash.classList.contains("open");
  document.querySelectorAll(".modal-backdrop").forEach(m => { if (m.id !== "modal-dashboard") m.classList.remove("open"); });

  if (tab === "menu" || tab === "checklist") {
    const oa = document.getElementById("overprice-alert");
    if (oa) oa.classList.remove("show");
    const sa = document.getElementById("swill-alert");
    if (sa) sa.classList.remove("show");
  }

  if (!wasOpen) {
    SoundEngine.playSFX("page_turn");
    dash.classList.add("open");
  }
  modalPaused = true;

  document.querySelectorAll("#modal-dashboard .dash-pane").forEach(p => {
    p.classList.toggle("active", p.id === `dash-pane-${tab}`);
  });
  const scrollBody = document.getElementById("dashboard-scroll-body");
  if (scrollBody) {
    scrollBody.scrollTop = 0;
    requestAnimationFrame(() => { scrollBody.scrollTop = 0; });
  }

  renderDashboardHeaderAndTabs();
  if (tab === "checklist") renderDashboardChecklist();
  else if (tab === "menu") renderMenuModal();
  else if (tab === "guild") renderGuildModal();
  else if (tab === "missions") {
    renderMissionsModal();
    if (S.legendary && S.legendary.active) showTutorialPopup("legendary_quests");
  }
  else if (tab === "upgrade") renderUpgradeModal();
  else if (tab === "bands") renderBandModal();
  else if (tab === "society") renderSocietyModal();
  else if (tab === "map") renderKingdomMapModal("outskirts");

  renderHUD(true);
}

function openModal(modalId) {
  const dashRoute = {
    "modal-dashboard": activeDashboardTab || "checklist",
    "modal-menu": "menu",
    "modal-upgrade": "upgrade",
    "modal-bands": "bands",
    "modal-guild": activeGuildTab === "missions" ? "missions" : "guild",
    "modal-society": "society",
    "modal-map": "map"
  };
  if (dashRoute[modalId]) {
    openDashboard(dashRoute[modalId]);
    return;
  }
  stopBandAudition();
  const md = document.getElementById("mobile-more-drawer");
  if (md) md.classList.add("hidden");
  document.querySelectorAll(".modal-backdrop").forEach(m => m.classList.remove("open"));
  const target = document.getElementById(modalId);
  if (!target) return;
  if (modalId === "modal-eod" && S && Array.isArray(S.pendingFallenNotices) && S.pendingFallenNotices.length > 0) {
    showNextFallenHeroModal(true);
    return;
  }
  SoundEngine.playSFX("page_turn");
  target.classList.add("open");
  modalPaused = true;
  resetModalScrollTop(target);

  if (modalId === "modal-eod") renderEODModal();
  else if (modalId === "modal-compendium") renderCompendiumModal();
  else if (modalId === "modal-assets") renderAssetModalGrid();
  else if (modalId === "modal-dev") renderDevModal();
  renderHUD(true);
}

let _victoryMapTimer = null;
function stopVictoryMapAnim() {
  if (_victoryMapTimer) { clearInterval(_victoryMapTimer); _victoryMapTimer = null; }
}

function closeAllModals(force = false) {
  const eodEl = document.getElementById("modal-eod");
  const eodCurrentlyOpen = !!(eodEl && eodEl.classList.contains("open"));
  const titleEl = document.getElementById("title-screen");
  const titleVisible = !!(titleEl && !titleEl.classList.contains("hidden"));
  if (!force && eodCurrentlyOpen && S && S.phase === "eod" && !titleVisible) return;
  stopBandAudition();
  stopTutorialDemoLoop();
  stopVictoryMapAnim();
  activeTutorialId = null;
  const wasStory = document.getElementById("modal-story") && document.getElementById("modal-story").classList.contains("open");
  const closedStoryKey = wasStory ? lastStoryDispatchKey : null;
  if (wasStory) lastStoryDispatchKey = null;
  document.querySelectorAll(".modal-backdrop").forEach(m => m.classList.remove("open"));
  if (!force && !eodCurrentlyOpen && S && S.phase === "eod" && !titleVisible && eodEl) {
    eodEl.classList.add("open");
    modalPaused = true;
    renderEODModal();
    return;
  }
  modalPaused = false;
  renderAllUI();
  if (closedStoryKey === "prologue" && S && S.week === 1 && S.dayIdx === 0 && S.phase === "setup") {
    queueTutorialPopup("controls_tour");
    queueTutorialPopup("setting_prices");
    queueTutorialPopup("pantry_brewing");
  } else if (closedStoryKey === "vespera_arrives" && S && S.guildUnlocked) {
    queueTutorialPopup("guild_missions");
  } else if (closedStoryKey === "society_founded" && S && S.taproomLv >= 3) {
    queueTutorialPopup("secret_society");
  } else if ((closedStoryKey === "week30_recon" || closedStoryKey === "week51_finale") && S) {
    queueTutorialPopup("recon_finale");
  }
  flushTutorialQueue();
}

function showGameOverModal(won, title, detail) {
  stopVictoryMapAnim();
  document.querySelectorAll(".modal-backdrop").forEach(m => m.classList.remove("open"));
  const m = document.getElementById("modal-gameover");
  const t = document.getElementById("gameover-title");
  const b = document.getElementById("gameover-body");
  if (!m || !t || !b) return;
  const st = (S && S.stats) ? S.stats : { totalServed: 0, totalPerfects: 0, totalGoldEarned: 0, bandsHosted: 0, missionsWon: 0, bestStreak: 0 };
  const survivors = (S && S.society && S.society.active) ? S.society.active : [];
  const fallen = (S && S.society && S.society.fallen) ? S.society.fallen : [];
  const claimedIds = (S && S.legendary && Array.isArray(S.legendary.completed)) ? S.legendary.completed : [];
  const claimedDefs = (typeof LEGENDARY_QUESTS !== "undefined")
    ? claimedIds.map(id => LEGENDARY_QUESTS.find(q => q.artifactId === id)).filter(Boolean)
    : [];

  t.innerHTML = `<span style="color:${won ? "var(--gold)" : "#ff6b6b"};">${won ? "📜 THE IRONSHIRE HERALD — " : ""}${title}</span>`;
  const rlNote = (won && S && S.diffId === "hard")
    ? `<div class="menu-card" style="border-color:var(--gold);margin-top:8px;color:var(--gold);">🔥 <b>REAL LIFE DIFFICULTY UNLOCKED!</b> Select Ironman Real Life mode on the Title Screen.</div>`
    : "";

  const circleHTML = survivors.length ? `
    <div class="menu-card" style="margin-top:8px;">
      <b style="color:#ff9ebb;">🌹 The Thornbound of Petal &amp; Thorn (${survivors.length}/5 Survivors)</b>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
        ${survivors.map(h => {
          const p = (typeof getHeroPortraitDataUrl === "function") ? getHeroPortraitDataUrl(h) : "";
          return `<div style="display:flex;align-items:center;gap:6px;background:rgba(15,8,12,0.75);border:1px solid #8a4468;border-radius:6px;padding:4px 8px;">
            ${p ? `<img src="${p}" style="width:34px;height:34px;image-rendering:auto;border-radius:4px;border:1px solid #c89b3c;" />` : ""}
            <div style="font-size:11px;line-height:1.25;"><b>${h.name}</b><br><span style="color:var(--muted);">Lv.${h.lv} ${h.clsId}</span></div>
          </div>`;
        }).join("")}
      </div>
    </div>` : "";

  const fallenHTML = fallen.length ? `
    <div class="menu-card" style="margin-top:8px;border-color:#78424a;">
      <b style="color:#ffd8a8;">🕯️ In Memory — Bench of the Fallen (${fallen.length})</b>
      <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">
        ${fallen.map(f => `• <b>${f.name}</b> (Lv.${f.lv} ${f.clsId}) — Fell Wk ${f.weekDied}${f.finalOp ? ` on <i>${f.finalOp}</i>` : ""}`).join("<br>")}
      </div>
    </div>` : "";

  let victoryShowcaseHTML = "";
  if (won && S) {
    const goldenDawn = !!(S.legendary && S.legendary.vesperaDone);
    const bloodless = fallen.length === 0;
    const ghostCover = (S.peakSuspicion || 0) <= 2;
    const headline = goldenDawn
      ? "GOLDEN DAWN: VESPERA'S COBALT ROSE BLOOMS OVER FREE CITADEL!"
      : (bloodless
        ? "BLOODLESS REVOLUTION: ROADSIDE TAVERN CELL TOPPLES VAREK!"
        : (ghostCover
          ? "THE GHOST INNKEEPER: REGIME NEVER SUSPECTED THE COBALT CHICKEN!"
          : "HIGH MARSHAL VAREK OVERTHROWN — ALL SIX DISTRICTS REJOICE!"));
    const subhead = goldenDawn
      ? "Noble houses rally peacefully beneath the lavender banner; bells ring from Millbrook to the Harbor."
      : `After 12 relentless weeks of quiet poured tankards and midnight dispatches, The Cobalt Chicken (Renown ${S.taproomLv}) lit the spark that freed the realm.`;
    const lastBand = (S.bookedBand && typeof BANDS !== "undefined") ? BANDS.find(x => x.id === S.bookedBand) : null;
    const relicStrip = claimedDefs.length
      ? `<div class="herald-relics">${claimedDefs.map(q => `<span class="herald-relic-chip">${getRelicIconHTML(q.relicIdx, q.artifactIcon, 18)} <b>${q.artifactName}</b></span>`).join("")}</div>`
      : "";
    const survivorNames = survivors.length ? survivors.map(h => h.name).join(", ") : "the nameless volunteers of the Outskirts";

    victoryShowcaseHTML = `
      <div class="victory-map-wrap">
        <canvas id="victory-map-canvas" width="620" height="340"></canvas>
        <div class="victory-map-caption" id="victory-map-caption">🌹 Replaying the Liberation of the Six Districts…</div>
      </div>
      <div class="herald-paper">
        <div class="herald-top-meta"><span>IRONSHIRE REALM · VOL. LII</span><span>EXTRA LIBERATION EDITION</span><span>PRICE: 1 COPPER</span></div>
        <div class="herald-masthead">THE IRONSHIRE HERALD</div>
        <div class="herald-headline">${headline}</div>
        <div class="herald-subhead">${subhead}</div>
        <div class="herald-cols">
          <p><span class="herald-dropcap">B</span>y dawn of Week 12, crimson banners lay trampled along the Citadel stairs as citizens toasted <b>The Cobalt Chicken</b> — the unassuming outskirts alehouse that sheltered <b>Petal &amp; Thorn</b> under High Marshal Varek's very nose.</p>
          <p>Witnesses credited Thornbound heroes <b>${survivorNames}</b> with turning the tide after <b>${st.missionsWon}</b> covert operations. Across the year, the inn poured <b>${st.totalServed.toLocaleString()}</b> tankards (<b>${st.totalPerfects}</b> flawless, peak streak <b>×${st.bestStreak}</b>) while peaking at only <b>${S.peakSuspicion || 0}/10</b> Regime Suspicion${lastBand ? ` — with victory celebrations headlined by <b>${lastBand.name}</b>` : ""}.</p>
        </div>
        ${relicStrip}
      </div>`;
  }

  b.innerHTML = `
    ${victoryShowcaseHTML}
    <div class="menu-card society-card" style="font-size:13px;line-height:1.58;${won ? "margin-top:8px;" : ""}">
      <p style="margin:0 0 8px 0;">${detail}</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:6px;margin-top:8px;font-size:11.5px;">
        <div class="badge" style="justify-content:center;padding:5px;">⚔️ ${getDiff().name} · Wk ${S ? S.week : 1}</div>
        <div class="badge" style="justify-content:center;padding:5px;">🍺 ${st.totalServed} Served (${st.totalPerfects} Perf)</div>
        <div class="badge" style="justify-content:center;padding:5px;">🔥 Best Streak: ×${st.bestStreak}</div>
        <div class="badge" style="justify-content:center;padding:5px;">🪙 ${st.totalGoldEarned}g Earned</div>
        <div class="badge" style="justify-content:center;padding:5px;">🎸 ${st.bandsHosted} Bands Hosted</div>
        <div class="badge" style="justify-content:center;padding:5px;">📜 ${st.missionsWon} Ops Won</div>
      </div>
    </div>
    ${circleHTML}
    ${fallenHTML}
    ${rlNote}
    <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:12px;">
      <button class="btn cyan" id="btn-share-run" data-action="share-run-summary">📋 Copy Shareable Run Card</button>
      ${won ? `<button class="btn primary" data-action="enter-endless">👑 Continue in Liberated Endless Mode</button>` : ""}
      <button class="btn gold" data-action="gameover-return">Return to Title Screen</button>
    </div>
  `;
  m.classList.add("open");
  modalPaused = true;
  resetModalScrollTop(m);

  // Launch animated 6-district Crimson → Amber → Cobalt Blue Liberation Map playback!
  if (won) {
    const cvs = document.getElementById("victory-map-canvas");
    const cap = document.getElementById("victory-map-caption");
    const order = (typeof KINGDOM_DISTRICTS !== "undefined") ? KINGDOM_DISTRICTS : [];
    if (cvs && order.length && typeof renderKingdomMapCanvas === "function") {
      const ctx = cvs.getContext("2d");
      let step = 0;
      const drawStep = () => {
        const ov = {};
        let focusId = order[0].id;
        order.forEach((d, idx) => {
          if (idx === 0) ov[d.id] = "liberated";
          else if (step >= idx * 2) { ov[d.id] = "liberated"; focusId = d.id; }
          else if (step === idx * 2 - 1) { ov[d.id] = "contested"; focusId = d.id; }
          else ov[d.id] = "regime";
        });
        renderKingdomMapCanvas(ctx, focusId, ov);
        if (cap) {
          const libCount = Object.values(ov).filter(v => v === "liberated").length;
          const focusObj = order.find(d => d.id === focusId);
          cap.textContent = libCount >= order.length
            ? "👑 ALL SIX DISTRICTS LIBERATED! Cobalt banners fly from the Outskirts to the Citadel!"
            : `🌹 Advancing on ${focusObj ? focusObj.name : "the Realm"}… (${libCount}/${order.length} Districts Free)`;
        }
      };
      drawStep();
      _victoryMapTimer = setInterval(() => {
        step++;
        drawStep();
        if (step >= order.length * 2) stopVictoryMapAnim();
      }, 340);
    }
  }
}

let activeTavernEvent = null;
function openRandomTavernEvent() {
  if (!S || typeof TAVERN_EVENTS === "undefined" || !TAVERN_EVENTS.length) return;
  const pool = TAVERN_EVENTS.filter(ev => ev.id !== S.lastEventId);
  const ev = pool[Math.floor(Math.random() * pool.length)] || TAVERN_EVENTS[0];
  activeTavernEvent = ev;
  S.lastEventId = ev.id;
  S.lastEventWeek = S.week;
  S.eventsThisWeek = (S.eventsThisWeek || 0) + 1;
  saveActiveRun();

  const modal = document.getElementById("modal-event");
  const inner = document.getElementById("event-modal-inner");
  if (!modal || !inner) return;
  document.querySelectorAll(".modal-backdrop").forEach(m => m.classList.remove("open"));
  inner.innerHTML = `
    <div class="story-kicker">${ev.kicker}</div>
    <h2 class="story-headline" style="border:none;justify-content:center;padding:0;margin:4px 0 4px 0;">${ev.title}</h2>
    <div class="ornament-rule"><span>✦ 🍺 ✦</span></div>
    <div class="story-prose"><p>${(S && S.vesperaDead && ev.deadVesperaBody) ? ev.deadVesperaBody : ev.body}</p></div>
    <div style="display:flex;flex-direction:column;gap:7px;margin-top:10px;">
      ${ev.choices.map((ch, idx) => {
        const ok = !ch.can || ch.can(S);
        return `<button class="btn ${idx === 0 ? "gold" : "cyan"}" style="justify-content:flex-start;text-align:left;white-space:normal;min-height:36px;padding:6px 12px;" data-action="event-choice" data-idx="${idx}" ${ok ? "" : "disabled"}>${idx + 1}. ${ch.label}</button>`;
      }).join("")}
    </div>
  `;
  modal.classList.add("open");
  modalPaused = true;
  resetModalScrollTop(modal);
  renderHUD(true);
}

function resolveTavernEventChoice(idx) {
  if (!activeTavernEvent || !S) { closeAllModals(); return; }
  const ch = activeTavernEvent.choices[idx];
  if (!ch || (ch.can && !ch.can(S))) return;
  const outcome = ch.apply(S);
  addLog(`🎲 ${activeTavernEvent.title}: ${outcome}`, "#ffe58f");
  saveActiveRun();

  const inner = document.getElementById("event-modal-inner");
  if (inner) {
    inner.innerHTML = `
      <div class="story-kicker">${activeTavernEvent.kicker} · RESOLVED</div>
      <h2 class="story-headline" style="border:none;justify-content:center;padding:0;margin:4px 0 4px 0;">${activeTavernEvent.title}</h2>
      <div class="ornament-rule"><span>✦</span></div>
      <div class="story-prose"><p style="font-weight:700;">${outcome}</p></div>
      <div style="display:flex;justify-content:center;margin-top:12px;">
        <button class="btn primary" style="min-width:190px;" data-action="close-modals">Continue Setup →</button>
      </div>
    `;
    resetModalScrollTop(document.getElementById("modal-event"));
  }
  activeTavernEvent = null;
  renderAllUI();
}

function renderTraitBadge(t) {
  const idx = UI_ICON_IDX[t];
  const ico = idx !== undefined ? getIconHTML(idx, TRAIT_ICONS[t], 13) : (TRAIT_ICONS[t] || "");
  return `<span class="badge trait">${ico} ${t}</span>`;
}

function openStoryDispatch(key, forceReplay = false) {
  const base = STORY_DISPATCHES[key];
  const modal = document.getElementById("modal-story");
  const inner = document.getElementById("story-modal-inner");
  if (!base || !modal || !inner) return;
  const d = (S && S.vesperaDead && base.deadVariant) ? Object.assign({}, base, base.deadVariant) : base;
  if (!forceReplay && S && S.seenDispatches && S.seenDispatches[key]) return;
  lastStoryDispatchKey = key;
  if (S) {
    if (!S.seenDispatches) S.seenDispatches = {};
    S.seenDispatches[key] = true;
    saveActiveRun();
  }
  document.querySelectorAll(".modal-backdrop").forEach(m => m.classList.remove("open"));
  const tilesHTML = Array.isArray(d.tiles) && d.tiles.length ? `
    <div class="story-mandate-grid">
      ${d.tiles.map(t => `
        <div class="story-mandate-tile">
          ${getIconHTML(UI_ICON_IDX[t.ico], "✦", 22)}
          <b>${mobileizeCopy(t.title)}</b>
          <span class="p-muted">${mobileizeCopy(t.desc)}</span>
        </div>`).join("")}
    </div>` : "";
  const ctaAct = d.ctaAction || "close-modals";
  inner.innerHTML = `
    <div class="story-kicker">${d.kicker}</div>
    <h2 class="story-headline" style="border:none;justify-content:center;padding:0;margin:4px 0 4px 0;">${d.title}</h2>
    <div class="ornament-rule"><span>✦ 🌹 ✦</span></div>
    <div class="story-prose">
      ${d.paragraphs.map(p => `<p>${p}</p>`).join("")}
    </div>
    ${tilesHTML}
    <div style="display:flex;justify-content:center;margin-top:8px;">
      <button class="btn gold" style="min-width:210px;min-height:36px;font-size:13px;" data-action="${ctaAct}">${d.cta || "Continue →"}</button>
    </div>
  `;
  modal.classList.add("open");
  modalPaused = true;
  resetModalScrollTop(modal);
  if (S) renderHUD(true);
}

/* --- DAY 1 & DAY 2 INTERACTIVE ONBOARDING & ENTITY INSPECT CARD --- */
function renderOnboardingBanner() {
  const el = document.getElementById("onboarding-banner");
  if (!el || !S) return;
  if (META.onboardingDismissed || S.week > 1 || S.dayIdx > 1) {
    el.classList.add("hidden");
    return;
  }
  el.classList.remove("hidden");
  let stepMsg = "";
  if (!S.guildUnlocked) {
    if (S.phase === "setup") {
      stepMsg = `<b>Day 1 Guide:</b> Check your <b>🍺 Chalkboard [M]</b> to set ale prices and keep Hops stocked, then click <b>🚪 Open Tavern</b> for your first 30s shift!`;
    } else if (S.phase === "service") {
      stepMsg = `<b>Hold-to-Serve:</b> Hold <b>SPACE</b>, the gold Serve button, or click a seated patron—release inside <b>Green (GOOD)</b> or <b>Gold (PERFECT)</b> for tips & 🕵️ Intel!`;
    } else {
      el.classList.add("hidden");
      return;
    }
  } else {
    if (S.phase === "setup" && S.guild.length <= 1 && !S.hiredToday) {
      stepMsg = S.vesperaDead
        ? `<b>Day 2 Guild Tutorial:</b> Open <b>🛡️ Guild [G] → Sunday Recruits</b> to hire adventurers to carry forward Vespera's Guild, then dispatch a <b>📜 Daily Mission</b>.`
        : `<b>Day 2 Guild Tutorial:</b> Vespera is in the back booth! Open <b>🛡️ Guild [G] → Sunday Recruits</b> to hire your first adventurer, then send Vespera on a <b>📜 Daily Mission</b>.`;
    } else if (S.phase === "setup" && S.activeMissions.length === 0) {
      stepMsg = S.vesperaDead
        ? `<b>Dispatch Operatives:</b> Open <b>📜 Missions [G]</b> to send your Guild recruits foraging for free ingredients & gold, then click <b>Open Tavern</b>!`
        : `<b>Dispatch Operatives:</b> Open <b>📜 Missions [G]</b> to send Vespera or your new recruit foraging for free ingredients & gold, then click <b>Open Tavern</b>!`;
    } else if (S.phase === "setup") {
      stepMsg = `<b>Guild Ready:</b> Operative dispatched! Click <b>🚪 Open Tavern (30s Shift)</b> to open Monday service.`;
    } else {
      el.classList.add("hidden");
      return;
    }
  }
  el.innerHTML = `
    <span>💡 ${mobileizeCopy(stepMsg)}</span>
    <button class="btn sm" data-action="dismiss-onboarding">Got it ✕</button>
  `;
}

function renderInspectCard() {
  const el = document.getElementById("inspect-card");
  if (!el) return;
  if (!inspectedEntity || !inspectedEntity.data) {
    el.classList.add("hidden");
    return;
  }
  const ent = inspectedEntity;
  if (ent.kind === "patron") {
    const p = ent.data;
    const it = MENU_ITEMS.find(m => m.id === p.orderId);
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <b style="color:${p.isSoldier ? "#ff8a8a" : "var(--gold)"};">${p.isSoldier ? "⚠️ " : ""}${p.roleLabel}</b>
        <button class="btn" style="padding:1px 5px;font-size:9.5px;" data-action="close-inspect">✕</button>
      </div>
      <div style="color:var(--muted);">State: <b>${p.state}</b> • Order: <b>${p.isSwill ? "House Swill" : (it ? it.name : "Deciding")}</b></div>
      ${p.state === "waiting" ? `<div style="margin-top:3px;">Patience: <b style="color:var(--gold);">${p.patience.toFixed(1)}s / ${p.maxPatience}s</b></div>` : ""}
    `;
  } else if (ent.kind === "staff") {
    const st = ent.data;
    const statusMap = {
      idle: "Ready at Bar",
      to_bar: "Fetching fresh tray from Tap",
      pouring: "Drawing drink at Tap",
      to_patron: "Delivering order to guest",
      returning: "Returning to Bar"
    };
    const tapQual = (typeof getDiff === "function" && getDiff().realLifeRules) ? "Automated Good / 35% Perfect" : "Automated Good / 60% Perfect";
    const outfitLabel = (S.taproomLv || 1) >= 5 ? "Royal Cobalt Gala (Renown V)" : ((S.taproomLv || 1) >= 3 ? "Tavern Finery (Renown III–IV)" : "Rustic Linen (Renown I–II)");
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <b style="color:#ffe58f;">🍻 ${st.name} (${st.role})</b>
        <button class="btn" style="padding:1px 5px;font-size:9.5px;" data-action="close-inspect">✕</button>
      </div>
      <div style="color:var(--muted);">Status: <b>${statusMap[st.state] || st.state}</b> • Attire: <b>${outfitLabel}</b></div>
      <div style="color:#8ae6a5;margin-top:3px;font-size:10.5px;">Service: <b>${tapQual}</b></div>
    `;
  } else if (ent.kind === "fallen") {
    const f = ent.data;
    const p = (typeof getHeroPortraitDataUrl === "function") ? getHeroPortraitDataUrl(f) : "";
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
        <b style="color:#ffd8a8;">🕯️ Memorial Plaque</b>
        <button class="btn" style="padding:1px 5px;font-size:9.5px;" data-action="close-inspect">✕</button>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        ${p ? `<img src="${p}" style="width:42px;height:42px;image-rendering:auto;border-radius:5px;border:1px solid #c89b3c;filter:sepia(0.35);flex-shrink:0;" />` : ""}
        <div style="line-height:1.35;">
          <b style="color:#ffe5a8;">${f.name}</b><br>
          <span style="color:var(--muted);">Lv.${f.lv} ${f.clsId} • Ops Won: ${f.missionsCompleted || 0}</span><br>
          <span style="color:#ffb3b8;font-size:10.5px;">Fell Week ${f.weekDied} · ${f.finalOp || "Covert Strike"}</span>
        </div>
      </div>
    `;
  } else {
    const h = ent.data;
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <b style="color:${ent.kind === "society" ? "#ff9ebb" : "var(--gold)"};">${(h.missionsCompleted || 0) >= 6 || h.lv >= 8 ? "★ " : (h.epithet ? "🏅 " : "")}Lv.${h.lv} ${typeof getHeroDisplayTitle === "function" ? getHeroDisplayTitle(h) : h.name}</b>
        <button class="btn" style="padding:1px 5px;font-size:9.5px;" data-action="close-inspect">✕</button>
      </div>
      <div style="color:var(--muted);margin-bottom:4px;">${h.clsId} • Station: <b>${h.station}</b> • ${h.xp}/${XP_THRESHOLDS[Math.min(10, h.lv + 1)]} XP • ${h.missionsCompleted || 0} Ops Won</div>
      <div>${h.traits.map(renderTraitBadge).join(" ")} <span class="badge weak">Weak: ${h.weakness}</span></div>
    `;
  }
  el.classList.remove("hidden");
}

/* --- TOP HUD (DIRTY-CHECKED SO IT NEVER THRASHES DOM AT 60FPS) --- */
function formatShiftClock() {
  if (!S) return "12:00 PM";
  if (S.phase === "setup") return (typeof isFinaleMode === "function" && isFinaleMode()) ? "12:00 PM (Briefing)" : "12:00 PM (Setup)";
  if (S.phase === "eod") return "12:00 AM (Midnight)";
  if (S.phase === "ops") return `Coup Ops (${Math.max(0, Math.ceil(OPS_DURATION - S.shiftElapsed))}s)`;
  const hrsElapsed = Math.min(12, Math.floor((S.shiftElapsed / Math.max(1, SHIFT_DURATION)) * 12));
  const h24 = 12 + hrsElapsed;
  const suffix = h24 >= 24 ? "AM" : "PM";
  const h12 = h24 === 12 || h24 === 24 ? 12 : (h24 - 12);
  const secLeft = Math.max(0, Math.ceil(SHIFT_DURATION - S.shiftElapsed));
  return `${h12}:00 ${suffix} (${secLeft}s)${isSimulationPaused() ? " PAUSED" : ""}`;
}

const PX_SVG_ICONS = {
  cal:    `<svg viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="11" fill="#e6cfa3" stroke="#5a3418" stroke-width="1.5"/><rect x="2" y="3" width="12" height="3.5" fill="#9c2932"/><rect x="5" y="1" width="1.5" height="3" fill="#f0c85c"/><rect x="9.5" y="1" width="1.5" height="3" fill="#f0c85c"/><rect x="4" y="8" width="2" height="2" fill="#5a3418"/><rect x="7" y="8" width="2" height="2" fill="#5a3418"/><rect x="10" y="8" width="2" height="2" fill="#5a3418"/></svg>`,
  clk:    `<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="#f2dfb8" stroke="#8a5a24" stroke-width="1.6"/><path d="M8 4v4l3 2" stroke="#3b1d0a" stroke-width="1.8" fill="none" stroke-linecap="square"/></svg>`,
  shield: `<svg viewBox="0 0 16 16"><path d="M8 1.5L13.5 3.5V8C13.5 11.4 11 13.7 8 14.8C5 13.7 2.5 11.4 2.5 8V3.5L8 1.5Z" fill="#2c6fa8" stroke="#f0c85c" stroke-width="1.4"/><path d="M8 3.5V12.5M4.5 6.8H11.5" stroke="#d9f2ff" stroke-width="1.4"/></svg>`,
  scroll: `<svg viewBox="0 0 16 16"><rect x="3" y="2" width="10" height="12" rx="1" fill="#f0d9a8" stroke="#6b411e" stroke-width="1.4"/><line x1="5" y1="5.5" x2="11" y2="5.5" stroke="#6b411e" stroke-width="1.3"/><line x1="5" y1="8.2" x2="11" y2="8.2" stroke="#6b411e" stroke-width="1.3"/><line x1="5" y1="11" x2="9" y2="11" stroke="#8f242c" stroke-width="1.4"/></svg>`,
  map:    `<svg viewBox="0 0 16 16"><path d="M2 3.5L6 2L10 3.5L14 2V12.5L10 14L6 12.5L2 14V3.5Z" fill="#e2c288" stroke="#5e3a1a" stroke-width="1.3"/><circle cx="10.5" cy="6.5" r="1.6" fill="#a8242e"/></svg>`,
  mug:    `<svg viewBox="0 0 16 16"><rect x="3" y="4.5" width="7.5" height="9.5" rx="1" fill="#c77b28" stroke="#4a260c" stroke-width="1.3"/><path d="M10.5 6.5H13V11H10.5" fill="none" stroke="#d49b3c" stroke-width="1.6"/><rect x="3" y="3" width="7.5" height="2.4" rx="1" fill="#fff4d6"/></svg>`,
  hammer: `<svg viewBox="0 0 16 16"><rect x="6.5" y="6" width="2.6" height="8.5" fill="#9e6430" stroke="#3b1f0c" stroke-width="1"/><rect x="2.5" y="2.5" width="11" height="4.2" rx="0.8" fill="#8f9aa6" stroke="#2c333b" stroke-width="1.2"/></svg>`,
  pine:   `<svg viewBox="0 0 16 16"><polygon points="8,1.5 3.5,7.5 12.5,7.5" fill="#3e8c4c" stroke="#1b4222" stroke-width="1"/><polygon points="8,5 2.5,11.8 13.5,11.8" fill="#2d6e3a" stroke="#18381d" stroke-width="1"/><rect x="6.7" y="11.5" width="2.6" height="3.2" fill="#7a4c28"/></svg>`,
  rose:   `<svg viewBox="0 0 16 16"><path d="M8 10.5V14.5M8 12.2L5.5 10.8M8 13L10.5 11.6" stroke="#4b9c56" stroke-width="1.4" fill="none"/><circle cx="8" cy="6.4" r="4.3" fill="#b86fe6" stroke="#381854" stroke-width="1.2"/><circle cx="8" cy="6.2" r="2.2" fill="#e5b8ff" stroke="#5b2880" stroke-width="0.9"/><circle cx="8" cy="6.2" r="0.9" fill="#f5d262"/></svg>`,
  horse:  `<svg viewBox="0 0 16 16"><path d="M4 13.5V9.2C4 6.2 6 3.5 9.2 3L11.2 1.8L11.6 3.8L13.5 5.4L12.5 7.2L10.2 6.8L9.6 9.2L11.5 13.5H4Z" fill="#b36e38" stroke="#3d1e0c" stroke-width="1.2" stroke-linejoin="round"/><circle cx="10.2" cy="4.9" r="0.8" fill="#1f1006"/></svg>`,
  door:   `<svg viewBox="0 0 16 16"><path d="M4 14V5.5C4 3 5.8 1.8 8 1.8C10.2 1.8 12 3 12 5.5V14H4Z" fill="#a6642b" stroke="#3d1f0a" stroke-width="1.3"/><line x1="8" y1="2.2" x2="8" y2="14" stroke="#5c3214" stroke-width="1"/><circle cx="10" cy="8.5" r="1" fill="#f3c852"/></svg>`,
  ledger: `<svg viewBox="0 0 16 16"><rect x="2.5" y="2" width="11" height="12" rx="1.2" fill="#823426" stroke="#38140d" stroke-width="1.3"/><rect x="4.5" y="2.4" width="8.5" height="11.2" fill="#ead4a4"/><line x1="6" y1="5.5" x2="11.5" y2="5.5" stroke="#63401f" stroke-width="1.2"/><line x1="6" y1="8.2" x2="11.5" y2="8.2" stroke="#63401f" stroke-width="1.2"/><line x1="6" y1="10.8" x2="10" y2="10.8" stroke="#63401f" stroke-width="1.2"/></svg>`,
  gear:   `<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="4.6" fill="#c7a04a" stroke="#3d280c" stroke-width="1.4" stroke-dasharray="2.4 1.2"/><circle cx="8" cy="8" r="2.2" fill="#2c190c" stroke="#f0d07a" stroke-width="1"/></svg>`,
  home:   `<svg viewBox="0 0 16 16"><polygon points="8,1.8 2,7 14,7" fill="#a83636" stroke="#3d1212" stroke-width="1.1"/><rect x="3.5" y="7" width="9" height="7" fill="#d9b982" stroke="#4d2c12" stroke-width="1.2"/><rect x="6.5" y="9.5" width="3" height="4.5" fill="#6e3c19"/></svg>`
};
function pxIco(k) {
  return PX_SVG_ICONS[k] ? `<span class="px-ico">${PX_SVG_ICONS[k]}</span>` : "";
}
let _displayedGold = null;
function initPixelHudIcons() {
  document.querySelectorAll(".px-ico[data-px]").forEach(el => {
    const k = el.getAttribute("data-px");
    if (PX_SVG_ICONS[k]) el.innerHTML = PX_SVG_ICONS[k];
  });
}

function renderTitleScreenUI() {
  const contBtn = document.getElementById("btn-continue-run");
  const savedRaw = safeGetStorage("year_of_thorns_active_run");
  if (contBtn) {
    if (savedRaw) {
      try {
        const sv = JSON.parse(savedRaw);
        contBtn.disabled = false;
        let phaseTag = "";
        if (sv.phase === "service" || sv.phase === "ops") {
          const left = Math.max(1, Math.ceil((sv.phase === "ops" ? OPS_DURATION : SHIFT_DURATION) - (sv.shiftElapsed || 0)));
          phaseTag = ` • Mid-Shift ${left}s`;
        } else if (sv.phase === "eod") {
          phaseTag = " • End of Day";
        }
        contBtn.textContent = `▶ Continue (${sv.endlessMode ? "👑 FREEPLAY " : ""}Wk ${sv.week || 1} ${DAYS_OF_WEEK[sv.dayIdx || 0]} • ${sv.gold ?? 0}g${phaseTag})`;
      } catch (e) { contBtn.disabled = true; }
    } else {
      contBtn.disabled = true;
      contBtn.textContent = "▶ Continue Campaign (No Save)";
    }
  }
  // Track saved run week, Courtyard buildings & Secret Society status so Title Screen mirrors your active campaign!
  try {
    const rawSave = safeGetStorage("year_of_thorns_active_run");
    const parsedSave = rawSave ? JSON.parse(rawSave) : null;
    window._titleSavedWeek = (parsedSave && typeof parsedSave.week === "number") ? parsedSave.week : null;
    const savedSoc = !!(parsedSave && ((parsedSave.taproomLv || 1) >= 3 || (parsedSave.week || 1) >= FINALE_WEEK || parsedSave.endlessMode));
    const metaSoc = !!(META && ((META.achievements && META.achievements.sanctum_open) || Object.values(META.victories || {}).some(v => v > 0)));
    window._titleSocietyUnlocked = savedSoc || metaSoc;
    if (parsedSave) {
      const bs = parsedSave.blacksmithLv || 0;
      const st = !!parsedSave.stablesBuilt;
      const cRens = Array.isArray(parsedSave.courtyardRenovations) ? parsedSave.courtyardRenovations : [];
      window._titleSavedCourtyardMeta = { bs, stables: st, rens: cRens };
      window._titleSavedCourtyardKey = `Courtyard_BS${bs}-${st ? "S1" : "S0"}`;
      if (typeof ensureAssetLoaded === "function") {
        ensureAssetLoaded(window._titleSavedCourtyardKey);
        if (cRens.length) {
          ensureAssetLoaded(`Courtyard_BS${bs}-${st ? "S2-5" : "S0-5"}`);
          ensureAssetLoaded("Courtyard_Estate_Master");
        }
      }
    } else {
      window._titleSavedCourtyardMeta = null;
      window._titleSavedCourtyardKey = "intro_backdrop";
    }
  } catch (e) { window._titleSavedWeek = null; window._titleSocietyUnlocked = false; window._titleSavedCourtyardKey = "intro_backdrop"; }

  const totalWins = Object.values(META.victories).reduce((a, b) => a + b, 0);
  const metaLine = document.getElementById("meta-status-line");
  if (metaLine) {
    const lt = META.lifetime || {};
    metaLine.textContent = `🏆 ${totalWins} ${totalWins === 1 ? "Clear" : "Clears"} · 🍺 ${(lt.totalDrinksServed || 0).toLocaleString()} Served · ⚔️ ${lt.totalMissionsWon || 0} Ops`;
  }
  const vCrest = document.getElementById("title-victory-crest");
  if (vCrest) {
    const hasMaster = !!(META.secretMedals && META.secretMedals.master_of_relics);
    vCrest.style.display = (totalWins > 0 || hasMaster) ? "block" : "none";
    vCrest.textContent = hasMaster
      ? "👑 Master of Relics · Liberator of the Realm"
      : (META.victories.reallife > 0 ? "👑 Supreme Liberator (Real Life)" : `🏆 Liberator of the Realm (${totalWins}×)`);
  }
  const bkM = document.getElementById("btn-bk-male");
  const bkF = document.getElementById("btn-bk-female");
  if (bkM) bkM.classList.toggle("active", selectedBarkeepGender !== "female");
  if (bkF) bkF.classList.toggle("active", selectedBarkeepGender === "female");
  const diffList = document.getElementById("diff-list");
  if (diffList) {
    diffList.innerHTML = Object.values(DIFFICULTIES).map(d => {
      const locked = d.id === "reallife" && !META.realLifeUnlocked;
      const sel = selectedDiffId === d.id;
      return `
        <div class="diff-card ${sel ? "selected" : ""} ${locked ? "locked" : ""}" data-action="select-diff" data-diff="${d.id}">
          <div style="display:flex;justify-content:space-between;align-items:baseline;font-weight:700;color:${sel ? "var(--gold)" : "var(--text)"};">
            <span>${d.name}${locked ? " 🔒" : ""}</span>
            <span style="color:#f5cd5e;font-size:10.5px;">${d.startGold}g</span>
          </div>
          <div style="font-size:9.5px;font-style:italic;color:#c9ae89;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${locked ? "Beat Hard to unlock" : (d.subtitle || "")}</div>
        </div>`;
    }).join("");
  }
  const origList = document.getElementById("origin-list");
  if (origList && typeof BARKEEP_ORIGINS !== "undefined") {
    if (!window._selectedOriginId) window._selectedOriginId = "innkeep";
    const shortLabels = { innkeep: "Innkeep", quartermaster: "Quartermaster", alchemist: "Alchemist", outrider: "Outrider" };
    origList.innerHTML = BARKEEP_ORIGINS.map(o => {
      const sel = window._selectedOriginId === o.id;
      return `<button type="button" class="btn sm ${sel ? "gold active" : ""}" data-action="select-origin" data-origin="${o.id}" style="padding:4px 5px;font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${o.icon} ${shortLabels[o.id] || o.name}</button>`;
    }).join("");
  }
  const mutList = document.getElementById("mutator-list");
  if (mutList && typeof CAMPAIGN_MUTATORS !== "undefined") {
    if (!Array.isArray(window._selectedMutators)) window._selectedMutators = [];
    const shortMuts = { vip_rush: "VIPs", shadow_ops: "Shadow", high_stakes: "Stakes" };
    mutList.innerHTML = CAMPAIGN_MUTATORS.map(mt => {
      const on = window._selectedMutators.includes(mt.id);
      return `<button type="button" class="btn sm ${on ? "society active" : ""}" data-action="toggle-mutator" data-mut="${mt.id}" style="padding:4px 4px;font-size:9.5px;white-space:nowrap;">${on ? "✓ " : mt.icon + " "}${shortMuts[mt.id] || mt.name}</button>`;
    }).join("");
  }
  const sideCard = document.getElementById("new-run-side-card");
  if (sideCard) {
    const d = DIFFICULTIES[selectedDiffId] || DIFFICULTIES.normal;
    const curOrig = (typeof BARKEEP_ORIGINS !== "undefined" && BARKEEP_ORIGINS.find(o => o.id === (window._selectedOriginId || "innkeep"))) || { icon: "🍺", name: "Honest Innkeep", perks: "", tradeoff: "" };
    const selMuts = Array.isArray(window._selectedMutators) ? window._selectedMutators : [];
    const mutRows = (typeof CAMPAIGN_MUTATORS !== "undefined" ? CAMPAIGN_MUTATORS : []).map(mt => {
      const on = selMuts.includes(mt.id);
      const cleanRew = String(mt.reward || "").replace(/\.$/, "");
      return `
        <div class="nr-mut-row ${on ? "active" : ""}">
          <div><b>${mt.icon} ${mt.name}</b><span class="nr-pill ${on ? "on" : "off"}">${on ? "ACTIVE" : "OFF"}</span></div>
          <div><span class="nr-perk">✓ ${cleanRew}</span> <span class="nr-risk">· ⚠ ${mt.risk}</span></div>
        </div>`;
    }).join("");
    sideCard.innerHTML = `
      <div class="nr-sec">
        <div class="nr-head"><b>⚔️ ${d.name} — ${d.subtitle}</b><span style="font-size:10px;color:#ffe58f;font-weight:800;">Start: ${d.startGold}g</span></div>
        <div class="nr-sub">${d.desc}</div>
      </div>
      <div class="nr-sec">
        <div class="nr-head"><b>${curOrig.icon} Origin: ${curOrig.name}</b></div>
        <div class="nr-sub"><span class="nr-perk">✓ Perks:</span> ${curOrig.perks}</div>
        <div class="nr-sub"><span class="nr-risk">⚖️ Trade-off:</span> ${curOrig.tradeoff}</div>
      </div>
      <div class="nr-sec">
        <div class="nr-head"><b>🎲 Optional Mutators (${selMuts.length}/3 Active)</b><span style="font-size:9.5px;color:#cbb696;">Stack any combination</span></div>
        <div class="nr-mut-grid">${mutRows}</div>
      </div>`;
  }
}

function buildShareableRunCard() {
  if (!S) return "The Year of Thorns — Campaign Complete!";
  const st = S.stats || {};
  const won = S.phase === "victory" || S.endlessMode;
  const orig = (typeof BARKEEP_ORIGINS !== "undefined" && BARKEEP_ORIGINS.find(o => o.id === S.originId)) || { icon: "🍺", name: "Honest Innkeep" };
  const mutStr = (S.mutators && S.mutators.length) ? ` | Mutators: ${S.mutators.join(", ")}` : "";
  const fallenCnt = (S.society && S.society.fallen) ? S.society.fallen.length : 0;
  const relics = (S.legendary && S.legendary.completed) ? S.legendary.completed.length : 0;
  return [
    `🌹 THE YEAR OF THORNS — ${won ? "🏆 REALM LIBERATED!" : "🕯️ CAMPAIGN ENDED"}`,
    `⚔️ ${getDiff().name} · ${orig.icon} ${orig.name}${mutStr}`,
    `📅 Wk ${S.week}/12 · Renown ${S.taproomLv} (${(S.renovations || []).length}/18 Taproom · ${(S.sanctumRenovations || []).length}/8 Sanctum)`,
    `🍺 ${st.totalServed || 0} Served (${st.totalPerfects || 0} Perfect, ×${st.bestStreak || 0} Streak) · 💰 ${(st.totalGoldEarned || 0).toLocaleString()}g`,
    `🛡️ ${st.missionsWon || 0} Ops Won · 🌹 Coup ${S.endgame ? S.endgame.overthrowProb : 0}% · 🕯️ ${fallenCnt} Fallen · ✨ ${relics} Relic${relics === 1 ? "" : "s"}`,
    `🔗 https://adamdeveaney.github.io/the-year-of-thorns/`
  ].join("\n");
}

function setTitlePanelView(viewName) {
  const leftPanel = document.getElementById("title-left-panel");
  const mainView = document.getElementById("title-view-main");
  const newView = document.getElementById("new-run-drawer");
  const sideCard = document.getElementById("new-run-side-card");
  const showNew = viewName === "new-run";
  if (leftPanel) leftPanel.classList.toggle("new-run-open", showNew);
  if (mainView) mainView.classList.toggle("hidden", showNew);
  if (newView) newView.classList.toggle("hidden", !showNew);
  if (sideCard) sideCard.classList.toggle("hidden", !showNew);
}

let _lastHudFastHash = "";
let _hudClockEl = null;
let _hudServeTxtEl = null;
let _deckRenderTimer = null;
function scheduleRenderDeck() {
  if (!S) return;
  // On Mobile during active shifts, the desktop bottom deck isn't visible — skip rebuilding it!
  const isMob = document.documentElement.classList.contains("mobile-edition") || /mobile\.html$/i.test(location.pathname);
  if (isMob && S.phase === "service") return;
  if (S.phase !== "service") {
    if (_deckRenderTimer) { clearTimeout(_deckRenderTimer); _deckRenderTimer = null; }
    renderDeck();
    return;
  }
  if (_deckRenderTimer) return;
  _deckRenderTimer = setTimeout(() => {
    _deckRenderTimer = null;
    if (typeof renderDeck === "function") renderDeck();
  }, 350);
}

function renderHUD(force = false) {
  if (!S) return;
  const nextP = S.phase === "service" ? getNextWaitingPatron() : null;
  const clkStr = formatShiftClock();
  const swillSt = (typeof getSwillStockStatus === "function")
    ? getSwillStockStatus()
    : { active: false, servingSwillNow: false, headline: "", shortMsg: "" };

  // Structural HUD hash (excludes per-second clock & patron countdown so we NEVER rebuild tabs/bars/buttons every second!)
  const finAssigned = (S.endgame && Array.isArray(S.endgame.finaleMissionsToday))
    ? S.endgame.finaleMissionsToday.filter(m => m && m.heroId).length
    : 0;
  const structHash = [
    S.week, S.dayIdx, S.gold, S.intel, S.suspicion, S.taproomLv, S.tapTier,
    S.stageBuilt, S.stablesBuilt, S.bookedBand, S.room, S.phase, manualPaused,
    S.guildUnlocked, S.guild.length, S.activeMissions.length, S.society.active.length, S.stablesLv || 0,
    S.endgame.overthrowProb, finAssigned, !!S.endlessMode, nextP ? (nextP.isSwill ? 1 : 0) : -1,
    holdState.latched, holdState.priorityPatronId || "", swillSt.headline, swillSt.servingSwillNow ? 1 : 0, modalPaused ? 1 : 0
  ].join("|");

  // Fast per-second tick hash (clock + waiting order text ONLY — zero structural DOM rebuild!)
  const waitCnt = S.phase === "service" ? S.patrons.filter(p => p.state === "waiting").length : 0;
  const fastHash = `${clkStr}|${waitCnt}|${nextP ? `${nextP.id}:${Math.ceil(nextP.patience)}:${nextP.isSwill ? 1 : 0}` : ""}|${holdState.latched ? 1 : 0}|${swillSt.servingSwillNow ? 1 : 0}`;

  if (!force && structHash === lastHudHash) {
    if (fastHash === _lastHudFastHash) return;
    _lastHudFastHash = fastHash;
    if (!_hudClockEl) _hudClockEl = document.getElementById("hud-clock");
    const isMobFast = document.documentElement.classList.contains("mobile-edition") || /mobile\.html$/i.test(location.pathname);
    const fastClkStr = isMobFast ? clkStr.replace(/\s*\(Setup\)/i, "") : clkStr;
    if (_hudClockEl && _hudClockEl.textContent !== fastClkStr) _hudClockEl.textContent = fastClkStr;
    if (S.phase === "service" && !holdState.latched) {
      if (!_hudServeTxtEl) _hudServeTxtEl = document.getElementById("serve-status-text");
      if (_hudServeTxtEl) {
        if (swillSt.servingSwillNow) {
          _hudServeTxtEl.innerHTML = `<b style="color:#ff8a6b;">⚠️ ${swillSt.shortMsg}</b>`;
        } else if (nextP) {
          const it = MENU_ITEMS.find(m => m.id === nextP.orderId);
          const prioTag = (holdState.priorityPatronId === nextP.id) ? ' <span style="color:#7be0ff;">[🎯 NEXT]</span>' : "";
          const vipTag = nextP.vipId ? ` <span style="color:#ffe57a;">[${nextP.roleLabel}]</span>` : "";
          _hudServeTxtEl.innerHTML = `<b>Waiting (${waitCnt}):</b> Wants <b>${nextP.isSwill ? '<span style="color:#ff8a6b;">House Swill (1g)</span>' : (it ? it.name : "Ale")}</b> (${nextP.patience.toFixed(1)}s)${prioTag}${vipTag}${nextP.isSoldier ? ' <span style="color:#ff6b6b;">[⚠️ SOLDIER]</span>' : ""}`;
        } else {
          _hudServeTxtEl.innerHTML = `<b>Tavern Open:</b> Listening for footsteps along the trade road...`;
        }
      }
    }
    return;
  }
  lastHudHash = structHash;
  _lastHudFastHash = fastHash;

  const cal = document.getElementById("hud-calendar");
  const clk = document.getElementById("hud-clock");
  const gld = document.getElementById("hud-gold");
  const itl = document.getElementById("hud-intel");
  const suspWrap = document.getElementById("hud-susp-wrap");
  const ovPill = document.getElementById("hud-overthrow-pill");
  const ovTxt = document.getElementById("hud-overthrow");

  const finMode = (typeof isFinaleMode === "function") ? isFinaleMode() : (S.week >= FINALE_WEEK && !S.endlessMode);
  const isMobHud = document.documentElement.classList.contains("mobile-edition") || /mobile\.html$/i.test(location.pathname);
  const mobClkStr = isMobHud ? clkStr.replace(/\s*\(Setup\)/i, "") : clkStr;
  if (cal) cal.textContent = S.endlessMode
    ? (isMobHud ? `👑 Wk ${S.week} · ${DAYS_OF_WEEK[S.dayIdx]}` : `👑 FREEPLAY Wk ${S.week} • ${DAYS_OF_WEEK[S.dayIdx]}`)
    : (finMode
        ? (isMobHud ? `⚔️ Wk ${S.week} · ${DAYS_OF_WEEK[S.dayIdx]}` : `⚔️ FINALE Wk ${S.week}/${CAMPAIGN_WEEKS} • ${DAYS_OF_WEEK[S.dayIdx]}`)
        : (isMobHud ? `Wk ${S.week}/${CAMPAIGN_WEEKS} · ${DAYS_OF_WEEK[S.dayIdx]}` : `Wk ${S.week}/${CAMPAIGN_WEEKS} • ${DAYS_OF_WEEK[S.dayIdx]}`));
  if (clk) clk.textContent = mobClkStr;
  if (_displayedGold === null) _displayedGold = S.gold;
  if (gld) gld.textContent = `${Math.round(_displayedGold)}g`;
  if (itl) itl.textContent = `${S.intel}`;
  const gIco = document.getElementById("hud-gold-ico");
  const iIco = document.getElementById("hud-intel-ico");
  if (gIco && !gIco.dataset.spr) { gIco.innerHTML = getIconHTML(UI_ICON_IDX.gold, "🪙", 16); if (LOADED_ASSETS.Items_UI) gIco.dataset.spr = "1"; }
  if (iIco && !iIco.dataset.spr) { iIco.innerHTML = getIconHTML(UI_ICON_IDX.intel, "🕵️", 16); if (LOADED_ASSETS.Items_UI) iIco.dataset.spr = "1"; }

  const intelPill = document.getElementById("hud-intel-pill");
  if (intelPill) intelPill.style.display = (S.guildUnlocked || S.intel > 0) ? "inline-flex" : "none";

  const showSusp = !finMode && !S.endlessMode && ((S.taproomLv || 1) >= 2 || S.suspicion > 0);
  if (finMode) {
    if (suspWrap) suspWrap.style.display = "none";
    if (ovPill) ovPill.style.display = "inline-flex";
    if (ovTxt) ovTxt.textContent = `${S.endgame.overthrowProb}%`;
  } else {
    if (suspWrap) {
      suspWrap.style.display = showSusp ? "inline-flex" : "none";
      suspWrap.classList.toggle("danger", S.suspicion >= 7);
    }
    if (ovPill) ovPill.style.display = "none";
    const barsEl = document.getElementById("susp-bars");
    const lblEl = document.getElementById("susp-label");
    if (barsEl) {
      if (barsEl.children.length !== 10) {
        let segHTML = "";
        for (let i = 0; i < 10; i++) segHTML += `<div class="susp-seg ${i < S.suspicion ? "filled" : ""}"></div>`;
        barsEl.innerHTML = segHTML;
      } else {
        for (let i = 0; i < 10; i++) barsEl.children[i].classList.toggle("filled", i < S.suspicion);
      }
    }
    if (lblEl) lblEl.textContent = `${S.suspicion}/10`;
  }

  const pauseBtn = document.getElementById("btn-pause");
  if (pauseBtn) pauseBtn.textContent = manualPaused ? "▶ Resume" : "⏸ Pause";

  const gCap = TAPROOM_TIERS[S.taproomLv].guildCap;
  const btnGuild = document.getElementById("btn-guild");
  const btnMissions = document.getElementById("btn-missions");
  const btnMap = document.getElementById("btn-map");
  const btnUpgrades = document.getElementById("btn-upgrades");
  const upgTutReady = S.week >= 2 || S.dayIdx >= 1 || S.taproomLv >= 2 || S.gold >= 140 || S.blacksmithLv > 0 || S.stageBuilt || S.stablesBuilt;
  if (btnGuild) btnGuild.style.display = S.guildUnlocked ? "inline-flex" : "none";
  if (btnMissions) btnMissions.style.display = S.guildUnlocked ? "inline-flex" : "none";
  if (btnMap) btnMap.style.display = S.guildUnlocked ? "inline-flex" : "none";
  if (btnUpgrades) btnUpgrades.style.display = "inline-flex";
  if (upgTutReady && S.phase === "setup" && isTitleHidden() && !modalPaused) showTutorialPopup("campus_upgrades");
  if (nextP && S.phase === "service" && isTitleHidden() && !modalPaused) showTutorialPopup("pouring_streaks");
  const gCnt = document.getElementById("btn-guild-cnt");
  if (gCnt) gCnt.textContent = `${S.guild.length}/${gCap}`;
  const mCnt = document.getElementById("btn-msn-cnt");
  if (mCnt) mCnt.textContent = `${S.activeMissions.length}`;

  const socUnlocked = S.taproomLv >= 3 || S.week >= FINALE_WEEK;
  const btnSoc = document.getElementById("btn-society");
  const tabSanctum = document.getElementById("tab-room-sanctum");
  const deckSoc = document.getElementById("deck-btn-soc");
  if (btnSoc) {
    btnSoc.style.display = socUnlocked ? "inline-block" : "none";
    const sc = document.getElementById("btn-soc-cnt");
    if (sc) sc.textContent = `${S.society.active.length}/5`;
  }
  if (tabSanctum) tabSanctum.style.display = socUnlocked ? "inline-block" : "none";
  if (deckSoc) deckSoc.style.display = socUnlocked ? "inline-block" : "none";

  const mmGuild = document.getElementById("mob-more-guild");
  const mmMsn = document.getElementById("mob-more-msn");
  const mmMap = document.getElementById("mob-more-map");
  const mmSoc = document.getElementById("mob-more-soc");
  if (mmGuild) { mmGuild.style.display = S.guildUnlocked ? "" : "none"; mmGuild.innerHTML = `${pxIco("shield")}Guild (${S.guild.length}/${gCap})`; }
  if (mmMsn) { mmMsn.style.display = S.guildUnlocked ? "" : "none"; mmMsn.innerHTML = `${pxIco("scroll")}Missions (${S.activeMissions.length})`; }
  if (mmMap) mmMap.style.display = S.guildUnlocked ? "" : "none";
  if (mmSoc) { mmSoc.style.display = socUnlocked ? "" : "none"; mmSoc.innerHTML = `${pxIco("rose")}Society (${S.society.active.length}/5)`; }

  const isMob = document.documentElement.classList.contains("mobile-edition") || /mobile\.html$/i.test(location.pathname);
  const romans = ["", "I", "II", "III", "IV", "V"];
  const tTap = document.getElementById("tab-room-taproom");
  const tCourt = document.getElementById("tab-room-courtyard");
  const courtUnlocked = S.guildUnlocked || S.blacksmithLv > 0 || S.stablesBuilt;
  const rBar = document.querySelector(".room-bar");
  const rTabs = document.querySelector(".room-tabs");
  if (rTabs) rTabs.style.display = "flex";
  if (rBar) rBar.classList.toggle("mob-empty", isMob && !courtUnlocked && !socUnlocked);
  if (tTap) {
    tTap.innerHTML = `${pxIco("mug")}${isMob ? "Tavern" : `Taproom (${romans[S.taproomLv] || S.taproomLv})`}`;
    tTap.style.display = (isMob && !courtUnlocked && !socUnlocked) ? "none" : "inline-flex";
    tTap.classList.toggle("active", S.room === "taproom");
  }
  if (tCourt) { tCourt.innerHTML = `${pxIco("pine")}${isMob ? "Yard" : "Courtyard"}`; tCourt.style.display = courtUnlocked ? "inline-flex" : "none"; tCourt.classList.toggle("active", S.room === "courtyard"); }
  if (tabSanctum) { tabSanctum.innerHTML = `${pxIco("rose")}${isMob ? "Sanctum" : "Upstairs Sanctum"}`; tabSanctum.style.display = socUnlocked ? "inline-flex" : "none"; tabSanctum.classList.toggle("active", S.room === "sanctum"); }

  const bandBadge = document.getElementById("stage-band-badge");
  if (bandBadge) {
    if (isWeekendBandActive()) {
      const b = BANDS.find(x => x.id === S.bookedBand);
      bandBadge.textContent = b ? `🎶 LIVE: ${b.name}` : "";
    } else if (S.stageBuilt && S.bookedBand) {
      const b = BANDS.find(x => x.id === S.bookedBand);
      bandBadge.textContent = b ? `📅 Thu–Sat: ${b.name}` : "";
    } else bandBadge.textContent = "";
  }

  const btnPhase = document.getElementById("btn-phase");
  if (btnPhase) {
    if (finMode) {
      if (S.phase === "setup") {
        const assigned = S.endgame.finaleMissionsToday.filter(m => m.heroId).length;
        btnPhase.textContent = isMob ? `⚔️ Ops (${assigned}/2)` : `⚔️ Launch Coup Ops (${assigned}/2 Assigned)`;
        btnPhase.className = "btn society";
      } else {
        btnPhase.textContent = isMob ? `⏩ Resolve` : `⏩ Resolve Ops Now (12:00 AM)`;
        btnPhase.className = "btn warn";
      }
    } else if (S.phase === "setup") {
      btnPhase.innerHTML = `${pxIco("door")}${isMob ? "Open Bar" : "Open Tavern (30s Shift)"}`;
      btnPhase.className = "btn primary";
    } else {
      btnPhase.textContent = isMob ? `🔔 End Shift` : `🔔 End Shift Early (12:00 AM)`;
      btnPhase.className = "btn warn";
    }
  }
  // Pulsing Out-of-Stock / Serving Swill Alert Banner & Chalkboard Button Pulse!
  const swillAlertEl = document.getElementById("swill-alert");
  const overpriceOpen = !!(document.getElementById("overprice-alert") && document.getElementById("overprice-alert").classList.contains("show"));
  const menuOpen = isDashTabOpen("menu") || isDashTabOpen("checklist");
  if (swillAlertEl) {
    if (swillSt.active && !finMode && !menuOpen && !overpriceOpen && (typeof isTitleHidden !== "function" || isTitleHidden())) {
      swillAlertEl.textContent = swillSt.headline;
      swillAlertEl.classList.add("show");
    } else {
      swillAlertEl.classList.remove("show");
    }
  }
  const mobChalkBtn = document.getElementById("btn-mob-chalkboard");
  const dashBtn = document.getElementById("btn-dashboard");
  const pcChalkBtn = document.getElementById("btn-chalkboard");
  const deckChalkBtn = document.getElementById("deck-btn-chalkboard");
  const roomChalkBtn = document.getElementById("btn-room-chalkboard");
  const swillPulse = !!(swillSt.active && !finMode);
  if (mobChalkBtn) mobChalkBtn.classList.toggle("btn-swill-pulse", swillPulse);
  if (dashBtn) dashBtn.classList.toggle("btn-swill-pulse", isMob && swillPulse);
  if (pcChalkBtn) pcChalkBtn.classList.toggle("btn-swill-pulse", swillPulse);
  if (deckChalkBtn) deckChalkBtn.classList.toggle("btn-swill-pulse", swillPulse);
  if (roomChalkBtn) roomChalkBtn.classList.toggle("btn-swill-pulse", swillPulse);
  const bannerStripEl = document.querySelector(".banner-strip");
  if (bannerStripEl) bannerStripEl.classList.toggle("swill-dock-warn", !!(swillSt.servingSwillNow && !finMode));

  const rl = getDiff().realLifeRules;
  const holdBtn = document.getElementById("btn-hold-serve");
  if (holdBtn) {
    const isSwillNow = !finMode && ((nextP && nextP.isSwill) || (swillSt.servingSwillNow && S.phase === "service"));
    const isAlch = S.tapTier === 3;
    const isBrass = S.tapTier === 2;
    if (isSwillNow) {
      holdBtn.className = "btn warn hold-serve-btn swill-active";
      holdBtn.textContent = isMob ? "⚠️ POURING SWILL" : "⚠️ POURING SWILL (+1g) [SPACE]";
    } else {
      holdBtn.className = isAlch
        ? "btn primary hold-serve-btn tap-tier-alch"
        : (isBrass ? "btn gold hold-serve-btn tap-tier-brass" : "btn hold-serve-btn tap-tier-oak");
      if (isAlch) {
        holdBtn.textContent = isMob ? "⚗️ ALCHEMIST POUR" : "⚗️ ALCHEMIST POUR [SPACE]";
      } else if (isBrass) {
        holdBtn.textContent = isMob ? "⚙️ BRASS POUR" : "⚙️ BRASS SERVE [SPACE]";
      } else {
        holdBtn.textContent = isMob ? "🍺 HOLD TO POUR" : "🍺 HOLD TO SERVE [SPACE]";
      }
    }
  }

  const zones = getPourZones();
  const zG = document.getElementById("pour-zone-good");
  const zP = document.getElementById("pour-zone-perf");
  if (zG) { zG.style.left = `${zones.goodStart}%`; zG.style.width = `${zones.goodEnd - zones.goodStart}%`; }
  if (zP) { zP.style.left = `${zones.perfStart}%`; zP.style.width = `${zones.perfEnd - zones.perfStart}%`; }

  const pmWrap = document.getElementById("pour-meter-wrap");
  if (pmWrap) {
    const isAlch = S.tapTier === 3;
    const isBrass = S.tapTier === 2;
    pmWrap.classList.toggle("tier-brass", isBrass);
    pmWrap.classList.toggle("tier-alch", isAlch);
  }
  const tapBadge = document.getElementById("tap-tier-badge");
  if (tapBadge) {
    const staffTag = S.barStaffHired ? " · 🍻 Staff Auto" : "";
    tapBadge.textContent = (S.tapTier === 3 ? "⚗️ Alchemist (100% Green)" : (S.tapTier >= 2 ? "⚙️ Brass (2× Green)" : "🪵 Oak Spigot")) + staffTag;
  }
  const serveDock = document.getElementById("serve-dock");
  if (serveDock) serveDock.style.display = finMode ? "none" : "flex";

  const stTxt = document.getElementById("serve-status-text");
  if (stTxt && !holdState.latched) {
    if (finMode) {
      stTxt.innerHTML = mobileizeCopy(`<b style="color:#ff9ebb;">Week 12 Coup Finale:</b> Bar closed. Open <b>🌹 Society [S]</b> to assign 2 active operatives daily!`);
    } else if (swillSt.servingSwillNow) {
      stTxt.innerHTML = `<b style="color:#ff8a6b;">⚠️ ${swillSt.shortMsg}</b>`;
    } else if (S.phase === "setup") {
      const sModS = (typeof getCurrentSeasonMod === "function") ? getCurrentSeasonMod() : null;
      const shModS = (typeof getActiveShiftMod === "function") ? getActiveShiftMod() : null;
      const modTag = shModS
        ? ` <span style="color:#ffe58f;">• ${shModS.icon} <b>${shModS.name}</b> (${shModS.shortDesc})</span>`
        : (sModS && sModS.shortDesc ? ` <span style="color:#9ad8ff;">• ${sModS.icon} ${sModS.name}: ${sModS.shortDesc}</span>` : "");
      stTxt.innerHTML = S.endlessMode
        ? `<b style="color:#ffe58f;">👑 Liberated Freeplay (Wk ${S.week}):</b> Zero Regime pressure! Pour ales, host bands &amp; hunt remaining Legendary Relics.`
        : mobileizeCopy(S.guildUnlocked
          ? `<b>12:00 PM Setup:</b> Curate Chalkboard, stock Pantry & dispatch Guild.${modTag}`
          : `<b>12:00 PM Setup:</b> Curate Chalkboard [M] &amp; click <b>Open Tavern</b>.${modTag}`);
    } else if (S.phase === "service") {
      if (nextP) {
        const it = MENU_ITEMS.find(m => m.id === nextP.orderId);
        const prioTag = (holdState.priorityPatronId === nextP.id) ? ' <span style="color:#7be0ff;">[🎯 NEXT]</span>' : "";
        const vipTag = nextP.vipId ? ` <span style="color:#ffe57a;">[${nextP.roleLabel}]</span>` : "";
        stTxt.innerHTML = `<b>Waiting (${S.patrons.filter(p => p.state === "waiting").length}):</b> Wants <b>${nextP.isSwill ? '<span style="color:#ff8a6b;">House Swill (1g)</span>' : (it ? it.name : "Ale")}</b> (${nextP.patience.toFixed(1)}s)${prioTag}${vipTag}${nextP.isSoldier ? ' <span style="color:#ff6b6b;">[⚠️ SOLDIER]</span>' : ""}`;
      } else {
        stTxt.innerHTML = `<b>Tavern Open:</b> Listening for footsteps along the trade road...`;
      }
    }
  }
  renderOnboardingBanner();
  if (S.phase !== "service") renderPrepChecklist();
}

const MENU_UNIT_PLURALS = {
  cobalt_ale: "Ales",
  flatbread: "Flatbreads",
  woods_ale: "Ales",
  berry_tart: "Tarts",
  cider: "Ciders",
  spiced_pastry: "Pastries",
  amber_reserve: "Reserves",
  berry_pie: "Pies",
  moonwine: "Moonwines",
  hearthfire_reserve: "Reserves",
  cobalt_nightcap: "Nightcaps"
};
const ING_SHORT_NAMES = {
  hops: "Hops",
  herbs: "Herbs",
  berries: "Berries",
  spice: "Spice",
  honey: "Honey"
};
function getMenuUnitPlural(m) {
  return MENU_UNIT_PLURALS[m.id] || (m.cat === "drink" ? "Drinks" : "Dishes");
}
function getMenuYieldLabel(m) {
  const ingText = m.ing.map(id => ING_SHORT_NAMES[id] || id).join("+");
  return `+${BREW_BATCH_SIZE} per ${ingText}`;
}

function renderDeck() {
  if (!S) return;
  const diffBadge = document.getElementById("diff-badge");
  if (diffBadge) diffBadge.textContent = getDiff().name;
  const ledgerTitle = document.getElementById("deck-ledger-title");
  if (ledgerTitle) ledgerTitle.textContent = (S.taproomLv >= 3 || S.week >= FINALE_WEEK) ? "📖 Taproom & Conspiracy Ledger" : "📖 Taproom Ledger";

  const chkAuto = document.getElementById("chk-autostock");
  if (chkAuto) chkAuto.checked = !!S.autoStock;

  const caps = getChalkSlotCaps();
  const activeIds = S.chalkboard.filter(Boolean);
  const sumEl = document.getElementById("chalk-slot-summary");
  if (sumEl) sumEl.textContent = `${activeIds.length}/${caps.total} Slots`;

  const chalkMini = document.getElementById("chalk-mini-list");
  if (chalkMini) {
    chalkMini.innerHTML = activeIds.map(id => {
      const m = MENU_ITEMS.find(x => x.id === id);
      if (!m) return "";
      const priced = isItemPriced(m.id);
      const stocked = canStockItem(m);
      const rem = S.servings[m.id] || 0;
      const canPrep = priced && m.ing.every(ingId => (S.pantry[ingId] || 0) >= 1);
      const verb = m.cat === "drink" ? "Brew" : "Prep";
      const kr = priced && S.knownReactions[m.id] && S.knownReactions[m.id].history ? S.knownReactions[m.id].history[S.prices[m.id]] : "";
      const priceTxt = priced ? `${S.prices[m.id]}g` : `<span style="color:#ffae54;font-weight:800;">Unpriced</span>`;
      return `
        <div class="chalk-slot">
          <span style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;">
            ${m.relicIdx !== undefined ? getRelicIconHTML(m.relicIdx, m.emoji, 18) : getIconHTML(m.iconIdx, m.emoji, 18)}
            <b>${m.name}</b> ${kr || ""}
            <span style="color:${stocked ? "var(--gold)" : "#ff8a8a"};font-weight:700;">${rem} ${getMenuUnitPlural(m)}</span>
            <span style="color:var(--muted);font-size:10.5px;">(${getMenuYieldLabel(m)} · ${priceTxt})</span>
          </span>
          <button class="btn sm" data-action="prep-batch" data-item="${m.id}" ${canPrep ? "" : "disabled"}>${priced ? `${verb} +${BREW_BATCH_SIZE}` : "🔒 Set Price"}</button>
        </div>`;
    }).join("");
  }

  const pantryEl = document.getElementById("pantry-list");
  if (pantryEl) {
    const unlockedIngs = INGREDIENTS.filter(g => g.reqTapLv <= S.taproomLv);
    const embargoNote = `<div style="margin-bottom:5px;padding:4px 7px;border-radius:5px;background:rgba(72,20,16,0.62);border:1px solid rgba(224,104,76,0.45);font-size:10.5px;color:#ffd0b8;display:flex;justify-content:space-between;align-items:center;gap:6px;">
      <span>🚫 <b>Regime Embargo:</b> Forage, Raid &amp; Garden only</span>
      ${S.guildUnlocked ? `<button class="btn cyan sm" data-action="open-guild" data-tab="missions" style="padding:1px 6px;min-height:22px;font-size:10px;">🗡️ Missions</button>` : ""}
    </div>`;
    pantryEl.innerHTML = embargoNote + unlockedIngs.map(g => {
      const qty = S.pantry[g.id] || 0;
      const rightCtrl = S.guildUnlocked
        ? (qty <= 2
            ? `<button class="btn cyan sm" data-action="open-guild" data-tab="missions">🗡️ Forage</button>`
            : `<span class="badge" style="color:var(--green);border-color:rgba(102,214,132,0.45);">✓ Stocked</span>`)
        : `<span class="badge" style="color:#ffbfa0;border-color:rgba(224,104,76,0.4);">Cellar Reserve</span>`;
      return `
        <div class="pantry-row">
          <span style="display:inline-flex;align-items:center;gap:5px;">
            ${getIconHTML(g.iconIdx, g.emoji, 18)} ${g.name}: <b class="brew-count-num ${qty <= 0 ? "empty" : ""}">${qty}</b>
            <span style="color:var(--muted);font-size:10.5px;">(makes ${BREW_BATCH_SIZE}/ea)</span>
          </span>
          <div style="display:flex;gap:4px;">${rightCtrl}</div>
        </div>`;
    }).join("");
  }

  const recCnt = document.getElementById("deck-rec-cnt");
  if (recCnt) recCnt.textContent = `${S.recruits.length}`;
  const gTitle = document.getElementById("deck-guild-title");
  const gHdrBtns = document.getElementById("deck-guild-header-btns");
  const gFtrBtns = document.getElementById("deck-guild-footer-btns");
  const gMini = document.getElementById("guild-mini-list");
  if (!S.guildUnlocked) {
    if (gTitle) gTitle.textContent = "🪑 The Back Booth";
    if (gHdrBtns) gHdrBtns.style.display = "none";
    if (gFtrBtns) gFtrBtns.style.display = "none";
    if (gMini) {
      gMini.innerHTML = `
        <div class="mini-row" style="flex-direction:column;align-items:flex-start;gap:4px;padding:10px;line-height:1.45;">
          <b style="color:var(--gold);">Quiet Along the Trade Road</b>
          <span style="color:var(--muted);">The back-right booth sits empty today. Serve your first Sunday shift—word of a warm hearth on the outskirts travels fast...</span>
        </div>`;
    }
  } else {
    if (gTitle) gTitle.textContent = "🗡️ Adventurers Guild & Campus";
    if (gHdrBtns) gHdrBtns.style.display = "flex";
    if (gFtrBtns) gFtrBtns.style.display = "flex";
    if (gMini) {
      gMini.innerHTML = S.guild.map(h => {
        const status = h.missionId
          ? `<span style="color:var(--cyan);">On Mission</span>`
          : (h.injuredDays > 0 ? `<span style="color:#ff8a8a;">Injured (${h.injuredDays}d)</span>` : `<span style="color:var(--green);">${h.station}</span>`);
        return `
          <div class="mini-row">
            <span><b>Lv.${h.lv}</b> ${h.name} <span style="color:var(--muted);">(${h.clsId})</span></span>
            ${status}
          </div>`;
      }).join("");
    }
  }
  renderLogBox();
}

let _logRenderTimer = null;
function renderLogBox() {
  const box = document.getElementById("game-log");
  if (!box || !S) return;
  if (S.phase === "service") {
    if (_logRenderTimer) return;
    _logRenderTimer = setTimeout(() => {
      _logRenderTimer = null;
      const b = document.getElementById("game-log");
      if (!b || !S) return;
      b.innerHTML = S.logs.map(l => `
        <div class="log-line" style="${l.color ? `color:${l.color};` : ""}">
          <span style="color:var(--muted);">[${l.tag}]</span> ${l.msg}
        </div>`).join("");
    }, 350);
    return;
  }
  if (_logRenderTimer) { clearTimeout(_logRenderTimer); _logRenderTimer = null; }
  box.innerHTML = S.logs.map(l => `
    <div class="log-line" style="${l.color ? `color:${l.color};` : ""}">
      <span style="color:var(--muted);">[${l.tag}]</span> ${l.msg}
    </div>`).join("");
}

/* --- PROGRESSIVE-DISCLOSURE MODAL RENDERERS --- */
function renderMenuModal() {
  if (!S) return;
  const lockBanner = document.getElementById("menu-lock-banner");
  const locked = S.phase !== "setup";
  if (lockBanner) {
    lockBanner.innerHTML = locked
      ? `<span style="color:var(--gold);">🔔 Doors are open — Menu slots are locked until tomorrow, but you can brew/prep stocked ingredients &amp; adjust prices live (shift pauses while open).</span>`
      : `Curate up to <b>${getChalkSlotCaps().drinks} Drink(s)</b> and <b>${getChalkSlotCaps().foods} Food(s)</b>. <span style="color:#ffbfa0;"><b>🚫 Regime Embargo:</b> Wholesale buying is banned — gather Pantry stock via Forage Missions, Supply Raids &amp; the Herb Garden.</span>`;
  }
  const slotsBox = document.getElementById("chalkboard-slots-box");
  if (slotsBox) {
    const active = S.chalkboard.filter(Boolean).map(id => MENU_ITEMS.find(m => m.id === id)).filter(Boolean);
    const forageBtn = S.guildUnlocked
      ? `<button class="btn cyan sm" data-action="open-guild" data-tab="missions">🗡️ Send Foragers</button>`
      : `<span class="badge" style="color:#ffbfa0;border-color:rgba(224,104,76,0.5);">🚫 Regime Trade Embargo</span>`;
    const autoChk = `<label style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:700;color:var(--green);cursor:pointer;padding:3px 7px;border-radius:5px;background:rgba(16,42,24,0.65);border:1px solid rgba(102,214,132,0.4);">` +
      `<input type="checkbox" id="chk-autostock-modal" ${S.autoStock ? "checked" : ""} style="margin:0;"> Auto-Brew on Empty</label>`;
    slotsBox.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:space-between;">` +
      `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">` +
      active.map(m => {
        const pLbl = isItemPriced(m.id) ? `${S.prices[m.id]}g` : "UNPRICED";
        const bCol = isItemPriced(m.id) ? "var(--gold)" : "#ff9b4a";
        return `<span class="badge" style="border-color:${bCol};color:${bCol};padding:4px 8px;display:inline-flex;align-items:center;gap:4px;">${m.relicIdx !== undefined ? getRelicIconHTML(m.relicIdx, m.emoji, 16) : getIconHTML(m.iconIdx, m.emoji, 15)} ${m.name} (${pLbl})</span>`;
      }).join("") +
      `</div><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">${autoChk}${forageBtn}</div></div>`;
  }
  const grid = document.getElementById("recipe-ledger-grid");
  if (!grid) return;
  grid.innerHTML = MENU_ITEMS.filter(m => (typeof isRecipeUnlocked === "function") ? isRecipeUnlocked(m) : (m.reqTapLv <= S.taproomLv)).map(m => {
    const onBoard = S.chalkboard.includes(m.id);
    const priced = isItemPriced(m.id);
    const price = priced ? S.prices[m.id] : null;
    const kr = S.knownReactions[m.id] || {};
    const histEntries = Object.entries(kr.history || {}).sort((a, b) => Number(a[0]) - Number(b[0]));
    const hasCheap  = histEntries.some(([, em]) => em === "🤩");
    const hasFair   = histEntries.some(([, em]) => em === "😊");
    const hasPricey = histEntries.some(([, em]) => em === "😒");
    const hasOutr   = histEntries.some(([, em]) => em === "😡");
    const pinsHtml = histEntries.length
      ? histEntries.map(([p, em]) => {
          const cls = em === "😊" ? "fair" : (em === "🤩" ? "cheap" : (em === "😒" ? "pricey" : "outr"));
          return `<span class="price-pin ${cls}">${p}g ${em}</span>`;
        }).join("")
      : `<span style="color:var(--muted);font-style:italic;">${priced ? "Serve guests to map price reactions!" : "Set an initial price below to unlock brewing &amp; discover fair value!"}</span>`;
    const sweetBadge = (kr.minFair !== null && kr.minFair !== undefined)
      ? `<span style="color:#72e698;font-weight:700;">😊 Sweet Spot: ${kr.minFair === kr.maxFair ? `${kr.minFair}g` : `${kr.minFair}–${kr.maxFair}g`}</span>`
      : (!priced
        ? `<span style="color:#ffbb5c;font-weight:800;">🔒 Unpriced — Set Initial Price First</span>`
        : `<span style="color:var(--cyan);">📖 Price Discovery Ledger</span>`);
    const hasIngs = m.ing.every(id => (S.pantry[id] || 0) >= 1);
    const canPrep = priced && hasIngs;
    const readyQty = S.servings[m.id] || 0;
    const unitPlural = getMenuUnitPlural(m);
    const yieldLabel = getMenuYieldLabel(m);
    const verbIcon = m.cat === "drink" ? "🍺" : "🍳";
    const verbWord = m.cat === "drink" ? "Brew" : "Prep";

    const ingRowsHtml = m.ing.map(ingId => {
      const idx = INGREDIENTS.findIndex(x => x.id === ingId);
      const ingObj = INGREDIENTS[idx];
      const haveQty = S.pantry[ingId] || 0;
      const actionCtrl = S.guildUnlocked
        ? (haveQty <= 2
            ? `<button class="btn cyan sm" data-action="open-guild" data-tab="missions">🗡️ Forage</button>`
            : `<span class="badge" style="color:var(--green);border-color:rgba(102,214,132,0.45);">✓ Stocked</span>`)
        : `<span class="badge" style="color:#ffbfa0;border-color:rgba(224,104,76,0.4);">🚫 Embargo</span>`;
      return `
        <div class="brew-stock-row">
          <span class="brew-stock-info">
            ${getIconHTML(ingObj.iconIdx, ingObj.emoji, 18)}
            <b>${ingObj.name}:</b>
            <span class="brew-count-num ${haveQty <= 0 ? "empty" : ""}">${haveQty}</span>
          </span>
          <span class="brew-stock-btns">${actionCtrl}</span>
        </div>`;
    }).join("");

    const readyRowHtml = `
      <div class="brew-stock-row ready-row">
        <span class="brew-stock-info">
          ${m.relicIdx !== undefined ? getRelicIconHTML(m.relicIdx, m.emoji, 18) : getIconHTML(m.iconIdx, m.emoji, 18)}
          <b>${unitPlural}:</b>
          <span class="brew-count-num ${readyQty <= 0 && !canPrep ? "empty" : ""}">${readyQty}</span>
          <span class="brew-yield-tag">${yieldLabel}</span>
        </span>
        <span class="brew-stock-btns">
          <button class="btn ${priced ? "primary" : ""} sm" data-action="prep-batch" data-item="${m.id}" ${canPrep ? "" : "disabled"} title="${priced ? "" : "Set an initial price before creating stock"}">${priced ? `${verbIcon} ${verbWord} +${BREW_BATCH_SIZE}` : "🔒 Locked"}</button>
        </span>
      </div>`;

    const boardBtnDisabled = locked || (!onBoard && !priced);
    const boardBtnText = onBoard ? "✓ On Board" : (priced ? "+ Add to Board" : "🔒 Price First");

    return `
      <div class="menu-card" style="border-color:${!priced ? "#e8923c" : (onBoard ? "var(--gold)" : "#472b1b")};">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:6px;">
          <b style="display:inline-flex;align-items:center;gap:5px;">${m.relicIdx !== undefined ? getRelicIconHTML(m.relicIdx, m.emoji, 22) : getIconHTML(m.iconIdx, m.emoji, 20)} ${m.name} <span class="badge ${!priced ? "badge-unpriced" : ""}">${!priced ? "UNPRICED" : m.cat.toUpperCase()}</span>${m.secret ? ` <span class="badge soc" style="border-color:#f3c852;color:#ffe89e;">🔥 SECRET</span>` : ""}</b>
          <button class="btn sm ${onBoard ? "gold" : ""}" data-action="toggle-chalk" data-item="${m.id}" ${boardBtnDisabled ? "disabled" : ""}>
            ${boardBtnText}
          </button>
        </div>
        <div class="brew-stock-box">
          ${ingRowsHtml}
          ${readyRowHtml}
        </div>
        <div class="price-meter-wrap">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;">${sweetBadge}<span style="color:#d9b898;">🌿 Foraged / Smuggled</span></div>
          <div class="price-meter-track">
            <div class="pm-seg cheap ${hasCheap ? "lit" : ""}"></div>
            <div class="pm-seg fair ${hasFair ? "lit" : ""}"></div>
            <div class="pm-seg pricey ${hasPricey ? "lit" : ""}"></div>
            <div class="pm-seg outr ${hasOutr ? "lit" : ""}"></div>
          </div>
          <div class="price-meter-pins">${pinsHtml}</div>
        </div>
        <div style="display:flex;justify-content:center;align-items:center;gap:4px;margin-top:6px;flex-wrap:wrap;">
          <span style="font-size:11.5px;color:${priced ? "var(--muted)" : "#ffbb5c"};font-weight:${priced ? "600" : "800"};margin-right:2px;">${priced ? "Price:" : "Set Price:"}</span>
          <button class="btn sm" data-action="price-adj" data-item="${m.id}" data-delta="-5" ${priced ? "" : "disabled"} title="Decrease by 5g">-5</button>
          <button class="btn sm" data-action="price-adj" data-item="${m.id}" data-delta="-1" ${priced ? "" : "disabled"} title="Decrease by 1g">-</button>
          <input type="number" class="price-exact-input ${priced ? "" : "unpriced"}" data-action="price-exact" data-item="${m.id}" min="1" max="150" value="${priced ? price : ""}" placeholder="??g" aria-label="Price for ${m.name}">
          <button class="btn sm ${priced ? "" : "gold"}" data-action="price-adj" data-item="${m.id}" data-delta="1" title="Increase by 1g">+1</button>
          <button class="btn sm ${priced ? "" : "gold"}" data-action="price-adj" data-item="${m.id}" data-delta="5" title="Increase by 5g">+5</button>
          ${!priced ? `<button class="btn sm gold" data-action="price-adj" data-item="${m.id}" data-delta="10" title="Set to 10g">+10</button>` : ""}
        </div>
      </div>`;
  }).join("");
}

let activeUpgradeTab = "pieces";

function renderUpgradeModal() {
  if (!S) return;
  const locked = S.phase !== "setup";
  const rl = getDiff().realLifeRules;
  const ownedIds = Array.isArray(S.renovations) ? S.renovations : [];
  const allPieces = (typeof TAPROOM_RENOVATIONS !== "undefined") ? TAPROOM_RENOVATIONS : [];
  const totalPieces = allPieces.length;
  const ownedCnt = ownedIds.length;
  const tipBonusPct = Math.round((typeof getRenovationTipBonus === "function" ? getRenovationTipBonus() : 0) * 100);
  const curTierDef = TAPROOM_TIERS[S.taproomLv] || TAPROOM_TIERS[1];
  const nextInfo = (typeof getNextRenownTierInfo === "function") ? getNextRenownTierInfo() : null;
  const romans = ["", "I", "II", "III", "IV", "V"];

  const bannerEl = document.getElementById("upgrade-renown-banner");
  if (bannerEl) {
    let pct = 100;
    let tierProgLabel = `${ownedCnt}/${totalPieces} Pieces`;
    if (nextInfo) {
      const tierStart = Math.min(ownedCnt, curTierDef.reqPieces || 0);
      const tierSpan = Math.max(1, (nextInfo.reqPieces || 0) - tierStart);
      const tierProg = Math.max(0, Math.min(tierSpan, ownedCnt - tierStart));
      pct = Math.round((tierProg / tierSpan) * 100);
      tierProgLabel = `${tierProg}/${tierSpan} to Renown ${romans[nextInfo.nextLv]}`;
    }
    const nextUnlockItems = nextInfo ? MENU_ITEMS.filter(m => !m.secret && m.reqTapLv === nextInfo.nextLv).map(m => m.name).join(" & ") : "";
    const nextTxt = nextInfo
      ? `Next Milestone — <b>Renown ${romans[nextInfo.nextLv]} (${nextInfo.title})</b> in <b>${nextInfo.remaining} more piece${nextInfo.remaining === 1 ? "" : "s"}</b>: expands Guild to ${TAPROOM_TIERS[nextInfo.nextLv].guildCap}${nextUnlockItems ? `, unlocks ${nextUnlockItems}` : ""}${nextInfo.nextLv === 3 ? " & Secret Society" : ""}.`
      : `👑 <b>Grand Cobalt Hall Complete!</b> Maximum Tavern Renown reached — all recipes, patrons &amp; wings unlocked!`;
    bannerEl.innerHTML = `
      <div class="renown-banner">
        <div class="renown-top-row">
          <span>🏰 Tavern Renown ${romans[S.taproomLv] || S.taproomLv} — ${curTierDef.title || "Taproom"} (${tierProgLabel})</span>
          <span class="renown-tip-pill">💰 +${tipBonusPct}% Renovation Tips</span>
        </div>
        <div class="stat-mini-bar" style="height:7px;margin:5px 0 4px 0;"><div class="stat-mini-fill" style="width:${pct}%;background:linear-gradient(90deg,#c9861f,#f5d05c);"></div></div>
        <div class="renown-sub">${nextTxt}${locked ? ` <span style="color:#a82424;">(Build during 12:00 PM Setup)</span>` : ""}</div>
      </div>`;
  }

  const sOwnedIds = Array.isArray(S.sanctumRenovations) ? S.sanctumRenovations : [];
  const sAllPieces = (typeof SANCTUM_RENOVATIONS !== "undefined") ? SANCTUM_RENOVATIONS : [];
  const cOwnedIds = Array.isArray(S.courtyardRenovations) ? S.courtyardRenovations : [];
  const cAllPieces = (typeof COURTYARD_RENOVATIONS !== "undefined") ? COURTYARD_RENOVATIONS : [];
  const tabsEl = document.getElementById("upgrade-tabs-bar");
  if (tabsEl) {
    tabsEl.innerHTML = `
      <button class="btn ${activeUpgradeTab === "pieces" ? "gold active" : ""}" data-action="upg-tab" data-tab="pieces">🔨 Taproom (${ownedCnt}/${totalPieces})</button>
      <button class="btn ${activeUpgradeTab === "exterior" ? "gold active" : ""}" data-action="upg-tab" data-tab="exterior">🏡 Exterior (${cOwnedIds.length}/${cAllPieces.length})</button>
      <button class="btn ${activeUpgradeTab === "sanctum" ? "gold active" : ""}" data-action="upg-tab" data-tab="sanctum">🌹 Sanctum (${sOwnedIds.length}/${sAllPieces.length})</button>
      <button class="btn ${activeUpgradeTab === "wings" ? "gold active" : ""}" data-action="upg-tab" data-tab="wings">🏰 Wings &amp; Staff</button>`;
  }

  const unlockedCards = [];
  const lockedCards = [];
  const builtCards = [];

  const pushCard = (innerHtml, reqText = "") => {
    if (reqText) {
      lockedCards.push(`
        <div class="menu-card upg-card-locked">
          ${innerHtml}
          <div class="upg-lock-overlay">
            <div class="upg-lock-block">
              <div class="upg-lock-kicker">🔒 PREREQUISITE LOCKED</div>
              <div class="upg-lock-req">${reqText}</div>
            </div>
          </div>
        </div>`);
    } else {
      unlockedCards.push(`<div class="menu-card">${innerHtml}</div>`);
    }
  };

  if (activeUpgradeTab === "pieces") {
    allPieces.forEach(r => {
      const isBuilt = ownedIds.includes(r.id);
      const cost = getUpgradePrice(r.cost);
      const tipTag = `<span class="ren-tip-tag">+${Math.round((r.tipPct || 0) * 100)}% Tips</span>`;
      const th = r.thumb || { lv: r.srcLv || 2, x: 0.25, y: 0.25, w: 0.25, h: 0.25 };
      const bgSizeX = Math.round(100 / Math.max(0.1, th.w));
      const bgSizeY = Math.round(100 / Math.max(0.1, th.h));
      const posX = Math.round((th.x / Math.max(0.01, 1 - th.w)) * 100);
      const posY = Math.round((th.y / Math.max(0.01, 1 - th.h)) * 100);
      const thumbHtml = `<div class="upg-thumb" style="background-image:url('Taproom_Level_${th.lv}.jfif');background-size:${bgSizeX}% ${bgSizeY}%;background-position:${Math.min(100, Math.max(0, posX))}% ${Math.min(100, Math.max(0, posY))}%;background-repeat:no-repeat;" aria-label="${r.name}"></div>`;
      const need = r.reqPieces || 0;
      const pieceDesc = (r.id === "secret_panel" && S.taproomLv >= 3)
        ? "Illuminates the upstairs landing archway & grants +2 Bonus Whispered Intel on completion!"
        : r.desc;
      if (isBuilt) {
        builtCards.push(`
          <div class="menu-card upg-card-built">
            <div class="upg-thumb-row">
              ${thumbHtml}
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;"><b>${r.icon} ${r.name}</b><span style="color:#1b6b36;font-weight:800;font-size:11.5px;">✓ BUILT</span></div>
                <div class="p-muted" style="margin:2px 0;">${r.desc} ${tipTag}</div>
              </div>
            </div>
          </div>`);
      } else {
        const prereq = ownedCnt < need ? `${r.name} requires ${need} Taproom Pieces (${ownedCnt}/${need} built)` : "";
        pushCard(`
            <div class="upg-thumb-row">
              ${thumbHtml}
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:4px;"><b>${r.icon} ${r.name}</b><b class="p-gold">${cost}g</b></div>
                <div style="margin:2px 0 3px;"><span class="badge" style="font-size:10px;">${r.cat}</span>${tipTag}</div>
                <div class="p-muted" style="margin:2px 0 4px;">${pieceDesc}</div>
              </div>
            </div>
            <button class="btn primary" data-action="buy-renovation" data-ren="${r.id}" ${(locked || !!prereq || S.gold < cost) ? "disabled" : ""}>Build Piece (${cost}g)</button>`, prereq);
      }
    });
  } else if (activeUpgradeTab === "exterior") {
    cAllPieces.forEach(r => {
      const isBuilt = cOwnedIds.includes(r.id);
      const cost = getUpgradePrice(r.cost);
      const perkPill = `<span class="ren-tip-tag" style="background:rgba(34,126,68,0.22);border-color:#44b86a;color:#12592c;">${r.perkTag}</span>`;
      const th = r.thumb || { img: "Courtyard_Estate_Master.jpg", x: 0.3, y: 0.3, w: 0.3, h: 0.3 };
      const bgSizeX = Math.round(100 / Math.max(0.1, th.w));
      const bgSizeY = Math.round(100 / Math.max(0.1, th.h));
      const posX = Math.round((th.x / Math.max(0.01, 1 - th.w)) * 100);
      const posY = Math.round((th.y / Math.max(0.01, 1 - th.h)) * 100);
      const thumbHtml = `<div class="upg-thumb" style="background-image:url('${th.img}');background-size:${bgSizeX}% ${bgSizeY}%;background-position:${Math.min(100, Math.max(0, posX))}% ${Math.min(100, Math.max(0, posY))}%;background-repeat:no-repeat;" aria-label="${r.name}"></div>`;
      if (isBuilt) {
        builtCards.push(`
          <div class="menu-card upg-card-built">
            <div class="upg-thumb-row">
              ${thumbHtml}
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;"><b>${r.icon} ${r.name}</b><span style="color:#1b6b36;font-weight:800;font-size:11.5px;">✓ BUILT</span></div>
                <div class="p-muted" style="margin:2px 0;">${r.desc} ${perkPill}</div>
              </div>
            </div>
          </div>`);
      } else {
        const need = r.reqPieces || 0;
        const prereq = cOwnedIds.length < need ? `${r.name} requires ${need} Exterior Pieces (${cOwnedIds.length}/${need} built)` : "";
        pushCard(`
            <div class="upg-thumb-row">
              ${thumbHtml}
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:4px;"><b>${r.icon} ${r.name}</b><b class="p-gold">${cost}g</b></div>
                <div style="margin:2px 0 3px;"><span class="badge" style="font-size:10px;">${r.cat}</span> ${perkPill}</div>
                <div class="p-muted" style="margin:2px 0 4px;">${r.desc}</div>
              </div>
            </div>
            <button class="btn primary" data-action="buy-courtyard-renovation" data-ren="${r.id}" ${(locked || !!prereq || S.gold < cost) ? "disabled" : ""}>Build Exterior (${cost}g)</button>`, prereq);
      }
    });
  } else if (activeUpgradeTab === "sanctum") {
    const sanctumUnlocked = (S.taproomLv || 1) >= 3;
    sAllPieces.forEach(r => {
      const isBuilt = sOwnedIds.includes(r.id);
      const cost = getUpgradePrice(r.cost);
      const perkPill = `<span class="ren-tip-tag" style="background:rgba(130,52,186,0.22);border-color:#b678f0;color:#621899;">${r.perkTag}</span>`;
      const th = r.thumb || { x: 0.35, y: 0.35, w: 0.25, h: 0.25 };
      const bgSizeX = Math.round(100 / Math.max(0.1, th.w));
      const bgSizeY = Math.round(100 / Math.max(0.1, th.h));
      const posX = Math.round((th.x / Math.max(0.01, 1 - th.w)) * 100);
      const posY = Math.round((th.y / Math.max(0.01, 1 - th.h)) * 100);
      const thumbHtml = `<div class="upg-thumb" style="background-image:url('Secret_Society_Room_Upgraded.jpg');background-size:${bgSizeX}% ${bgSizeY}%;background-position:${Math.min(100, Math.max(0, posX))}% ${Math.min(100, Math.max(0, posY))}%;background-repeat:no-repeat;" aria-label="${r.name}"></div>`;
      if (isBuilt) {
        builtCards.push(`
          <div class="menu-card upg-card-built">
            <div class="upg-thumb-row">
              ${thumbHtml}
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;"><b>${r.icon} ${r.name}</b><span style="color:#1b6b36;font-weight:800;font-size:11.5px;">✓ BUILT</span></div>
                <div class="p-muted" style="margin:2px 0;">${r.desc} ${perkPill}</div>
              </div>
            </div>
          </div>`);
      } else {
        const need = r.reqPieces || 0;
        let prereq = "";
        if (!sanctumUnlocked) prereq = "Upstairs Sanctum unlocks at Tavern Renown III (9 Pieces or Secret Panel)";
        else if (sOwnedIds.length < need) prereq = `${r.name} requires ${need} Sanctum Pieces (${sOwnedIds.length}/${need} built)`;
        pushCard(`
            <div class="upg-thumb-row">
              ${thumbHtml}
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:4px;"><b>${r.icon} ${r.name}</b><b class="p-gold">${cost}g</b></div>
                <div style="margin:2px 0 3px;"><span class="badge soc" style="font-size:10px;">${r.cat}</span> ${perkPill}</div>
                <div class="p-muted" style="margin:2px 0 4px;">${r.desc}</div>
              </div>
            </div>
            <button class="btn society" data-action="buy-sanctum-renovation" data-ren="${r.id}" ${(locked || !!prereq || S.gold < cost) ? "disabled" : ""}>Outfit Sanctum (${cost}g)</button>`, prereq);
      }
    });
  } else {
    if (S.tapTier === 1) {
      const cost = getUpgradePrice(220);
      const prereq = S.taproomLv < 2 ? "Pressurized Brass Tap requires Tavern Renown II (4 Pieces)" : "";
      pushCard(`
          <div class="upg-thumb-row">
            <div class="upg-thumb upg-thumb-tap" style="background-image:url('Props_Taps_Memorials.png');background-size:380% 315%;background-position:50.5% 9%;" aria-label="Pressurized Brass Tap"></div>
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;"><b>⚙️ Pressurized Brass Tap</b><b class="p-gold">${cost}g</b></div>
              <div class="p-muted" style="margin:3px 0 5px;"><b>Doubles (2×)</b> the Green Good pour zone &amp; widens the Gold Perfect zone by <b>+50%</b>!</div>
            </div>
          </div>
          <button class="btn primary" data-action="buy-upgrade" data-upg="tap_brass" ${(locked || !!prereq || S.gold < cost) ? "disabled" : ""}>Install Brass Tap (${cost}g)</button>`, prereq);
    }

    if (S.tapTier < 3) {
      const cost = getUpgradePrice(750);
      const missing = [];
      if (S.tapTier < 2) missing.push("Pressurized Brass Tap");
      if (S.taproomLv < 3) missing.push("Tavern Renown III (9 Pieces)");
      const prereq = missing.length ? `Master Alchemist Tap requires ${missing.join(" & ")}` : "";
      pushCard(`
          <div class="upg-thumb-row">
            <div class="upg-thumb upg-thumb-tap" style="background-image:url('Props_Taps_Memorials.png');background-size:400% 262%;background-position:94% 4%;" aria-label="Master Alchemist Tap"></div>
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;"><b>⚗️ Master Alchemist Tap</b><b class="p-gold">${cost}g</b></div>
              <div class="p-muted" style="margin:3px 0 5px;">Turns the <b>entire pour bar Green (100% Good minimum)</b> &amp; widens the Gold Perfect zone by <b>another +50%</b>!</div>
            </div>
          </div>
          <button class="btn primary" data-action="buy-upgrade" data-upg="tap_alch" ${(locked || !!prereq || S.gold < cost) ? "disabled" : ""}>Install Alchemist Tap (${cost}g)</button>`, prereq);
    }

    if (!S.stageBuilt) {
      const cost = getUpgradePrice(240);
      const prereq = S.week < 2 ? "Live Music Stage requires Week 2" : "";
      pushCard(`
          <div class="upg-thumb-row">
            <img class="upg-thumb" src="Band_Concepts/01_caitlin.jpg" alt="Velvet Live Music Stage" style="object-fit:cover;">
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;"><b>🎸 Velvet Live Music Stage</b><b class="p-gold">${cost}g</b></div>
              <div class="p-muted" style="margin:3px 0 5px;">Boosts daily tip chance & size, unlocks <b>Bard</b> recruits, Stage Idle station & Thu–Sat Bands.</div>
            </div>
          </div>
          <button class="btn primary" data-action="buy-upgrade" data-upg="stage" ${(locked || !!prereq || S.gold < cost) ? "disabled" : ""}>Build Stage (${cost}g)</button>`, prereq);
    }

    const stLv = S.stablesLv || (S.stablesBuilt ? 1 : 0);
    if (stLv === 0) {
      const cost = getUpgradePrice(400);
      const prereq = S.taproomLv < 2 ? "Courtyard Stables requires Tavern Renown II (4 Pieces)" : "";
      pushCard(`
          <div class="upg-thumb-row">
            <img class="upg-thumb" src="Courtyard_BS0-S1.png" alt="Courtyard Stables" style="object-fit:cover;">
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;"><b>🐎 Courtyard Stables (Stage 1)</b><b class="p-gold">${cost}g</b></div>
              <div class="p-muted" style="margin:3px 0 5px;"><b>-15% Mission Casualty Risk</b>, <b>+5% Mounted Bond</b> for Knights/Cavaliers, Stables idle station &amp; unlocks <b>Knights &amp; Cavaliers</b>.</div>
            </div>
          </div>
          <button class="btn primary" data-action="buy-upgrade" data-upg="stables_1" ${(locked || !!prereq || S.gold < cost) ? "disabled" : ""}>Build Stables (${cost}g)</button>`, prereq);
    } else if (stLv === 1) {
      const cost = getUpgradePrice(950);
      const prereq = S.taproomLv < 3 ? "Relay Post (Stage 2) requires Tavern Renown III (9 Pieces)" : "";
      pushCard(`
          <div class="upg-thumb-row">
            <img class="upg-thumb" src="Courtyard_BS0-S1.png" alt="Relay Post Stables" style="object-fit:cover;">
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;"><b>⚡ Relay Post Stables (Stage 2)</b><b class="p-gold">${cost}g</b></div>
              <div class="p-muted" style="margin:3px 0 5px;"><b>-1 Day Travel Time</b> on all multi-day Missions (min 1d), <b>-25% Casualty Risk</b> &amp; <b>+7% Mounted Bond</b>!</div>
            </div>
          </div>
          <button class="btn primary" data-action="buy-upgrade" data-upg="stables_2" ${(locked || !!prereq || S.gold < cost) ? "disabled" : ""}>Upgrade Stables (${cost}g)</button>`, prereq);
    } else if (stLv === 2) {
      const cost = getUpgradePrice(rl ? 2400 : 1800);
      const prereq = S.taproomLv < 5 ? "Royal Post-House (Stage 3) requires Tavern Renown V (17 Pieces)" : "";
      pushCard(`
          <div class="upg-thumb-row">
            <img class="upg-thumb" src="Courtyard_BS0-S2-5.png" alt="Royal Post-House" style="object-fit:cover;">
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;"><b>👑 Royal Post-House (Stage 3)</b><b class="p-gold">${cost}g</b></div>
              <div class="p-muted" style="margin:3px 0 5px;"><b>-35% Casualty Risk</b>, <b>-1 Day Travel</b>, <b>2× Injury Recovery</b> (-2d/night) &amp; <b>+10% Mounted Bond</b>!</div>
            </div>
          </div>
          <button class="btn primary" data-action="buy-upgrade" data-upg="stables_3" ${(locked || !!prereq || S.gold < cost) ? "disabled" : ""}>Build Post-House (${cost}g)</button>`, prereq);
    }

    if (S.blacksmithLv === 0) {
      const cost = getUpgradePrice(320);
      pushCard(`
          <div class="upg-thumb-row">
            <img class="upg-thumb" src="Courtyard_BS1-S0.png" alt="Blacksmith Forge" style="object-fit:cover;">
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;"><b>⚒️ Blacksmith Shop (Stage 1)</b><b class="p-gold">${cost}g</b></div>
              <div class="p-muted" style="margin:3px 0 5px;">+5% Global Mission Success, Forge idle station, unlocks <b>Smiths &amp; Professors</b> at Renown III+.</div>
            </div>
          </div>
          <button class="btn primary" data-action="buy-upgrade" data-upg="bs_1" ${(locked || S.gold < cost) ? "disabled" : ""}>Build Blacksmith (${cost}g)</button>`);
    } else if (S.blacksmithLv === 1) {
      const cost = getUpgradePrice(950);
      const missing = [];
      if (S.taproomLv < 3) missing.push("Tavern Renown III (9 Pieces)");
      if (!S.bsUnlock1Done) missing.push("'Forge Blueprint' Weekly Mission");
      const prereq = missing.length ? `Forge Lv.2 requires ${missing.join(" & ")}` : "";
      pushCard(`
          <div class="upg-thumb-row">
            <img class="upg-thumb" src="Courtyard_BS2-S0.png" alt="Reinforced Forge" style="object-fit:cover;">
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;"><b>⚒️ Reinforced Forge (Stage 2)</b><b class="p-gold">${cost}g</b></div>
              <div class="p-muted" style="margin:3px 0 5px;">+10% Global Mission Success. ${S.bsUnlock1Done ? "✅ Blueprint Ready!" : "Complete 'Forge Blueprint' Weekly Mission."}</div>
            </div>
          </div>
          <button class="btn primary" data-action="buy-upgrade" data-upg="bs_2" ${(locked || !!prereq || S.gold < cost) ? "disabled" : ""}>Upgrade Forge (${cost}g)</button>`, prereq);
    } else if (S.blacksmithLv === 2) {
      const cost = getUpgradePrice(rl ? 2400 : 1800);
      const missing = [];
      if (S.taproomLv < 5) missing.push("Tavern Renown V (17 Pieces)");
      if (!S.bsUnlock2B) missing.push(`Foundry Weekly Contracts (${S.bsUnlock2A ? "1/2" : "0/2"} done)`);
      const prereq = missing.length ? `Forge Lv.3 requires ${missing.join(" & ")}` : "";
      pushCard(`
          <div class="upg-thumb-row">
            <img class="upg-thumb" src="Courtyard_BS3-S0.png" alt="Masterwork Foundry" style="object-fit:cover;">
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;"><b>⚒️ Masterwork Foundry (Stage 3)</b><b class="p-gold">${cost}g</b></div>
              <div class="p-muted" style="margin:3px 0 5px;">+15% Global Mission Success. ${S.bsUnlock2B && S.taproomLv >= 5 ? "✅ Crucible Ready!" : "Complete Foundry Parts 1 & 2 Weekly Missions."}</div>
            </div>
          </div>
          <button class="btn primary" data-action="buy-upgrade" data-upg="bs_3" ${(locked || !!prereq || S.gold < cost) ? "disabled" : ""}>Build Foundry (${cost}g)</button>`, prereq);
    }

    if (!S.barStaffHired) {
      const cost = getUpgradePrice(3000);
      const missing = [];
      if (S.taproomLv < 4) missing.push("Tavern Renown IV (13 Pieces)");
      if (S.tapTier < 3) missing.push("Master Alchemist Tap");
      const prereq = missing.length ? `Full Bar Staff requires ${missing.join(" & ")}` : "";
      const staffThumb = S.taproomLv >= 5 ? "Barmaid_1_Lv5.png" : (S.taproomLv <= 2 ? "Barmaid_1_Lv1.png" : "Barmaid_1.png");
      pushCard(`
          <div class="upg-thumb-row">
            <div class="upg-thumb" style="background-image:url('${staffThumb}');background-size:500% 500%;background-position:0% 100%;background-repeat:no-repeat;" aria-label="Full Bar Staff"></div>
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;"><b>👑 Full Bar Staff (2 Barmaids &amp; 1 Barback)</b><b class="p-gold">${cost}g</b></div>
              <div class="p-muted" style="margin:3px 0 5px;"><b>Endgame Automated Service!</b> Tessa, Elena &amp; Bram weave trays to every seat &amp; standing spot automatically (prioritizing Soldiers &amp; VIPs!).</div>
            </div>
          </div>
          <button class="btn primary" data-action="buy-upgrade" data-upg="bar_staff" ${(locked || !!prereq || S.gold < cost) ? "disabled" : ""}>Hire Bar Staff (${cost}g)</button>`, prereq);
    }
  }

  const cards = [...unlockedCards, ...lockedCards, ...builtCards];
  const grid = document.getElementById("upgrade-list-grid");
  if (grid) grid.innerHTML = cards.length ? cards.join("") : `<div class="menu-card">All upgrades in this section have been constructed!</div>`;
}

function renderBandModal() {
  if (!S) return;
  const locked = S.phase !== "setup";
  const statusEl = document.getElementById("band-booking-status");
  const bandGrid = document.getElementById("band-offers-grid");
  if (!bandGrid) return;
  if (!S.stageBuilt) {
    if (statusEl) statusEl.innerHTML = `<span class="p-muted">Build the Live Music Stage in Campus Upgrades first.</span>`;
    bandGrid.innerHTML = "";
    return;
  }
  const bookedObj = S.bookedBand ? BANDS.find(x => x.id === S.bookedBand) : null;
  if (statusEl) {
    if (bookedObj) {
      statusEl.innerHTML = `<b style="color:#1b6b36;">✓ Booked for Thu–Sat:</b> <b>${bookedObj.name}</b> — ${bookedObj.desc}`;
    } else if (S.dayIdx > 4) {
      statusEl.innerHTML = `<span class="p-muted">Weekend shows are already underway — new touring bands arrive for booking on <b>Sunday morning</b>.</span>`;
    } else if (locked) {
      statusEl.innerHTML = `<b style="color:#8b5314;">🔔 Doors are open:</b> You can audition bands right now, and confirm your booking during <b>12:00 PM Setup</b> (Sun–Thu).`;
    } else {
      statusEl.innerHTML = `Audition &amp; book one touring band before Thursday evening — they'll take the stage live every <b>Thursday, Friday &amp; Saturday</b>!`;
    }
  }
  const BAND_ART_MAP = {
    caitlin: "Band_Concepts/01_caitlin.jpg", velvet: "Band_Concepts/02_velvet.jpg",
    crows: "Band_Concepts/03_crows.jpg", lateshift: "Band_Concepts/04_lateshift.jpg",
    lowtide: "Band_Concepts/05_lowtide.jpg", heavyhearts: "Band_Concepts/06_heavyhearts.jpg",
    coldfront: "Band_Concepts/07_coldfront.jpg", highwater: "Band_Concepts/08_highwater.jpg",
    glassharbor: "Band_Concepts/09_glassharbor.jpg", silverline: "Band_Concepts/10_silverline.jpg",
    cobalt_choir: "Band_Concepts/11_cobalt_choir.jpg"
  };
  bandGrid.innerHTML = (S.bandOffers || []).map(id => {
    const b = BANDS.find(x => x.id === id);
    if (!b) return "";
    const fee = Math.round(getUpgradePrice(b.fee) * (typeof getCurrentSeasonMod === "function" ? (getCurrentSeasonMod().bandFeeMult || 1.0) : 1.0));
    const isBooked = S.bookedBand === b.id;
    const canBook = !S.bookedBand && S.dayIdx <= 4 && S.gold >= fee && !locked;
    const song = (typeof BAND_SONGS !== "undefined" && BAND_SONGS[b.id]) ? BAND_SONGS[b.id] : null;
    const isAud = bandAuditionId === b.id;
    return `
      <div class="menu-card" style="border-color:${isBooked ? "#8c5312" : "#967247"};">
        ${BAND_ART_MAP[b.id] ? `<img class="band-book-thumb" src="${BAND_ART_MAP[b.id]}" alt="${b.name}">` : ""}
        <div style="display:flex;justify-content:space-between;"><b>${b.secret ? "🌹" : "🎸"} ${b.name}${b.secret ? ` <span class="badge soc">SECRET</span>` : ""}</b><b class="p-gold">${fee}g</b></div>
        <div class="p-cyan" style="font-size:10.5px;font-weight:700;margin:2px 0;">${b.tag}${song ? ` · ♪ "${song.title}"` : ""}</div>
        <div class="p-muted" style="margin-bottom:6px;">${b.desc}</div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button class="btn sm ${isAud ? "gold" : "cyan"}" data-action="audition-band" data-band="${b.id}">${isAud ? "⏹ Stop Song" : "🔊 Audition"}</button>
          <button class="btn sm ${isBooked ? "gold" : "primary"}" style="flex:1;" data-action="book-band" data-band="${b.id}" ${canBook ? "" : "disabled"}>
            ${isBooked ? "✓ Booked Thu–Sat" : (S.bookedBand ? "Slot Filled" : `Book (${fee}g)`)}
          </button>
        </div>
      </div>`;
  }).join("");
}

function getRevealedStationsList() {
  const list = [
    { id: "floor",   name: "Taproom Floor & Bouncer", desc: "9g/day (15g Str/Cha) + clears -1 Suspicion/day if Cha/Stealth/Edu. Cap: Unlimited (∞)." },
    { id: "garden",  name: "Out-Back Herb Garden",    desc: `1 free unlocked ingredient/day (+2g Surv/Edu). Cap: ${getStationCap("garden")}.` }
  ];
  if (S.stageBuilt) list.push({ id: "stage", name: "Live Music Stage", desc: `11g/day, slows patron patience drain (-15% / -25% Stealth/Cha) + cover. Cap: ${getStationCap("stage")}.` });
  if (S.blacksmithLv >= 1) list.push({ id: "forge", name: "Courtyard Blacksmith Forge", desc: `12g/day (18g Str/Edu). Cap: ${getStationCap("forge")}.` });
  if (S.stablesBuilt) list.push({ id: "stables", name: "Courtyard Stables", desc: `11g/day (17g Surv) + mounts ready for faster, safer ops. Cap: ${getStationCap("stables")}.` });
  return list;
}

function renderGuildModal() {
  if (!S) return;
  if (activeGuildTab === "missions") {
    renderMissionsModal();
    return;
  }
  ["roster", "recruits", "stations"].forEach(t => {
    const b = document.getElementById(`gtab-${t}`);
    if (b) b.classList.toggle("active", activeGuildTab === t);
  });
  const body = document.getElementById("guild-modal-body");
  if (!body) return;
  const stations = getRevealedStationsList();
  const cap = TAPROOM_TIERS[S.taproomLv].guildCap;

  if (activeGuildTab === "roster") {
    body.innerHTML = `
      <div style="margin-bottom:8px;font-size:12px;"><b>Active Guild Roster:</b> ${S.guild.length}/${cap} Operatives ${S.taproomLv >= 3 ? `• <span style="color:#ff9ebb;">Lv.6+ operatives can join 🌹 Petal & Thorn (up to 2/week).</span>` : ""}</div>
      <div class="menu-grid">
        ${S.guild.map(h => {
          const nextXP = h.lv < 10 ? XP_THRESHOLDS[h.lv + 1] : XP_THRESHOLDS[10];
          const initCnt = S.society.initiatedCountThisWeek || (S.society.initiatedThisWeek ? 1 : 0);
          const canInit = S.taproomLv >= 3 && h.lv >= 6 && !h.missionId && h.injuredDays === 0 && initCnt < 2 && S.society.active.length < 5;
          const varLbl = (typeof getHeroVariantLabel === "function") ? getHeroVariantLabel(h.assetKey) : "";
          const portrait = (typeof getHeroPortraitDataUrl === "function") ? getHeroPortraitDataUrl(h) : "";
          const dispName = (typeof getHeroDisplayTitle === "function") ? getHeroDisplayTitle(h) : h.name;
          const vetStar = (h.missionsCompleted || 0) >= 6 || h.lv >= 8 ? "★ " : (h.epithet ? "🏅 " : "");
          return `
            <div class="menu-card">
              <div style="display:flex;gap:8px;align-items:center;">
                ${portrait ? `<img src="${portrait}" alt="${h.name}" style="width:44px;height:44px;image-rendering:auto;border-radius:6px;border:1px solid ${(h.missionsCompleted || 0) >= 6 || h.lv >= 8 ? "#f3c852" : "#8a6434"};background:#1b120b;flex-shrink:0;" />` : ""}
                <div style="flex:1;min-width:0;">
                  <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;"><b>${vetStar}Lv.${h.lv} ${dispName} <span class="badge">${h.clsId || h.cls || "Operative"}</span>${varLbl ? ` <span class="badge" style="opacity:0.92;">${varLbl}</span>` : ""}</b><span style="color:#f0d7a8;font-weight:700;white-space:nowrap;flex-shrink:0;font-size:12px;">${h.xp}/${nextXP} XP</span></div>
                  <div style="margin:4px 0;">${h.traits.map(renderTraitBadge).join(" ")} <span class="badge weak">Weak: ${h.weakness}</span></div>
                  <div class="hero-bio-line">"${typeof getHeroBio === "function" ? getHeroBio(h) : ""}"</div>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;margin-top:6px;flex-wrap:wrap;">
                ${h.missionId ? `<span style="color:var(--cyan);">Away on Mission</span>` : (h.injuredDays > 0 ? `<span style="color:#ff8a8a;">🩹 Recovering (${h.injuredDays}d)</span>` : `
                  <select data-action="station-select" data-hero="${h.id}">${stations.map(st => {
                    const cnt = S.guild.filter(x => !x.missionId && x.station === st.id).length;
                    const stCap = st.id === "floor" ? "∞" : getStationCap(st.id);
                    const isFull = st.id !== "floor" && h.station !== st.id && cnt >= stCap;
                    return `<option value="${st.id}" ${h.station === st.id ? "selected" : ""} ${isFull ? "disabled" : ""}>${st.name} (${cnt}/${stCap}${isFull ? " · Full" : ""})</option>`;
                  }).join("")}</select>
                `)}
                <div style="display:flex;gap:4px;">
                  ${S.taproomLv >= 3 && h.lv >= 6 ? `<button class="btn society" data-action="initiate-soc" data-id="${h.id}" ${canInit ? "" : "disabled"}>🌹 Initiate</button>` : ""}
                  ${!h.isVespera ? `<button class="btn warn" data-action="dismiss-hero" data-id="${h.id}" ${h.missionId ? "disabled" : ""}>Dismiss</button>` : ""}
                </div>
              </div>
            </div>`;
        }).join("")}
      </div>`;
  } else if (activeGuildTab === "recruits") {
    body.innerHTML = `
      <div style="margin-bottom:8px;font-size:12px;"><b>Sunday Recruitment Pool:</b> Max 1 hire/day (${S.hiredToday ? "Hired today" : "Available today"}) • Capacity: ${S.guild.length}/${cap}</div>
      <div class="menu-grid">
        ${S.recruits.map(r => {
          const portrait = (typeof getHeroPortraitDataUrl === "function") ? getHeroPortraitDataUrl(r) : "";
          const varLbl = (typeof getHeroVariantLabel === "function") ? getHeroVariantLabel(r.assetKey) : "";
          return `
          <div class="menu-card">
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;">
              ${portrait ? `<img src="${portrait}" alt="${r.name}" style="width:44px;height:44px;image-rendering:auto;border-radius:6px;border:1px solid #8a6434;background:#1b120b;flex-shrink:0;" />` : ""}
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;gap:4px;"><b>Lv.${r.lv} ${r.name} <span class="badge">${r.clsId}</span>${varLbl ? ` <span class="badge" style="opacity:0.85;">${varLbl}</span>` : ""}</b><b style="color:var(--gold);">${r.cost}g</b></div>
                <div style="margin:4px 0 0;">${r.traits.map(renderTraitBadge).join(" ")} <span class="badge weak">Weak: ${r.weakness}</span></div>
                <div class="hero-bio-line">"${typeof getHeroBio === "function" ? getHeroBio(r) : ""}"</div>
              </div>
            </div>
            <button class="btn primary" data-action="hire-recruit" data-id="${r.id}" ${(S.hiredToday || S.guild.length >= cap || S.gold < r.cost) ? "disabled" : ""}>Hire Operative (${r.cost}g)</button>
          </div>`;
        }).join("") || `<div class="menu-card">No recruits remaining until Sunday morning!</div>`}
      </div>`;
  } else if (activeGuildTab === "stations") {
    const idlePool = S.guild.filter(h => !h.missionId && h.injuredDays === 0);
    const focusId = window._focusStationId || "";
    body.innerHTML = `
      <div style="margin-bottom:8px;font-size:12px;"><b>Bar Campus Idle Stations</b> <span class="badge" style="color:var(--green);border-color:rgba(102,214,132,0.45);margin-left:4px;">⚡ Auto-Fill On</span> — Open stations automatically pull your best matching idle operative from the floor (swap manually anytime; resolved nightly at 12:00 AM for +18 XP + Gold/Stock):</div>
      <div class="menu-grid">
        ${stations.map(st => {
          const cap = st.id === "floor" ? 99 : getStationCap(st.id);
          const assigned = S.guild.filter(h => !h.missionId && h.station === st.id);
          const candidates = idlePool.filter(h => h.station !== st.id);
          const isFull = st.id !== "floor" && assigned.length >= cap;
          const isFocused = focusId === st.id;
          return `
            <div class="menu-card" id="station-card-${st.id}" style="${isFocused ? "border-color:#ffe58f;box-shadow:0 0 0 2px rgba(255,229,143,0.45);" : ""}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <b>🏰 ${st.name}</b>
                <span class="badge" style="color:${isFull ? "var(--green)" : "var(--gold)"};">${assigned.length}/${st.id === "floor" ? "∞" : cap}</span>
              </div>
              <div style="color:var(--muted);margin:4px 0 7px;font-size:11.5px;">${st.desc}</div>
              <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:7px;">
                ${assigned.length ? assigned.map(a => `
                  <span style="display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:5px;background:rgba(243,200,82,0.14);border:1px solid rgba(243,200,82,0.45);font-size:11px;color:#ffe8a3;font-weight:700;">
                    ${a.isVespera ? "Vespera" : a.name} (Lv.${a.lv})
                    ${st.id !== "floor" ? `<button class="btn warn sm" data-action="quick-assign-station" data-hero="${a.id}" data-station="floor" title="Return to Taproom Floor" style="padding:0 5px;min-height:18px;font-size:10px;line-height:1;">✕</button>` : ""}
                  </span>`).join("") : `<span style="font-size:11px;color:var(--muted);font-style:italic;">No operatives stationed here yet.</span>`}
              </div>
              ${!isFull && candidates.length ? `
                <div style="border-top:1px solid rgba(255,224,150,0.14);padding-top:6px;">
                  <div style="font-size:10.5px;color:var(--muted);margin-bottom:4px;">Assign idle operative:</div>
                  <div style="display:flex;flex-wrap:wrap;gap:4px;">
                    ${candidates.map(c => `
                      <button class="btn cyan sm" data-action="quick-assign-station" data-hero="${c.id}" data-station="${st.id}" style="padding:2px 7px;min-height:24px;font-size:10.8px;">
                        + ${c.isVespera ? "Vespera" : c.name} (Lv.${c.lv})
                      </button>`).join("")}
                  </div>
                </div>` : (isFull ? `<div style="font-size:10.5px;color:var(--green);font-weight:700;">✓ Station at full capacity</div>` : "")}
            </div>`;
        }).join("")}
      </div>`;
    if (focusId) {
      requestAnimationFrame(() => {
        const el = document.getElementById(`station-card-${focusId}`);
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }
  }
}

function renderMissionsModal() {
  if (!S) return;
  const body = document.getElementById("missions-modal-body");
  if (!body) return;
  if (S.legendary && S.legendary.active && isDashTabOpen("missions")) {
    showTutorialPopup("legendary_quests");
  }
  if (typeof window._msnSubTab === "undefined" || (window._msnSubTab !== "contracts" && window._msnSubTab !== "active")) {
    window._msnSubTab = "contracts";
  }
  if (typeof window._msnHeroSel === "undefined") window._msnHeroSel = {};

    const idleGuild = S.guild.filter(h => !h.missionId && h.injuredDays === 0);
    const idleSoc = S.society.active.filter(h => !h.missionId && h.injuredDays === 0);
    const diff = getDiff();

    const buildRewardPills = (m, chosenOdds = null) => {
      const pills = [];
      const qmAdd = (S.originId === "quartermaster") ? 1 : 0;
      if (m.kind === "forage") {
        const ingObj = INGREDIENTS.find(g => g.id === m.ingReward);
        const yMin = (typeof getForageYield === "function") ? getForageYield(0) : 2;
        const yMax = (typeof getForageYield === "function") ? getForageYield(2) : 4;
        const yExact = (chosenOdds && typeof getForageYield === "function") ? getForageYield(chosenOdds.matches) : null;
        const yTxt = yExact !== null ? `+${yExact}` : `+${yMin}–${yMax}`;
        pills.push(`<span class="msn-pill good">🌿 ${yTxt} ${ingObj ? ingObj.name : m.ingReward}</span>`);
      } else {
        if (m.goldReward > 0) pills.push(`<span class="msn-pill gold">💰 +${Math.round(m.goldReward * diff.payoutMult)}g</span>`);
        if (m.intelReward > 0 || m.kind === "risky_daily") {
          pills.push(`<span class="msn-pill cyan">🕵️ +${m.intelReward || 1} Intel</span>`);
          if (m.kind === "risky_daily") pills.push(`<span class="msn-pill good">📦 +${1 + qmAdd} Pantry</span>`);
        }
        if (m.kind === "special_weekly") {
          if (m.pantryBundle > 0) pills.push(`<span class="msn-pill good">📦 +${m.pantryBundle + qmAdd} Pantry</span>`);
          if (m.bonusRecruit) pills.push(`<span class="msn-pill gold">👤 +1 Veteran Recruit</span>`);
        }
        if (m.suspClear > 0 || m.kind === "daily_cover" || m.kind === "counter_weekly") {
          const clr = m.suspClear || (m.kind === "daily_cover" ? 1 : (diff.id === "easy" ? 4 : (diff.realLifeRules ? 2 : 3)));
          pills.push(`<span class="msn-pill good">🛡️ -${clr} Susp</span>`);
        }
        if (m.kind === "std_weekly") {
          const lo = (S.taproomLv >= 2 ? 3 : 2) + qmAdd;
          const hi = lo + 1;
          pills.push(`<span class="msn-pill good">📦 +${lo}–${hi} Pantry</span>`);
        }
        if (m.kind === "society_weekly") {
          pills.push(`<span class="msn-pill good">📦 +${2 + qmAdd}–${3 + qmAdd} Pantry</span>`);
        }
        if (m.kind === "bs_unlock_1" || m.kind === "bs_unlock_2a" || m.kind === "bs_unlock_2b") {
          pills.push(`<span class="msn-pill gold">⚒️ Forge Unlock</span>`);
        }
        if (m.kind === "recon_30" || m.kind === "recon_40") {
          pills.push(`<span class="msn-pill cyan">🎯 Finale Intel</span>`);
          pills.push(`<span class="msn-pill" style="color:#ff9ebb;border-color:rgba(255,158,187,0.45);">🌹 Thornbound +10%</span>`);
        }
      }
      pills.push(`<span class="msn-pill">⭐ +${m.xp || 35} XP</span>`);
      if (m.intelCost > 0) pills.push(`<span class="msn-pill cyan">-${m.intelCost} 🕵️</span>`);
      const lSusp = (typeof getMissionLaunchSusp === "function") ? getMissionLaunchSusp(m) : (m.launchSusp || 0);
      if (lSusp > 0) pills.push(`<span class="msn-pill warn">+${lSusp} Susp</span>`);
      return pills.join("");
    };

    const renderMsnCard = (m) => {
      const rawCands = m.societyOnly ? idleSoc : ((m.kind === "recon_30" || m.kind === "recon_40") ? [...idleSoc, ...idleGuild] : idleGuild);
      const ranked = rawCands.map(h => {
        const isSoc = S.society.active.some(s => s.id === h.id);
        const odds = calcMissionOdds(h, m, false);
        return { h, isSoc, odds, key: `${h.id}|${isSoc ? "1" : "0"}` };
      }).sort((a, b) => (b.odds.chance - a.odds.chance) || (a.odds.casRate - b.odds.casRate) || (b.h.lv - a.h.lv));

      let selKey = window._msnHeroSel[m.id];
      let chosen = ranked.find(r => r.key === selKey) || ranked[0] || null;
      if (chosen) window._msnHeroSel[m.id] = chosen.key;

      const hero = chosen ? chosen.h : null;
      const odds = chosen ? chosen.odds : null;
      const portrait = (hero && typeof getHeroPortraitDataUrl === "function") ? getHeroPortraitDataUrl(hero) : "";
      const winColor = !odds ? "#666" : (odds.chance >= 75 ? "#57d982" : (odds.chance >= 48 ? "#f0b93b" : "#e65c5c"));
      const needIntel = m.intelCost || 0;
      const canDispatch = !!chosen && S.intel >= needIntel;

      const ed = (typeof getEffectiveMissionDays === "function") ? getEffectiveMissionDays(m.days) : m.days;
      const dayTag = ed < m.days
        ? `<span class="msn-day-tag relay">${ed}d ⚡</span>`
        : `<span class="msn-day-tag">${m.days}d</span>`;

      const traitPills = (m.reqTraits || []).map(t => {
        const matched = hero && hero.traits && hero.traits.includes(t);
        return `<span class="msn-pill ${matched ? "match" : ""}">${matched ? "✓ " : ""}${TRAIT_ICONS[t] || ""} ${t}${matched ? " +15%" : ""}</span>`;
      }).join("");
      const hazPill = m.hazard
        ? `<span class="msn-pill ${odds && odds.clashed ? "clash" : "warn"}">${odds && odds.clashed ? "🚨 Clash: " : "⚠️ "}${TRAIT_ICONS[m.hazard] || ""} ${m.hazard}${odds && odds.clashed ? " -25%" : ""}</span>`
        : `<span class="msn-pill good">🛡️ 0% Risk</span>`;

      const bondTitle = (odds && odds.bondNotes && odds.bondNotes.length) ? ` title="${odds.bondNotes.join(" · ")}"` : "";

      return `
        <div class="menu-card msn-card msn-compact ${m.societyOnly ? "society-card" : ""}" style="${m.isSpecial ? "border-color:#f3c852;box-shadow:inset 0 0 12px rgba(243,200,82,0.14);" : ""}">
          <div class="msn-line1">
            <div class="msn-title-wrap">
              <span class="msn-title" style="${m.isSpecial ? "color:#ffe89e;" : ""}">${m.societyOnly ? "🌹 " : ""}${m.title}</span>
              ${dayTag}
            </div>
            <div class="msn-pills">${buildRewardPills(m, odds)}</div>
          </div>
          <div class="msn-pills msn-line2">${traitPills} ${hazPill}</div>
          ${chosen ? `
            <div class="msn-line3">
              <div class="msn-hero-compact"${bondTitle}>
                ${portrait ? `<img src="${portrait}" alt="${hero.name}" class="msn-hero-portrait sm" />` : ""}
                <div class="msn-hero-info">
                  <div class="msn-hero-name">${chosen.isSoc ? "🌹 " : ""}${hero.name.split(" ")[0]} <span class="msn-hero-cls">Lv.${hero.lv} ${hero.clsId}</span></div>
                  <div class="msn-hero-odds">
                    <b style="color:${winColor};">${odds.chance}% Win</b>
                    <span style="color:${odds.casRate > 0 ? "#ff9c9c" : "#8ae6a5"};">${odds.casRate}% Risk</span>
                  </div>
                </div>
                <button class="btn primary sm msn-go-btn" data-action="dispatch-msn" data-msn="${m.id}" ${!canDispatch ? "disabled" : ""}>Dispatch →</button>
              </div>
              ${ranked.length > 1 ? `
                <div class="msn-roster-strip">
                  ${ranked.map(r => {
                    const pUrl = (typeof getHeroPortraitDataUrl === "function") ? getHeroPortraitDataUrl(r.h) : "";
                    return `<button type="button" class="msn-hero-chip ${r.key === chosen.key ? "selected" : ""}" data-action="msn-pick-hero" data-msn="${m.id}" data-hero="${r.key}" title="Select ${r.h.name} (${r.odds.chance}% Win / ${r.odds.casRate}% Risk)">
                      ${pUrl ? `<img src="${pUrl}" alt="${r.h.name}" />` : ""}
                      <span>${r.h.name.split(" ")[0]} ${r.odds.chance}%</span>
                    </button>`;
                  }).join("")}
                </div>` : ""}
            </div>
          ` : `
            <div class="msn-hero-compact empty">
              <span>No idle ${m.societyOnly ? "Thornbound" : "Guild"} operatives available.</span>
              <button class="btn primary sm msn-go-btn" disabled>Dispatch →</button>
            </div>
          `}
        </div>`;
    };

    const renderActiveOps = () => {
      if (!S.activeMissions.length) {
        return `<div class="menu-card" style="text-align:center;padding:18px;">No operatives currently in the field. Dispatch heroes from <b>Contracts</b>!</div>`;
      }
      return `<div class="menu-grid">${S.activeMissions.map(am => {
        const h = [...S.guild, ...S.society.active].find(x => x.id === am.heroId);
        const portrait = (h && typeof getHeroPortraitDataUrl === "function") ? getHeroPortraitDataUrl(h) : "";
        const tot = Math.max(1, am.totalDays || am.days || 1);
        const doneDays = Math.max(0, tot - (am.daysLeft || 0));
        const pct = Math.max(12, Math.min(100, Math.round(((doneDays + 0.5) / tot) * 100)));
        return `
          <div class="menu-card ${am.societyOnly ? "society-card" : ""}">
            <div style="display:flex;gap:8px;align-items:center;">
              ${portrait ? `<img src="${portrait}" alt="${h ? h.name : "Operative"}" class="msn-hero-portrait sm" />` : ""}
              <div style="flex:1;min-width:0;">
                <div class="msn-title">${am.title}</div>
                <div class="msn-loc">${h ? `${h.name} (Lv.${h.lv} ${h.clsId})` : (am.heroName || "Operative")} · 📍 ${am.region || "Field"}</div>
              </div>
              <span class="msn-pill cyan">${am.daysLeft}d left</span>
            </div>
            <div class="msn-prog-track"><div class="msn-prog-fill" style="width:${pct}%;"></div></div>
            <div style="display:flex;justify-content:space-between;font-size:10.5px;color:#bba585;margin-top:3px;">
              <span>Day ${Math.min(tot, doneDays + 1)} of ${tot}</span>
              <span>${am.daysLeft <= 1 ? "Returning at 12:00 AM Midnight!" : "En route…"}</span>
            </div>
          </div>`;
      }).join("")}</div>`;
    };

    const sub = window._msnSubTab;
    const totalContracts = S.dailyBoard.length + S.weeklyBoard.length;
    const renderContractsTab = () => `
      <div class="msn-section-hd">☀️ Daily Contracts <span>1 Day · Refreshes Every Morning</span></div>
      <div class="menu-grid">${S.dailyBoard.map(renderMsnCard).join("") || `<div class="menu-card" style="text-align:center;padding:12px;">All daily contracts dispatched! New ones arrive tomorrow morning.</div>`}</div>
      <div class="msn-section-hd" style="margin-top:12px;">🗺️ Weekly Expeditions <span>Multi-Day · Refreshes Sunday</span></div>
      <div class="menu-grid">${S.weeklyBoard.map(renderMsnCard).join("") || `<div class="menu-card" style="text-align:center;padding:12px;">All weekly expeditions dispatched! New ones arrive Sunday morning.</div>`}</div>`;

    const subContent = sub === "active" ? renderActiveOps() : renderContractsTab();

    const renderLegendaryBanner = () => {
      if (!S.legendary) return "";
      let html = "";
      // Show active 5-part Legendary Quest Wax-Seal Card
      const act = S.legendary.active;
      if (act && typeof LEGENDARY_QUESTS !== "undefined") {
        const qDef = LEGENDARY_QUESTS.find(q => q.id === act.questId);
        if (qDef) {
          const stg = qDef.stages[act.stageIdx] || qDef.stages[0];
          const allIdle = [...idleGuild, ...idleSoc].filter(h => qDef.id === "leg_vespera" ? h.isVespera : h.clsId === qDef.clsId);
          const boostOn = !!(act.stageIdx === 3 && window._legPart4Boost);
          const rankedLeg = allIdle.map(h => ({ h, odds: calcLegendaryStageOdds(h, qDef, act.stageIdx, boostOn) }))
            .sort((a, b) => b.odds.chance - a.odds.chance);
          const pick = rankedLeg.find(r => r.h.id === (window._legHeroSel || act.heroId)) || rankedLeg[0] || null;
          if (pick) window._legHeroSel = pick.h.id;
          const pUrl = (pick && typeof getHeroPortraitDataUrl === "function") ? getHeroPortraitDataUrl(pick.h) : "";
          const campusMet = act.stageIdx === 1 && typeof checkLegendaryCampusBonus === "function" && checkLegendaryCampusBonus(qDef);
          const canBoost = act.stageIdx === 3 && qDef.part4Cost && S.intel >= qDef.part4Cost.intel && S.gold >= qDef.part4Cost.gold;
          const pips = qDef.stages.map((_, pi) => `<span class="leg-pip ${pi < act.stageIdx ? "done" : (pi === act.stageIdx ? "now" : "")}">${pi < act.stageIdx ? "✓" : (pi + 1)}</span>`).join("");

          html += `
            <div class="leg-quest-card ${qDef.secret ? "vespera-secret" : ""}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div>
                  <span class="leg-kicker">${qDef.secret ? "🌹 HIDDEN 11TH QUEST · VESPERA'S LINEAGE" : `✨ RARE 5-PART LEGENDARY QUEST · ${qDef.clsId.toUpperCase()}`}</span>
                  <div class="leg-title" style="display:flex;align-items:center;gap:7px;">${getRelicIconHTML(qDef.relicIdx, qDef.artifactIcon, 26)}<span>${qDef.title} — ${stg.title}</span></div>
                </div>
                <div class="leg-pips" title="5-Part Legendary Quest Progress">${pips}</div>
              </div>
              <div class="leg-brief">${stg.brief}</div>
              <div class="msn-pills" style="margin:6px 0;">
                <span class="msn-pill gold" style="display:inline-flex;align-items:center;gap:4px;">${getRelicIconHTML(qDef.relicIdx, qDef.artifactIcon, 16)} Reward: ${qDef.artifactName} (${qDef.passiveTag})</span>
                <span class="msn-pill cyan">⏱️ ${stg.days}d</span>
                ${qDef.traits.map(t => `<span class="msn-pill match">${TRAIT_ICONS[t] || ""} ${t}</span>`).join("")}
                <span class="msn-pill warn">⚠️ Hazard: ${qDef.hazard}</span>
                ${act.stageIdx === 1 && qDef.campusReq ? `<span class="msn-pill ${campusMet ? "good" : ""}">${campusMet ? "✓ +12% Campus Bonus:" : "Campus Bonus:"} ${qDef.campusReq.label}</span>` : ""}
              </div>
              ${act.inProgress ? `
                <div class="msn-hero-box" style="justify-content:center;color:#ffe58f;font-weight:700;">⚔️ Operative currently on ${stg.title} — check Active Ops tab!</div>
              ` : (pick ? `
                <div class="msn-hero-box" style="border-color:rgba(243,200,82,0.5);">
                  ${pUrl ? `<img src="${pUrl}" alt="${pick.h.name}" class="msn-hero-portrait" />` : ""}
                  <div style="flex:1;min-width:0;">
                    <div style="display:flex;justify-content:space-between;gap:6px;">
                      <b style="color:#fff4d6;">Lv.${pick.h.lv} ${pick.h.name} (${pick.h.clsId})</b>
                      <b style="color:${pick.odds.chance >= 75 ? "#72e698" : "#ffe58f"};">${pick.odds.chance}% Win · ${pick.odds.casRate}% Risk</b>
                    </div>
                    <div class="msn-odds-bar"><div class="msn-odds-fill" style="width:${pick.odds.chance}%;background:${pick.odds.chance >= 75 ? "#57d982" : "#f3c852"};"></div></div>
                    ${pick.odds.clashed ? `<div style="font-size:10px;color:#ff8a8a;margin-top:2px;">⚠️ Warning: Hero weakness clashes with quest hazard (-25% odds, 2x risk)!</div>` : ""}
                  </div>
                </div>
                <div class="msn-prep-row" style="margin-top:6px;">
                  <div class="msn-prep-group">
                    ${act.stageIdx === 3 && qDef.part4Cost ? `<button type="button" class="msn-prep-btn ${boostOn ? "on" : ""}" data-action="leg-toggle-boost" ${(!canBoost && !boostOn) ? "disabled" : ""}>🎯 ${qDef.part4Cost.label}</button>` : `<span style="font-size:10.5px;color:#d9be92;">${act.retryAvailable ? "🔄 Retry available — regrouped & ready!" : "Only matching-class operatives may lead."}</span>`}
                  </div>
                  <button class="btn gold sm" data-action="dispatch-legendary" data-hero="${pick.h.id}">Launch Part ${act.stageIdx + 1}/5 →</button>
                </div>
              ` : `<div class="msn-hero-box" style="justify-content:center;color:#ffba6b;font-size:11px;">Waiting for an idle, healthy ${qDef.id === "leg_vespera" ? "Vespera" : qDef.clsId} to lead Part ${act.stageIdx + 1}/5.</div>`)}
            </div>`;
        }
      }
      // Show active run Claimed Relics strip
      if (S.legendary.completed && S.legendary.completed.length && typeof LEGENDARY_QUESTS !== "undefined") {
        const chips = S.legendary.completed.map(aId => {
          const q = LEGENDARY_QUESTS.find(x => x.artifactId === aId);
          return q ? `<span class="msn-pill gold" style="display:inline-flex;align-items:center;gap:4px;" title="${q.passiveDesc}">${getRelicIconHTML(q.relicIdx, q.artifactIcon, 16)} ${q.artifactName} · ${q.passiveTag}</span>` : "";
        }).join("");
        html += `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;padding:6px 9px;background:rgba(48,28,12,0.75);border:1px solid #c89b3c;border-radius:6px;"><b style="font-size:11px;color:#ffe58f;">🏆 Active Campaign Relics:</b> ${chips}</div>`;
      }
      return html;
    };

    body.innerHTML = `
      ${renderLegendaryBanner()}
      <div class="msn-topbar">
        <div class="msn-subtabs">
          <button type="button" class="msn-subtab ${sub === "contracts" ? "active" : ""}" data-action="msn-subtab" data-sub="contracts">📜 Contracts (${totalContracts})</button>
          <button type="button" class="msn-subtab ${sub === "active" ? "active" : ""}" data-action="msn-subtab" data-sub="active">⏳ Active Ops (${S.activeMissions.length})</button>
        </div>
        <div class="msn-res-strip">
          <span>🕵️ <b>${S.intel}</b> Intel</span>
          <span>🛡️ <b>${idleGuild.length}</b>/${S.guild.length} Guild Idle</span>
          ${S.society.active.length ? `<span>🌹 <b>${idleSoc.length}</b>/${S.society.active.length} Society Idle</span>` : ""}
        </div>
      </div>
      ${subContent}`;
}

function renderSocietyModal() {
  const body = document.getElementById("society-modal-body");
  if (!body || !S) return;
  const diff = getDiff();
  const eligibleGuild = S.guild.filter(h => h.lv >= 6 && !h.missionId && h.injuredDays === 0);

  const reconBox = `
    <div class="menu-grid" style="margin-bottom:10px;">
      <div class="menu-card society-card">
        <b>🎯 Week 4 Recon — Key Finale Strength</b>
        <div style="margin-top:4px;color:${S.endgame.recon30Revealed ? "var(--green)" : "var(--muted)"};">
          ${S.endgame.recon30Revealed ? `REVEALED: <b>${TRAIT_ICONS[S.endgame.strengthTrait]} ${S.endgame.strengthTrait}</b> (+15% on 100% of Finale Ops!)` : `Unrevealed (4 Intel Milestone appears Week 4 · Thornbound +10%!)`}
        </div>
      </div>
      <div class="menu-card society-card">
        <b>🎯 Week 6 Recon — Common Regime Hazard</b>
        <div style="margin-top:4px;color:${S.endgame.recon40Revealed ? "#ff9ebb" : "var(--muted)"};">
          ${S.endgame.recon40Revealed ? `REVEALED: <b>${TRAIT_ICONS[S.endgame.hazardWeakness]} ${S.endgame.hazardWeakness}</b> (-25% clash & 65% casualty risk!)` : `Unrevealed (4 Intel Milestone appears Week 6 · Thornbound +10%!)`}
        </div>
      </div>
    </div>`;

  let finaleSection = "";
  const finMode = (typeof isFinaleMode === "function") ? isFinaleMode() : (S.week >= FINALE_WEEK && !S.endlessMode);
  if (finMode) {
    finaleSection = `
      <div class="menu-card society-card" style="border-color:var(--gold);margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;">
          <b style="font-size:14px;color:var(--gold);">⚔️ WEEK 12 COUP FINALE — Overthrow Probability: ${S.endgame.overthrowProb}%</b>
          <span class="badge soc">${diff.realLifeRules ? "Real Life: Pure RNG — Always Rolls 1–100 (No Caveats)" : "85%+ = Automatic Decisive Victory!"}</span>
        </div>
        <div style="color:var(--muted);margin:4px 0 8px 0;">Assign 2 Active Petal & Thorn operatives daily. Dispatched operatives take a mandatory <b>1-Day Rest Cooldown</b> tomorrow.</div>
        <div class="menu-grid">
          ${S.endgame.finaleMissionsToday.map((op, idx) => {
            const avail = S.society.active.filter(h => h.injuredDays === 0 && h.restDays === 0);
            const selHero = S.society.active.find(h => h.id === op.heroId);
            const odds = selHero ? calcMissionOdds(selHero, op, op.briefing) : null;
            return `
              <div class="menu-card">
                <b>${op.title}</b>
                <div style="margin:4px 0;">Favors: ${op.reqTraits.map(renderTraitBadge).join(" ")} <span class="badge weak">Hazard: ${op.hazard}</span></div>
                <select data-action="finale-select" data-slot="${idx}" style="width:100%;margin-bottom:6px;" ${S.phase !== "setup" ? "disabled" : ""}>
                  <option value="">-- Unassigned (Forfeit ${diff.realLifeRules ? "-4%" : (diff.id === "easy" ? "-2%" : "-3%")}) --</option>
                  ${avail.map(h => {
                    const o = calcMissionOdds(h, op, op.briefing);
                    return `<option value="${h.id}" ${op.heroId === h.id ? "selected" : ""}>${h.name} (Lv.${h.lv}) — ${o.chance}% Win / ${o.casRate}% Risk</option>`;
                  }).join("")}
                </select>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:10px;color:var(--gold);">${odds ? `Odds: ${odds.chance}%` : "No operative assigned"}</span>
                  ${!diff.realLifeRules ? `<button class="btn ${op.briefing ? "gold" : "cyan"}" data-action="toggle-briefing" data-slot="${idx}" ${S.phase !== "setup" ? "disabled" : ""}>${op.briefing ? "✓ Briefing (+10%)" : "+ Briefing (3 🕵️)"}</button>` : ""}
                </div>
              </div>`;
          }).join("")}
        </div>
      </div>`;
  }

  body.innerHTML = `
    ${finaleSection}${reconBox}
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
      <b>🌹 Active Thornbound (${S.society.active.length}/5 Exclusive Finale Squad)</b>
      <span style="font-size:11px;color:var(--muted);">Initiations this week: ${S.society.initiatedCountThisWeek || (S.society.initiatedThisWeek ? 1 : 0)}/2</span>
    </div>
    <div class="stat-mini-bar" style="height:8px;margin-bottom:10px;" title="Thornbound Coup Readiness"><div class="stat-mini-fill" style="width:${Math.round((S.society.active.length / 5) * 100)}%;background:linear-gradient(90deg,#9c2858,#ff8ac0);"></div></div>
    <div class="menu-grid" style="margin-bottom:10px;">
      ${S.society.active.map(h => {
        const pUrl = (typeof getHeroPortraitDataUrl === "function") ? getHeroPortraitDataUrl(h) : "";
        return `
        <div class="menu-card society-card">
          <div style="display:flex;gap:8px;align-items:center;margin-bottom:5px;">
            ${pUrl ? `<img src="${pUrl}" alt="${h.name}" class="msn-hero-portrait" style="width:42px;height:42px;" />` : ""}
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;gap:4px;"><b>Lv.${h.lv} ${h.name} <span class="badge">${h.clsId}</span></b><span style="color:var(--cyan);font-size:10.5px;">${h.restDays > 0 ? "Resting (1d)" : (h.injuredDays > 0 ? `Injured (${h.injuredDays}d)` : (h.missionId ? "On Mission" : "✓ Ready"))}</span></div>
              <div style="margin-top:4px;">${h.traits.map(renderTraitBadge).join(" ")} <span class="badge weak">Weak: ${h.weakness}</span></div>
            </div>
          </div>
          ${!finMode ? `<button class="btn sm" data-action="retire-soc" data-id="${h.id}" ${(h.missionId || S.society.nonActive.length >= 5) ? "disabled" : ""}>Move to Non-Active Cover (+${diff.nonActiveGold}g/d)</button>` : ""}
        </div>`;
      }).join("") || `<div class="menu-card society-card">No Thornbound sworn in yet. Train Guild heroes to <b>Level 7+</b> to swear them in!</div>`}
    </div>
    ${!finMode && eligibleGuild.length > 0 ? `
      <div class="menu-card" style="margin-bottom:10px;">
        <b>⚔️ Eligible Lv.6+ Operatives Ready to Become Thornbound:</b>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
          ${eligibleGuild.map(h => `<button class="btn society" data-action="initiate-soc" data-id="${h.id}" ${((S.society.initiatedCountThisWeek || (S.society.initiatedThisWeek ? 1 : 0)) >= 2 || S.society.active.length >= 5) ? "disabled" : ""}>🌹 Swear In Lv.${h.lv} ${h.name} (${h.traits.join("+")}, Weak:${h.weakness})</button>`).join("")}
        </div>
      </div>` : ""}
    <div class="menu-grid">
      <div class="menu-card"><b>🪙 Non-Active Cover (${S.society.nonActive.length}/5 • +${diff.nonActiveGold}g/d each)</b><div style="color:var(--muted);margin-top:4px;">${S.society.nonActive.map(h => `${h.name} (Lv.${h.lv} ${h.clsId})`).join(", ") || "None"}</div></div>
      <div class="menu-card society-card"><b>🕯️ Bench of the Fallen (${S.society.fallen.length} Candles Lit)</b><div style="color:#ff9ebb;margin-top:4px;">${S.society.fallen.map(f => `🕯️ ${f.name} (Lv.${f.lv} ${f.clsId}, Wk ${f.weekDied})`).join("<br>") || "No fallen Thornbound."}</div></div>
    </div>`;
}

function renderEODModal() {
  const body = document.getElementById("eod-body");
  const title = document.getElementById("eod-title");
  if (!body || !S) return;
  if (title) title.textContent = `🌙 12:00 AM — Week ${S.week} ${DAYS_OF_WEEK[S.dayIdx]} Ledger`;

  const rl = getDiff().realLifeRules;
  const finMode = (typeof isFinaleMode === "function") ? isFinaleMode() : (S.week >= FINALE_WEEK && !S.endlessMode);
  const showStipend = !finMode && !rl && !S.stipendClaimedToday;
  const stipendAmt = getDiff().stipendGold || 15;

  let stipendHTML = "";
  const charterEarned = META.adsRemoved || S.taproomLv >= 2 || Object.values(META.victories).some(v => v > 0);
  if (showStipend && charterEarned) {
    stipendHTML = `
      <div class="menu-card" style="border-color:#8c5312;margin-bottom:10px;">
        <b class="p-gold">👑 Guildmaster's Charter Bonus (Nightly Supply Drop):</b>
        <div class="p-muted" style="margin:3px 0 6px 0;">Claim tonight's tavern charter reward—choose bonus gold or a fresh pantry ingredient!</div>
        <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;">
          <button class="btn gold" data-action="claim-stipend" data-choice="gold">🪙 Claim +${stipendAmt}g</button>
          <button class="btn cyan" data-action="claim-stipend" data-choice="ing">🌿 Claim +1 Ingredient</button>
        </div>
      </div>`;
  } else if (!finMode && !rl && S.stipendClaimedToday) {
    stipendHTML = `<div class="menu-card p-green" style="border-color:#2b7a40;margin-bottom:10px;font-weight:700;">✔ Tonight's Guildmaster's Charter Bonus claimed!</div>`;
  }

  // Build "Shift MVP" highlight & 7-Day Profit/Suspicion Sparkline SVG!
  const ds = S.dailyStats || {};
  let topItemStr = "Quiet Night";
  const ic = ds.itemCounts || {};
  const topPair = Object.entries(ic).sort((a, b) => b[1] - a[1])[0];
  if (topPair) {
    const mDef = MENU_ITEMS.find(m => m.id === topPair[0]);
    topItemStr = `${mDef ? mDef.name : topPair[0]} (×${topPair[1]})`;
  }
  const mvpHtml = !finMode ? `
    <div class="eod-mvp-strip">
      <div class="eod-mvp-tile"><span>⭐ Top Seller</span><b>${topItemStr}</b></div>
      <div class="eod-mvp-tile"><span>🔥 Best Streak</span><b>×${ds.bestStreakToday || 0}</b></div>
      <div class="eod-mvp-tile"><span>★ VIPs Served</span><b>${ds.vipsServed || 0}</b></div>
      <div class="eod-mvp-tile"><span>🥊 Peace Kept</span><b>${ds.incidentsStopped || 0}</b></div>
    </div>` : "";

  const hist = (S.dailyHistory || []).slice(-7);
  let sparkHtml = "";
  if (hist.length >= 2) {
    const maxG = Math.max(25, ...hist.map(h => h.gold || 0));
    const sw = 440, sh = 92;
    const baseY = 70, maxBarH = 50;
    const stepX = sw / hist.length;
    const bars = hist.map((h, i) => {
      const bh = Math.max(6, Math.round(((h.gold || 0) / maxG) * maxBarH));
      const bw = Math.max(26, Math.min(88, Math.round(stepX * 0.58)));
      const x = Math.round(i * stepX + (stepX - bw) / 2);
      const topY = baseY - bh;
      const inside = bh >= 22;
      const lblY = inside ? Math.round(topY + bh / 2 + 4.5) : Math.max(13, topY - 5);
      const lblFill = inside ? "#fff8e4" : "#3a1b04";
      const lblStroke = inside ? `stroke="#2b1204" stroke-width="2.4" paint-order="stroke"` : "";
      return `<rect x="${x}" y="${topY}" width="${bw}" height="${bh}" rx="3" fill="#c8871e" stroke="#5e3208" stroke-width="1.4"/>` +
             `<text x="${x + bw / 2}" y="${lblY}" font-family="Bitter, Georgia, serif" font-size="12" font-weight="800" text-anchor="middle" fill="${lblFill}" ${lblStroke}>${h.gold}g</text>` +
             `<text x="${x + bw / 2}" y="86" font-family="Bitter, Georgia, serif" font-size="11.5" font-weight="800" text-anchor="middle" fill="#3a1f0b">${h.tag}</text>`;
    }).join("");
    const suspPts = hist.map((h, i) => {
      const cx = Math.round(i * stepX + stepX / 2);
      const cy = Math.round(baseY - 2 - ((h.susp || 0) / 10) * (maxBarH - 4));
      return `${cx},${cy}`;
    }).join(" ");
    sparkHtml = `
      <div class="menu-card" style="margin-bottom:8px;padding:8px 11px;">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:5px;">
          <b class="p-gold" style="font-size:13px;">📈 7-Day Earnings &amp; Suspicion Trend</b>
          <span style="font-weight:800;font-size:11.5px;"><span style="color:#a36208;">■ Gold</span> · <span style="color:#b81d1d;">━ Suspicion</span></span>
        </div>
        <svg viewBox="0 0 ${sw} ${sh}" style="width:100%;height:96px;display:block;background:rgba(48,28,12,0.09);border:1px solid rgba(130,88,36,0.35);border-radius:5px;">
          ${bars}
          <polyline fill="none" stroke="#c92a2a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="${suspPts}"/>
        </svg>
      </div>`;
  }

  body.innerHTML = `
    ${mvpHtml}${sparkHtml}
    <div class="menu-card" style="margin-bottom:10px;line-height:1.58;">
      ${S.eodSummary.map(line => `<div style="margin-bottom:3px;">• ${line}</div>`).join("")}
    </div>
    ${stipendHTML}
    <div style="display:flex;justify-content:flex-end;">
      <button class="btn primary" style="padding:8px 16px;font-size:13px;" data-action="next-morning">
        ${!S.endlessMode && S.week === FINALE_WEEK && S.dayIdx === 6 ? "⚔️ Resolve Final Week 12 Coup!" : "☀️ Advance to 12:00 PM Setup"}
      </button>
    </div>`;
}

let selectedMapDistrict = "outskirts";
function renderKingdomMapModal(selId) {
  if (selId) selectedMapDistrict = selId;
  const body = document.getElementById("map-modal-body");
  if (!body || !S) return;
  const districts = (typeof KINGDOM_DISTRICTS !== "undefined") ? KINGDOM_DISTRICTS : [];
  const inf = (typeof getKingdomInfluenceSummary === "function")
    ? getKingdomInfluenceSummary(S)
    : { total: districts.length, readyCnt: 1, stirCnt: 0, fearCnt: 5, freeCnt: 0, mapBonus: 3, coupOdds: 20 };
  const finMode = (typeof isFinaleMode === "function") ? isFinaleMode(S) : (S.week >= FINALE_WEEK && !S.endlessMode);

  const sel = districts.find(d => d.id === selectedMapDistrict) || districts[0];
  const selStatus = sel && typeof getDistrictInfluenceStatus === "function" ? getDistrictInfluenceStatus(sel, S) : "fear";
  const statusLabel = selStatus === "free"
    ? `<span class="badge" style="background:#1c4791;color:#ffe89e;border-color:#f3c852;">👑 FREE PROVINCE</span>`
    : (selStatus === "ready"
      ? `<span class="badge" style="background:#1c4791;color:#ffe89e;border-color:#f3c852;">🌹 READY TO RISE</span>`
      : (selStatus === "stirring"
        ? `<span class="badge" style="background:#8f500e;color:#fff0bd;border-color:#f3c852;">🔥 RESTLESS WHISPERS</span>`
        : `<span class="badge" style="background:#7a161c;color:#ffc4c4;border-color:#ff7878;">🚩 REGIME FEAR</span>`));

  const oddsLabel = S.endlessMode
    ? `<b style="color:#1b6b36;">👑 Realm Freed (100%)</b>`
    : (finMode
      ? `<b style="color:#8b1e28;">⚔️ Live Coup Odds: ${inf.coupOdds}%</b>`
      : `<b style="color:#1c4791;">🌹 Projected Wk 12 Coup Odds: ${inf.coupOdds}%</b> <span style="color:#5c3a1a;">(+${inf.mapBonus}% from Map)</span>`);
  const summaryCounts = S.endlessMode
    ? `<b>${inf.total}/${inf.total} Provinces Free</b>`
    : `<b>${inf.readyCnt}/${inf.total} Ready to Rise</b> · ${inf.stirCnt} Stirring · ${inf.fearCnt} In Fear`;

  body.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;font-size:12px;">
      <span>${summaryCounts}</span>
      <span>${oddsLabel}</span>
    </div>
    <div style="font-size:10.5px;color:#5c3a1a;text-align:center;margin-bottom:6px;">
      🌹 Ready to Rise (+3% Coup) · 🔥 Restless Whispers (+1% Coup) · 🚩 Regime Fear — Tap any province
    </div>
    <canvas id="kingdom-map-canvas" width="620" height="340"></canvas>
    ${sel ? `
      <div class="menu-card" style="margin-top:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <b class="p-gold" style="font-size:13.5px;">${sel.name}</b>
          ${statusLabel}
        </div>
        <div class="p-muted" style="margin-top:4px;line-height:1.42;">${sel.desc}</div>
      </div>` : ""}`;

  const cvs = document.getElementById("kingdom-map-canvas");
  if (cvs && typeof renderKingdomMapCanvas === "function") {
    renderKingdomMapCanvas(cvs.getContext("2d"), selectedMapDistrict);
    cvs.onclick = (e) => {
      const r = cvs.getBoundingClientRect();
      const mx = (e.clientX - r.left) * (620 / r.width);
      const my = (e.clientY - r.top) * (340 / r.height);
      const hit = districts.find(d => Math.hypot(d.x - mx, d.y - my) <= 26);
      if (hit) {
        SoundEngine.playSFX("ui_click");
        renderKingdomMapModal(hit.id);
      }
    };
  }
}

function renderCompendiumModal() {
  const body = document.getElementById("compendium-body");
  if (!body) return;
  const unlockedCls = S ? CLASSES.filter(isClassUnlocked) : CLASSES.slice(0, 4);
  const seen = (S && S.seenDispatches) ? S.seenDispatches : {};
  const storyBtns = [
    `<button class="btn gold sm" data-action="open-story" data-story="prologue">📜 Prologue: Shadow Over the Kingdom</button>`,
    seen.vespera_arrives || (S && S.guildUnlocked) ? `<button class="btn cyan sm" data-action="open-story" data-story="vespera_arrives">🛡️ Day 2: Vespera &amp; The Guild</button>` : "",
    seen.society_founded || (S && S.taproomLv >= 3) ? `<button class="btn society sm" data-action="open-story" data-story="society_founded">🌹 The True Purpose: Petal &amp; Thorn</button>` : "",
    seen.week30_recon || (S && S.week >= 4) ? `<button class="btn cyan sm" data-action="open-story" data-story="week30_recon">🕵️ Wk 4 Recon Dispatch</button>` : "",
    seen.week40_recon || (S && S.week >= 6) ? `<button class="btn cyan sm" data-action="open-story" data-story="week40_recon">🕵️ Wk 6 Recon Dispatch</button>` : "",
    seen.week51_finale || (S && S.week >= FINALE_WEEK) ? `<button class="btn society sm" data-action="open-story" data-story="week51_finale">⚔️ Wk 12 Night of the Cobalt Rose</button>` : ""
  ].filter(Boolean).join("");

  body.innerHTML = `
    <div class="menu-card" style="margin-bottom:10px;">
      <b class="p-gold">🏆 Permanent Legendary Artifact Vault (${Object.keys(META.artifacts || {}).filter(k => k !== "first_cobalt_rose").length}/10 Class Relics${META.artifacts && META.artifacts.first_cobalt_rose ? " + 🌹 Secret" : ""})</b>
      <div class="p-muted" style="margin:3px 0 6px 0;">Rare 5-part quests (~70% chance per campaign, max 1 relic per run; uncapped in Liberated Endless Mode) appear Weeks 4–10 for clean-trait veteran Lv.5+ operatives. Collect all 10 across runs to unlock the <b>Master of Relics</b> crest!</div>
      <div class="relic-vault-grid">
        ${(typeof LEGENDARY_QUESTS !== "undefined" ? LEGENDARY_QUESTS : []).map(q => {
          const got = META.artifacts && META.artifacts[q.artifactId];
          if (q.secret && !got) {
            return `<div class="relic-tile locked"><div class="relic-ico">❓</div><div><b>??? (Hidden Relic)</b><div class="p-muted">Keep Vespera alive &amp; thriving at Lv.7+ with clean cover into Week 7…</div></div></div>`;
          }
          return `<div class="relic-tile ${got ? "unlocked" : "locked"}" style="${got ? `border-color:${q.artifactColor};` : ""}">
            <div class="relic-ico">${got ? getRelicIconHTML(q.relicIdx, q.artifactIcon, 28) : "🔒"}</div>
            <div style="min-width:0;">
              <b>${got ? q.artifactName : `??? (${q.clsId} Relic)`}</b>
              <div class="p-muted">${got ? `${q.passiveDesc} <i>(Claimed by ${got.heroName || "Champion"})</i>` : `5-Part ${q.clsId} Legendary Quest — traits ${q.traits.join(" & ")}`}</div>
            </div>
          </div>`;
        }).join("")}
      </div>
    </div>
    <div class="menu-card" style="margin-bottom:10px;">
      <b class="p-gold">🏅 Secret Hall of Campaigns Medals (${Object.keys(META.secretMedals || {}).length}/${(typeof SECRET_MEDALS !== "undefined" ? SECRET_MEDALS.length : 10)})</b>
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
        ${(typeof SECRET_MEDALS !== "undefined" ? SECRET_MEDALS : []).map(m => {
          const has = !!(META.secretMedals && META.secretMedals[m.id]);
          return `<span class="badge ${has ? "soc" : ""}" style="${has ? "border-color:#f3c852;color:#ffe89e;" : "opacity:0.52;"}" title="${has ? m.desc : "Secret Medal — keep exploring!"}">${has ? m.icon : "🔒"} ${has ? m.name : "???"}</span>`;
        }).join("")}
      </div>
    </div>
    <div class="menu-card" style="margin-bottom:10px;">
      <b class="p-gold">🎓 Interactive Illustrated Field Guides (${getBrowsableTutorialOrder().length} Live Demos)</b>
      <div class="p-muted" style="margin:3px 0 6px 0;">Replay any full-page animated tutorial showing real in-game mechanics step-by-step:</div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;">
        ${getBrowsableTutorialOrder().map((id, i) => `<button class="btn sm" data-action="open-guide" data-guide="${id}">${i + 1}. ${TUTORIAL_POPUPS[id].title.split("—")[0].trim()}</button>`).join("")}
      </div>
    </div>
    <div class="menu-card" style="margin-bottom:10px;">
      <b class="p-gold">📜 Campaign Chronicle &amp; Story Dispatches</b>
      <div class="p-muted" style="margin:3px 0 6px 0;">Re-read the opening briefing and unlocked resistance dispatches from The Cobalt Chicken.</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">${storyBtns}</div>
    </div>
    <div class="menu-grid" style="margin-bottom:10px;">
      <div class="menu-card">
        <b class="p-gold">🍺 Tavern &amp; 30s Service Rules</b>
        <div class="p-muted" style="margin-top:4px;line-height:1.45;">
          ${mobileizeCopy(`• New recipes arrive <b>unpriced (??g)</b> — set an initial price in <b>Chalkboard [M]</b> to unlock <b>+8 batch</b> brewing &amp; adjust prices live mid-shift! Watch reactions: 🤩 Cheap, 😊 Fair (Sweet Spot), 😒 Pricey, 😡 Outrageous.<br>
          • <b>Piece-by-Piece Renovations &amp; Staff:</b> Buy individual Taproom, Exterior &amp; Sanctum upgrades in <b>Upgrades [U]</b> to raise <b>Tavern Renown (I–V)</b> &amp; permanent tips. Upgrade through <b>Brass Tap</b> (2× Green, +50% Gold) &amp; <b>Alchemist Tap</b> (100% Green, +50% more Gold) before unlocking luxury endgame <b>Full Bar Staff</b> at Renown IV+!<br>
          • <b>Suspicion</b> unlocks at <b>Tavern Renown II (4 Pieces)</b> and uniformed <b>Regime Soldiers</b> begin patrolling at <b>Tavern Renown III (9 Pieces)</b> (serve them first — walkouts add +1 Suspicion!).<br>
          • Hold <b>SPACE</b> or press &amp; hold the Pour button / a seated patron (click any guest to target them first!) and release in Green (GOOD) or Gold (PERFECT).`)}
        </div>
      </div>
      <div class="menu-card">
        ${isMobileEdition() ? `
        <b class="p-gold">📱 Touch Controls &amp; Navigation</b>
        <div class="p-muted" style="margin-top:4px;line-height:1.45;">
          • <b>Bottom-Left Stack:</b> Switch rooms (<b>Tavern</b> / <b>Yard</b> / <b>Sanctum</b>).<br>
          • <b>Top Bar:</b> <b>Chalkboard</b> (left) · <b>🚪 Open Bar</b> &amp; <b>☰ Menu</b> (right) for Guild, Missions, Upgrades, Map &amp; Settings.<br>
          • <b>Pouring &amp; Inspecting:</b> Press &amp; hold the <b>Pour</b> button or any seated guest to serve · Tap a guest to target them first · Tap characters or brawls directly on screen!
        </div>` : `
        <b class="p-gold">⌨️ Keyboard Shortcuts &amp; Controls</b>
        <div class="p-muted" style="margin-top:4px;line-height:1.45;">
          • <b>1 / 2 / 3</b>: Switch Rooms (Taproom / Courtyard / Sanctum)<br>
          • <b>M</b> Chalkboard · <b>G</b> Guild · <b>U</b> Upgrades · <b>S</b> Society · <b>K</b> Map<br>
          • <b>SPACE</b> Hold-to-Serve · <b>P</b> Pause · <b>Esc</b> Close Modal · <b>Click Characters</b> to Inspect
        </div>`}
      </div>
    </div>
    <div class="menu-card" style="margin-bottom:10px;">
      <b class="p-gold">📊 Tavern Legacy &amp; Multi-Run Lifetime Records</b>
      <div class="p-muted" style="margin-top:2px;">Persists permanently across all campaigns on this device (and transfers with Save Codes).</div>
      ${(() => {
        const lt = (META && META.lifetime) ? META.lifetime : {};
        const hist = (META && Array.isArray(META.runHistory)) ? META.runHistory : [];
        return `
          <div class="legacy-grid">
            <div class="legacy-tile"><div class="lv">${(lt.totalDrinksServed || 0).toLocaleString()}</div><div class="lk">🍺 Drinks Served</div></div>
            <div class="legacy-tile"><div class="lv">${(lt.totalPerfectPours || 0).toLocaleString()}</div><div class="lk">✨ Perfect Pours</div></div>
            <div class="legacy-tile"><div class="lv">${(lt.totalGoldEarned || 0).toLocaleString()}g</div><div class="lk">💰 Lifetime Gold</div></div>
            <div class="legacy-tile"><div class="lv">${lt.totalMissionsWon || 0} / ${(lt.totalMissionsWon || 0) + (lt.totalMissionsFailed || 0)}</div><div class="lk">🗺️ Ops Won</div></div>
            <div class="legacy-tile"><div class="lv">🔥 ${lt.bestStreakEver || 0}×</div><div class="lk">Best Pour Streak</div></div>
            <div class="legacy-tile"><div class="lv">Wk ${lt.highestWeekReached || 1}</div><div class="lk">Furthest Week</div></div>
            <div class="legacy-tile"><div class="lv">${lt.totalHeroesHired || 0} (${lt.totalHeroesFallen || 0} 🕯️)</div><div class="lk">🛡️ Hired / Fallen</div></div>
            <div class="legacy-tile"><div class="lv">${lt.campaignsWon || 0}W – ${lt.campaignsLost || 0}L</div><div class="lk">🏆 Campaign Record</div></div>
          </div>
          ${hist.length ? `
            <div style="margin-top:8px;">
              <b style="font-size:11px;color:#4f2209;">🏛️ Hall of Campaigns (Recent Runs)</b>
              <div style="margin-top:3px;border:1px solid #967247;border-radius:5px;background:rgba(34,20,11,0.08);">
                ${hist.slice(0, 6).map(r => `
                  <div class="run-hist-row">
                    <span><b>${r.won ? "🏆 Victory" : "💀 Defeat"}</b> · ${(r.diffId || "normal").toUpperCase()} · Wk ${r.week} ${DAYS_OF_WEEK[r.dayIdx || 0]}</span>
                    <span style="color:#5c3d22;">Renown ${r.taproomLv} · ${r.served} served · ${r.missionsWon} ops · ${(r.gold || 0).toLocaleString()}g</span>
                  </div>`).join("")}
              </div>
            </div>` : ""}`;
      })()}
    </div>
    <div class="menu-card" style="margin-bottom:10px;">
      <b class="p-gold">🏆 Tavern Medallion Shelf (${(typeof ACHIEVEMENTS !== "undefined" ? ACHIEVEMENTS.filter(a => META.achievements && META.achievements[a.id]).length : 0)}/${typeof ACHIEVEMENTS !== "undefined" ? ACHIEVEMENTS.length : 14} Unlocked)</b>
      <div class="ach-grid">
        ${(typeof ACHIEVEMENTS !== "undefined" ? ACHIEVEMENTS : []).map(a => {
          const ok = !!(META.achievements && META.achievements[a.id]);
          return `<div class="ach-card ${ok ? "unlocked" : ""}"><span class="ach-ico">${ok ? a.ico : "🔒"}</span><div><b>${a.name}</b><div style="font-size:10px;color:#5d4128;">${a.desc}</div></div></div>`;
        }).join("")}
      </div>
    </div>
    ${S && typeof VIP_REGULARS !== "undefined" ? `
    <div class="menu-card" style="margin-bottom:10px;">
      <b class="p-gold">★ VIP Regulars &amp; Valley Loyalty</b>
      <div class="ach-grid">
        ${VIP_REGULARS.map(v => {
          const loy = Math.min(5, (S.vipLoyalty && S.vipLoyalty[v.id]) || 0);
          const stars = "★".repeat(loy) + "☆".repeat(5 - loy);
          const fav = MENU_ITEMS.find(m => m.id === v.favItem);
          return `<div class="ach-card ${loy > 0 ? "unlocked" : ""}"><span class="ach-ico">⭐</span><div><b>${v.name}</b> <span style="color:#9e620d;">${stars}</span><div style="font-size:10px;color:#5d4128;">${v.title} · Fav: ${fav ? fav.name : v.favItem}</div></div></div>`;
        }).join("")}
      </div>
    </div>` : ""}
    <div class="menu-card" style="margin-bottom:10px;">
      <b class="p-gold">🗡️ Revealed Adventurer Classes (${unlockedCls.length}/10):</b>
      <div class="p-muted" style="margin-top:4px;">${unlockedCls.map(c => `<b>${c.name}</b> (${c.traits.join("+")})`).join(" • ")}</div>
    </div>
    <div class="menu-grid" style="margin-bottom:10px;">
      <div class="menu-card">
        <b class="p-gold">🎚️ Audio Mixer &amp; Comfort Settings</b>
        <div style="margin-top:6px;display:flex;flex-direction:column;gap:6px;">
          <div class="vol-slider-row">
            <span>🎵 Music</span>
            <input type="range" id="rng-music-vol" min="0" max="100" value="${Math.round((META.musicVol ?? 0.78) * 100)}">
            <b id="lbl-music-vol" style="min-width:34px;text-align:right;">${Math.round((META.musicVol ?? 0.78) * 100)}%</b>
          </div>
          <div class="vol-slider-row">
            <span>🔔 SFX</span>
            <input type="range" id="rng-sfx-vol" min="0" max="100" value="${Math.round((META.sfxVol ?? 0.85) * 100)}">
            <b id="lbl-sfx-vol" style="min-width:34px;text-align:right;">${Math.round((META.sfxVol ?? 0.85) * 100)}%</b>
          </div>
          <label style="cursor:pointer;"><input type="checkbox" id="chk-reduced-fx" ${META.reducedEffects ? "checked" : ""}> Reduced Ambient Effects (embers/weather/particles)</label>
          <label style="cursor:pointer;"><input type="checkbox" id="chk-show-tips" ${!META.onboardingDismissed ? "checked" : ""}> Auto-Show Illustrated Tutorial Pop-Ups</label>
          ${S ? `<div style="display:flex;align-items:center;gap:6px;margin-top:4px;padding-top:5px;border-top:1px dashed rgba(130,90,46,0.35);">
            <span style="font-weight:700;">Innkeeper:</span>
            <button type="button" class="btn sm ${S.barkeepGender !== "female" ? "active" : ""}" data-action="set-active-barkeep" data-gender="male">👨 Male</button>
            <button type="button" class="btn sm ${S.barkeepGender === "female" ? "active" : ""}" data-action="set-active-barkeep" data-gender="female">👩 Female</button>
            <span class="p-muted" style="font-size:10px;">(Outfit: ${S.taproomLv >= 5 ? "Lv.5 Royal Coat" : (S.taproomLv >= 3 ? "Lv.3–4 Burgundy Vest" : "Lv.1–2 Apron")})</span>
          </div>` : ""}
        </div>
      </div>
      <div class="menu-card">
        <b class="p-gold">💾 Local Save &amp; Cross-Device Transfer (PC ↔ Phone)</b>
        <div class="p-muted" style="margin:3px 0 6px 0;">
          ${STORAGE_WRITE_OK
            ? `Auto-saves automatically on every action, mid-shift &amp; app switch.${S && S.savedAt ? ` Last saved: <b>${new Date(S.savedAt).toLocaleTimeString()}</b>` : ""}`
            : `<span style="color:#ff8080;font-weight:700;">⚠️ Browser storage is blocked (Private Mode?) — use Copy Save Code below to keep progress!</span>`}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn primary sm" data-action="manual-save">💾 Save Now</button>
          <button class="btn cyan sm" data-action="copy-save-code">📋 Copy Save Code</button>
          <button class="btn gold sm" data-action="import-save-code">📥 Paste Save Code</button>
        </div>
        <div id="save-transfer-msg" style="font-size:11px;color:#2f6b2f;margin-top:4px;font-weight:700;"></div>
      </div>
    </div>
    ${!isNativeApk() ? `
    <div class="menu-card" style="margin-bottom:10px;">
      <b class="p-gold">📱 Mobile App &amp; Offline Android APK</b>
      <div class="p-muted" style="margin:3px 0 6px 0;">Install directly to your Home Screen (auto-updating Web App for Android/iPhone) or download the standalone 100% offline Android APK:</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        ${!isStandaloneApp() ? `<button class="btn gold sm" data-action="install-pwa">📲 Install Web App (Android / iPhone)</button>` : ""}
        <a class="btn primary sm" href="${ANDROID_APK_URL}" target="_blank" rel="noopener" style="text-decoration:none;">🤖 Download Android APK (.apk)</a>
      </div>
    </div>` : ""}
    <div class="menu-card">
      <details class="adv-settings">
        <summary>🔧 Advanced, Save Export &amp; Modding Tools</summary>
        <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn sm" data-action="open-modal" data-modal="modal-assets">🖼️ Assets (${countLoadedAssets()}/${Object.keys(ASSET_MANIFEST).length})</button>
          <button class="btn cyan sm" data-action="open-modal" data-modal="modal-dev">${isMobileEdition() ? "🛠️ Dev &amp; Simulator" : "🛠️ Dev &amp; Simulator [F9]"}</button>
          <button class="btn sm" data-action="export-save">💾 Copy Save JSON</button>
          <button class="btn warn sm" data-action="wipe-save">Reset Run</button>
        </div>
      </details>
    </div>`;
}

function renderAssetModalGrid() {
  const grid = document.getElementById("asset-manifest-grid");
  if (!grid) return;
  grid.innerHTML = Object.keys(ASSET_MANIFEST).map(k => {
    const def = ASSET_MANIFEST[k];
    const ok = !!LOADED_ASSETS[k];
    const lay = def.layout ? ` [${def.layout}]` : "";
    return `
      <div class="menu-card" style="border-color:${ok ? "var(--green)" : "#3b2316"};padding:6px;">
        <div style="display:flex;justify-content:space-between;"><b>${k}${lay}</b><span style="color:${ok ? "var(--green)" : "var(--muted)"};">${ok ? "✓ Loaded" : "Procedural"}</span></div>
        <div style="font-size:10px;color:var(--muted);">${ASSET_STATUS[k] || def.file} • key: ${def.keyMode}</div>
      </div>`;
  }).join("");
}

function renderDevModal() {
  const selKey = document.getElementById("dev-sheet-key");
  const selPre = document.getElementById("dev-sheet-preset");
  const inpH = document.getElementById("cfg-char-h");
  const inpHip = document.getElementById("cfg-hip-offset");

  if (selKey && !selKey.options.length) {
    const charKeys = Object.keys(ASSET_MANIFEST).filter(k => ["char", "hero", "patron", "regime"].includes(ASSET_MANIFEST[k].category));
    selKey.innerHTML = charKeys.map(k => `<option value="${k}">${k} (${ASSET_MANIFEST[k].layout || "hero_5x4"})</option>`).join("");
  }
  if (selKey && selPre) selPre.value = SPRITE_RENDER_CFG.sheetOverrides[selKey.value] || "auto";
  if (inpH) inpH.value = SPRITE_RENDER_CFG.renderHeight;
  if (inpHip) inpHip.value = SPRITE_RENDER_CFG.hipOffset;
  const box = document.getElementById("mapper-json-input");
  if (box && !box.value) box.value = JSON.stringify(MAP_COORDS, null, 2);
}

function renderPrepChecklist() {
  const el = document.getElementById("prep-checklist");
  if (!el) return;
  const titleHidden = (typeof isTitleHidden === "function") ? isTitleHidden() : true;
  if (!S || S.phase !== "setup" || !titleHidden) {
    el.classList.add("hidden");
    return;
  }
  el.classList.remove("hidden");
  const ob = document.getElementById("onboarding-banner");
  el.classList.toggle("under-onboarding", !!(ob && !ob.classList.contains("hidden")));

  if (typeof window._prepChecklistCollapsed === "undefined") {
    const isMobPrep = document.documentElement.classList.contains("mobile-edition") || /mobile\.html$/i.test(location.pathname);
    window._prepChecklistCollapsed = isMobPrep;
  }
  const collapsed = !!window._prepChecklistCollapsed;
  el.classList.toggle("collapsed", collapsed);

  const items = [];
  const finMode = (typeof isFinaleMode === "function") ? isFinaleMode() : (S.week >= FINALE_WEEK && !S.endlessMode);

  if (finMode) {
    const ops = (S.endgame && Array.isArray(S.endgame.finaleMissionsToday)) ? S.endgame.finaleMissionsToday : [];
    const assigned = ops.filter(o => o && o.heroId).length;
    const idleSoc = (S.society && Array.isArray(S.society.active)) ? S.society.active.filter(h => !h.missionId && h.injuredDays === 0).length : 0;
    items.push({
      done: assigned >= Math.min(2, ops.length || 2),
      urgent: assigned === 0,
      label: `Assign Coup Ops (${assigned}/2)`,
      sub: assigned >= 2 ? "Ready to Resolve Ops" : `${idleSoc} Thornbound idle`,
      attrs: `data-action="open-society"`
    });
  } else {
    // 1. Unpriced unlocked items (urgent if any!)
    const unlockedMenu = MENU_ITEMS.filter(m => (typeof isRecipeUnlocked === "function") ? isRecipeUnlocked(m) : (!m.secret && m.reqTapLv <= S.taproomLv));
    const unpriced = unlockedMenu.filter(m => !isItemPriced(m.id));
    if (unpriced.length > 0) {
      items.push({
        done: false,
        urgent: true,
        label: `Set Menu Prices (${unpriced.length})`,
        sub: unpriced.slice(0, 2).map(m => m.name).join(", "),
        attrs: `data-action="open-modal" data-modal="modal-menu"`
      });
    }

    // 2. Food & Drink Prep (stock & pantry check for active chalkboard)
    const activeMenu = (S.chalkboard || []).filter(Boolean).map(id => MENU_ITEMS.find(m => m.id === id)).filter(Boolean);
    const outItems = activeMenu.filter(m => !canStockItem(m));
    const lowItems = activeMenu.filter(m => {
      const sv = (S.servings && S.servings[m.id]) || 0;
      return sv < 6;
    });
    const totalServings = activeMenu.reduce((acc, m) => acc + ((S.servings && S.servings[m.id]) || 0), 0);
    if (outItems.length > 0) {
      const missingAnyIng = outItems.some(m => !m.ing.every(id => (S.pantry[id] || 0) >= 1));
      items.push({
        done: false,
        urgent: true,
        label: (missingAnyIng && S.guildUnlocked) ? `Forage Missing Stock!` : `Prep Food & Drink`,
        sub: (missingAnyIng && S.guildUnlocked)
          ? `0 stock: ${outItems.slice(0, 2).map(m => m.name.split(" ").slice(-1)[0]).join(", ")} (Embargo)`
          : `Out: ${outItems.slice(0, 2).map(m => m.name.split(" ").slice(-1)[0]).join(", ")}`,
        attrs: (missingAnyIng && S.guildUnlocked)
          ? `data-action="open-guild" data-tab="missions"`
          : `data-action="open-modal" data-modal="modal-menu"`
      });
    } else if (lowItems.length > 0) {
      items.push({
        done: false,
        urgent: false,
        label: `Prep Food & Drink`,
        sub: `${lowItems.length} item${lowItems.length === 1 ? "" : "s"} low (${totalServings} ready)`,
        attrs: `data-action="open-modal" data-modal="modal-menu"`
      });
    } else {
      items.push({
        done: true,
        urgent: false,
        label: `Food & Drink Stocked`,
        sub: `${totalServings} servings ready`,
        attrs: `data-action="open-modal" data-modal="modal-menu"`
      });
    }

    // 3. Guild Recruits (hire 1/day when slot open)
    if (S.guildUnlocked) {
      const cap = (TAPROOM_TIERS[S.taproomLv] && TAPROOM_TIERS[S.taproomLv].guildCap) || 3;
      const openSlots = Math.max(0, cap - S.guild.length);
      const recs = Array.isArray(S.recruits) ? S.recruits : [];
      const cheapest = recs.length ? Math.min(...recs.map(r => r.cost || 999)) : 999;
      if (openSlots > 0 && !S.hiredToday && recs.length > 0) {
        items.push({
          done: false,
          urgent: false,
          label: `Hire Recruit (${S.guild.length}/${cap})`,
          sub: S.gold >= cheapest ? `1 hire ready (from ${cheapest}g)` : `Need ${cheapest}g to hire`,
          attrs: `data-action="open-guild" data-tab="recruits"`
        });
      } else {
        items.push({
          done: true,
          urgent: false,
          label: `Guild Roster (${S.guild.length}/${cap})`,
          sub: S.hiredToday ? "Hired today" : "Roster full",
          attrs: `data-action="open-guild" data-tab="roster"`
        });
      }

      // 4. Idle Heroes & Mission Contracts
      const idleGuild = S.guild.filter(h => !h.missionId && h.injuredDays === 0);
      const idleSoc = (S.society && Array.isArray(S.society.active)) ? S.society.active.filter(h => !h.missionId && h.injuredDays === 0) : [];
      const totalIdle = idleGuild.length + idleSoc.length;
      const guildContracts = S.dailyBoard.length + S.weeklyBoard.filter(m => !m.societyOnly).length;
      const socContracts = S.weeklyBoard.filter(m => m.societyOnly || m.kind === "recon_30" || m.kind === "recon_40").length;
      const legReady = !!(S.legendary && S.legendary.active && !S.legendary.active.inProgress);
      const canDispatchAny = (idleGuild.length > 0 && guildContracts > 0) || (idleSoc.length > 0 && socContracts > 0) || legReady;
      items.push({
        done: !canDispatchAny,
        urgent: false,
        label: totalIdle > 0 ? `Idle Heroes (${totalIdle})` : `Heroes Deployed`,
        sub: canDispatchAny
          ? `${guildContracts + socContracts} contract${(guildContracts + socContracts) === 1 ? "" : "s"}${legReady ? " + ✨Relic" : ""}`
          : `${S.activeMissions.length} active op${S.activeMissions.length === 1 ? "" : "s"}`,
        attrs: `data-action="open-guild" data-tab="missions"`
      });
    }

    // 5. Weekend Band Booking (Stage built, Sun–Thu, none booked yet)
    if (S.stageBuilt && !S.bookedBand && S.dayIdx <= 4) {
      items.push({
        done: false,
        urgent: false,
        label: `Book Weekend Band`,
        sub: `Stage open (Thu–Sat)`,
        attrs: `data-action="open-modal" data-modal="modal-bands"`
      });
    }

    // 6. Thornbound Initiation (Renown III+, slot open, Lv.6+ hero ready)
    if (S.taproomLv >= 3 && S.society && S.society.active.length < 5) {
      const elig = S.guild.filter(h => h.lv >= 6 && !h.missionId && h.injuredDays === 0).length;
      if (elig > 0) {
        items.push({
          done: false,
          urgent: false,
          label: `Initiate Thornbound`,
          sub: `${elig} Lv.6+ hero ready (${S.society.active.length}/5)`,
          attrs: `data-action="open-society"`
        });
      }
    }

    // 7. Affordable Renovation / Wing Upgrade hint
    const hasAffRen = (typeof TAPROOM_RENOVATIONS !== "undefined") && TAPROOM_RENOVATIONS.some(r => !(S.renovations || []).includes(r.id) && (S.renovations || []).length >= (r.reqPieces || 0) && S.gold >= getUpgradePrice(r.cost));
    const hasAffExt = (typeof COURTYARD_RENOVATIONS !== "undefined") && COURTYARD_RENOVATIONS.some(r => !(S.courtyardRenovations || []).includes(r.id) && (S.courtyardRenovations || []).length >= (r.reqPieces || 0) && S.gold >= getUpgradePrice(r.cost));
    const hasAffSan = S.taproomLv >= 3 && (typeof SANCTUM_RENOVATIONS !== "undefined") && SANCTUM_RENOVATIONS.some(r => !(S.sanctumRenovations || []).includes(r.id) && (S.sanctumRenovations || []).length >= (r.reqPieces || 0) && S.gold >= getUpgradePrice(r.cost));
    const hasAffWing = (S.tapTier === 1 && S.taproomLv >= 2 && S.gold >= getUpgradePrice(220))
      || (S.tapTier === 2 && S.taproomLv >= 3 && S.gold >= getUpgradePrice(750))
      || (!S.stageBuilt && S.week >= 2 && S.gold >= getUpgradePrice(240))
      || (S.blacksmithLv === 0 && S.week >= 2 && S.gold >= getUpgradePrice(320))
      || ((S.stablesLv || 0) === 0 && S.taproomLv >= 2 && S.gold >= getUpgradePrice(400));
    if (hasAffRen || hasAffExt || hasAffSan || hasAffWing) {
      items.push({
        done: false,
        urgent: false,
        label: `Upgrade Affordable`,
        sub: `${Math.round(S.gold)}g ready to invest`,
        attrs: `data-action="open-modal" data-modal="modal-upgrade"`
      });
    }
  }

  const todoCnt = items.filter(x => !x.done).length;
  const rowsHtml = collapsed ? "" : `
    <div class="prep-list">
      ${items.map(it => `
        <button type="button" class="prep-item ${it.done ? "done" : (it.urgent ? "urgent" : "todo")}" ${it.attrs}>
          <span class="prep-chk">${it.done ? "✅" : (it.urgent ? "⚠️" : "☐")}</span>
          <span class="prep-txt">
            <div class="prep-lbl">${it.label}</div>
            <div class="prep-sub">${it.sub}</div>
          </span>
        </button>`).join("")}
      <button type="button" class="prep-item todo" data-action="open-dashboard" data-tab="checklist" style="justify-content:center;text-align:center;border-color:rgba(212,166,68,0.65);background:rgba(56,34,14,0.85);">
        <span class="prep-lbl" style="color:#ffe49c;">📋 Full Dashboard →</span>
      </button>
    </div>`;

  el.innerHTML = `
    <button type="button" class="prep-hd" data-action="toggle-prep-checklist" title="${collapsed ? "Expand" : "Collapse"} Morning Prep Checklist">
      <span>📋 Morning Prep</span>
      <span style="display:inline-flex;align-items:center;gap:5px;">
        <span class="prep-badge ${todoCnt === 0 ? "all-done" : ""}">${todoCnt === 0 ? "✓" : todoCnt}</span>
        <span>${collapsed ? "▸" : "▾"}</span>
      </span>
    </button>
    ${rowsHtml}`;
}

function renderAllUI() {
  renderTitleScreenUI();
  if (!S) return;
  renderHUD(true);
  renderPrepChecklist();
  if (isDashboardOpen()) renderDashboardHeaderAndTabs();
  renderDeck();
  renderInspectCard();
}

/* ============================================================================
   DELEGATED EVENTS, KEYBOARD SHORTCUTS, CANVAS INSPECTOR & BOOTSTRAP
   ============================================================================ */
function bindAllEvents() {
  document.addEventListener("click", e => {
    // Allow tapping the dark backdrop outside dismissible modals to close them cleanly
    if (e.target && e.target.classList && e.target.classList.contains("modal-backdrop") && e.target.classList.contains("open")) {
      const nonDismiss = new Set(["modal-eod", "modal-gameover", "modal-story", "modal-event", "modal-tutorial"]);
      if (!nonDismiss.has(e.target.id)) {
        closeAllModals();
        return;
      }
    }
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    if (btn.tagName === "BUTTON") btn.blur();
    SoundEngine.resume();
    SoundEngine.playSFX("ui_click");

    const act = btn.getAttribute("data-action");
    switch (act) {
      case "toggle-new-run": {
        const dr = document.getElementById("new-run-drawer");
        const opening = dr ? dr.classList.contains("hidden") : true;
        setTitlePanelView(opening ? "new-run" : "main");
        renderTitleScreenUI();
        break;
      }
      case "select-barkeep": {
        selectedBarkeepGender = btn.getAttribute("data-gender") === "female" ? "female" : "male";
        renderTitleScreenUI();
        break;
      }
      case "set-active-barkeep": {
        const g = btn.getAttribute("data-gender") === "female" ? "female" : "male";
        selectedBarkeepGender = g;
        if (S) {
          S.barkeepGender = g;
          if (typeof getActiveBarkeepAssetKey === "function" && typeof ensureAssetLoaded === "function") {
            ensureAssetLoaded(getActiveBarkeepAssetKey());
          }
          saveActiveRun();
          renderCompendiumModal();
          renderAllUI();
        }
        break;
      }
      case "select-diff": {
        const dId = btn.getAttribute("data-diff");
        if (dId === "reallife" && !META.realLifeUnlocked) return;
        selectedDiffId = dId;
        renderTitleScreenUI();
        break;
      }
      case "select-origin": {
        window._selectedOriginId = btn.getAttribute("data-origin") || "innkeep";
        renderTitleScreenUI();
        break;
      }
      case "toggle-mutator": {
        const mId = btn.getAttribute("data-mut");
        if (!Array.isArray(window._selectedMutators)) window._selectedMutators = [];
        const ix = window._selectedMutators.indexOf(mId);
        if (ix >= 0) window._selectedMutators.splice(ix, 1);
        else if (mId) window._selectedMutators.push(mId);
        renderTitleScreenUI();
        break;
      }
      case "share-run-summary": {
        const txt = buildShareableRunCard();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).catch(() => {});
        }
        btn.textContent = "✓ Copied Run Card!";
        setTimeout(() => { btn.textContent = "📋 Copy Shareable Run Card"; }, 2200);
        break;
      }
      case "start-campaign": {
        createNewCampaignState(selectedDiffId, window._selectedOriginId || "innkeep", window._selectedMutators || []);
        document.getElementById("title-screen").classList.add("hidden");
        closeAllModals(true);
        renderAllUI();
        openStoryDispatch("prologue");
        break;
      }
      case "open-story": {
        openStoryDispatch(btn.getAttribute("data-story") || "prologue", true);
        break;
      }
      case "continue-run": {
        const raw = safeGetStorage("year_of_thorns_active_run");
        if (!raw) return;
        try {
          const restored = migrateAndNormalizeState(JSON.parse(raw));
          if (!restored) return;
          S = restored;
          hasLiveCampaign = true;
          midShiftSaveAccum = 0;
          manualPaused = false;
          holdState.active = false;
          holdState.latched = false;
          barkeepAnim.x = MAP_COORDS.barkeepHome.x;
          barkeepAnim.targetX = MAP_COORDS.barkeepHome.x;
          barkeepAnim.y = MAP_COORDS.barkeepHome.y;
          if (typeof ensureBarStaffEntities === "function") ensureBarStaffEntities();
        } catch (err) { return; }
        document.getElementById("title-screen").classList.add("hidden");
        if (S.phase === "eod") openModal("modal-eod");
        else closeAllModals(true);
        renderAllUI();
        if (S.phase === "service" || S.phase === "ops") {
          const left = Math.max(1, Math.ceil((S.phase === "ops" ? OPS_DURATION : SHIFT_DURATION) - (S.shiftElapsed || 0)));
          addLog(`▶ Resumed Week ${S.week} ${DAYS_OF_WEEK[S.dayIdx]} mid-shift (${left}s remaining).`, "#72e698");
        }
        break;
      }
      case "return-title": {
        saveActiveRun();
        setTitlePanelView("main");
        document.getElementById("title-screen").classList.remove("hidden");
        renderTitleScreenUI();
        renderPrepChecklist();
        break;
      }
      case "gameover-return": {
        closeAllModals(true);
        setTitlePanelView("main");
        document.getElementById("title-screen").classList.remove("hidden");
        renderTitleScreenUI();
        renderPrepChecklist();
        break;
      }
      case "enter-endless": {
        stopVictoryMapAnim();
        if (typeof enterEndlessMode === "function") enterEndlessMode();
        closeAllModals(true);
        renderAllUI();
        if (typeof showSystemToast === "function" && S) {
          showSystemToast("LIBERATED ENDLESS MODE", `👑 Welcome to Week ${S.week}!`, "The Regime has fallen (0 Suspicion forever). Keep serving, hosting bands &amp; hunting Legendary Relics!");
        }
        break;
      }
      case "toggle-prep-checklist":
        window._prepChecklistCollapsed = !window._prepChecklistCollapsed;
        renderPrepChecklist();
        break;
      case "toggle-pause": manualPaused = !manualPaused; renderHUD(true); break;
      case "toggle-audio": SoundEngine.toggleMute(); break;
      case "open-dashboard":
        openDashboard(btn.getAttribute("data-tab") || "checklist");
        break;
      case "dash-tab":
        openDashboard(btn.getAttribute("data-tab") || "checklist");
        break;
      case "dash-open-tavern":
        closeAllModals(true);
        if (S && S.phase === "setup") startServiceShift();
        renderAllUI();
        break;
      case "open-modal": openModal(btn.getAttribute("data-modal")); break;
      case "close-modals": closeAllModals(); break;
      case "open-guild": {
        if (!S || !S.guildUnlocked) break;
        const gt = btn.getAttribute("data-tab") || "roster";
        if (gt === "missions") {
          openDashboard("missions");
        } else {
          activeGuildTab = gt;
          openDashboard("guild", gt);
        }
        break;
      }
      case "open-guild-recruits":
        if (S && S.guildUnlocked) {
          activeGuildTab = "recruits";
          openDashboard("guild", "recruits");
          showTutorialPopup("guild_missions");
        } else closeAllModals();
        break;
      case "open-society": openDashboard("society"); break;
      case "switch-room":
        if (S) { S.room = btn.getAttribute("data-room") || "taproom"; inspectedEntity = null; if (typeof floatTexts !== "undefined") floatTexts.length = 0; saveActiveRun(); renderAllUI(); }
        break;
      case "switch-room-close":
        if (S) { S.room = btn.getAttribute("data-room") || "sanctum"; inspectedEntity = null; if (typeof floatTexts !== "undefined") floatTexts.length = 0; closeAllModals(); }
        break;
      case "phase-btn":
        if (!S) break;
        if (S.phase === "setup") startServiceShift();
        else if (S.phase === "service" || S.phase === "ops") endShiftAt8PM();
        else if (S.phase === "eod") openModal("modal-eod");
        renderAllUI();
        break;
      case "price-adj":
        setMenuPrice(btn.getAttribute("data-item"), parseInt(btn.getAttribute("data-delta"), 10) || 0);
        renderMenuModal(); renderDeck(); renderHUD(true);
        if (isDashboardOpen()) renderDashboardHeaderAndTabs();
        break;
      case "prep-batch":
        prepManualBatch(btn.getAttribute("data-item"));
        renderMenuModal(); renderDeck(); renderHUD(true);
        if (isDashboardOpen()) renderDashboardHeaderAndTabs();
        break;
      case "toggle-chalk":
        toggleChalkboardItem(btn.getAttribute("data-item"));
        renderMenuModal(); renderDeck(); renderHUD(true);
        if (isDashboardOpen()) renderDashboardHeaderAndTabs();
        break;
      case "upg-tab":
        activeUpgradeTab = btn.getAttribute("data-tab") || "pieces";
        renderUpgradeModal();
        break;
      case "buy-renovation":
        buyRenovation(btn.getAttribute("data-ren"));
        if (isDashTabOpen("upgrade")) renderUpgradeModal();
        renderAllUI();
        break;
      case "buy-sanctum-renovation":
        buySanctumRenovation(btn.getAttribute("data-ren"));
        if (isDashTabOpen("upgrade")) renderUpgradeModal();
        renderAllUI();
        break;
      case "buy-courtyard-renovation":
        buyCourtyardRenovation(btn.getAttribute("data-ren"));
        if (isDashTabOpen("upgrade")) renderUpgradeModal();
        renderAllUI();
        break;
      case "buy-upgrade":
        buyUpgrade(btn.getAttribute("data-upg"));
        renderUpgradeModal(); renderAllUI();
        break;
      case "audition-band":
        toggleBandAudition(btn.getAttribute("data-band"));
        break;
      case "dismiss-tutorial":
        dismissTutorialPopup();
        break;
      case "dismiss-toast":
        dismissSystemToast();
        break;
      case "dismiss-vip-gift": {
        const vg = document.getElementById("vip-gift-banner");
        if (vg) vg.classList.remove("show");
        break;
      }
      case "ack-fallen-hero": {
        const thenEod = !!window._fallenThenEod;
        if (S && Array.isArray(S.pendingFallenNotices) && S.pendingFallenNotices.length > 0) {
          showNextFallenHeroModal(thenEod);
        } else {
          window._fallenThenEod = false;
          const m = document.getElementById("modal-fallen-hero");
          if (m) m.classList.remove("open");
          modalPaused = false;
          if (thenEod) openModal("modal-eod");
        }
        break;
      }
      case "tut-nav":
        navigateTutorialGuide(parseInt(btn.getAttribute("data-dir"), 10) || 1);
        break;
      case "open-guide":
        closeAllModals();
        showTutorialPopup(btn.getAttribute("data-guide") || "controls_tour", true, true);
        break;
      case "disable-tutorials":
        tutorialQueue.length = 0;
        META.onboardingDismissed = true;
        saveMetaProfile();
        dismissTutorialPopup();
        renderOnboardingBanner();
        break;
      case "book-band":
        stopBandAudition();
        bookWeekendBand(btn.getAttribute("data-band"));
        renderBandModal(); renderAllUI();
        break;
      case "quick-assign-station": {
        const hId = btn.getAttribute("data-hero");
        const stId = btn.getAttribute("data-station");
        if (hId && stId) {
          assignHeroStation(hId, stId);
          SoundEngine.playSFX("ui_click");
          renderGuildModal();
          renderDeck();
          renderHUD(true);
        }
        break;
      }
      case "hire-recruit":
        hireRecruit(btn.getAttribute("data-id"));
        renderGuildModal(); renderAllUI();
        break;
      case "confirm-cancel":
        closeConfirmModal();
        break;
      case "confirm-ok": {
        const cb = pendingConfirmAction;
        closeConfirmModal();
        if (typeof cb === "function") cb();
        break;
      }
      case "dismiss-hero": {
        const heroId = btn.getAttribute("data-id");
        const h = S && S.guild ? S.guild.find(x => x.id === heroId) : null;
        if (!h || h.isVespera || h.missionId) break;
        openConfirmModal({
          title: "⚠️ Dismiss Guild Operative?",
          body: `Are you sure you want to permanently dismiss <b>Lv.${h.lv} ${h.name}</b> (${h.clsId || h.cls || "Operative"}) from your Guild?<br><br><span style="color:#ff9e9e;">This cannot be undone — they will leave the tavern for good.</span>`,
          confirmLabel: "Dismiss Operative",
          onConfirm: () => {
            dismissHero(heroId);
            renderGuildModal();
            renderAllUI();
          }
        });
        break;
      }
      case "msn-subtab":
        window._msnSubTab = btn.getAttribute("data-sub") || "contracts";
        renderMissionsModal();
        break;
      case "msn-pick-hero": {
        const mId = btn.getAttribute("data-msn");
        const hKey = btn.getAttribute("data-hero");
        if (!window._msnHeroSel) window._msnHeroSel = {};
        if (mId && hKey) window._msnHeroSel[mId] = hKey;
        renderMissionsModal();
        break;
      }
      case "leg-toggle-boost":
        window._legPart4Boost = !window._legPart4Boost;
        renderMissionsModal();
        break;
      case "dispatch-legendary": {
        const hId = btn.getAttribute("data-hero") || window._legHeroSel;
        dispatchLegendaryStage(hId, !!window._legPart4Boost);
        window._legPart4Boost = false;
        renderMissionsModal(); renderAllUI();
        break;
      }
      case "dispatch-msn": {
        const mId = btn.getAttribute("data-msn");
        const selVal = (window._msnHeroSel && window._msnHeroSel[mId]) || (document.getElementById(`sel-msn-${mId}`) && document.getElementById(`sel-msn-${mId}`).value);
        if (selVal) {
          const [hId, socFlag] = selVal.split("|");
          dispatchMission(mId, hId, socFlag === "1");
          if (window._msnHeroSel) delete window._msnHeroSel[mId];
          renderMissionsModal(); renderAllUI();
        }
        break;
      }
      case "initiate-soc":
        initiateIntoSociety(btn.getAttribute("data-id"));
        if (isDashTabOpen("society")) renderSocietyModal();
        if (isDashTabOpen("guild")) renderGuildModal();
        renderAllUI();
        break;
      case "retire-soc": {
        const heroId = btn.getAttribute("data-id");
        const h = S && S.society && S.society.active ? S.society.active.find(x => x.id === heroId) : null;
        if (!h || h.missionId) break;
        openConfirmModal({
          title: "🌹 Retire Thornbound Operative?",
          body: `Move <b>Lv.${h.lv} ${h.name}</b> permanently to <b>Non-Active Cover</b> (+${getDiff().nonActiveGold}g/day)?<br><br><span style="color:#e0b8ff;">They will step down from active field missions permanently to open a Thornbound seat.</span>`,
          confirmLabel: "Retire to Cover",
          onConfirm: () => {
            retireSocietyMember(heroId);
            renderSocietyModal();
            renderAllUI();
          }
        });
        break;
      }
      case "toggle-briefing":
        assignFinaleOperative(parseInt(btn.getAttribute("data-slot"), 10), null, true);
        renderSocietyModal(); renderHUD(true);
        break;
      case "claim-stipend":
        claimNightlyStipend(btn.getAttribute("data-choice"));
        renderEODModal(); renderAllUI();
        break;
      case "next-morning":
        advanceToNextMorning();
        renderAllUI();
        break;
      case "toggle-fullscreen":
        toggleMobileFullscreen();
        break;
      case "install-pwa":
        if (deferredPwaPrompt) {
          deferredPwaPrompt.prompt();
          deferredPwaPrompt.userChoice.then(() => {
            deferredPwaPrompt = null;
            updateInstallButtons();
          }).catch(() => {});
        } else {
          showSystemToast(
            "📲 INSTALL THE YEAR OF THORNS",
            "Add to Home Screen (No Browser Bars!)",
            "<b>Android Chrome:</b> Tap <b>⋮ Menu → Install App</b> (or use the green <b>🤖 Android APK</b> button for a 100% offline native app!).<br><br><b>iPhone / iPad Safari:</b> Tap <b>Share (⎋) → Add to Home Screen</b>, then launch from your Home Screen.<br><br><i>Tip: If opened inside Discord/Messenger, tap Open in Chrome or Safari first.</i>"
          );
        }
        break;
      case "toggle-mobile-more": {
        const md = document.getElementById("mobile-more-drawer");
        if (md) md.classList.toggle("hidden");
        break;
      }
      case "toggle-mobile-deck": {
        const md = document.getElementById("mobile-more-drawer");
        if (md) md.classList.add("hidden");
        const dg = document.getElementById("deck-grid");
        if (dg) dg.classList.toggle("mobile-deck-open");
        break;
      }
      case "event-choice":
        resolveTavernEventChoice(parseInt(btn.getAttribute("data-idx"), 10));
        break;
      case "manual-save": {
        if (!S) break;
        hasLiveCampaign = true;
        const ok = saveActiveRun(true);
        const msg = document.getElementById("save-transfer-msg");
        if (msg) {
          msg.style.color = ok ? "#2f6b2f" : "#b82222";
          msg.textContent = ok
            ? `✅ Campaign saved to device! (Wk ${S.week} ${DAYS_OF_WEEK[S.dayIdx]} • ${S.gold}g at ${new Date().toLocaleTimeString()})`
            : "⚠️ Browser blocked localStorage (Private Mode?). Use 'Copy Save Code' to back up!";
        }
        renderTitleScreenUI();
        break;
      }
      case "copy-save-code": {
        if (!S) break;
        try {
          const payload = { __ccv: 2, run: S, meta: META };
          const json = JSON.stringify(payload);
          const code = "CC2:" + btoa(unescape(encodeURIComponent(json)));
          const msg = document.getElementById("save-transfer-msg");
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(code).then(() => {
              if (msg) msg.textContent = "✅ Save Code copied (includes campaign + lifetime stats)! Paste on your phone or PC.";
            }).catch(() => prompt("Copy your Save Code:", code));
          } else {
            prompt("Copy your Save Code:", code);
          }
        } catch (err) {
          addLog("Failed to generate Save Code.", "#ff9494");
        }
        break;
      }
      case "import-save-code": {
        const rawCode = prompt("Paste your Year of Thorns Save Code (starts with CC2: or CC1:):");
        if (!rawCode) break;
        try {
          const trimmed = rawCode.trim();
          const b64 = (trimmed.startsWith("CC2:") || trimmed.startsWith("CC1:")) ? trimmed.slice(4) : trimmed;
          const json = decodeURIComponent(escape(atob(b64)));
          const parsed = JSON.parse(json);
          const runObj = (parsed && parsed.__ccv === 2 && parsed.run) ? parsed.run : parsed;
          if (parsed && parsed.__ccv === 2 && parsed.meta && typeof parsed.meta === "object") {
            META.victories = Object.assign(META.victories, parsed.meta.victories || {});
            META.realLifeUnlocked = !!META.realLifeUnlocked || !!parsed.meta.realLifeUnlocked;
            META.achievements = Object.assign({}, META.achievements || {}, parsed.meta.achievements || {});
            META.artifacts = Object.assign({}, META.artifacts || {}, parsed.meta.artifacts || {});
            META.secretMedals = Object.assign({}, META.secretMedals || {}, parsed.meta.secretMedals || {});
            if (parsed.meta.lifetime) {
              META.lifetime = Object.assign(createDefaultLifetimeStats(), parsed.meta.lifetime);
            }
            if (Array.isArray(parsed.meta.runHistory)) META.runHistory = parsed.meta.runHistory.slice(0, 12);
            saveMetaProfile(true);
          }
          const imported = migrateAndNormalizeState(runObj);
          if (!imported) throw new Error("Empty state");
          S = imported;
          hasLiveCampaign = true;
          saveActiveRun(true);
          saveMorningCheckpoint();
          closeAllModals(true);
          document.getElementById("title-screen").classList.add("hidden");
          renderAllUI();
          addLog(`📥 Imported Save Code! Resumed Week ${S.week} ${DAYS_OF_WEEK[S.dayIdx]}.`, "#72e698");
        } catch (err) {
          alert("Invalid Save Code — please make sure you copied the entire CC2:/CC1: string.");
        }
        break;
      }
      case "dismiss-rotate-tip": {
        const rt = document.getElementById("mobile-rotate-tip");
        if (rt) rt.classList.add("dismissed");
        break;
      }
      case "dismiss-onboarding":
        META.onboardingDismissed = true; saveMetaProfile();
        renderOnboardingBanner();
        break;
      case "close-inspect":
        inspectedEntity = null; renderInspectCard();
        break;
      case "export-save":
        if (S && navigator.clipboard) navigator.clipboard.writeText(JSON.stringify(S)).catch(() => {});
        addLog("Copied active campaign JSON to clipboard.", "#72e698");
        break;
      case "wipe-save":
        hasLiveCampaign = false;
        safeRemoveStorage("year_of_thorns_active_run");
        safeRemoveStorage("year_of_thorns_morning_ckpt");
        closeAllModals(true);
        document.getElementById("title-screen").classList.remove("hidden");
        renderTitleScreenUI();
        break;
      case "run-simulator": runCampaignSimulation(); break;
      case "coords-export": document.getElementById("mapper-json-input").value = JSON.stringify(MAP_COORDS, null, 2); break;
      case "coords-reset":
        MAP_COORDS = deepClone(DEFAULT_MAP_COORDS);
        safeRemoveStorage("year_of_thorns_coordinates");
        document.getElementById("mapper-json-input").value = JSON.stringify(MAP_COORDS, null, 2);
        break;
      case "coords-apply":
        try {
          const parsed = JSON.parse(document.getElementById("mapper-json-input").value);
          MAP_COORDS = Object.assign(deepClone(DEFAULT_MAP_COORDS), parsed);
          safeSetStorage("year_of_thorns_coordinates", JSON.stringify(MAP_COORDS));
          addLog("Applied live Mapper Coordinates JSON!", "#72e698");
        } catch (err) { alert("Invalid JSON in Coordinates box."); }
        break;
      case "dev-cmd": {
        if (!S) createNewCampaignState("normal");
        const cmd = btn.getAttribute("data-cmd");
        if (cmd === "gold") S.gold += 500;
        else if (cmd === "intel") S.intel += 10;
        else if (cmd === "clear-susp") S.suspicion = Math.max(0, S.suspicion - 2);
        else if (cmd === "add-susp") adjustSuspicion(1, "Dev test");
        else if (cmd === "spawn-patron") spawnPatron("civilian");
        else if (cmd === "spawn-soldier") spawnPatron("soldier");
        else if (cmd === "lv7-all") { if (!S.guildUnlocked) unlockVesperaAndGuild(false); S.guild.forEach(h => { h.lv = Math.max(8, h.lv); h.xp = XP_THRESHOLDS[h.lv]; }); }
        else if (cmd === "unlock-all") { if (!S.guildUnlocked) unlockVesperaAndGuild(false); S.renovations = (typeof TAPROOM_RENOVATIONS !== "undefined") ? TAPROOM_RENOVATIONS.map(r => r.id) : []; window._taproomCompKey = ""; S.taproomLv = 5; S.tapTier = 3; S.barStaffHired = true; resetBarStaffPositions(); S.stageBuilt = true; S.stablesLv = 3; S.stablesBuilt = true; S.blacksmithLv = 3; refreshBandOffers(); generateDailyBoard(); generateWeeklyBoard(); }
        else if (cmd === "unlock-rl") { META.realLifeUnlocked = true; saveMetaProfile(); }
        saveActiveRun(); renderAllUI();
        break;
      }
      case "dev-jump": {
        if (!S) createNewCampaignState("normal");
        if (!S.guildUnlocked) unlockVesperaAndGuild(false);
        const targetWk = parseInt(btn.getAttribute("data-week"), 10) || 2;
        S.week = targetWk; S.dayIdx = targetWk === 10 ? 6 : 0; S.phase = "setup"; S.patrons = [];
        if (targetWk >= 4 && S.taproomLv < 3) S.taproomLv = 3;
        if (targetWk >= FINALE_WEEK) {
          while (S.society.active.length < 5) S.society.active.push(rollHero(CLASSES[S.society.active.length % 4].id, 9, false));
          S.room = "sanctum";
          generateFinaleDayMissions();
        } else { generateDailyBoard(); generateWeeklyBoard(); }
        closeAllModals(true); saveActiveRun(); renderAllUI();
        break;
      }
    }
  });

  document.addEventListener("change", e => {
    const t = e.target;
    if (t.id === "asset-folder-input") handleLocalFilesUpload(t.files);
    else if ((t.id === "chk-autostock" || t.id === "chk-autostock-modal") && S) {
      S.autoStock = t.checked;
      if (S.autoStock && typeof refreshWaitingSwillPatrons === "function") refreshWaitingSwillPatrons();
      saveActiveRun();
      renderDeck();
      renderHUD(true);
      if (isDashTabOpen("menu")) renderMenuModal();
    }
    else if (t.id === "chk-reduced-fx") { META.reducedEffects = t.checked; SPRITE_RENDER_CFG.reducedEffects = t.checked; saveMetaProfile(); }
    else if (t.id === "chk-show-tips") { META.onboardingDismissed = !t.checked; saveMetaProfile(); renderOnboardingBanner(); }
    else if (t.id === "rng-music-vol") {
      META.musicVol = Math.max(0, Math.min(1, parseInt(t.value, 10) / 100));
      const lb = document.getElementById("lbl-music-vol"); if (lb) lb.textContent = `${t.value}%`;
      SoundEngine.applyVolumeSettings(); saveMetaProfile();
    } else if (t.id === "rng-sfx-vol") {
      META.sfxVol = Math.max(0, Math.min(1, parseInt(t.value, 10) / 100));
      const lb = document.getElementById("lbl-sfx-vol"); if (lb) lb.textContent = `${t.value}%`;
      SoundEngine.applyVolumeSettings(); SoundEngine.playSFX("ui_click"); saveMetaProfile();
    }
    else if (t.getAttribute("data-action") === "price-exact") {
      setMenuPriceExact(t.getAttribute("data-item"), t.value);
      renderMenuModal(); renderDeck(); renderHUD(true);
      if (isDashboardOpen()) renderDashboardHeaderAndTabs();
    }
    else if (t.getAttribute("data-action") === "station-select") { assignHeroStation(t.getAttribute("data-hero"), t.value); renderGuildModal(); renderDeck(); }
    else if (t.getAttribute("data-action") === "finale-select") { assignFinaleOperative(parseInt(t.getAttribute("data-slot"), 10), t.value, false); renderSocietyModal(); renderHUD(true); }
    else if (t.id === "dev-sheet-key") {
      const pre = document.getElementById("dev-sheet-preset");
      if (pre) pre.value = SPRITE_RENDER_CFG.sheetOverrides[t.value] || "auto";
    } else if (t.id === "dev-sheet-preset") {
      const k = document.getElementById("dev-sheet-key").value;
      if (t.value === "auto") delete SPRITE_RENDER_CFG.sheetOverrides[k];
      else SPRITE_RENDER_CFG.sheetOverrides[k] = t.value;
      saveSlicerConfig();
    } else if (t.id === "cfg-char-h") {
      SPRITE_RENDER_CFG.renderHeight = Math.max(32, Math.min(128, +t.value || 68)); saveSlicerConfig();
    } else if (t.id === "cfg-hip-offset") {
      SPRITE_RENDER_CFG.hipOffset = Math.max(0, Math.min(32, +t.value || 8)); saveSlicerConfig();
    }
  });

  const holdBtn = document.getElementById("btn-hold-serve");
  if (holdBtn) {
    holdBtn.addEventListener("pointerdown", e => { e.preventDefault(); SoundEngine.resume(); beginHoldServe(null); });
    holdBtn.addEventListener("contextmenu", e => e.preventDefault());
  }

  const gameCanvas = document.getElementById("game-canvas");
  if (gameCanvas) {
    gameCanvas.addEventListener("contextmenu", e => e.preventDefault());
    gameCanvas.addEventListener("pointermove", e => {
      const rect = gameCanvas.getBoundingClientRect();
      const cx = (e.clientX - rect.left) * (960 / rect.width);
      const cy = (e.clientY - rect.top) * (450 / rect.height);
      hoveredEntity = findEntityAtCanvas(cx, cy);
      gameCanvas.style.cursor = hoveredEntity ? "pointer" : "default";
    });
    gameCanvas.addEventListener("pointerdown", e => {
      if (!S) return;
      e.preventDefault();
      SoundEngine.resume();
      const rect = gameCanvas.getBoundingClientRect();
      const cx = (e.clientX - rect.left) * (960 / rect.width);
      const cy = (e.clientY - rect.top) * (450 / rect.height);
      const hit = findEntityAtCanvas(cx, cy);

      if (hit && hit.kind === "stage_book_btn") {
        SoundEngine.playSFX("ui_click");
        openModal("modal-bands");
        return;
      }
      if (hit && hit.kind === "station" && hit.data) {
        SoundEngine.playSFX("ui_click");
        if (hit.data.built) {
          window._focusStationId = hit.data.stationId;
          openDashboard("guild", "stations");
        } else {
          activeUpgradeTab = "wings";
          openDashboard("upgrade");
        }
        return;
      }
      if (hit && (hit.kind === "egg_hearth" || hit.kind === "egg_sign") && typeof triggerCanvasEasterEgg === "function") {
        triggerCanvasEasterEgg(hit.kind);
        renderHUD(true);
        return;
      }
      if (hit && hit.kind === "fallen" && S.room === "sanctum" && S.week >= 11 && !S.endlessMode && S.secrets && !S.secrets.candleVowUsed) {
        S.secrets.candleVowUsed = true;
        if (isFinaleMode()) S.endgame.overthrowProb = Math.min(100, S.endgame.overthrowProb + 4);
        addLog(`🕯️ IN THEIR MEMORY: You lit a silent vow at ${hit.data ? hit.data.name : "the fallen operative"}'s candle. (+4% Coup Morale!)`, "#ffe58f");
        if (typeof unlockSecretMedal === "function") unlockSecretMedal("candle_vow");
        SoundEngine.playSFX("society");
        saveActiveRun();
        renderHUD(true);
      }

      if (S.phase === "service" && S.room === "taproom") {
        if (hit && hit.kind === "incident" && typeof resolveTavernIncident === "function") {
          resolveTavernIncident();
          return;
        }
        if (hit && hit.kind === "patron" && hit.data.state === "waiting") {
          inspectedEntity = hit; renderInspectCard();
          beginHoldServe(hit.id, true);
          return;
        }
        if (hit && hit.kind === "patron" && hit.data.state === "entering") {
          inspectedEntity = hit; renderInspectCard();
          holdState.priorityPatronId = hit.id;
          SoundEngine.playSFX("ui_click");
          addFloatText(hit.data.x, hit.data.y - 84, "🎯 Queued First!", "#7be0ff");
          renderHUD(true);
          return;
        }
        if (hit && (hit.kind === "hero" || hit.kind === "society" || hit.kind === "staff")) {
          inspectedEntity = hit; renderInspectCard();
          if ((hit.kind === "hero" || hit.kind === "society") && typeof spawnTavernQuip === "function" && typeof pickQuipForHero === "function") {
            spawnTavernQuip(cx, cy - 34, pickQuipForHero(hit.data));
          }
          return;
        }
        beginHoldServe(null);
      } else {
        inspectedEntity = hit;
        if (hit && (hit.kind === "hero" || hit.kind === "society") && typeof spawnTavernQuip === "function" && typeof pickQuipForHero === "function") {
          spawnTavernQuip(cx, cy - 34, pickQuipForHero(hit.data));
        }
        renderInspectCard();
      }
    });
  }
  document.addEventListener("pointerdown", () => { if (tabPaused) { tabPaused = false; renderHUD(true); } }, true);
  window.addEventListener("pointerup", () => { if (holdState.active || holdState.latched) releaseHoldServe(); });
  window.addEventListener("pointercancel", () => { if (holdState.active || holdState.latched) releaseHoldServe(); });
  document.addEventListener("pointerleave", () => { if (holdState.active || holdState.latched) releaseHoldServe(); });

  // Keyboard Shortcuts + Focus-Safe Spacebar Hold-to-Serve + Hidden F9/Ctrl+Shift+D Dev Workbench
  window.addEventListener("keydown", e => {
    const tag = (e.target && e.target.tagName) || "";
    if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;

    if (e.key === "F9" || (e.ctrlKey && e.shiftKey && e.code === "KeyD")) {
      e.preventDefault();
      openModal("modal-dev");
      return;
    }
    if (!isTitleHidden()) return;

    if (e.key === "Escape") {
      const confEl = document.getElementById("modal-confirm");
      if (confEl && confEl.classList.contains("open")) { e.preventDefault(); closeConfirmModal(); }
      else if (document.querySelector(".modal-backdrop.open")) { e.preventDefault(); closeAllModals(); }
      else if (inspectedEntity) { inspectedEntity = null; renderInspectCard(); }
      return;
    }
    if (e.code === "Space" && !modalPaused) {
      e.preventDefault();
      if (!e.repeat && !holdState.active && !holdState.latched) {
        SoundEngine.resume();
        beginHoldServe(null);
      }
      return;
    }
    if (modalPaused || e.ctrlKey || e.metaKey || e.altKey || !S) return;
    const k = e.key.toLowerCase();
    if (k === "1") { S.room = "taproom"; inspectedEntity = null; renderAllUI(); }
    else if (k === "2" && (S.guildUnlocked || S.blacksmithLv > 0 || S.stablesBuilt)) { S.room = "courtyard"; inspectedEntity = null; renderAllUI(); }
    else if (k === "3" && (S.taproomLv >= 3 || S.week >= FINALE_WEEK)) { S.room = "sanctum"; inspectedEntity = null; renderAllUI(); }
    else if (k === "d") openDashboard("checklist");
    else if (k === "m") openDashboard("menu");
    else if (k === "k" && S.guildUnlocked) openDashboard("map");
    else if (k === "g" && S.guildUnlocked) { activeGuildTab = "roster"; openDashboard("guild", "roster"); }
    else if (k === "u") openDashboard("upgrade");
    else if (k === "s" && (S.taproomLv >= 3 || S.week >= FINALE_WEEK)) openDashboard("society");
    else if (k === "p") { manualPaused = !manualPaused; renderHUD(true); }
  });
  window.addEventListener("keyup", e => {
    const tag = (e.target && e.target.tagName) || "";
    if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
    if (e.code === "Space" && isTitleHidden()) { e.preventDefault(); releaseHoldServe(); }
  });

  document.addEventListener("visibilitychange", () => {
    tabPaused = document.hidden;
    if (tabPaused) {
      if (holdState.active || holdState.latched) releaseHoldServe();
      // CRITICAL for mobile (iOS Safari / Android Chrome / PWA): persist exact state the instant app goes background!
      saveActiveRun(true);
    }
    renderHUD(true);
  });
  window.addEventListener("pagehide", () => {
    if (holdState.active || holdState.latched) releaseHoldServe();
    saveActiveRun(true);
  });
  window.addEventListener("beforeunload", () => {
    saveActiveRun(true);
  });
  window.addEventListener("blur", () => {
    tabPaused = true;
    if (holdState.active || holdState.latched) releaseHoldServe();
    saveActiveRun(true);
    if (typeof SoundEngine !== "undefined" && SoundEngine.pauseAllStreams) SoundEngine.pauseAllStreams();
    renderHUD(true);
  });
  window.addEventListener("focus", () => {
    tabPaused = false;
    if (typeof SoundEngine !== "undefined" && SoundEngine.resumeActiveStream) SoundEngine.resumeActiveStream();
    renderHUD(true);
  });
  // Unlock mastered acoustic title music seamlessly on first user gesture anywhere
  const unlockOnce = () => { SoundEngine.resume(); };
  document.addEventListener("pointerdown", unlockOnce, { passive: true });
  document.addEventListener("keydown", unlockOnce, { passive: true });
}

let lastFrameTime = performance.now();
function mainLoop(now) {
  const dt = Math.min(0.1, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  try {
    if (!isTitleHidden()) {
      renderTitleCanvas(dt);
      SoundEngine.stepMusic(dt);
    } else if (S) {
      if (!isSimulationPaused()) {
        updateServiceShift(dt);
      }
      SoundEngine.stepMusic(dt);
      renderGameCanvas(dt);
      // Smooth Rolling Gold Counter juice!
      if (_displayedGold === null) _displayedGold = S.gold;
      else if (Math.abs(_displayedGold - S.gold) > 0.25) {
        _displayedGold += (S.gold - _displayedGold) * Math.min(1, dt * 11);
        const gEl = document.getElementById("hud-gold");
        if (gEl) gEl.textContent = `${Math.round(_displayedGold)}g`;
      } else if (_displayedGold !== S.gold) {
        _displayedGold = S.gold;
        const gEl = document.getElementById("hud-gold");
        if (gEl) gEl.textContent = `${S.gold}g`;
      }
      renderHUD(false); // Dirty-checked: updates DOM only when displayed values change!
    }
  } catch (err) {
    console.error("Frame loop error:", err);
  }
  requestAnimationFrame(mainLoop);
}

function boot() {
  try {
    isLocalStorageAvailable();
    initPixelHudIcons();
    loadMetaProfile();
    loadSavedCoords();
    bindAllEvents();
    registerPwaSupport();
    tryAutoLoadManifest();
    updateAssetBadges();

    const savedRaw = safeGetStorage("year_of_thorns_active_run");
    if (savedRaw) {
      const parsed = migrateAndNormalizeState(JSON.parse(savedRaw));
      if (parsed) {
        S = parsed;
        if (typeof autoFillIdleStations === "function") autoFillIdleStations();
        hasLiveCampaign = true;
      } else {
        S = buildDefaultCampaignState("normal");
        hasLiveCampaign = false;
      }
    } else {
      // Pure in-memory default for title preview — NEVER writes or overwrites localStorage!
      S = buildDefaultCampaignState("normal");
      hasLiveCampaign = false;
    }
    renderAllUI();
  } catch (err) {
    console.error("Boot recovery:", err);
    S = buildDefaultCampaignState("normal");
    hasLiveCampaign = false;
  }
  requestAnimationFrame(mainLoop);
}

boot();
