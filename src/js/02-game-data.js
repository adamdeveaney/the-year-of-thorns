/* ============================================================================
   MODULE 2: MASTER GDD v2.1 CANONICAL DATA TABLES & ONBOARDING TIPS
   ============================================================================ */

const DIFFICULTIES = {
  easy: {
    id: "easy", name: "Easy", subtitle: "Quiet Trade Road", startGold: 180, payoutMult: 1.35, costMult: 0.75,
    ingCosts: [5, 8, 11, 14, 18], fairTolUp: 0.16, patienceMult: 1.25,
    msnMod: 14, msnCap: 99, casMult: 0.30, hirePerLv: 24, pourNarrow: 1.0,
    stipendGold: 20, nonActiveGold: 10, boardingPerStar: 3, realLifeRules: false,
    desc: "180g start, +35% payouts, -25% build costs, +14% mission odds, 0.3x casualty risk (relaxed 12-week campaign)."
  },
  normal: {
    id: "normal", name: "Normal", subtitle: "Under the Red Banner", startGold: 100, payoutMult: 1.10, costMult: 0.90,
    ingCosts: [7, 11, 15, 20, 25], fairTolUp: 0.10, patienceMult: 1.08,
    msnMod: 5, msnCap: 97, casMult: 0.65, hirePerLv: 30, pourNarrow: 1.0,
    stipendGold: 18, nonActiveGold: 10, boardingPerStar: 2.5, realLifeRules: false,
    desc: "100g start, +10% payouts, -10% build costs, +5% mission odds, lightened casualties (crisp ~1-hour campaign)."
  },
  hard: {
    id: "hard", name: "Hard", subtitle: "The Iron Tithe", startGold: 55, payoutMult: 0.90, costMult: 1.15,
    ingCosts: [9, 14, 20, 26, 32], fairTolUp: 0.00, patienceMult: 0.88,
    msnMod: -4, msnCap: 94, casMult: 1.10, hirePerLv: 40, pourNarrow: 0.88,
    stipendGold: 15, nonActiveGold: 8, boardingPerStar: 2, realLifeRules: false,
    desc: "55g start, -10% payouts, +15% build costs, -4% mission odds, 1.1x fatal casualties. Clearing Hard unlocks Real Life."
  },
  reallife: {
    id: "reallife", name: "Real Life", subtitle: "Varek's Reign", startGold: 25, payoutMult: 0.75, costMult: 1.35,
    ingCosts: [11, 16, 23, 30, 38], fairTolUp: 0.00, patienceMult: 0.78,
    msnMod: -10, msnCap: 95, casMult: 1.40, hirePerLv: 48, pourNarrow: 0.68,
    stipendGold: 0, nonActiveGold: 6, boardingPerStar: 0, realLifeRules: true,
    desc: "Brutal Pure RNG (No Caveats): 25g start, -25% payouts, +35% costs, 0% mission floor, 100% fatal casualties, random Regime crackdowns, no safety floors or stipends."
  }
};

// FTL-Style Story Prologue & Campaign Milestone Dispatches
const STORY_DISPATCHES = {
  prologue: {
    kicker: "WEEK 1 · SUNDAY · THE OUTSKIRTS OF THE CAPITAL",
    title: "The Shadow Over the Kingdom",
    cta: "Open Your Tavern →",
    paragraphs: [
      "An angry, iron-fisted warlord—High Marshal Varek—has raised an army and seized the kingdom by force. Since the Red Banner rose above the capital spires, the realm has been run into the ground. Royal granaries are stripped bare to pay his garrisons, guilds have been outlawed, and ordinary citizens starve in fearful silence behind locked shutters.",
      "Out here along the misty forest trade road, your tavern—The Cobalt Chicken—has not yet felt the full weight of Varek's boot. The hearth still burns warm, woodsmen and couriers still trade honest coin for ale, and the deep pines keep the capital's chaos at arm's length.",
      "Yet every week, Red Banner patrols march closer down the road. You know it is only a matter of time before the tax collectors—or the torches—reach your door. For months you have wished there were something you could do to save your kingdom. For now, keep the lamps lit, pour every mug true, and listen carefully to whoever wanders in from the road."
    ],
    tiles: [
      { ico: "gold",      title: "Pour & Profit",      desc: "Hold SPACE or click patrons to nail Good & Perfect pours" },
      { ico: "fair",      title: "Master Fair Prices", desc: "Set prices on the Chalkboard & watch guest reactions" },
      { ico: "intel",     title: "Listen to Rumors",   desc: "Great pours earn tips and Whispered Intel from travelers" },
      { ico: "suspicion", title: "Keep Your Cover",    desc: "Always serve Regime patrols & keep Suspicion below 10" }
    ]
  },
  vespera_arrives: {
    kicker: "WEEK 1 · MONDAY · A STRANGER IN THE BACK BOOTH",
    title: "Vespera & The Adventurers Guild",
    cta: "Open Guild & Recruits →",
    ctaAction: "open-guild-recruits",
    paragraphs: [
      "Before you even unbar the shutters on Monday morning, a hooded botanist in a weathered lavender cloak slips quietly into your back-right booth with a woven herb basket and leather satchel. She introduces herself as Vespera—and tells you she has spent weeks scouting the trade roads for a discreet, welcoming tavern.",
      "With High Marshal Varek outlawing the city guilds, skilled scouts, fighters, and alchemists are scattered across the outskirts with nowhere to gather or take work. \"The Cobalt Chicken is the perfect location to establish an Adventurers Guild,\" Vespera says, laying a charter on the oak table. \"Let us post contracts from your back booth. We'll gather fresh herbs for your pantry, earn honest gold, and keep troublemakers off your porch.\"",
      "Vespera has already signed on as your first operative, and five wandering adventurers are waiting outside to be interviewed. Use your new Guild Hall to hire recruits, dispatch daily contracts, and assign idle operatives to campus stations."
    ],
    tiles: [
      { ico: "Charisma",  title: "1. Hire Recruits",    desc: "Open 🛡️ Guild → Recruits to hire up to 1 operative per day" },
      { ico: "Stealth",   title: "2. Send on Missions", desc: "Open 📜 Missions to dispatch Vespera & crew for herbs, gold & Intel" },
      { ico: "Survival",  title: "3. Work Stations",    desc: "Idle heroes work the Floor or Herb Garden nightly for gold & +12 XP" },
      { ico: "blacksmith",title: "4. Grow the Campus",  desc: "Upgrade the Taproom to expand Guild slots & unlock new classes" }
    ]
  },
  society_founded: {
    kicker: "TAVERN RENOWN III · BEHIND LOCKED DOORS · THE TRUTH REVEALED",
    title: "The True Purpose: Petal and Thorn",
    cta: "Enter the Conspiracy →",
    paragraphs: [
      "With The Cobalt Chicken thriving and the upstairs rafters fortified, Vespera asks you to bolt the front door after hours and follow her up the stairs. Behind a false timber panel lies a candlelit war room centered around an heirloom oak table inlaid with a cobalt rose.",
      "\"You've earned the whole truth,\" Vespera says quietly, unfurling a marked map of the capital garrison. \"The Adventurers Guild was never just about bounties and foraging. It has been a front from the very first day—a cover to gather coin, test loyalties, and train an elite secret society capable of overthrowing High Marshal Varek's regime.\"",
      "Tonight, Petal and Thorn is officially founded. Any Guild operative who proves themselves by reaching Level 7 may now be sworn in as one of the 5 Thornbound (up to 2 initiations per week). Prepare your Thornbound carefully—they alone will have the nerve to infiltrate the capital and lead the uprising in Week 12."
    ],
    deadVariant: {
      kicker: "TAVERN RENOWN III · BEHIND LOCKED DOORS · VESPERA'S FINAL PLANS",
      title: "Vespera's Hidden Legacy: Petal and Thorn",
      cta: "Carry Forward Her Plan →",
      paragraphs: [
        "With The Cobalt Chicken thriving and the upstairs rafters fortified, you bolt the front door after hours and climb the stairs alone—carrying the brass key found tucked among Vespera's belongings after she fell. Behind a false timber panel lies a quiet, candlelit war room centered around an heirloom oak table inlaid with a cobalt rose.",
        "Spread across the table is a marked map of the capital garrison alongside a letter sealed in lavender wax—written in Vespera's hand in case she did not live to see this night. Her notes reveal the whole truth: these were her plans from the very first day. The Adventurers Guild was never just about bounties and foraging; it was a cover she built to gather coin, test loyalties, and train an elite secret society capable of overthrowing High Marshal Varek's regime.",
        "Tonight, in honor of Vespera's sacrifice, you found Petal and Thorn in her stead. Any Guild operative who proves themselves by reaching Level 7 may now be sworn in as one of the 5 Thornbound (up to 2 initiations per week). Carry her blueprint through to the end—your Thornbound alone will have the nerve to infiltrate the capital and lead the uprising in Week 12."
      ]
    },
    tiles: [
      { ico: "society",   title: "Swear In Thornbound",    desc: "Initiate up to 5 Lv.7+ operatives into Petal & Thorn (2/week)" },
      { ico: "intel",     title: "Gather Intel for Recon", desc: "Save Whispered Intel for Week 7 & Week 9 Capital Recon" },
      { ico: "briefing",  title: "Unlock Upstairs Sanctum", desc: "Switch to Room 3 [Sanctum] to inspect your Thornbound" },
      { ico: "Strength",  title: "Week 12 Uprising",       desc: "Push Overthrow Probability to 85%+ to topple High Marshal Varek" }
    ]
  },
  week30_recon: {
    kicker: "WEEK 7 · CAPITAL INTELLIGENCE DISPATCH",
    title: "A Crack in the Marshal's Armor",
    cta: "Review Mission Board →",
    paragraphs: [
      "Smugglers riding in from the capital gate report that High Marshal Varek's garrison rotations have grown predictable. A one-shot Reconnaissance Milestone is now live on your Weekly Mission Board (6 Whispered Intel).",
      "Complete it to uncover the Key Finale Strength Trait—a decisive +15% advantage across every single Coup Operation in Week 12."
    ],
    deadVariant: {
      paragraphs: [
        "Smugglers riding in from the capital gate report that High Marshal Varek's garrison rotations match the exact schedule Vespera once mapped in her upstairs ledgers. A one-shot Reconnaissance Milestone is now live on your Weekly Mission Board (6 Whispered Intel).",
        "Follow her plans and complete it to uncover the Key Finale Strength Trait—a decisive +15% advantage across every single Coup Operation in Week 12."
      ]
    },
    tiles: null
  },
  week40_recon: {
    kicker: "WEEK 9 · URGENT COUNTER-INTELLIGENCE",
    title: "The Marshal's Countermeasures",
    cta: "Prepare the Thornbound →",
    paragraphs: [
      "Three weeks remain before the uprising. Varek's secret police have begun laying traps for dissidents throughout the palace district. A second one-shot Reconnaissance Milestone (6 Whispered Intel) has appeared on your Weekly Board.",
      "Infiltrate the Marshal's files to reveal the Regime's Finale Hazard Weakness—so you can ensure your 5 Thornbound operatives never walk blindly into a fatal ambush."
    ],
    deadVariant: {
      paragraphs: [
        "Three weeks remain before the uprising Vespera planned. Just as her margin warnings predicted, Varek's secret police have begun laying traps for dissidents throughout the palace district. A second one-shot Reconnaissance Milestone (6 Whispered Intel) has appeared on your Weekly Board.",
        "Infiltrate the Marshal's files to reveal the Regime's Finale Hazard Weakness—so you can ensure your 5 Thornbound operatives never walk blindly into the fatal ambush she feared."
      ]
    },
    tiles: null
  },
  week51_finale: {
    kicker: "WEEK 12 · THE FINAL WEEK",
    title: "The Night of the Cobalt Rose",
    cta: "Command the Uprising →",
    paragraphs: [
      "You bar the heavy oak doors of The Cobalt Chicken and snuff the taproom lamps. Eleven relentless weeks of poured ale, quiet coins, forged steel, and whispered secrets have led to this moment.",
      "High Marshal Varek's grip on the capital is stretched thin. Over the next 7 days, your Thornbound will execute 14 decisive Coup Operations—2 each day, with a mandatory 1-day rest cooldown between strikes. Push Overthrow Probability to 85% or higher to topple the tyrant decisively and free the kingdom."
    ],
    deadVariant: {
      paragraphs: [
        "You bar the heavy oak doors of The Cobalt Chicken, light a vigil candle beside Vespera's memorial, and snuff the taproom lamps. Eleven relentless weeks of poured ale, quiet coins, forged steel, and the covert plans she left behind have led to this moment.",
        "High Marshal Varek's grip on the capital is stretched thin. Over the next 7 days, your Thornbound will execute Vespera's endgame—14 decisive Coup Operations, 2 each day, with a mandatory 1-day rest cooldown between strikes. Push Overthrow Probability to 85% or higher to topple the tyrant decisively and finish what she began."
      ]
    },
    tiles: null
  }
};

const TAPROOM_TIERS = [
  null,
  { lv: 1, cost: 0,     guildCap: 3,  drinkSlots: 1, foodSlots: 0, dailies: 2, weeklies: 1, gardenSlots: 1, stableSlots: 0, reqPieces: 0,  title: "Humble Roadhouse" },
  { lv: 2, cost: 320,   guildCap: 5,  drinkSlots: 2, foodSlots: 1, dailies: 3, weeklies: 2, gardenSlots: 1, stableSlots: 1, reqPieces: 4,  title: "Trade-Road Tavern" },
  { lv: 3, cost: 950,   guildCap: 10, drinkSlots: 2, foodSlots: 2, dailies: 5, weeklies: 3, gardenSlots: 2, stableSlots: 1, reqPieces: 9,  title: "Thriving Rebel Hall" },
  { lv: 4, cost: 2200,  guildCap: 15, drinkSlots: 2, foodSlots: 2, dailies: 6, weeklies: 4, gardenSlots: 2, stableSlots: 2, reqPieces: 13, title: "Capital Haunt" },
  { lv: 5, cost: 4400,  guildCap: 20, drinkSlots: 2, foodSlots: 2, dailies: 8, weeklies: 5, gardenSlots: 3, stableSlots: 2, reqPieces: 17, title: "Grand Cobalt Hall" }
];

// 18 Piece-by-Piece Modular Taproom Renovations (composited faithfully from Taproom_Level_1..5 artwork!)
// Each piece visibly upgrades the room, adds incremental Tip %, and builds Tavern Renown (I -> V).
const TAPROOM_RENOVATIONS = [
  {
    id: "patch_hearth_wall", name: "Patch Fireplace Wall Hole", cat: "Repairs", icon: "🧱",
    cost: 65, tipPct: 0.01, reqPieces: 0, srcLv: 3,
    desc: "Repairs the cracked plaster & exposed brick hole beside the hearth.",
    thumb: { lv: 3, x: 0.00, y: 0.42, w: 0.16, h: 0.34 },
    regions: [
      { kind: "rect", lv: 3, x: 0, y: 200, w: 58, h: 130, f: 10 },
      { kind: "rect", lv: 2, x: 0, y: 45, w: 76, h: 135, f: 12 }
    ]
  },
  {
    id: "patch_stair_wall", name: "Repair Stair Wall & Frame Art", cat: "Repairs", icon: "🖼️",
    cost: 80, tipPct: 0.01, reqPieces: 0, srcLv: 2,
    desc: "Seals the brick hole above the stairs and hangs a framed landscape.",
    thumb: { lv: 2, x: 0.21, y: 0.14, w: 0.18, h: 0.32 },
    regions: [
      { kind: "rect", lv: 2, x: 210, y: 48, w: 148, h: 132, f: 12 }
    ]
  },
  {
    id: "patch_back_walls", name: "Patch Balcony & Side Plaster", cat: "Repairs", icon: "🪵",
    cost: 95, tipPct: 0.01, reqPieces: 0, srcLv: 4,
    desc: "Seals the crumbling plaster holes along the upper balcony and east wall.",
    thumb: { lv: 2, x: 0.58, y: 0.06, w: 0.18, h: 0.24 },
    regions: [
      { kind: "rect", lv: 2, x: 558, y: 22, w: 168, h: 80, f: 12 },
      { kind: "rect", lv: 4, x: 686, y: 152, w: 64, h: 70, f: 10 },
      { kind: "rect", lv: 4, x: 906, y: 140, w: 54, h: 185, f: 10 }
    ]
  },
  {
    id: "hang_herb_bundles", name: "Hang Dried Hops & Herb Bundles", cat: "Atmosphere", icon: "🌿",
    cost: 110, tipPct: 0.02, reqPieces: 0, srcLv: 4,
    desc: "Aromatic rafters & bar herb racks (+1 Free Hops every Sunday morning!).",
    thumb: { lv: 4, x: 0.64, y: 0.06, w: 0.14, h: 0.22 },
    regions: [
      { kind: "rect", lv: 4, x: 618, y: 24, w: 124, h: 72, f: 10 },
      { kind: "rect", lv: 4, x: 678, y: 152, w: 68, h: 66, f: 10 }
    ]
  },
  {
    id: "iron_lanterns", name: "Hang Glowing Iron Lanterns", cat: "Lighting", icon: "🏮",
    cost: 150, tipPct: 0.01, reqPieces: 2, srcLv: 3,
    desc: "Replaces dim wall candles with bright iron sconces (-8% patron patience drain!).",
    thumb: { lv: 3, x: 0.37, y: 0.05, w: 0.12, h: 0.20 },
    regions: [
      { kind: "rect", lv: 3, x: 6, y: 172, w: 46, h: 62, f: 10 },
      { kind: "rect", lv: 3, x: 166, y: 148, w: 44, h: 58, f: 10 },
      { kind: "rect", lv: 3, x: 378, y: 24, w: 48, h: 56, f: 10 },
      { kind: "rect", lv: 3, x: 508, y: 24, w: 48, h: 56, f: 10 },
      { kind: "rect", lv: 3, x: 876, y: 160, w: 44, h: 60, f: 10 }
    ]
  },
  {
    id: "booth_lantern", name: "Install Guild Booth Pendant", cat: "Lighting", icon: "💡",
    cost: 175, tipPct: 0.01, reqPieces: 2, srcLv: 3,
    desc: "Suspends a warm brass lantern above Vespera's back-right Guild booth.",
    thumb: { lv: 3, x: 0.79, y: 0.24, w: 0.14, h: 0.24 },
    regions: [
      { kind: "rect", lv: 3, x: 758, y: 114, w: 120, h: 82, f: 12 }
    ]
  },
  {
    id: "sweep_cobwebs", name: "Sweep Rafters & Refinish Beams", cat: "Repairs", icon: "🧹",
    cost: 200, tipPct: 0.01, reqPieces: 3, srcLv: 4,
    desc: "Clears cobwebs from the high rafters and oils every overhead timber beam.",
    thumb: { lv: 4, x: 0.16, y: 0.00, w: 0.26, h: 0.18 },
    regions: [
      { kind: "rect", lv: 4, x: 145, y: 0, w: 260, h: 56, f: 14 },
      { kind: "rect", lv: 4, x: 540, y: 0, w: 420, h: 44, f: 14 }
    ]
  },
  {
    id: "alcove_shelves", name: "Stock Upper Alcove Shelves", cat: "Decor", icon: "🏺",
    cost: 240, tipPct: 0.02, reqPieces: 4, srcLv: 4,
    desc: "Fills the bare timber shelves above the Guild alcove with vintage bottles.",
    thumb: { lv: 4, x: 0.79, y: 0.08, w: 0.14, h: 0.18 },
    regions: [
      { kind: "rect", lv: 4, x: 768, y: 34, w: 102, h: 68, f: 10 }
    ]
  },
  {
    id: "backbar_bottles", name: "Stock Gleaming Back-Bar Shelves", cat: "Bar & Decor", icon: "🍾",
    cost: 285, tipPct: 0.02, reqPieces: 4, srcLv: 4,
    desc: "Stocks the bar shelves with rare tinted spirits, stemmed glassware & oak cask.",
    thumb: { lv: 4, x: 0.52, y: 0.30, w: 0.20, h: 0.24 },
    regions: [
      { kind: "rect", lv: 4, x: 502, y: 136, w: 178, h: 92, f: 8 }
    ]
  },
  {
    id: "heraldic_shields", name: "Mount Shields & Cobalt Banner", cat: "Decor", icon: "🛡️",
    cost: 400, tipPct: 0.02, reqPieces: 6, srcLv: 4,
    desc: "Mounts knightly iron shields, a hearth crest & the stitched Cobalt Chicken tapestry.",
    thumb: { lv: 4, x: 0.25, y: 0.08, w: 0.15, h: 0.28 },
    regions: [
      { kind: "rect", lv: 4, x: 218, y: 44, w: 150, h: 132, f: 10 },
      { kind: "rect", lv: 4, x: 558, y: 26, w: 62, h: 66, f: 10 },
      { kind: "rect", lv: 4, x: 102, y: 138, w: 42, h: 48, f: 8 }
    ]
  },
  {
    id: "timber_walls", name: "Warm Timber Paneling & Brick", cat: "Architecture", icon: "🏛️",
    cost: 480, tipPct: 0.02, reqPieces: 6, srcLv: 4,
    desc: "Upgrades rough plaster into rich brick hearth masonry and oiled oak wall paneling.",
    thumb: { lv: 4, x: 0.02, y: 0.12, w: 0.22, h: 0.34 },
    regions: [
      { kind: "rect", lv: 4, x: 0, y: 28, w: 375, h: 295, f: 14 },
      { kind: "rect", lv: 4, x: 375, y: 18, w: 380, h: 95, f: 14 },
      { kind: "rect", lv: 4, x: 745, y: 25, w: 215, h: 310, f: 14 }
    ]
  },
  {
    id: "secret_panel", name: "Unbolt Secret Upstairs Panel", cat: "Architecture", icon: "🌹",
    cost: 560, tipPct: 0.02, reqPieces: 7, srcLv: 5,
    desc: "Unbolts the hidden landing war-room — opens Upstairs Sanctum early at 8 pieces (or +2 Intel if open)!",
    thumb: { lv: 5, x: 0.43, y: 0.06, w: 0.12, h: 0.22 },
    regions: [
      { kind: "rect", lv: 5, x: 426, y: 26, w: 86, h: 78, f: 10 }
    ]
  },
  {
    id: "refinish_floor", name: "Refinish Polished Oak Floor", cat: "Architecture", icon: "✨",
    cost: 640, tipPct: 0.02, reqPieces: 9, srcLv: 5,
    desc: "Sands and varnishes every floorboard to a warm candlelit amber glow.",
    thumb: { lv: 5, x: 0.56, y: 0.68, w: 0.24, h: 0.26 },
    regions: [
      { kind: "rect", lv: 5, x: 0, y: 295, w: 960, h: 155, f: 18 },
      { kind: "rect", lv: 5, x: 675, y: 215, w: 285, h: 120, f: 16 }
    ]
  },
  {
    id: "stair_carpet", name: "Lay Royal Cobalt Stair Runner", cat: "Luxury", icon: "🟦",
    cost: 780, tipPct: 0.02, reqPieces: 10, srcLv: 5,
    desc: "Rolls plush royal-cobalt carpet with brass stair rods down the grand staircase.",
    thumb: { lv: 5, x: 0.29, y: 0.34, w: 0.14, h: 0.28 },
    regions: [
      { kind: "poly", lv: 5, pts: [[282,190],[388,112],[418,118],[340,210],[394,256],[376,282],[282,216]], f: 6 }
    ]
  },
  {
    id: "velvet_booth", name: "Upholster Cobalt Velvet Booth", cat: "Luxury", icon: "🛋️",
    cost: 920, tipPct: 0.02, reqPieces: 11, srcLv: 5,
    desc: "Fits the Guild booth with plush tufted cobalt-blue velvet cushions & pillows.",
    thumb: { lv: 5, x: 0.78, y: 0.36, w: 0.14, h: 0.24 },
    regions: [
      { kind: "rect", lv: 5, x: 760, y: 168, w: 120, h: 96, f: 10 }
    ]
  },
  {
    id: "marble_bar", name: "Marble Bar Top & Cobalt Stools", cat: "Luxury", icon: "🍸",
    cost: 1100, tipPct: 0.02, reqPieces: 12, srcLv: 5,
    desc: "Crowns the bar with polished white marble and padded cobalt-velvet barstools.",
    thumb: { lv: 5, x: 0.45, y: 0.48, w: 0.24, h: 0.22 },
    regions: [
      { kind: "rect", lv: 5, x: 412, y: 214, w: 318, h: 96, f: 10 }
    ]
  },
  {
    id: "carved_tables", name: "Carved Chairs & Marble Tables", cat: "Luxury", icon: "🪑",
    cost: 1280, tipPct: 0.02, reqPieces: 13, srcLv: 5,
    desc: "Replaces rustic tables & chairs with carved oak high-backs and white marble tops.",
    thumb: { lv: 5, x: 0.16, y: 0.68, w: 0.22, h: 0.26 },
    regions: [
      { kind: "rect", lv: 5, x: 142, y: 265, w: 405, h: 148, f: 12 }
    ]
  },
  {
    id: "twin_chandeliers", name: "Twin Chandeliers, Banners & Gold Trim", cat: "Luxury", icon: "👑",
    cost: 1500, tipPct: 0.02, reqPieces: 14, srcLv: 5,
    desc: "Suspends twin iron chandeliers, triple Cobalt Chicken hearth banners & gold molding!",
    thumb: { lv: 5, x: 0.35, y: 0.00, w: 0.16, h: 0.24 },
    regions: [
      { kind: "rect", lv: 5, x: 336, y: 0, w: 116, h: 104, f: 12 },
      { kind: "rect", lv: 5, x: 616, y: 0, w: 130, h: 110, f: 12 },
      { kind: "rect", lv: 5, x: 4, y: 48, w: 200, h: 156, f: 12 },
      { kind: "rect", lv: 5, x: 0, y: 0, w: 960, h: 42, f: 10 }
    ]
  }
];

const TAPROOM_RENOVATION_DRAW_ORDER = [
  "refinish_floor", "timber_walls", "sweep_cobwebs",
  "patch_hearth_wall", "patch_stair_wall", "patch_back_walls",
  "marble_bar", "carved_tables", "stair_carpet",
  "hang_herb_bundles", "backbar_bottles", "alcove_shelves", "heraldic_shields", "secret_panel",
  "iron_lanterns", "booth_lantern", "velvet_booth", "twin_chandeliers"
];

/* ============================================================================
   8 PIECE-BY-PIECE MODULAR UPSTAIRS SANCTUM RENOVATIONS
   Each piece visibly composites its pixel-aligned zone from Secret_Society_Room_Upgraded.jpg
   onto the crisp base Secret_Society_Room.png while granting late-game Coup, Intel & safety perks!
   ============================================================================ */
const SANCTUM_RENOVATIONS = [
  {
    id: "sanctum_hearth", name: "Smokeless Signal Hearth", cat: "Cover", icon: "🔥",
    cost: 180, reqPieces: 0, coupBonus: 0,
    perkTag: "-1 Suspicion Every Sunday",
    desc: "Fits the attic woodstove with a smokeless copper flue & brass fittings — cools -1 Suspicion every Sunday morning.",
    thumb: { x: 0.00, y: 0.42, w: 0.14, h: 0.36 },
    regions: [
      { kind: "rect", x: 0, y: 92, w: 94, h: 266, f: 10 }
    ]
  },
  {
    id: "sanctum_cipher_press", name: "Forged Cipher & Passport Press", cat: "Intelligence", icon: "🖨️",
    cost: 240, reqPieces: 0, coupBonus: 0,
    perkTag: "+1 Intel Sun & Thu · Free Maps",
    desc: "Installs a green banker's lamp, forged-seal press & pinned map — yields +1 free Intel every Sunday & Thursday and makes Scout Maps FREE!",
    thumb: { x: 0.07, y: 0.40, w: 0.16, h: 0.32 },
    regions: [
      { kind: "rect", x: 84, y: 186, w: 122, h: 142, f: 10 }
    ]
  },
  {
    id: "sanctum_drapes_chandelier", name: "Cobalt Blackout Drapes & Chandelier", cat: "Secrecy", icon: "🕯️",
    cost: 280, reqPieces: 1, coupBonus: 4,
    perkTag: "+4% Starting Coup · Shielded Windows",
    desc: "Hangs heavy royal-cobalt blackout curtains & a glowing wrought-iron chandelier to hide late-night war councils.",
    thumb: { x: 0.42, y: 0.10, w: 0.18, h: 0.28 },
    regions: [
      { kind: "rect", x: 84, y: 86, w: 108, h: 106, f: 10 },
      { kind: "rect", x: 244, y: 86, w: 138, h: 170, f: 10 },
      { kind: "rect", x: 422, y: 58, w: 124, h: 156, f: 12 }
    ]
  },
  {
    id: "sanctum_armory", name: "Thornbound Armory & Archive", cat: "Tactical", icon: "⚔️",
    cost: 340, reqPieces: 2, coupBonus: 0,
    perkTag: "+5% Thornbound Mission & Coup Odds",
    desc: "Stocks the back alcove with steel blades, crossbows, cobalt shields & indexed garrison dossiers (+5% odds for all Thornbound).",
    thumb: { x: 0.54, y: 0.25, w: 0.16, h: 0.32 },
    regions: [
      { kind: "rect", x: 446, y: 158, w: 106, h: 92, f: 8 },
      { kind: "rect", x: 540, y: 118, w: 118, h: 146, f: 10 }
    ]
  },
  {
    id: "sanctum_banner_altar", name: "Gilded Petal & Thorn Banner & Altar", cat: "Morale", icon: "🌹",
    cost: 360, reqPieces: 2, coupBonus: 5,
    perkTag: "+5% Starting Coup · +15% Thornbound XP",
    desc: "Replaces the tattered banner with a royal-cobalt & gold tapestry and lines the memorial bench in velvet (+15% XP for Thornbound).",
    thumb: { x: 0.70, y: 0.12, w: 0.18, h: 0.36 },
    regions: [
      { kind: "rect", x: 676, y: 58, w: 188, h: 148, f: 10 },
      { kind: "rect", x: 650, y: 196, w: 184, h: 118, f: 10 }
    ]
  },
  {
    id: "sanctum_apothecary", name: "Master Apothecary Cabinet", cat: "Survival", icon: "⚗️",
    cost: 380, reqPieces: 3, coupBonus: 0,
    perkTag: "-25% Thornbound & Weekly Casualty Risk",
    desc: "Packs the east cabinet with glowing antidotes, cobalt tonics & brass scales — slashes casualty risk by 25% on high-stakes ops.",
    thumb: { x: 0.86, y: 0.32, w: 0.14, h: 0.36 },
    regions: [
      { kind: "rect", x: 858, y: 156, w: 102, h: 186, f: 10 }
    ]
  },
  {
    id: "sanctum_escape_rug", name: "Royal Council Rug & Escape Trapdoor", cat: "Extraction", icon: "🚪",
    cost: 420, reqPieces: 4, coupBonus: 3,
    perkTag: "+3% Coup · Escape Hatch Saves 1st Fallen!",
    desc: "Lays a royal-cobalt council carpet and cuts a flush iron-hinged escape hatch — rescues your FIRST Thornbound who would fall in action!",
    thumb: { x: 0.08, y: 0.74, w: 0.22, h: 0.24 },
    regions: [
      { kind: "rect", x: 86, y: 344, w: 180, h: 86, f: 10 },
      { kind: "poly", pts: [[248,354],[335,326],[628,326],[718,364],[480,446]], f: 12 }
    ]
  },
  {
    id: "sanctum_war_table", name: "Encrypted Tactical War Table", cat: "Command", icon: "🗺️",
    cost: 520, reqPieces: 5, coupBonus: 8,
    perkTag: "+8% Starting Coup · +6% Finale Op Odds",
    desc: "Unrolls Ironspire battle charts, brass dividers & tactical pins around the Cobalt Rose — massive endgame Coup command boost!",
    thumb: { x: 0.36, y: 0.56, w: 0.28, h: 0.26 },
    regions: [
      { kind: "poly", x: 0, y: 0, pts: [[342,276],[410,256],[550,256],[618,276],[618,326],[550,350],[410,350],[342,326]], f: 8 }
    ]
  }
];

/* ============================================================================
   8 PIECE-BY-PIECE MODULAR EXTERIOR / COURTYARD RENOVATIONS
   Composites seamlessly over ANY Blacksmith (BS0..BS3) & Stables (S0/S1) shell
   using the pixel-locked -5 variants & Courtyard_Estate_Master.jpg!
   ============================================================================ */
const COURTYARD_RENOVATIONS = [
  {
    id: "ext_cobble_road", name: "Cobblestone Trade Road & Entry", cat: "Grounds", icon: "🪨",
    cost: 180, tipPct: 0.01, reqPieces: 0, src: "v5",
    perkTag: "+8% Guest Traffic · +1% Tips",
    desc: "Paves the muddy forest track & front walkway in dressed cobblestones (branches cleanly to Forge & Stables!).",
    thumb: { img: "Courtyard_BS0-S0-5.png", x: 0.16, y: 0.72, w: 0.36, h: 0.26 },
    regions: [
      { kind: "poly", pts: [[0,308],[242,328],[334,334],[364,308],[444,308],[436,338],[680,352],[780,360],[960,378],[960,450],[0,450]], f: 10 },
      { kind: "poly", reqForge: true,   pts: [[84,274],[248,290],[210,338],[48,322]], f: 8 },
      { kind: "poly", reqStables: true, pts: [[660,300],[766,304],[820,372],[690,370]], f: 8 }
    ]
  },
  {
    id: "ext_street_lamps", name: "Wrought-Iron Street Lamps", cat: "Lighting", icon: "🏮",
    cost: 210, tipPct: 0.01, reqPieces: 0, src: "v5",
    perkTag: "+15% Guest Patience · +1% Tips",
    desc: "Installs twin glowing iron street lamps flanking the trade road — welcomes evening travelers & calms patience!",
    thumb: { img: "Courtyard_BS0-S0-5.png", x: 0.78, y: 0.44, w: 0.16, h: 0.38 },
    regions: [
      { kind: "rect", x: 226, y: 186, w: 62, h: 152, f: 7 },
      { kind: "rect", x: 786, y: 196, w: 72, h: 184, f: 7 }
    ]
  },
  {
    id: "ext_flower_planter", name: "Round Stone Flower Bed", cat: "Gardens", icon: "🌸",
    cost: 240, tipPct: 0.01, reqPieces: 1, src: "v5",
    perkTag: "+15% VIP Chance · +1% Tips",
    desc: "Builds a circular stone planter brimming with meadow blooms right beside the tavern entry.",
    thumb: { img: "Courtyard_BS0-S0-5.png", x: 0.53, y: 0.60, w: 0.18, h: 0.24 },
    regions: [
      { kind: "rect", x: 522, y: 274, w: 136, h: 80, f: 9 }
    ]
  },
  {
    id: "ext_manicured_lawn", name: "Manicured Lawn & Wall Flower Beds", cat: "Gardens", icon: "🌿",
    cost: 290, tipPct: 0.01, reqPieces: 1, src: "estate",
    perkTag: "+1 Free Herbs Every Wed · +1% Tips",
    desc: "Clears woodpile clutter for lush trimmed grass & vibrant lavender/marigold flower beds hugging the stone walls!",
    thumb: { img: "Courtyard_Estate_Master.jpg", x: 0.22, y: 0.58, w: 0.22, h: 0.22 },
    regions: [
      { kind: "poly", pts: [[212,262],[384,284],[376,320],[210,306]], f: 8 },
      { kind: "poly", pts: [[482,278],[554,262],[652,268],[652,302],[482,316]], f: 8 },
      { kind: "poly", noStables: true, pts: [[644,240],[744,248],[746,278],[644,306]], f: 8 }
    ]
  },
  {
    id: "ext_window_boxes", name: "Leaded Windows & Flower Boxes", cat: "Architecture", icon: "🪟",
    cost: 350, tipPct: 0.02, reqPieces: 2, src: "estate",
    perkTag: "-10% Patience Drain · +2% Tips",
    desc: "Upgrades rough shutters into warm glowing leaded glass casements crowned with overflowing ivy flower boxes!",
    thumb: { img: "Courtyard_Estate_Master.jpg", x: 0.56, y: 0.34, w: 0.18, h: 0.24 },
    regions: [
      { kind: "rect", x: 368, y: 144, w: 56, h: 52, f: 6 },
      { kind: "rect", x: 498, y: 140, w: 44, h: 58, f: 6 },
      { kind: "rect", x: 498, y: 222, w: 46, h: 62, f: 6 },
      { kind: "rect", x: 576, y: 154, w: 58, h: 58, f: 6 },
      { kind: "rect", x: 576, y: 224, w: 58, h: 54, f: 6 },
      { kind: "rect", noStables: true, x: 668, y: 148, w: 46, h: 126, f: 7 }
    ]
  },
  {
    id: "ext_grand_entry", name: "Carved Oak Portico & Gilded Sign", cat: "Architecture", icon: "🚪",
    cost: 440, tipPct: 0.02, reqPieces: 2, src: "estate",
    perkTag: "+15% VIP Gift Gold · +2% Tips",
    desc: "Frames the front tavern entrance with a dressed-stone timber portico, arched oak door, lantern & gilded crest!",
    thumb: { img: "Courtyard_Estate_Master.jpg", x: 0.36, y: 0.42, w: 0.16, h: 0.28 },
    regions: [
      { kind: "rect", x: 356, y: 188, w: 126, h: 122, f: 7 }
    ]
  },
  {
    id: "ext_copper_roof", name: "Slate Standing-Seam & Copper Roof", cat: "Architecture", icon: "🏠",
    cost: 510, tipPct: 0.02, reqPieces: 3, src: "estate",
    perkTag: "Stormproof (+10% Storm Tips) · +2% Tips",
    desc: "Replaces weathered wood shingles with a sleek dark slate standing-seam metal roof & hammered copper ridge caps!",
    thumb: { img: "Courtyard_Estate_Master.jpg", x: 0.36, y: 0.14, w: 0.36, h: 0.28 },
    regions: [
      { kind: "poly", pts: [[346,60],[504,80],[704,76],[726,144],[566,154],[566,216],[492,226],[354,78]], f: 7 },
      { kind: "poly", pts: [[222,208],[352,60],[366,74],[234,218]], f: 6 }
    ]
  },
  {
    id: "ext_cobalt_garden", name: "Royal Cobalt Rose Hedges & Planter", cat: "Estate", icon: "🌹",
    cost: 620, tipPct: 0.02, reqPieces: 4, src: "estate",
    perkTag: "+3% Starting Coup · +2% Tips",
    desc: "Plants lush cobalt-blue roses in the stone planter & trims emerald boxwood hedges along the front entry walk!",
    thumb: { img: "Courtyard_Estate_Master.jpg", x: 0.30, y: 0.62, w: 0.36, h: 0.22 },
    regions: [
      { kind: "poly", pts: [[282,306],[372,288],[482,296],[484,322],[392,348],[282,334]], f: 7 },
      { kind: "rect", x: 522, y: 274, w: 136, h: 80, f: 9 }
    ]
  }
];

// iconIdx matches exact 4x8 grid in Items_UI.png (row * 8 + col)
const INGREDIENTS = [
  { id: "hops",    name: "Hops",             reqTapLv: 1, iconIdx: 12, emoji: "🌿" },
  { id: "herbs",   name: "Forest Herbs",     reqTapLv: 2, iconIdx: 13, emoji: "🌱" },
  { id: "berries", name: "Wild Berries",     reqTapLv: 3, iconIdx: 14, emoji: "🫐" },
  { id: "spice",   name: "Rare Spice",       reqTapLv: 4, iconIdx: 15, emoji: "🌶️" },
  { id: "honey",   name: "Nightshade Honey", reqTapLv: 5, iconIdx: 16, emoji: "🍯" }
];

const MENU_ITEMS = [
  { id: "cobalt_ale",    name: "Cobalt Ale",           cat: "drink", reqTapLv: 1, sweet: 6,  ing: ["hops"],            iconIdx: 0,  emoji: "🍺" },
  { id: "flatbread",     name: "Herb Flatbread",       cat: "food",  reqTapLv: 2, sweet: 8,  ing: ["herbs"],           iconIdx: 8,  emoji: "🥖" },
  { id: "woods_ale",     name: "Whispering Woods Ale", cat: "drink", reqTapLv: 2, sweet: 10, ing: ["hops","herbs"],    iconIdx: 1,  emoji: "🍵" },
  { id: "berry_tart",    name: "Glazed Berry Tart",    cat: "food",  reqTapLv: 3, sweet: 12, ing: ["hops","berries"],  iconIdx: 9,  emoji: "🥧" },
  { id: "cider",         name: "Brambleberry Cider",   cat: "drink", reqTapLv: 3, sweet: 14, ing: ["herbs","berries"], iconIdx: 2,  emoji: "🍷" },
  { id: "spiced_pastry", name: "Spiced Pastry",        cat: "food",  reqTapLv: 4, sweet: 16, ing: ["herbs","spice"],   iconIdx: 10, emoji: "🥟" },
  { id: "amber_reserve", name: "Spiced Amber Reserve", cat: "drink", reqTapLv: 4, sweet: 18, ing: ["berries","spice"], iconIdx: 3,  emoji: "🥃" },
  { id: "berry_pie",          name: "Berry Pie",                cat: "food",  reqTapLv: 5, sweet: 20, ing: ["berries","honey"], iconIdx: 11, emoji: "🍰" },
  { id: "moonwine",           name: "Moonwine",                 cat: "drink", reqTapLv: 5, sweet: 24, ing: ["spice","honey"],   iconIdx: 4,  emoji: "🍾" },
  { id: "hearthfire_reserve", name: "Hearthfire Mulled Reserve",cat: "drink", reqTapLv: 3, sweet: 19, ing: ["herbs","berries"], iconIdx: 2,  relicIdx: 12, emoji: "🔥", secret: true, secretHint: "Serve 10 Perfect Brambleberry Ciders in Winter" },
  { id: "cobalt_nightcap",    name: "Cobalt Nightcap",          cat: "drink", reqTapLv: 3, sweet: 18, ing: ["herbs","berries"], iconIdx: 4,  relicIdx: 13, emoji: "💙", secret: true, secretHint: "Station a Lv.5+ Alchemist in the Herb Garden during Autumn" }
];

// Extra icon indices from Items_UI.png for HUD, traits, reactions & UI badges
const UI_ICON_IDX = {
  swill: 5, gold: 6, intel: 7,
  Stealth: 17, Strength: 18, Survival: 19, Charisma: 20, Education: 21,
  blacksmith: 22, star: 23,
  cheap: 24, fair: 25, pricey: 26, outrageous: 27,
  suspicion: 28, injured: 29, society: 30, briefing: 31
};

const PATRON_TIERS = [
  null,
  { tier: 1, name: "Woodsman",       reqLv: 1, patience: 24, speed: 1.00, tipBonus: 0.00, intelBonus: 0.00, minItemLv: 1, maxItemLv: 3 },
  { tier: 2, name: "Courier",        reqLv: 2, patience: 14, speed: 1.35, tipBonus: 0.04, intelBonus: 0.02, minItemLv: 1, maxItemLv: 4, foodBias: true },
  { tier: 3, name: "Free Artisan",   reqLv: 3, patience: 20, speed: 1.00, tipBonus: 0.08, intelBonus: 0.08, minItemLv: 1, maxItemLv: 5 },
  { tier: 4, name: "Guild Envoy",    reqLv: 4, patience: 18, speed: 1.00, tipBonus: 0.14, intelBonus: 0.12, minItemLv: 1, maxItemLv: 5, snobLv1: true },
  { tier: 5, name: "Capital Noble",  reqLv: 5, patience: 12, speed: 1.00, tipBonus: 0.24, intelBonus: 0.18, minItemLv: 3, maxItemLv: 5 }
];

const TRAITS = ["Stealth", "Strength", "Survival", "Charisma", "Education"];
const TRAIT_ICONS = { Stealth: "🗡️", Strength: "💪", Survival: "🌲", Charisma: "🎭", Education: "📚" };

const CLASSES = [
  { id: "Assassin",   name: "Assassin",   traits: ["Stealth", "Education"],  reqTapLv: 1, reqAddon: null,         stations: ["garden","stage","floor"] },
  { id: "Archer",     name: "Archer",     traits: ["Stealth", "Survival"],   reqTapLv: 1, reqAddon: null,         stations: ["garden","stables","floor"] },
  { id: "Fighter",    name: "Fighter",    traits: ["Strength", "Charisma"],  reqTapLv: 1, reqAddon: null,         stations: ["floor"] },
  { id: "Alchemist",  name: "Alchemist",  traits: ["Survival", "Education"], reqTapLv: 1, reqAddon: null,         stations: ["garden","floor"] },
  { id: "Bard",       name: "Bard",       traits: ["Stealth", "Charisma"],   reqTapLv: 1, reqAddon: "stage",      stations: ["stage","floor"] },
  { id: "Knight",     name: "Knight",     traits: ["Strength", "Survival"],  reqTapLv: 2, reqAddon: "stables",    stations: ["floor","stables"] },
  { id: "Cavalier",   name: "Cavalier",   traits: ["Survival", "Charisma"],  reqTapLv: 2, reqAddon: "stables",    stations: ["stables","floor"] },
  { id: "Nightwatch", name: "Nightwatch", traits: ["Stealth", "Strength"],   reqTapLv: 3, reqAddon: null,         stations: ["floor","stage"] },
  { id: "Smith",      name: "Smith",      traits: ["Strength", "Education"], reqTapLv: 3, reqAddon: "blacksmith", stations: ["forge","floor"] },
  { id: "Professor",  name: "Professor",  traits: ["Charisma", "Education"], reqTapLv: 3, reqAddon: "blacksmith", stations: ["forge","garden","floor"] }
];

const XP_THRESHOLDS = [0, 0, 40, 95, 175, 280, 410, 565, 745, 950, 1180];

const BANDS = [
  { id: "caitlin",    name: "Caitlin and the Loud Sounds", fee: 35, tag: "Crowd Favorites", desc: "Maximizes Tip Frequency across all satisfied patrons." },
  { id: "velvet",     name: "Velvet and the Nightshade",   fee: 40, tag: "Loose Lips",      desc: "+20% Whispered Intel drops, -2 effective Suspicion Thu–Sat, clears -1 Suspicion Sat night." },
  { id: "crows",      name: "The Midnight Crows",          fee: 45, tag: "Encore Synergy",  desc: "Doubles Stage Idle Station daily Gold & doubles Stage patience drain reduction." },
  { id: "lateshift",  name: "The Late Shift",              fee: 15, tag: "Slow Burn",       desc: "Slows patron patience drain at all seats by -30%." },
  { id: "lowtide",    name: "Low Tide",                    fee: 20, tag: "Easygoing Crowd", desc: "Forgiving price tolerance (+10%), -2 effective Suspicion Thu–Sat, clears -1 Suspicion Sat night." },
  { id: "heavyhearts",name: "The Heavy Hearts",            fee: 25, tag: "Comfort Drinks",  desc: "Boosts orders and +35% tip bonus on Cobalt Ale & Whispering Woods Ale." },
  { id: "coldfront",  name: "Cold Front",                  fee: 25, tag: "Big Appetites",   desc: "Boosts food orders and +35% tip bonus across all unlocked foods." },
  { id: "highwater",  name: "Highwater",                   fee: 30, tag: "Fast Turnover",   desc: "+40% patron walking speed for higher daily customer volume." },
  { id: "glassharbor",  name: "Glass Harbor",                fee: 35, tag: "Top Shelf",     desc: "+40% tip multiplier on Tier 4–5 items and draws wealthy Envoys/Nobles." },
  { id: "silverline",   name: "Silverline",                  fee: 40, tag: "High Rollers",  desc: "Maximizes Tip Size (+45% gold spike) and attracts upper-tier patrons." },
  { id: "cobalt_choir", name: "The Cobalt Choir",            fee: 50, tag: "Secret Anthem", secret: true, desc: "SECRET ENCORE: +25% Guild XP daily Thu–Sat, +15% Intel drops & clears -1 Suspicion Saturday night!" }
];

const HORSE_TIERS = [
  { stars: 0.0, title: "Swaybacked Nag",          buy: 25,   sell: 20 },
  { stars: 0.5, title: "Scrawny Packhorse",       buy: 40,   sell: 32 },
  { stars: 1.0, title: "Common Draft Horse",      buy: 60,   sell: 48 },
  { stars: 1.5, title: "Hardy Road Palfrey",      buy: 90,   sell: 72 },
  { stars: 2.0, title: "Swift Courier Steed",     buy: 125,  sell: 100 },
  { stars: 2.5, title: "Trained Outrider Mount",  buy: 175,  sell: 140 },
  { stars: 3.0, title: "Purebred Courser",        buy: 250,  sell: 200 },
  { stars: 3.5, title: "Noble Destrier",          buy: 350,  sell: 280 },
  { stars: 4.0, title: "Armored Warhorse",        buy: 500,  sell: 400 },
  { stars: 4.5, title: "Royal Charger",           buy: 700,  sell: 560 },
  { stars: 5.0, title: "Grand Champion Warhorse", buy: 1000, sell: 800 }
];

const HERO_NAMES_M = [
  "Garrick","Thorne","Kaelen","Bram","Corvus","Alden","Vane","Dorian","Malrik","Soren","Lucian","Baird","Caspian","Oswin","Roderick","Alaric",
  "Bastian","Cedric","Declan","Eamon","Fletcher","Gideon","Hadrian","Ivor","Jasper","Kendrick","Leander","Magnus","Nolan","Orin","Percival","Quentin",
  "Ronan","Stellan","Toby","Ulric","Victor","Willem","Xander","Yorick","Zane","Ansel","Bertram","Callum","Darius","Edric","Fenris","Gavin",
  "Harlan","Ignatius","Julian","Kieran","Lachlan","Maddox","Niall","Osric","Perrin","Quinlan","Rafferty","Silas","Tristan","Uther","Vance","Warren",
  "Balthazar","Caleb","Damian","Elias","Finnian","Godric","Hector","Isaac","Jonah","Kellan","Landon","Marcus","Nathaniel","Owen","Patrick","Randall",
  "Sebastian","Thaddeus","Uriah","Vincent","Walter","Wyatt","Arthur","Benedict","Conrad","Desmond","Edmund","Frederick","Geoffrey","Henry","Ivo","Jareth",
  "Kenelm","Leofric","Martin","Nicholas","Oliver","Philip","Raymond","Simon","Thomas","Ulf","Valerian","Wilfred","Aldous","Barnaby","Cuthbert","Dunstan",
  "Egbert","Fulke","Gilbert","Hugh","Ingram","Jocelyn","Lambert","Milo","Nigel","Odo","Peter","Ralph","Stephen","Theobald","Upton","Vernon",
  "Walden","Wymond","Aethel","Beorn","Cerdic","Drystan","Eadric","Farley","Gareth","Hal","Idris","Jory","Kester","Llewellyn","Merek","Neville",
  "Oren","Piers","Ranulf","Samson","Tarrant","Urvil","Viggo","Warrick","Alton","Bramwell","Collin","Derrick","Emrys","Fulk","Gerard","Humphrey",
  "Ianto","Jude","Kevan","Lorin","Merton","Norbert","Orson","Pascual","Reginald","Sayer","Tudor","Usher","Vaughn","Weston","Arden","Beren",
  "Cassian","Daveth","Evander","Fintan","Gawain","Halvor","Ilian","Jorik","Kael","Lorcan","Malachy","Nereus","Othmar","Phelan","Rainer","Severin",
  "Tavish","Ulrik","Weylin","Aidan","Bran","Cormac","Diarmuid","Ewan","Fergus","Gael","Hamish","Iain","Kenneth","Liam","Malcolm","Neil",
  "Oscar","Padraig","Rory","Seamus","Tadhg","Wallace","Alasdair","Brody","Calder","Douglas","Fraser","Gordon","Innes","Keith","Lennox","Munro",
  "Ramsay","Sinclair","Taggart","Ambrose","Blaise","Crispin","Dante","Enzo","Fabian","Giles","Horatio","Isidore","Lazarus","Matteo","Octavian","Corbin"
];
const HERO_NAMES_F = [
  "Lyra","Sera","Mireille","Astrid","Freya","Isolde","Talia","Sylvi","Nadia","Brienne","Evelyn","Clara","Maeve","Verona","Linnea","Sabine",
  "Adeline","Beatrice","Camille","Delilah","Eleanor","Fiona","Gwendolyn","Helena","Imogen","Juliet","Katrina","Lydia","Margot","Naomi","Ophelia","Penelope",
  "Quinn","Rosalind","Seraphina","Tabitha","Ursula","Valerie","Winifred","Yvette","Zara","Aurelia","Bridget","Cecilia","Daphne","Elise","Flora","Genevieve",
  "Hannah","Ingrid","Josephine","Kirsten","Laurel","Matilda","Nora","Odette","Phoebe","Rhiannon","Simone","Tessa","Una","Vivienne","Willa","Ysolde",
  "Zelda","Agnes","Blanche","Colette","Dorothea","Edith","Felicity","Greta","Harriet","Iris","Joan","Kendra","Lillian","Mabel","Nell","Olive",
  "Prudence","Rose","Sybil","Theodora","Ulla","Vera","Wren","Yvonne","Abigail","Berenice","Constance","Daria","Emmeline","Frances","Giselle","Hilda",
  "Irene","Joceline","Karina","Lenore","Millicent","Nadine","Orla","Pauline","Regina","Selene","Theresa","Undine","Viola","Wilhelmina","Alina","Brenna",
  "Cora","Deirdre","Elspeth","Faye","Gwen","Heidi","Ilona","Jillian","Keira","Lorna","Moira","Niamh","Oona","Phaedra","Roisin","Siobhan",
  "Tara","Ula","Veda","Wendy","Ailis","Bronwyn","Carys","Deryn","Eira","Ffion","Gwenllian","Heledd","Iona","Jana","Klara","Liese",
  "Maren","Nessa","Orlaith","Petra","Riona","Sadhbh","Tamsin","Valora","Wynne","Ariadne","Bianca","Chiara","Dalia","Elena","Fiora","Giulia",
  "Ilaria","Jolie","Lavinia","Lucia","Marcella","Noemi","Ornella","Pia","Raffaella","Sofia","Tullia","Valentina","Zita","Amara","Bryn","Calla",
  "Dahlia","Esme","Fern","Gemma","Hazel","Isla","Juno","Kestrel","Lark","Meadow","Neve","Opal","Poppy","Rue","Saffron","Thalia",
  "Verbena","Willow","Yarrow","Zinnia","Aeliana","Bellatrix","Calista","Drusilla","Elowen","Faelina","Galatea","Hespera","Ianthe","Kallisto","Leandra","Melisande",
  "Nerissa","Octavia","Portia","Quintina","Rowena","Sophronia","Titania","Valeria","Xanthe","Ygraine","Zephyra","Anneliese","Brigitta","Carina","Dagmar","Elfriede",
  "Frida","Gisela","Helga","Inge","Johanna","Katrin","Liesel","Marlene","Nanna","Oda","Paloma","Renate","Sigrid","Trude","Ulrike","Waverly"
];
const HORSE_NAMES = [
  "Cobalt Star","Bramble","Cinder","Nightwind","Ironhoof","Sunspire","Whisper","Oakheart","Silvermane","Stormcrest",
  "Thornfoot","Amberjack","Duskrunner","Valiant","Ashfall","Blackthorn","Breeze","Copperhead","Dawnbreaker","Ember",
  "Frostbite","Gale","Hawkeye","Ivory","Jetstream","Kestrel","Larkspur","Midnight","Northstar","Onyx",
  "Pebble","Quicksilver","Redwood","Moonshadow","Tempest","Umber","Valkyrie","Wildfire","Zephyr","Acorn",
  "Barley","Chestnut","Dapple","Ebony","Flint","Granite","Heather","Indigo","Juniper","Kodiak",
  "Lantern","Maple","Nutmeg","Oatmeal","Patchwork","Quartz","Russet","Sorrel","Thistle","Velvet",
  "Walnut","Yarrow","Arrow","Banner","Cavalier","Defender","Eclipse","Falcon","Gallant","Herald",
  "Javelin","Knightfall","Lancer","Monarch","Noble","Outrider","Paladin","Quest","Ranger","Sentinel",
  "Triumph","Vanguard","Warden","Brigand","Comet","Drifter","Fable","Gossamer","Harbor","Ironside",
  "Jubilee","Kingfisher","Lodestar","Marigold","Obsidian","Peregrine","Riptide","Sable","Timber","Windward"
];

// FTL-Style Weekly Random Tavern Events (12 Branching Narrative Encounters)
const TAVERN_EVENTS = [
  {
    id: "starving_courier",
    kicker: "WEEKLY ENCOUNTER · THE TRADE ROAD",
    title: "The Starving Capital Courier",
    body: "Before sunrise, a hollow-eyed courier stumbles onto your porch clutching a torn satchel. \"Varek's patrols confiscated my rations at the bridge,\" she whispers. \"Spare a hot meal and I'll tell you which garrison gates are undermanned.\"",
    choices: [
      {
        label: "Feed her a warm meal (-1 Hops or Herbs → +2 🕵️ Intel)",
        apply: (S) => {
          if ((S.pantry.herbs || 0) > 0) S.pantry.herbs--;
          else if ((S.pantry.hops || 0) > 0) S.pantry.hops--;
          S.intel += 2;
          return "She devours the meal and sketches Varek's northern guard posts on a napkin. (+2 🕵️ Whispered Intel)";
        }
      },
      {
        label: "Slip her 15g for the road (-15g → +2 🕵️ Intel, +15 XP to Guild)",
        can: (S) => S.gold >= 15,
        apply: (S) => {
          S.gold -= 15; S.intel += 2;
          (S.guild || []).forEach(h => grantHeroXP(h, 15));
          return "Moved by your kindness, your operatives redouble their vigilance—and the courier leaves vital dispatches. (+2 🕵️ Intel, +15 XP to Guild)";
        }
      },
      {
        label: "Turn her away—too risky with patrols nearby (Safe)",
        apply: () => "She slips back into the mist before any scouts pass the clearing. Nothing gained, nothing risked."
      }
    ]
  },
  {
    id: "tax_inspector",
    kicker: "WEEKLY ENCOUNTER · RED BANNER",
    title: "High Marshal Varek's Tax Inspector",
    body: "A red-cloaked clerk taps the ledger on your bar counter with a gloved knuckle. \"Outskirts taverns owe an 'Emergency Garrison Assessment.' Pay promptly, or I'll note your establishment for an audit.\"",
    choices: [
      {
        label: "Pay the loyalty assessment (-35g → -1 Suspicion)",
        can: (S) => S.gold >= 35,
        apply: (S) => {
          S.gold -= 35;
          if (S.suspicion > 0) adjustSuspicion(-1, "Paid Tax Inspector assessment");
          return "He pockets the coin and stamps your charter CLEAN. (-35g, -1 Suspicion)";
        }
      },
      {
        label: "Pour him your finest house mug & charm him (65% → +2 🕵️ Intel & -1 Susp)",
        apply: (S) => {
          if (Math.random() < 0.65) {
            S.intel += 2;
            if (S.suspicion > 0) adjustSuspicion(-1, "Charmed Tax Inspector");
            return "Two mugs in, he loosens his collar and boasts about supply convoys before waving off the fee! (+2 🕵️ Intel, -1 Suspicion)";
          }
          adjustSuspicion(1, "Tax Inspector left suspicious");
          return "He narrows his eyes at the unmarked kegs and scribbles a sharp note in his ledger. (+1 Suspicion)";
        }
      },
      {
        label: "Refuse the shakedown (+1 Suspicion, keep your gold)",
        apply: () => {
          adjustSuspicion(1, "Refused Varek's tax inspector");
          return "He snaps his ledger shut and marches out into the courtyard. (+1 Suspicion)";
        }
      }
    ]
  },
  {
    id: "midnight_storm",
    kicker: "WEEKLY ENCOUNTER · WEATHER FRONT",
    title: "Tempest Over the Forest Road",
    body: "Thunder rolls across the pines as heavy rain batters the shutters. Dozens of drenched merchants and travelers are looking for a dry roof and a hot hearth tonight.",
    choices: [
      {
        label: "Light extra lanterns & throw the doors wide (+35% walk-ins today!)",
        apply: (S) => {
          S.eventRushMult = 0.72;
          return "Warm light spills across the muddy road—expect a packed house all shift long! (+35% customer traffic today)";
        }
      },
      {
        label: "Welcome stranded woodsmen for a modest cover (+25g flat)",
        apply: (S) => {
          S.gold += 25;
          return "Travelers gladly pay dry-hearth coin before settling by the fire. (+25g)";
        }
      }
    ]
  },
  {
    id: "spice_smuggler",
    kicker: "WEEKLY ENCOUNTER · BACK ALLEY",
    title: "The Lantern-Lit Smuggler's Cart",
    body: "A hooded teamster backs a mud-caked wagon beside your woodshed. \"Capital customs missed this crate. Take the whole lot off my hands cheap before dawn!\"",
    choices: [
      {
        label: "Buy the bulk crate (-25g → +3 unlocked ingredients)",
        can: (S) => S.gold >= 25,
        apply: (S) => {
          S.gold -= 25;
          const unlocked = INGREDIENTS.filter(g => g.reqTapLv <= S.taproomLv);
          const got = [];
          for (let i = 0; i < 3; i++) {
            const pick = unlocked[Math.floor(Math.random() * unlocked.length)] || INGREDIENTS[0];
            S.pantry[pick.id] = (S.pantry[pick.id] || 0) + 1;
            got.push(pick.name);
          }
          return `You stash the contraband before sunrise: gained ${got.join(", ")}! (-25g)`;
        }
      },
      {
        label: "Trade rumors instead of gold (+1 🕵️ Intel)",
        apply: (S) => {
          S.intel += 1;
          return "He tips his hat and shares the latest capital checkpoint passcodes before rolling away. (+1 🕵️ Intel)";
        }
      }
    ]
  },
  {
    id: "aged_cellar_cask",
    kicker: "WEEKLY ENCOUNTER · TAVERN CELLAR",
    title: "Forgotten Reserve Cask",
    body: "While shifting firewood behind the cellar stairs, you uncover an oak-sealed barrel from before Varek's coup—crystal clear, rich, and aged to perfection.",
    choices: [
      {
        label: "Tap it for tonight's crowd (+25% Tips all shift!)",
        apply: (S) => {
          S.eventTipBonus = 0.25;
          return "Word spreads down the bar fast—patrons will tip generously all shift! (+25% Tip Bonus today)";
        }
      },
      {
        label: "Sell the unopened cask to a passing vintner (+45g)",
        apply: (S) => {
          S.gold += 45;
          return "The vintner weeps at the bouquet and counts out heavy gold coins on the spot. (+45g)";
        }
      }
    ]
  },
  {
    id: "deserter_shelter",
    kicker: "WEEKLY ENCOUNTER · COVERT RESISTANCE",
    title: "A Red Banner Deserter",
    body: "A young infantryman in a mud-stained scarlet cloak knocks softly at the kitchen door. \"I won't burn another village for Varek,\" he trembles. \"Hide me until nightfall and I'll give you his patrol cipher.\"",
    choices: [
      {
        label: "Hide him in the cellar (+3 🕵️ Intel, +1 Suspicion)",
        apply: (S) => {
          S.intel += 3;
          adjustSuspicion(1, "Sheltered Red Banner deserter");
          return "He spends the day sketching troop rotations before slipping north at dusk. (+3 🕵️ Intel, +1 Suspicion)";
        }
      },
      {
        label: "Give him plain clothes & 20g to flee cleanly (-20g → +2 🕵️ Intel)",
        can: (S) => S.gold >= 20,
        apply: (S) => {
          S.gold -= 20; S.intel += 2;
          return "Disguised as a miller's hand, he vanishes without drawing a single patrol—and leaves his cipher book behind. (-20g, +2 🕵️ Intel)";
        }
      },
      {
        label: "Point him toward the forest trail (Safe, no change)",
        apply: () => "He nods grimly and disappears into the pines before sunrise."
      }
    ]
  },
  {
    id: "village_baker",
    kicker: "WEEKLY ENCOUNTER · NEIGHBORHOOD",
    title: "Surplus Harvest from Millbrook",
    body: "Old Miller Rowan arrives with a handcart overflowing with fresh hops and wild mountain herbs. \"Rather see the Cobalt Chicken pour it than watch Varek's soldiers seize it.\"",
    choices: [
      {
        label: "Buy his full handcart at cost (-12g → +2 Hops, +1 Herbs)",
        can: (S) => S.gold >= 12,
        apply: (S) => {
          S.gold -= 12;
          S.pantry.hops = (S.pantry.hops || 0) + 2;
          S.pantry.herbs = (S.pantry.herbs || 0) + 1;
          return "Your pantry smells like fresh grain and sage! (-12g, +2 Hops, +1 Herbs)";
        }
      },
      {
        label: "Pour him a free ale & share news (+1 Hops, -1 Suspicion)",
        apply: (S) => {
          S.pantry.hops = (S.pantry.hops || 0) + 1;
          if (S.suspicion > 0) adjustSuspicion(-1, "Local goodwill cooled rumors");
          return "Rowan leaves a sack of hops by the door and tells half the valley you're just an honest country inn. (+1 Hops, -1 Suspicion)";
        }
      }
    ]
  },
  {
    id: "corner_informant",
    kicker: "WEEKLY ENCOUNTER · COUNTER-ESPIONAGE",
    title: "Loose-Tongued Garrison Informant",
    body: "Vespera flags a shifty traveler lingering near your notice board, copying down the names of your regular patrons.",
    deadVesperaBody: "One of your Guild scouts—keeping watch the way Vespera trained them—flags a shifty traveler lingering near your notice board, copying down the names of your regular patrons.",
    choices: [
      {
        label: "Buy him rounds until he forgets his notes (-18g → -2 Suspicion)",
        can: (S) => S.gold >= 18,
        apply: (S) => {
          S.gold -= 18;
          if (S.suspicion > 0) adjustSuspicion(-2, "Distracted garrison informant");
          return "By noon he's snoring peacefully over a clean slate—and leaves your tavern off the watch list. (-18g, -2 Suspicion)";
        }
      },
      {
        label: "Have your Guild pickpocket his ledger (+2 🕵️ Intel)",
        can: (S) => (S.guild || []).length > 0,
        apply: (S) => {
          S.intel += 2;
          return "A subtle brush past his chair lifts his entire informant notebook without a sound! (+2 🕵️ Intel)";
        }
      },
      {
        label: "Keep quiet and act like an ordinary inn (-1 Suspicion)",
        apply: (S) => {
          if (S.suspicion > 0) adjustSuspicion(-1, "Maintained spotless tavern cover");
          return "Seeing nothing but honest ale and sawdust, he pockets his quill and moves on. (-1 Suspicion)";
        }
      }
    ]
  },
  {
    id: "wandering_minstrel",
    kicker: "WEEKLY ENCOUNTER · ACOUSTIC NIGHT",
    title: "The Wayfarer's Broken Lute",
    body: "A silver-haired bard sits on your porch trying to knot a snapped lute string. \"Loan me a spool of brass wire and I'll play the common room for free all afternoon!\"",
    choices: [
      {
        label: "Mend his lute (-10g → +20% Tips & +25% Crowd today)",
        can: (S) => S.gold >= 10,
        apply: (S) => {
          S.gold -= 10; S.eventTipBonus = 0.20; S.eventRushMult = 0.80;
          return "His melodies drift out onto the trade road—expect lively tables and heavy tip jars today! (-10g, +20% Tips, +25% traffic)";
        }
      },
      {
        label: "Swap tavern ballads for capital gossip (+1 🕵️ Intel)",
        apply: (S) => {
          S.intel += 1;
          return "Minstrels hear everything in the capital squares—he leaves you a coded verse on garrison morale. (+1 🕵️ Intel)";
        }
      }
    ]
  },
  {
    id: "outlawed_guild_cache",
    kicker: "WEEKLY ENCOUNTER · OLD CHARTER",
    title: "Cache of an Outlawed Guild",
    body: "A scarred veteran recognizes the cobalt banner above your door and hands over a rusted key. \"Our old guildhall was burned last winter. What's left in the strongbox belongs to whoever keeps the flame alive.\"",
    choices: [
      {
        label: "Claim the veteran's reserve (+40g)",
        apply: (S) => {
          S.gold += 40;
          return "You recover a neat stack of pre-coup silver and gold coins. (+40g)";
        }
      },
      {
        label: "Distribute the manuals to train your Guild (+35 XP to all Guild heroes)",
        can: (S) => (S.guild || []).length > 0,
        apply: (S) => {
          (S.guild || []).forEach(h => grantHeroXP(h, 35));
          return "Your operatives study the old tactical manuals late into the morning! (+35 XP to every Guild hero)";
        }
      }
    ]
  },
  {
    id: "stray_charger",
    kicker: "WEEKLY ENCOUNTER · COURTYARD GATE",
    title: "Wandering Cavalry Mount",
    body: "A lathered riding horse with broken saddle leather trots into your courtyard clearing, spooked from a skirmish down the road.",
    choices: [
      {
        label: "Soothe it & return to a grateful merchant (+35g, -1 Suspicion)",
        apply: (S) => {
          S.gold += 35;
          if (S.suspicion > 0) adjustSuspicion(-1, "Returned lost merchant horse");
          return "The merchant rewards your honesty handsomely and praises the tavern at the roadhouse. (+35g, -1 Suspicion)";
        }
      },
      {
        label: "Search the saddlebags for dispatches (+2 🕵️ Intel)",
        apply: (S) => {
          S.intel += 2;
          return "Beneath the saddle blanket you discover sealed officer orders from the eastern garrison! (+2 🕵️ Intel)";
        }
      }
    ]
  },
  {
    id: "garrison_rumor",
    kicker: "WEEKLY ENCOUNTER · WHISPERS IN THE PINES",
    title: "Garrison Rotation at Dawn",
    body: "Smoke rises from the ridge camp—Varek's patrols are rotating companies along the highway. This is a rare window to act.",
    choices: [
      {
        label: "Lay low & scrub all traces (-2 Suspicion)",
        apply: (S) => {
          if (S.suspicion > 0) adjustSuspicion(-2, "Scrubbed cover during garrison rotation");
          return "The fresh regiment marches past with zero notes on The Cobalt Chicken. (-2 Suspicion)";
        }
      },
      {
        label: "Shadow the departing baggage train (+2 🕵️ Intel, +20g)",
        apply: (S) => {
          S.intel += 2; S.gold += 20;
          return "Your scouts count every wagon and recover loose supply coin from the roadside! (+2 🕵️ Intel, +20g)";
        }
      }
    ]
  }
];

/* --- LIVING HERO PERSONALITY BIOS & CONTEXTUAL TAVERN QUIPS --- */
const HERO_BIOS = {
  Vespera: [
    "Keeper of the Lavender Cloak — archivist of forgotten royal ledgers and architect of Petal & Thorn."
  ],
  Fighter: [
    "Former quarry bouncer who left the capital after Varek's tax thugs burned their brother's cart.",
    "Carries a notched broadsword and swears the Cobalt Ale heals bruises faster than liniment.",
    "Won three village wrestling belts before joining the outskirts underground."
  ],
  Archer: [
    "Former royal forester who refused to hunt starving poachers in the King's Pines.",
    "Can split a copper coin at sixty paces — prefers quiet corners near the hearth.",
    "Tracks Red Banner supply wagons by the mud on their spokes."
  ],
  Alchemist: [
    "Exiled apothecary who brews soothing tonic by day and smokescreens by midnight.",
    "Always smells faintly of lavender, juniper, and singed eyebrows.",
    "Keeps twelve coded reagent jars tucked inside their traveling satchel."
  ],
  Nightwatch: [
    "Walked the lantern beat for ten winters until the watch was replaced by Varek's mercenaries.",
    "Knows every alley, cellar grate, and loose cobblestone between the bridge and the citadel.",
    "Sleeps with one eye open and a brass whistle on their collar."
  ],
  Bard: [
    "Collected banned ballads from seven provinces — hides coded ciphers inside tavern choruses.",
    "Never pays full price for strings and charms secrets out of tipsy captains effortlessly.",
    "Claims a good fiddle tune lowers suspicion faster than a bribe."
  ],
  Smith: [
    "Apprenticed at the Royal Foundry before Varek melted down plowshares for siege bolts.",
    "Tests every horseshoe by ear and drinks stout straight from the pitcher.",
    "Quiet, steady hands that can forge a blade or pick a padlock."
  ],
  Assassin: [
    "Vanished from the capital guild rolls three summers ago; leaves no bootprints on wet timber.",
    "Speaks softly, tips generously, and watches every doorway from the corner.",
    "Prefers a clean dispatch over a noisy brawl."
  ],
  Professor: [
    "Dismissed from the Grand Academy for publishing true grain-shortage tallies.",
    "Carries ink-stained cuffs and an encyclopedic memory of garrison patrol schedules.",
    "Insists rebellions are won with logistics, ciphers, and warm soup."
  ],
  Knight: [
    "Swore an oath to the realm, not to a usurper — hung up their royal tabard in disgust.",
    "Polishes their greaves beside the hearth and keeps watch over every apprentice.",
    "Still rides like thunder when the horn calls."
  ],
  Cavalier: [
    "Outrider from the eastern pastures who can outrun any Red Banner dragoon.",
    "Talks to the stable horses more often than to nobles — and gets better answers.",
    "Knows every hidden ford across the river."
  ]
};

const TAVERN_QUIPS = {
  vespera: [
    "Keep the ale flowing — the walls have ears tonight.",
    "Every fair mug buys us another week of cover.",
    "Watch the Red Banners closely, barkeep.",
    "Our network grows stronger with every shift."
  ],
  band: [
    "Now THIS band knows how to lift a roof!",
    "Encore! Pour another round for the stage!",
    "Best music within forty leagues of the capital!"
  ],
  regime: [
    "Careful... Red Banners at the bar.",
    "Smile and pour true — don't give 'em an excuse.",
    "Keep your voices low till the patrol leaves."
  ],
  streak: [
    "Look at that pour! Smooth as silk!",
    "Barkeep's on fire tonight!",
    "Not a single drop spilled — cheers!"
  ],
  late_game: [
    "Word in the valley says the usurper's grip is slipping...",
    "Soon the Cobalt Rose will bloom in the capital.",
    "Keep our blades sharp and our glasses full."
  ],
  general: {
    Fighter:    ["Pour it heavy, boss — long road back from the ridge.", "My sword arm's earned a tall mug today."],
    Archer:     ["Spotted two supply carts on the north trail at dawn.", "Best hearth fire in the whole province."],
    Alchemist:  ["Mmm, hints of mountain hops and juniper — superb!", "Need fresh herbs? Point me toward the woods."],
    Nightwatch: ["All quiet by the south gate... for now.", "Lanterns are lit and doors are solid."],
    Bard:       ["I've got a new verse about Varek — just whisper it!", "This room has splendid acoustics!"],
    Smith:      ["The forge is hot and the ale is cold. Perfection.", "Nothing beats honest oak and honest iron."],
    Assassin:   ["Saw three couriers pass the crossroads. Noted.", "Quiet corner, sharp ale — just how I like it."],
    Professor:  ["By my calculations, fair pricing maximizes tip velocity!", "Fascinating clientele tonight, barkeep."],
    Knight:     ["For the realm — and for the finest inn on the outskirts!", "The stables are ready whenever you give the word."],
    Cavalier:   ["Wind's shifting east — fine weather for riding.", "My mount's rested and eager for the next run."]
  }
};

/* --- 6 RECURRING VIP REGULARS (LOYALTY ARCS & GIFTS) --- */
const VIP_REGULARS = [
  {
    id: "vip_rowan", name: "Old Miller Rowan", title: "Millbrook Grain Miller",
    assetKey: "Patron_1_Male", tier: 1, reqTapLv: 1, favItem: "cobalt_ale",
    greet: "Evening, barkeep! Pour me my usual Cobalt Ale!",
    giftLv3: { kind: "pantry", ing: "hops", qty: 3, msg: "Rowan dropped off 3 free sacks of Millbrook Hops!" },
    giftLv5: { kind: "susp", amt: -2, msg: "Rowan rallied the millers — local rumors cooled (-2 Suspicion)!" }
  },
  {
    id: "vip_pip", name: "Dockhand Pip", title: "River Barge Runner",
    assetKey: "Patron_2_Male", tier: 2, reqTapLv: 1, favItem: "woods_ale",
    greet: "Fresh off the river barge — anything cold on tap?",
    giftLv3: { kind: "intel", amt: 2, msg: "Pip slipped you river-barge patrol schedules (+2 🕵️ Intel)!" },
    giftLv5: { kind: "gold", amt: 95, msg: "Pip tipped off his whole dock crew — a purse of +95g!" }
  },
  {
    id: "vip_mira", name: "Lady Mira", title: "Discreet Merchant Heiress",
    assetKey: "Patron_4_Female", tier: 4, reqTapLv: 2, favItem: "cider",
    greet: "Ah, my favorite sanctuary outside the walls...",
    giftLv3: { kind: "gold", amt: 80, msg: "Lady Mira left an anonymous patronage purse (+80g)!" },
    giftLv5: { kind: "intel", amt: 3, msg: "Lady Mira whispered Varek's court gossip (+3 🕵️ Intel)!" }
  },
  {
    id: "vip_torin", name: "Forgehand Torin", title: "Outskirts Farrier",
    assetKey: "Patron_3_Male", tier: 3, reqTapLv: 2, favItem: "flatbread",
    greet: "Nothing beats a hot bowl after ten hours at the bellows!",
    giftLv3: { kind: "pantry", ing: "herbs", qty: 3, msg: "Torin traded fresh highland Herbs for your hospitality (+3 Herbs)!" },
    giftLv5: { kind: "gold", amt: 120, msg: "Torin repaired your cellar barrels & left +120g!" }
  },
  {
    id: "vip_alistair", name: "Scribe Alistair", title: "Ex-Treasury Clerk",
    assetKey: "Patron_5_Male", tier: 5, reqTapLv: 3, favItem: "amber_reserve",
    greet: "Quiet table, warm mead — and no Red Banners, I trust?",
    giftLv3: { kind: "intel", amt: 3, msg: "Alistair decoded a Regime tax manifest (+3 🕵️ Intel)!" },
    giftLv5: { kind: "susp", amt: -2, msg: "Alistair quietly misplaced your tavern's audit file (-2 Suspicion)!" }
  },
  {
    id: "vip_hargrove", name: "Capt. Hargrove", title: "Retired Border Captain",
    assetKey: "Patron_5_Female", tier: 5, reqTapLv: 4, favItem: "berry_pie",
    greet: "Fine establishment! Keep your chin up, barkeep.",
    giftLv3: { kind: "intel", amt: 3, msg: "Hargrove sketched old citadel watch blind spots (+3 🕵️ Intel)!" },
    giftLv5: { kind: "gold", amt: 180, msg: "Hargrove funded your underground war chest (+180g)!" }
  }
];

/* --- INTERACTIVE KINGDOM INFLUENCE MAP DISTRICTS (FEAR VS. REVOLUTION) --- */
const KINGDOM_DISTRICTS = [
  {
    id: "outskirts", name: "The Cobalt Chicken (Outskirts)", x: 127, y: 235,
    desc: "The spark of the rebellion — a warm tavern front where travelers whisper freely and operatives rally.",
    statusFn: (s) => (s.phase === "victory" || s.endlessMode) ? "free" : "ready"
  },
  {
    id: "millbrook", name: "Millbrook Crossroads", x: 236, y: 190,
    desc: "Farming hamlets crushed by grain levies. Guild deeds & Tavern Renown II+ turn quiet fear into readiness to rise.",
    statusFn: (s) => (s.phase === "victory" || s.endlessMode) ? "free" : ((s.taproomLv >= 3 || s.week >= 4) ? "ready" : ((s.guildUnlocked || s.taproomLv >= 2) ? "stirring" : "fear"))
  },
  {
    id: "whisper_ridge", name: "Whisper Ridge Watch", x: 316, y: 122,
    desc: "Northern hill country held in fear by patrol towers. Week 7 Recon & Forge/Stables prep the hillfolk to rise up.",
    statusFn: (s) => (s.phase === "victory" || s.endlessMode) ? "free" : ((s.endgame && s.endgame.recon30Done) ? "ready" : ((s.week >= 5 || s.blacksmithLv >= 1 || s.stablesBuilt) ? "stirring" : "fear"))
  },
  {
    id: "harbor", name: "Harbor Customhouse", x: 397, y: 255,
    desc: "River piers stifled by Red Banner tolls. Thriving tavern fame, weekend bands & Tavern Renown IV+ rally the dockworkers.",
    statusFn: (s) => (s.phase === "victory" || s.endlessMode) ? "free" : ((s.taproomLv >= 5 || (s.endgame && s.endgame.recon40Done)) ? "ready" : ((s.stageBuilt || s.taproomLv >= 3) ? "stirring" : "fear"))
  },
  {
    id: "garrison", name: "Garrison Quarter", x: 456, y: 184,
    desc: "Barracks ringing the inner walls under Varek's iron grip. Week 9 Capitol Recon & an active Council sow silent mutiny.",
    statusFn: (s) => (s.phase === "victory" || s.endlessMode) ? "free" : ((s.endgame && s.endgame.recon40Done && s.society && s.society.active.length >= 4) ? "ready" : (((s.endgame && s.endgame.recon30Done) || s.week >= 8 || (s.society && s.society.active.length >= 3)) ? "stirring" : "fear"))
  },
  {
    id: "citadel", name: "Citadel of Varek", x: 536, y: 109,
    desc: "The usurper's seat of fear. Stays locked in iron control until your uprising momentum peaks in Week 12!",
    statusFn: (s) => {
      if (s.phase === "victory" || s.endlessMode) return "free";
      const prob = (s.endgame && typeof s.endgame.overthrowProb === "number") ? s.endgame.overthrowProb : 0;
      if (s.week >= 12 && prob >= 75) return "ready";
      if (s.week >= 12 || (s.endgame && s.endgame.recon30Done && s.endgame.recon40Done)) return "stirring";
      return "fear";
    }
  }
];

/* --- 14 PERMANENT TAVERN MEDALLION ACHIEVEMENTS (PERSIST IN META) --- */
const ACHIEVEMENTS = [
  { id: "first_shift",   ico: "🍺", name: "Open for Business",    desc: "Complete your very first 30-second service shift." },
  { id: "streak_5",      ico: "🔥", name: "Steady Hand",          desc: "Chain a 5× Good/Perfect pour streak in one shift." },
  { id: "streak_10",     ico: "⚡", name: "Not a Drop Spilled",   desc: "Chain a blazing 10× pour streak in a single shift." },
  { id: "gold_1000",     ico: "💰", name: "Prosperous Innkeep",   desc: "Earn 1,000 lifetime gold across a campaign." },
  { id: "vip_friend",    ico: "⭐", name: "Friend of the Valley", desc: "Reach Loyalty 3 with any named VIP Regular." },
  { id: "bouncer",       ico: "🥊", name: "Keep the Peace",       desc: "Stop a rowdy tavern brawl or pickpocket mid-shift." },
  { id: "last_call",     ico: "🔔", name: "Last Call Legend",     desc: "Serve 3+ guests during a Last Call bonus surge." },
  { id: "full_guild",    ico: "🛡️", name: "Founders of the Guild",desc: "Have 5 or more hired operatives on your Guild roster." },
  { id: "band_night",    ico: "🎸", name: "Raise the Roof",       desc: "Host a live Weekend Band on your taproom stage." },
  { id: "horse_gen2",    ico: "🐎", name: "Pedigree Breeder",     desc: "Breed a Generation 2 or higher warhorse at the Stables." },
  { id: "sanctum_open",  ico: "🌹", name: "Lavender Council",     desc: "Unbolt the upstairs Secret Society Sanctum (Tavern Renown III)." },
  { id: "royal_tavern",  ico: "👑", name: "Crown of the Outskirts",desc: "Reach Tavern Renown V (17+ Taproom Renovations)." },
  { id: "ghost_cover",   ico: "🕵️", name: "Ghost of the Outskirts",desc: "Reach Week 6 without ever exceeding 3 Suspicion." },
  { id: "liberator",     ico: "🏆", name: "Liberator of the Realm",desc: "Topple Varek and win the Week 12 Coup Finale!" }
];

/* --- PROCEDURAL MISSION BOARD GRAMMAR, HOT LEADS, CHAIN OPS & FIELD DEBRIEFS --- */
const MISSION_REGIONS = [
  { id: "outskirts",     name: "Outskirts Hollow",  landmark: "the mossy cedar ravine",    minLv: 1 },
  { id: "millbrook",     name: "Millbrook Crossing",landmark: "the stone toll bridge",     minLv: 1 },
  { id: "whisper_ridge", name: "Whisper Ridge",     landmark: "the fog-choked watchtrail", minLv: 2 },
  { id: "harbor",        name: "Harbor Quarter",    landmark: "the lantern-lit salt piers",minLv: 2 },
  { id: "garrison",      name: "Garrison Ward",     landmark: "the Red Banner barracks",   minLv: 3 },
  { id: "citadel",       name: "Ironspire Approaches", landmark: "the outer citadel arches", minLv: 4 }
];

const MISSION_CLIENTS = [
  "starving millers", "a deserting watchman", "river smugglers", "an underground printer",
  "a sympathetic apothecary", "dockside stevedores", "former palace cooks", "wandering tinkers",
  "a silenced tax clerk", "a defiant blacksmith's guild"
];

const MISSION_HOT_LEADS = [
  { id: "double_gold", badge: "🔥 HOT LEAD: +50% Gold",     desc: "Bonus bounty paid in unmarked silver.", goldMult: 1.5, zeroSusp: false, bonusIng: 0, xpMult: 1.0 },
  { id: "zero_susp",   badge: "🔥 HOT LEAD: 0 Launch Susp", desc: "Clean cover story — zero patrol heat on dispatch!", goldMult: 1.0, zeroSusp: true, bonusIng: 0, xpMult: 1.0 },
  { id: "rare_cache",  badge: "🔥 HOT LEAD: +2 Pantry",     desc: "Includes a stashed contraband ingredient crate.", goldMult: 1.0, zeroSusp: false, bonusIng: 2, xpMult: 1.0 },
  { id: "xp_surge",    badge: "🔥 HOT LEAD: 2× Hero XP",    desc: "High-value field experience for rapid leveling.", goldMult: 1.0, zeroSusp: false, bonusIng: 0, xpMult: 2.0 }
];

const MISSION_TEMPLATES = {
  forage: [
    { verb: "Harvest Fresh {ING}", brief: "Track fresh {ING} growing near {LANDMARK} before Varek's requisition carts strip the {REGION} bare." },
    { verb: "Scout {ING} Cache", brief: "A tip from {CLIENT} points to untouched {ING} tucked along {LANDMARK} in {REGION}." },
    { verb: "Midnight {ING} Gather", brief: "Slip into {REGION} before dawn to cut prime {ING} near {LANDMARK} without tripping patrol bells." },
    { verb: "Barter {ING} Satchels", brief: "Meet {CLIENT} beside {LANDMARK} to trade tavern rumors for fresh {ING} crates." },
    { verb: "Salvage {ING} Wagon", brief: "An overturned supply cart near {LANDMARK} left crates of {ING} ripe for quiet recovery." }
  ],
  risky_daily: [
    { verb: "Intercept Tax Courier", brief: "A Red Banner rider carries coin and dispatches past {LANDMARK} in {REGION}. Relieve them swiftly." },
    { verb: "Lift Garrison Cipher", brief: "{CLIENT} spotted a loose courier satchel near {LANDMARK}. Snatch the codes and vanish." },
    { verb: "Smuggle Rebel Leaflets", brief: "Move a bundle of printed broadsheets for {CLIENT} through {REGION} checkpoints before dusk." },
    { verb: "Raid Toll-House Lockbox", brief: "Varek's collectors leave their midday take lightly guarded at {LANDMARK}." },
    { verb: "Tap the Dead Drop", brief: "Retrieve a wax-sealed pouch hidden under {LANDMARK} before enemy scouts sweep {REGION}." },
    { verb: "Shadow the Quartermaster", brief: "Tail an officer through {REGION} to skim silver and overhear tomorrow's patrol route." },
    { verb: "Free Impounded Cart", brief: "{CLIENT} begged us to slip a seized supply handcart out of {LANDMARK} under twilight cover." },
    { verb: "Hijack Ration Ledger", brief: "Copy Varek's forged granary tallies in {REGION} and pocket the bribe purse left on the desk." }
  ],
  daily_cover: [
    { verb: "Plant False Trail", brief: "Lay decoy bootprints and counterfeit pamphlets near {LANDMARK} to pull soldiers away from The Cobalt Chicken." },
    { verb: "Bribe Patrol Sergeant", brief: "Buy a quiet round and slip silver to an overworked sergeant in {REGION} so our tavern stays off the inspection list." },
    { verb: "Forge Clean Tax Seal", brief: "Work with {CLIENT} near {LANDMARK} to stamp impeccable tavern paperwork into the local registry." },
    { verb: "Spread Tavern Rumor", brief: "Redirect Red Banner investigators toward a rival warehouse in {REGION} with well-placed gossip." },
    { verb: "Swap Inspection Roster", brief: "Quietly move The Cobalt Chicken to the bottom of next week's patrol clipboard at {LANDMARK}." }
  ],
  std_weekly: [
    { verb: "Ambush Silver Convoy", brief: "Strike a week-long tax train winding past {LANDMARK} in {REGION} and divert Varek's coin to the rebellion.", chainTitle: "Chain Payoff: Cash the Captured Manifest", chainBrief: "The captured convoy ledger revealed a hidden royal drop-box in {REGION}. Hit it before the lock changes!" },
    { verb: "Empty Supply Barge", brief: "{CLIENT} unlocked the schedule for a heavy regime cargo run near {LANDMARK}. Strip the hold clean.", chainTitle: "Chain Payoff: Intercept the Relief Payroll", chainBrief: "Scrambling to replace the looted barge, Varek dispatched an emergency paymaster through {REGION}." },
    { verb: "Crack Customhouse Vault", brief: "Infiltrate the regime strongroom at {LANDMARK} across seven nights of careful lockwork and misdirection.", chainTitle: "Chain Payoff: Raid the Unmasked Safe-House", chainBrief: "Letters inside the vault named a secret informant's silver stash near {LANDMARK}." },
    { verb: "Liberate Grain Wagons", brief: "Hijack confiscated harvest carts rolling through {REGION}, returning food to {CLIENT} and keeping the regime's escort coin.", chainTitle: "Chain Payoff: Tax Collector's Back-Road Chest", chainBrief: "Grateful locals in {REGION} mapped the secret back road Varek's collectors use after dark." },
    { verb: "Rob Garrison Paychest", brief: "Slip past the shift change at {LANDMARK} while officers drink, emptying the weekly garrison payroll.", chainTitle: "Chain Payoff: Auction the Officer Signets", chainBrief: "Fence the stolen regime signets through {CLIENT} for a massive black-market windfall." },
    { verb: "Siphon Armory Munitions", brief: "Divert steel crates bound for Ironspire near {LANDMARK} and sell the surplus to friendly border towns.", chainTitle: "Chain Payoff: Bribe the Disgraced Captain", chainBrief: "The quartermaster who lost the crates is desperate to buy silence in {REGION} — collect." }
  ],
  counter_weekly: [
    { verb: "Purge Garrison Dossiers", brief: "Break into the record room near {LANDMARK} and burn every file mentioning The Cobalt Chicken." },
    { verb: "Turn the Informant Ring", brief: "Track down Varek's spies in {REGION} and feed them fabricated reports clearing our tavern." },
    { verb: "Scrub Watch-Captain's Ledger", brief: "Partner with {CLIENT} in {REGION} to erase weeks of suspicious patrol tallies from official ink." },
    { verb: "Stage Decoy Smuggler Bust", brief: "Hand patrols an empty decoy cellar near {LANDMARK} so they declare the Outskirts quiet and pull back." }
  ],
  society_weekly: [
    { verb: "Turn Ironspire Gate-Guard", brief: "Secretly recruit a disillusioned lieutenant stationed near {LANDMARK} to unbar the postern on Coup Night.", chainTitle: "Chain Payoff: Duplicate the Postern Key", chainBrief: "Your turned lieutenant in {REGION} can slip the master iron key to an operative for one midnight hour." },
    { verb: "Cache Signal Pitch", brief: "Hide lavender-marked oil barrels along {LANDMARK} so the Valley beacons ignite in unison when Week 12 strikes.", chainTitle: "Chain Payoff: Link the Ridge Runners", chainBrief: "With the beacons stocked, pay and coordinate fast couriers across {REGION} for extra rebel funding." },
    { verb: "Extract Captive Sympathizer", brief: "Spring an imprisoned council ally from a holding wagon moving through {REGION} without leaving a witness.", chainTitle: "Chain Payoff: Recover the Ally's War Chest", chainBrief: "The freed sympathizer revealed where they buried gold and ciphers near {LANDMARK}." },
    { verb: "Sabotage Varek's Armory Locks", brief: "Weaken the hinge pins and jam reserve weapon racks near {LANDMARK} ahead of the uprising.", chainTitle: "Chain Payoff: Skim the Officer Treasury", chainBrief: "Chaos from the sabotaged armory left the adjacent pay-office in {REGION} wide open." }
  ]
};

const TRAIT_ACTION_PHRASES = {
  Strength:  ["forced the barred oak door cleanly", "overpowered two startled guards without raising an alarm", "heaved the heavy iron strongbox onto their shoulders"],
  Stealth:   ["melted through the torch shadows unseen", "slipped past the double sentry line like smoke", "picked the latch in dead silence while patrols marched inches away"],
  Charisma:  ["talked the suspicious corporal into waving them right through", "charmed a loose-lipped clerk into handing over the route map", "bluffed past the checkpoint wearing a borrowed cloak and an easy grin"],
  Education: ["cracked the regime cipher ledger in minutes", "spotted the forged patrol schedule and timed the window to the second", "read the architectural blueprint to bypass every inner lock"],
  Survival:  ["navigated the fog-bound back trails by starlight", "read fresh hoofprints to dodge a roving cavalry sweep", "vanished into the treeline before the hounds ever caught a scent"]
};

const HAZARD_FAIL_PHRASES = {
  Strength:  "a brutal armored barricade blocked the escape route",
  Stealth:   "hidden tripwires and rooftop lookouts blew their cover",
  Charisma:  "a sharp-eyed inquisitor saw straight through their disguise",
  Education: "an unexpected cipher lock stalled them until reinforcements arrived",
  Survival:  "a sudden storm and mudslide forced an early retreat"
};

function pickProceduralRegion(tapLv) {
  const pool = MISSION_REGIONS.filter(r => r.minLv <= Math.max(1, tapLv || 1));
  return pool[Math.floor(Math.random() * pool.length)] || MISSION_REGIONS[0];
}

function buildProceduralMissionCopy(kind, tapLv, ingObj = null) {
  const reg = pickProceduralRegion(tapLv);
  const client = MISSION_CLIENTS[Math.floor(Math.random() * MISSION_CLIENTS.length)];
  const list = MISSION_TEMPLATES[kind] || MISSION_TEMPLATES.risky_daily;
  const tpl = list[Math.floor(Math.random() * list.length)];
  const rep = (str) => (str || "")
    .replace(/\{ING\}/g, ingObj ? ingObj.name : "Supplies")
    .replace(/\{REGION\}/g, reg.name)
    .replace(/\{LANDMARK\}/g, reg.landmark)
    .replace(/\{CLIENT\}/g, client);
  const rawBrief = rep(tpl.brief);
  return {
    title: rep(tpl.verb),
    brief: rawBrief ? (rawBrief.charAt(0).toUpperCase() + rawBrief.slice(1)) : "",
    region: reg.name,
    landmark: reg.landmark,
    client,
    chainTitle: tpl.chainTitle ? rep(tpl.chainTitle) : null,
    chainBrief: tpl.chainBrief ? rep(tpl.chainBrief) : null
  };
}

function buildMissionDebrief(hero, msn, outcome, odds, rewardTxt) {
  const hName = hero ? hero.name : "Your operative";
  const hCls = hero ? hero.clsId : "Operative";
  const loc = msn.region || "the Outskirts";
  const lm = msn.landmark || "the misty crossroads";
  const matched = (msn.reqTraits || []).filter(t => hero && hero.traits && hero.traits.includes(t));
  const leadTrait = matched.length ? matched[0] : ((hero && hero.traits && hero.traits[0]) || "Stealth");
  const maneuverList = TRAIT_ACTION_PHRASES[leadTrait] || TRAIT_ACTION_PHRASES.Stealth;
  const maneuver = maneuverList[Math.floor(Math.random() * maneuverList.length)];
  const gearNote = msn.prepMap
    ? " Your Scout Map pinpointed an unguarded back lane."
    : (msn.prepDraught ? " The Healing Draught kept them steady through a narrow scrape." : "");

  if (outcome === "win") {
    const cleanReward = (rewardTxt || "").trim() || "Objective secured";
    return `${hName} (${hCls}) slipped into ${loc} near ${lm}, ${maneuver}, and completed "${msn.title}" before the watch bells rang.${gearNote} Secured: ${cleanReward}.`;
  }
  const hazTxt = (msn.hazard && HAZARD_FAIL_PHRASES[msn.hazard]) || "an unexpected Red Banner patrol swept the perimeter";
  if (outcome === "injured") {
    return `In ${loc} near ${lm}, ${hazTxt}. ${hName} fought clear of "${msn.title}" with a nasty wound and limped back to the cellar for 3 days of recovery.${gearNote}`;
  }
  if (outcome === "fallen") {
    return `Tragedy in ${loc}: ${hazTxt} during "${msn.title}". ${hName} (Lv.${hero ? hero.lv : 1} ${hCls}) held the choke point so the cover of The Cobalt Chicken stayed unbroken, and never returned.`;
  }
  return `Near ${lm} in ${loc}, ${hazTxt}. ${hName} had to abort "${msn.title}" (${odds ? odds.chance : 50}% roll) and double back through the woods empty-handed.${gearNote}`;
}

/* ============================================================================
   SECRET 5-PART LEGENDARY CLASS QUESTS (10 CLASSES + HIDDEN 11TH VESPERA CHAIN)
   Unlocks Weeks 5–10 for veteran Lv.6+ clean-trait heroes (<=20% chance/run, max 1 per campaign)
   ============================================================================ */
const LEGENDARY_QUESTS = [
  {
    id: "leg_assassin", clsId: "Assassin",
    title: "The Shadow of the High Spire",
    artifactId: "umbral_signet", artifactName: "Umbral Signet", artifactIcon: "💍", relicIdx: 0, artifactColor: "#b48cf2",
    passiveTag: "+15% Stealth Ops · -50% Coup Casualty",
    passiveDesc: "+10% Starting Coup (+5% Real Life cap), +15% odds on Stealth Finale ops & halves Coup casualty risk.",
    traits: ["Stealth", "Education"], hazard: "Strength",
    campusReq: { kind: "taproom", min: 4, label: "Tavern Renown IV+ (Whisper Network)" },
    part4Cost: { intel: 3, gold: 120, label: "Forge Spire Pass (-3 Intel, -120g -> +15% Odds & Half Risk)" },
    stages: [
      { title: "I. The Cipher in the Chimney",    brief: "Decode an invisible-ink note tucked behind the Cobalt Chicken mantle pointing to an exiled spymaster.", days: 1, baseChance: 84, risk: "low" },
      { title: "II. Rooftops of Ironspire",       brief: "Trace the spymaster's chalk marks across the capital slate roofs before Varek's lantern watch sweeps the ward.", days: 1, baseChance: 76, risk: "medium" },
      { title: "III. The Crucible of Mirrors",    brief: "Outwit the counter-intelligence trap guarding the vault stairs using pure Stealth & Education — brute force triggers an ambush.", days: 2, baseChance: 68, risk: "high" },
      { title: "IV. Bribe the Bell-Keeper",       brief: "Silence the Spire watchtower bell before midnight so your operative can cross the inner bridge unseen.", days: 2, baseChance: 64, risk: "high" },
      { title: "V. Claim the Umbral Signet",      brief: "Slip into Varek's sealed study and steal the royal cipher ring of the Old Guild.", days: 2, baseChance: 62, risk: "extreme" }
    ]
  },
  {
    id: "leg_archer", clsId: "Archer",
    title: "Fletcher of the King's Wood",
    artifactId: "whisperwind_bow", artifactName: "Whisperwind Longbow", artifactIcon: "🏹", relicIdx: 1, artifactColor: "#72e698",
    passiveTag: "1st Failed Finale Op/Wk Auto-Retries",
    passiveDesc: "+10% Starting Coup (+5% Real Life cap) & automatically retries your first failed Finale op each week cleanly.",
    traits: ["Stealth", "Survival"], hazard: "Charisma",
    campusReq: { kind: "stables", min: 1, label: "Warhorse Stables Built (Outrider Mount)" },
    part4Cost: { intel: 3, gold: 100, label: "Pay Woodland Trackers (-3 Intel, -100g -> +15% Odds & Half Risk)" },
    stages: [
      { title: "I. Silver-Fletched Warning",      brief: "An unmarked silver arrow pins a map fragment to the courtyard fence at dawn — track the shooter's trail.", days: 1, baseChance: 84, risk: "low" },
      { title: "II. Ride the Misty Ravine",       brief: "Outpace Red Banner hounds through Whisper Ridge to reach the forgotten royal hunting lodge.", days: 1, baseChance: 76, risk: "medium" },
      { title: "III. The Hunter's Crucible",      brief: "Cross the snare-lined pine canopy by Stealth & Survival alone — talking to patrols ends in a volley.", days: 2, baseChance: 68, risk: "high" },
      { title: "IV. Signal the Canopy Watch",     brief: "Coordinate decoy horn blasts along the ridge to pull Varek's scouts away from the hollowed yew shrine.", days: 2, baseChance: 64, risk: "high" },
      { title: "V. Claim the Whisperwind Bow",    brief: "Retrieve the ancient yew longbow from the overgrown watchtower before dawn breaks.", days: 2, baseChance: 62, risk: "extreme" }
    ]
  },
  {
    id: "leg_fighter", clsId: "Fighter",
    title: "The Pit Beneath the Garrison",
    artifactId: "breakers_gauntlets", artifactName: "Breaker's Gauntlets", artifactIcon: "🥊", relicIdx: 2, artifactColor: "#ff9b54",
    passiveTag: "+15% Strength Ops · Auto-Quells Brawls",
    passiveDesc: "+10% Starting Coup (+5% Real Life cap), +15% Strength Finale odds & instantly quells Taproom brawls/incidents.",
    traits: ["Strength", "Charisma"], hazard: "Education",
    campusReq: { kind: "blacksmith", min: 2, label: "Blacksmith Lv.2+ (Reinforced Mail)" },
    part4Cost: { intel: 2, gold: 140, label: "Bribe Pit Wardens (-2 Intel, -140g -> +15% Odds & Half Risk)" },
    stages: [
      { title: "I. Rumors of the Iron Ring",      brief: "A scarred dockworker whispers that Varek's champion guards a pair of relic gauntlets in an underground fighting pit.", days: 1, baseChance: 84, risk: "low" },
      { title: "II. Steel & Swagger",             brief: "Enter the garrison tavern brawls with forged gear to earn an invitation to the cellar ring.", days: 1, baseChance: 76, risk: "medium" },
      { title: "III. The Pit Crucible",           brief: "Win three back-to-back bouts while rallying the captive soldiers with pure Strength & Charisma.", days: 2, baseChance: 68, risk: "high" },
      { title: "IV. Turn the Ring Crowd",         brief: "Slip coin and rebel oaths through the betting benches so the guards cheer instead of sounding the alarm.", days: 2, baseChance: 64, risk: "high" },
      { title: "V. Claim Breaker's Gauntlets",    brief: "Best the Marshal's undefeated enforcer and walk out wearing the war-gauntlets of the Old Guard.", days: 2, baseChance: 62, risk: "extreme" }
    ]
  },
  {
    id: "leg_alchemist", clsId: "Alchemist",
    title: "Formula of the Cobalt Dew",
    artifactId: "eternal_alembic", artifactName: "Alembic of Eternal Foam", artifactIcon: "⚗️", relicIdx: 3, artifactColor: "#5ce1e6",
    passiveTag: "Free Draughts (E–H) · +15% Surv/Edu",
    passiveDesc: "+10% Starting Coup (+5% Real Life cap), free Healing Draughts on Easy–Hard & +15% Survival/Education Finale odds.",
    traits: ["Survival", "Education"], hazard: "Strength",
    campusReq: { kind: "tapTier", min: 2, label: "Brass or Alchemist Draft Tap Installed" },
    part4Cost: { intel: 3, gold: 110, label: "Acquire Rare Reagents (-3 Intel, -110g -> +15% Odds & Half Risk)" },
    stages: [
      { title: "I. The Glowing Moss",             brief: "Catalog bioluminescent cobalt lichen blooming beside the flooded quarry springs after midnight.", days: 1, baseChance: 84, risk: "low" },
      { title: "II. Distill the Counter-Serum",   brief: "Test copper coil temperatures using your tavern's precision draft lines to stabilize the volatile extract.", days: 1, baseChance: 76, risk: "medium" },
      { title: "III. The Blighted Marsh Crucible",brief: "Harvest moon-dew spores deep in the toxic fen using Survival & Education before the fumes overwhelm you.", days: 2, baseChance: 68, risk: "high" },
      { title: "IV. Raid the Apothecary Convoy",  brief: "Intercept the royal glassblower's crate of star-quartz flasks bound for Varek's palace.", days: 2, baseChance: 64, risk: "high" },
      { title: "V. Forge the Eternal Alembic",    brief: "Complete the midnight transmutation in the cellar vault and seal the legendary Alembic of Eternal Foam.", days: 2, baseChance: 62, risk: "extreme" }
    ]
  },
  {
    id: "leg_bard", clsId: "Bard",
    title: "The Unfinished Ballad",
    artifactId: "gilded_lute", artifactName: "Gilded Lute of Dawn", artifactIcon: "🪕", relicIdx: 4, artifactColor: "#ffd966",
    passiveTag: "+10% All Ops Morale (Finale Days 1–3)",
    passiveDesc: "+10% Starting Coup (+5% Real Life cap) & inspires ALL Thornbound operatives with +10% odds on Finale Days 1–3.",
    traits: ["Stealth", "Charisma"], hazard: "Survival",
    campusReq: { kind: "stage", min: 1, label: "Live Music Stage Built" },
    part4Cost: { intel: 3, gold: 100, label: "Hire Decoy Troupe (-3 Intel, -100g -> +15% Odds & Half Risk)" },
    stages: [
      { title: "I. The Torn Verse",               brief: "A traveling piper leaves half a banned liberation song under a tankard — track down the missing verses.", days: 1, baseChance: 84, risk: "low" },
      { title: "II. Encore at the Harbor",        brief: "Perform the coded chorus from your stage and follow the sailor who hums the secret second refrain.", days: 1, baseChance: 76, risk: "medium" },
      { title: "III. Masquerade Crucible",        brief: "Infiltrate Varek's masked banquet using Stealth & Charisma to copy the final verse from the conservatory.", days: 2, baseChance: 68, risk: "high" },
      { title: "IV. Swap the Royal Instrument",   brief: "Distract the palace orchestra master while your operative slips into the locked velvet display room.", days: 2, baseChance: 64, risk: "high" },
      { title: "V. Claim the Gilded Lute",        brief: "Smuggle the heirloom Gilded Lute of Dawn past the palace gates inside a wine cask.", days: 2, baseChance: 62, risk: "extreme" }
    ]
  },
  {
    id: "leg_knight", clsId: "Knight",
    title: "Oath of the Sunken Keep",
    artifactId: "cobalt_aegis", artifactName: "Cobalt-Forged Aegis", artifactIcon: "🛡️", relicIdx: 5, artifactColor: "#66b8ff",
    passiveTag: "Blocks 1st Fatal Coup Wound",
    passiveDesc: "+10% Starting Coup (+5% Real Life cap) & automatically blocks the FIRST fatal casualty any Thornbound hero would suffer.",
    traits: ["Strength", "Survival"], hazard: "Stealth",
    campusReq: { kind: "stables", min: 1, label: "Warhorse Stables Built (Heavy Charger)" },
    part4Cost: { intel: 2, gold: 150, label: "Hire Bridge Sappers (-2 Intel, -150g -> +15% Odds & Half Risk)" },
    stages: [
      { title: "I. Banner in the Silt",           brief: "Fishermen haul up a rusted cobalt-rose gauntlet bearing the crest of the drowned river fortress.", days: 1, baseChance: 84, risk: "low" },
      { title: "II. Ford the Flooded Causeway",   brief: "Ride an armored mount across the sunken stone causeway at low tide to locate the keep's armory.", days: 1, baseChance: 76, risk: "medium" },
      { title: "III. The Floodgate Crucible",     brief: "Hold back the collapsing iron portcullis through raw Strength & Survival as icy floodwaters rush in.", days: 2, baseChance: 68, risk: "high" },
      { title: "IV. Break the Garrison Pickets",  brief: "Punch cleanly through Varek's salvage detachment camping along the outer dike.", days: 2, baseChance: 64, risk: "high" },
      { title: "V. Raise the Cobalt Aegis",       brief: "Recover the unbroken shield of the Realm's Last Protector from the high altar before the tide returns.", days: 2, baseChance: 62, risk: "extreme" }
    ]
  },
  {
    id: "leg_cavalier", clsId: "Cavalier",
    title: "The Phantom Courier",
    artifactId: "astral_spurs", artifactName: "Spurs of the Astral Charger", artifactIcon: "🐎", relicIdx: 6, artifactColor: "#f3c852",
    passiveTag: "+12% Finale Odds · +1★ Mount Power",
    passiveDesc: "+10% Starting Coup (+5% Real Life cap), +12% Finale mission odds & adds +1★ equivalent mount power to all rides.",
    traits: ["Survival", "Charisma"], hazard: "Education",
    campusReq: { kind: "horseStars", min: 3.0, label: "Own a 3.0★+ Warhorse" },
    part4Cost: { intel: 3, gold: 120, label: "Stage Fresh Relay Mounts (-3 Intel, -120g -> +15% Odds & Half Risk)" },
    stages: [
      { title: "I. Hoofprints in Moonlight",      brief: "Outriders whisper of a ghost dispatch horse seen galloping the old King's Post Road every new moon.", days: 1, baseChance: 84, risk: "low" },
      { title: "II. Match the Outrider's Pace",   brief: "Saddle a swift charger and race the lantern relays across three toll bridges before midnight.", days: 1, baseChance: 76, risk: "medium" },
      { title: "III. The Canyon Crucible",        brief: "Calm a panicked thoroughbred and talk past a suspicious cavalry checkpoint using Survival & Charisma.", days: 2, baseChance: 68, risk: "high" },
      { title: "IV. Run the Imperial Blockade",   brief: "Break past Varek's toll barriers at full gallop with decoy riders drawing the lancers east.", days: 2, baseChance: 64, risk: "high" },
      { title: "V. Claim the Astral Spurs",       brief: "Reach the hidden courier cairn at the summit and claim the silver-winged Spurs of the Astral Charger.", days: 2, baseChance: 62, risk: "extreme" }
    ]
  },
  {
    id: "leg_nightwatch", clsId: "Nightwatch",
    title: "Keys to the Iron Bastion",
    artifactId: "wardens_ring", artifactName: "Warden's Master Ring", artifactIcon: "🗝️", relicIdx: 7, artifactColor: "#ff7878",
    passiveTag: "Halves Suspicion · +15% Garrison Ops",
    passiveDesc: "+10% Starting Coup (+5% Real Life cap), halves all future Regime Suspicion gains & adds +15% Garrison Finale odds.",
    traits: ["Stealth", "Strength"], hazard: "Charisma",
    campusReq: { kind: "taproom", min: 3, label: "Sanctum Unlocked (Tavern Renown III+)" },
    part4Cost: { intel: 3, gold: 120, label: "Duplicate Wax Impressions (-3 Intel, -120g -> +15% Odds & Half Risk)" },
    stages: [
      { title: "I. The Midnight Shift Roster",    brief: "Lift the patrol shift book off a dozing watch-sergeant to map when the Iron Bastion's inner cells go dark.", days: 1, baseChance: 84, risk: "low" },
      { title: "II. Tunnel Under the Keep",       brief: "Clear the collapsed drainage grate beneath the bastion moat leading straight to the turnkey's quarters.", days: 1, baseChance: 76, risk: "medium" },
      { title: "III. The Cellblock Crucible",     brief: "Subdue two patrolling jailers silently using Stealth & Strength without waking the barracks above.", days: 2, baseChance: 68, risk: "high" },
      { title: "IV. Jam the Alarm Chains",        brief: "Cut the counterweight cables on the bastion belltower before taking the inner staircase.", days: 2, baseChance: 64, risk: "high" },
      { title: "V. Claim the Master Key-Ring",    brief: "Swap the Warden's Master Ring right off his belt hook and vanish back beneath the river wall.", days: 2, baseChance: 62, risk: "extreme" }
    ]
  },
  {
    id: "leg_smith", clsId: "Smith",
    title: "Hammer of the Old Crown",
    artifactId: "anvil_sledge", artifactName: "Anvil-Heart Sledge", artifactIcon: "🔨", relicIdx: 8, artifactColor: "#f0a858",
    passiveTag: "+1 Virtual Level to Thornbound",
    passiveDesc: "+10% Starting Coup (+5% Real Life cap) & outfits all Thornbound with masterwork arms (+1 virtual Level in Week 12).",
    traits: ["Strength", "Education"], hazard: "Stealth",
    campusReq: { kind: "blacksmith", min: 3, label: "Blacksmith Lv.3 Built" },
    part4Cost: { intel: 2, gold: 160, label: "Smuggle Meteoric Iron (-2 Intel, -160g -> +15% Odds & Half Risk)" },
    stages: [
      { title: "I. The Cold Forge Blueprint",     brief: "Uncover a charred royal smithy scroll tucked inside a shipment of scrap iron from the capital.", days: 1, baseChance: 84, risk: "low" },
      { title: "II. Stoke the Master Crucible",   brief: "Temper cobalt-steel test ingots at your own forge to prove you can still work the crown alloy.", days: 1, baseChance: 76, risk: "medium" },
      { title: "III. The Foundry Crucible",       brief: "Retrieve the sealed mold plates from Varek's seized foundry using Strength & Education.", days: 2, baseChance: 68, risk: "high" },
      { title: "IV. Reclaim the Star-Iron Ore",   brief: "Liberate a locked ore wagon from the quarry road before it reaches the Marshal's armory.", days: 2, baseChance: 64, risk: "high" },
      { title: "V. Reforge Anvil-Heart Sledge",   brief: "Strike the final quench at midnight and awaken the legendary Hammer of the Old Crown.", days: 2, baseChance: 62, risk: "extreme" }
    ]
  },
  {
    id: "leg_professor", clsId: "Professor",
    title: "The Burnt Archives",
    artifactId: "cipher_codex", artifactName: "Royal Cipher Codex", artifactIcon: "📜", relicIdx: 9, artifactColor: "#92d8ff",
    passiveTag: "Leftover Intel -> +2% Coup Each",
    passiveDesc: "+10% Starting Coup (+5% Real Life cap) & converts leftover Whispered Intel at Week 12 into +2% bonus Coup Probability each (up to +16%).",
    traits: ["Charisma", "Education"], hazard: "Strength",
    campusReq: { kind: "intel", min: 6, label: "Hold 6+ Whispered Intel" },
    part4Cost: { intel: 3, gold: 110, label: "Bribe Palace Archivist (-3 Intel, -110g -> +15% Odds & Half Risk)" },
    stages: [
      { title: "I. Ash in the Margin",            brief: "A refugee scholar trades a scorched index page revealing that the Old Crown's cipher codex survived the fire.", days: 1, baseChance: 84, risk: "low" },
      { title: "II. Cross-Reference the Ledgers", brief: "Match your gathered Whispered Intel against the library catalogue to pinpoint the hidden catacomb shelf.", days: 1, baseChance: 76, risk: "medium" },
      { title: "III. The Lecture Hall Crucible",  brief: "Bluff past Varek's inquisitors and unlock the acoustic seal using Charisma & Education.", days: 2, baseChance: 68, risk: "high" },
      { title: "IV. Distract the Censor's Guard", brief: "Stage a noisy guild debate outside the archive rotunda while slipping into the sealed vault.", days: 2, baseChance: 64, risk: "high" },
      { title: "V. Recover the Cipher Codex",     brief: "Extract the intact Royal Cipher Codex from beneath the burnt marble floor and carry it back to the Sanctum.", days: 2, baseChance: 62, risk: "extreme" }
    ]
  },
  // HIDDEN 11TH SECRET QUEST: VESPERA'S TRUE HERITAGE (Wk 9+, Vespera Alive & Lv.8+, Suspicion <= 2)
  {
    id: "leg_vespera", clsId: "Botanist", secret: true,
    title: "The First Cobalt Rose",
    artifactId: "first_cobalt_rose", artifactName: "Crown of the First Rose", artifactIcon: "🌹", relicIdx: 10, artifactColor: "#e6a8ff",
    passiveTag: "Golden Dawn Ending · +12% Coup",
    passiveDesc: "+12% Starting Coup (+8% Real Life cap), +10% ALL Finale ops & unlocks the secret GOLDEN DAWN True Ending!",
    traits: ["Survival", "Education"], hazard: "Strength",
    campusReq: { kind: "taproom", min: 4, label: "Tavern Renown IV+ & Suspicion ≤ 2" },
    part4Cost: { intel: 4, gold: 150, label: "Call the Old Loyalists (-4 Intel, -150g -> +15% Odds & Half Risk)" },
    stages: [
      { title: "I. The Lavender Seal",            brief: "Vespera finally shows you the royal crest stitched inside her lavender cloak — and the location of the original rebel greenhouse.", days: 1, baseChance: 86, risk: "low" },
      { title: "II. Roots Beneath the Outskirts", brief: "Walk the forgotten stone footpath behind The Cobalt Chicken to unearth the founder's iron lockbox.", days: 1, baseChance: 78, risk: "medium" },
      { title: "III. The Conservatory Crucible",  brief: "Reclaim the surviving cobalt-rose cuttings from the ruined royal garden without alerting Varek's patrol.", days: 2, baseChance: 72, risk: "high" },
      { title: "IV. Rally the Hidden Houses",     brief: "Deliver fresh cobalt petals to three undecided noble houses still loyal to the old kingdom.", days: 2, baseChance: 68, risk: "high" },
      { title: "V. Bloom of the Golden Dawn",     brief: "Bring the living First Cobalt Rose to the Upstairs Sanctum, uniting the entire valley under one banner.", days: 2, baseChance: 66, risk: "extreme" }
    ]
  }
];

/* ============================================================================
   UNMARKED "HOODED STRANGER" SECRET VIP PATRONS (No VIP Crown until Perfect Pour!)
   ============================================================================ */
const HOODED_STRANGERS = [
  {
    id: "defector_captain",
    name: "Hooded Stranger",
    revealName: "Captain Corren (Defector)",
    hintQuote: "Pour it steady... I've been riding from Ironspire all night.",
    revealMsg: "The stranger lowers his hood—it's Captain Corren of Varek's own gate watch! He hands you the postern cipher: +8% Week 12 Coup Probability & +3 Whispered Intel!",
    apply: (st) => { st.secrets.strangerCoupBonus = (st.secrets.strangerCoupBonus || 0) + 8; st.intel += 3; }
  },
  {
    id: "royal_archivist",
    name: "Quiet Traveler",
    revealName: "Lady Meriel (Royal Archivist)",
    hintQuote: "A perfect pour warms old bones... and loosens sealed envelopes.",
    revealMsg: "She smiles and slides a wax-sealed portfolio across the bar—Royal Archivist dispatches! (+6 Whispered Intel & +120g!)",
    apply: (st) => { st.intel += 6; st.gold += 120; }
  },
  {
    id: "disguised_breeder",
    name: "Cloaked Horseman",
    revealName: "Master Farrier Orin",
    hintQuote: "Best ale on the King's Road deserves a mount to match.",
    revealMsg: "He tips his hat and ties a gleaming 4.5★ Royal Charger to your courtyard rail! (Free 4.5★ Warhorse + 80g if stables full!)",
    apply: (st) => {
      if (st.stablesBuilt && (st.horses.length + (st.breedingPairs ? st.breedingPairs.length : 0)) < 6) {
        const val = (typeof getHorseVal === "function") ? getHorseVal(4.5) : { buy: 700, sell: 560 };
        st.horses.push({
          id: "h_sec_" + Date.now(),
          name: "Cobalt Eclipse",
          gender: Math.random() < 0.5 ? "Stallion" : "Mare",
          stars: 4.5,
          gen: 3,
          buyPrice: val.buy,
          sellPrice: val.sell,
          breeding: false,
          gen1: [], gen2: [], gen3: []
        });
      } else {
        st.gold += 180;
      }
    }
  }
];

/* ============================================================================
   PERMANENT SECRET HALL-OF-CAMPAIGNS MEDALS
   ============================================================================ */
const SECRET_MEDALS = [
  { id: "golden_dawn",       icon: "🌅", name: "Golden Dawn",            desc: "Completed Vespera's secret quest & unlocked the True Liberation Ending." },
  { id: "bloodless_coup",    icon: "🕊️", name: "Bloodless Revolution",   desc: "Overthrew High Marshal Varek with ZERO fallen heroes." },
  { id: "ghost_innkeeper",   icon: "👻", name: "Ghost of the Outskirts", desc: "Won a campaign without Regime Suspicion ever exceeding 2/10." },
  { id: "master_of_relics",  icon: "👑", name: "Master of Relics",       desc: "Discovered all 10 Class Legendary Artifacts across your campaigns." },
  { id: "hooded_ally",       icon: "🧥", name: "Friend in the Shadows",  desc: "Earned a Perfect-pour reveal from an unmarked Hooded Stranger." },
  { id: "secret_brewer",     icon: "🔥", name: "Off-Book Alchemist",     desc: "Discovered a hidden contraband recipe for your Chalkboard." },
  { id: "cobalt_choir",      icon: "🎼", name: "Encore of the Rose",     desc: "Unlocked & hosted the secret 11th band, The Cobalt Choir." },
  { id: "lucky_rooster",     icon: "🐓", name: "Lucky Rooster",          desc: "Made the Cobalt Chicken courtyard sign crow five times!" },
  { id: "hearthstone_stash", icon: "🪨", name: "Innkeeper's Heirloom",   desc: "Found the hidden coin pouch behind the loose hearthstone." },
  { id: "candle_vow",        icon: "🕯️", name: "In Their Memory",        desc: "Honored a fallen operative's candle before launching the Coup." }
];

/* ============================================================================
   SEASONAL GAMEPLAY MODIFIERS (3 WEEKS EACH) & DAILY SHIFT EVENTS
   ============================================================================ */
const SEASON_MODIFIERS = {
  spring: {
    id: "spring", icon: "🌸", name: "Spring Thaw",
    shortDesc: "+1 Forage Yield · +10% Hero XP",
    ingCostMult: 1.0, drinkTipMult: 1.0, foodTipMult: 1.0, allTipMult: 1.0,
    vipChanceMult: 1.0, bandFeeMult: 1.0, xpMult: 1.10, forageBonus: 1, missionGoldMult: 1.0, soldierMult: 1.0
  },
  summer: {
    id: "summer", icon: "☀️", name: "Summer Fair",
    shortDesc: "+35% VIPs · +15% Tips · -15% Band Fees",
    ingCostMult: 1.0, drinkTipMult: 1.0, foodTipMult: 1.0, allTipMult: 1.15,
    vipChanceMult: 1.35, bandFeeMult: 0.85, xpMult: 1.0, forageBonus: 0, missionGoldMult: 1.0, soldierMult: 1.0
  },
  autumn: {
    id: "autumn", icon: "🍂", name: "Autumn Harvest",
    shortDesc: "-20% Pantry Costs · +20% Drink Tips",
    ingCostMult: 0.80, drinkTipMult: 1.20, foodTipMult: 1.0, allTipMult: 1.0,
    vipChanceMult: 1.0, bandFeeMult: 1.0, xpMult: 1.0, forageBonus: 0, missionGoldMult: 1.0, soldierMult: 1.0
  },
  winter: {
    id: "winter", icon: "❄️", name: "Winter Siege",
    shortDesc: "+25% Hot Food Tips · +10% Mission Gold",
    ingCostMult: 1.0, drinkTipMult: 1.0, foodTipMult: 1.25, allTipMult: 1.0,
    vipChanceMult: 1.0, bandFeeMult: 1.0, xpMult: 1.0, forageBonus: 0, missionGoldMult: 1.10, soldierMult: 1.10
  }
};

const SHIFT_MODIFIERS = [
  { id: "market_fair",     icon: "🎪", name: "Market Fair Day",   shortDesc: "+25% Guest Traffic · +20% Tips",        minTapLv: 1, spawnMult: 1.25, tipBonus: 0.20, patienceMult: 1.00, vipMult: 1.15, intelMult: 1.0, soldierMult: 1.0 },
  { id: "storm_night",     icon: "🌧️", name: "Timberline Storm",  shortDesc: "+20% Patience · +15% Cozy Tips",        minTapLv: 1, spawnMult: 0.95, tipBonus: 0.15, patienceMult: 1.20, vipMult: 1.00, intelMult: 1.15, soldierMult: 0.85 },
  { id: "noble_caravan",   icon: "🍷", name: "Noble Caravan",     shortDesc: "2× VIP Chance · High-Tier Guests",      minTapLv: 2, spawnMult: 1.10, tipBonus: 0.15, patienceMult: 1.00, vipMult: 2.00, intelMult: 1.15, soldierMult: 1.0 },
  { id: "garrison_curfew", icon: "🛡️", name: "Garrison Curfew",   shortDesc: "2× Intel on Perfects · Extra Patrols",  minTapLv: 3, spawnMult: 0.88, tipBonus: 0.05, patienceMult: 0.95, vipMult: 0.80, intelMult: 2.00, soldierMult: 1.35 }
];

/* ============================================================================
   HERO VETERAN EPITHETS (EARNED AT 3+ WINS -> +3% ODDS; 6+ WINS / LV.8+ -> +6% LEGEND!)
   ============================================================================ */
const HERO_EPITHETS = {
  Vespera:    ["Rose of the Outskirts"],
  Assassin:   ["the Unseen", "Nightblade", "Ghost-Step", "Quiet Dagger"],
  Archer:     ["Longshot", "Hawkeye", "Silver-Fletch", "Ridgewatcher"],
  Fighter:    ["Ironhand", "the Unbroken", "Hearthguard", "Shieldbreaker"],
  Alchemist:  ["Cobalt-Thumb", "Ash-Brewer", "the Distiller", "Vial-Keeper"],
  Bard:       ["Silver-Tongue", "Dawn-Singer", "the Balladeer", "Velvet-Voice"],
  Knight:     ["Oathkeeper", "the Steadfast", "Steel-Vow", "Beacon-Shield"],
  Cavalier:   ["Stormrider", "Swiftspur", "Outrider Prime", "Wind-Lancer"],
  Nightwatch: ["Lantern-Bane", "Bell-Breaker", "the Watchful", "Dusk-Warden"],
  Smith:      ["Anvil-Born", "Ember-Arm", "Cobalt-Forger", "Iron-Heart"],
  Professor:  ["Cipher-Mind", "the Archivist", "Ink-Master", "Tactician"]
};

/* ============================================================================
   BARKEEP ORIGINS & OPTIONAL REPLAYABILITY MUTATORS (NEW CAMPAIGN SETUP)
   ============================================================================ */
const BARKEEP_ORIGINS = [
  {
    id: "innkeep", icon: "🍺", name: "Honest Innkeep", short: "+25g · +3 Hops",
    perks: "+25g extra starting gold · +3 extra Hops stocked in your cellar on Day 1.",
    tradeoff: "None — balanced, forgiving classic start.",
    desc: "Classic start: +25g bonus coin & +3 extra Hops stocked in the cellar."
  },
  {
    id: "quartermaster", icon: "📦", name: "Former Quartermaster", short: "-15% Pantry · +4 Hops",
    perks: "-15% Pantry ingredient costs all campaign (stacks with Autumn's -20%!) · +4 starting Hops.",
    tradeoff: "-15g starting gold on Day 1.",
    desc: "Supply-line savvy: -15% ingredient prices all run & +4 starting Hops (-15g start)."
  },
  {
    id: "alchemist", icon: "⚗️", name: "Exiled Alchemist", short: "+3 Intel · +10% Intel Rate",
    perks: "+3 starting Whispered Intel · +10% Intel chance on every Good & Perfect pour.",
    tradeoff: "-10g starting gold on Day 1.",
    desc: "Sharp ear for secrets: +3 starting Intel & +10% Intel chance on pours (-10g start)."
  },
  {
    id: "outrider", icon: "⚔️", name: "Retired Outrider", short: "+5% Ops Odds · +10% XP",
    perks: "+5% Mission Success Odds on ALL ops (Daily, Weekly, Recon & Coup) · +10% Hero XP.",
    tradeoff: "-15g starting gold on Day 1.",
    desc: "Field veteran: +5% mission success & +10% Hero XP all campaign (-15g start)."
  }
];

const CAMPAIGN_MUTATORS = [
  {
    id: "vip_rush", icon: "⭐", name: "VIP Rush",
    reward: "2× VIP Regular arrival rate & +15% faster guest waves (more tips & VIP gifts).",
    risk: "Busier shifts before Full Bar Staff is hired.",
    desc: "2× VIP Regulars & +15% faster guest waves."
  },
  {
    id: "shadow_ops", icon: "🕵️", name: "Shadow Ops",
    reward: "+25% Mission Gold rewards & +4% Starting Week 12 Coup Probability.",
    risk: "Immediately gain +1 Suspicion upon reaching Tavern Renown II.",
    desc: "+25% Mission Gold & +4% Coup, but +1 Susp at Renown II."
  },
  {
    id: "high_stakes", icon: "🔥", name: "High Stakes",
    reward: "+20% Bonus Tips on every served order.",
    risk: "Patron patience drains 15% faster during shifts.",
    desc: "+20% Tips, but patron patience drains 15% faster."
  }
];
