/* ============================================================================
   MODULE 1: 76-FILE ASSET MANIFEST, VERIFIED SPRITE GRIDS, CROP BOXES & COORDS
   ============================================================================ */

const CAMPAIGN_WEEKS = 12;       // 12-week (~1 hour) campaign (3 wks/season, Wk 12 Coup Finale)
const FINALE_WEEK = 12;          // Week 12 = 7-day / 14-op Coup Finale
const SHIFT_DURATION = 30;       // 30s active shift (12:00 PM - 12:00 AM; 2.5s = 1 hr)
const SPAWN_CUTOFF_SEC = 27;     // Stop walk-ins at 27s so final guests can be served
const SPAWN_RATE_SCALE = 1.05;   // Natural, lively 30s shift guest throughput (never overstuffed!)
const BREW_BATCH_SIZE = 8;       // 8 ready servings per brewed/prepped ingredient
const OPS_DURATION = 12;         // 12s Operations Days during Week 12 Coup Finale
const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Verified exact grid profiles measured directly from all 36 repaired PNG sheets
// Rows 0..4 = 12:00 Up, 1:30 Up-Right, 3:00 Right, 4:30 Down-Right, 6:00 Down (flipped for 7:00-11:00)
const SHEET_PRESETS = {
  hero_5x4:     { rows: 5, cols: 4,  idle: [0, 1],    walk: [2, 3],    action: [1],    seated: [0], waiting: [0], drinking: [1] },
  barkeep_5x5:  { rows: 5, cols: 5,  idle: [0, 1],    walk: [2, 3],    action: [4],    seated: [4], waiting: [4], drinking: [4] },
  vespera_5x5:  { rows: 5, cols: 5,  idle: [0, 1],    walk: [2, 3],    action: [3],    seated: [4], waiting: [4], drinking: [4] },
  hero_5x5:     { rows: 5, cols: 5,  idle: [0, 1],    walk: [3, 4],    action: [2],    seated: [0], waiting: [0], drinking: [1] },
  hero_5x6:     { rows: 5, cols: 6,  idle: [0, 1, 2], walk: [3, 4, 5], action: [2],    seated: [0], waiting: [0], drinking: [1] },
  patron_5x6:   { rows: 5, cols: 6,  idle: [0, 1],    walk: [0, 2, 0, 3], action: [5], seated: [4], waiting: [4], drinking: [5] },
  hero_5x8:     { rows: 5, cols: 8,  idle: [0, 1],    walk: [6, 7],    action: [4, 5], seated: [0], waiting: [0], drinking: [1] },
  nightwatch_5x8:{ rows: 5, cols: 8, idle: [2, 3],    walk: [6, 7],    action: [4, 5], seated: [2], waiting: [2], drinking: [3] },
  patron_5x8:   { rows: 5, cols: 8,  idle: [0, 1],    walk: [3, 4],    action: [6],    seated: [6], waiting: [6], drinking: [7] },
  patron_4x8:   { rows: 4, cols: 8,  idle: [0, 1],    walk: [3, 4],    action: [6],    seated: [6], waiting: [6], drinking: [7], rowMap: [0, 1, 2, 3, 3] },
  patron_5x9:   { rows: 5, cols: 9,  idle: [0, 1, 2], walk: [4, 5],    action: [7],    seated: [7], waiting: [7], drinking: [8] },
  patron_5x10:  { rows: 5, cols: 10, idle: [0, 1, 2], walk: [4, 5, 6], action: [8],    seated: [8], waiting: [8], drinking: [9] },
  patron3m_5x10:{ rows: 5, cols: 10, idle: [0, 1],    walk: [4, 5],    action: [7],    seated: [8], waiting: [7], drinking: [9] },
  officer_m_custom: {
    rows: 4, cols: 10, idle: [0, 1], walk: [5, 6], action: [7], seated: [8], waiting: [7], drinking: [9],
    // Bottom row (y: 0.75..0.99) is clean 10-col front-facing; row 2 right half is clean side-facing; top row left is clean back-facing
    customRowY: [
      { y: 0.01, h: 0.31, idleCols: [0, 1, 2], walkCols: [4, 5], waitCol: 7, drinkCol: 9 },
      { y: 0.01, h: 0.31, idleCols: [0, 1, 2], walkCols: [4, 5], waitCol: 7, drinkCol: 9 },
      { y: 0.50, h: 0.24, idleCols: [4],       walkCols: [5, 6], waitCol: 7, drinkCol: 9 },
      { y: 0.75, h: 0.24, idleCols: [0, 1, 2], walkCols: [5, 6], waitCol: 7, drinkCol: 9 },
      { y: 0.75, h: 0.24, idleCols: [0, 1, 2], walkCols: [5, 6], waitCol: 8, drinkCol: 9 }
    ]
  },
  band_3x4:     { rows: 3, cols: 4 },
  band_3x6:     { rows: 3, cols: 6 },
  band_3x12:    { rows: 3, cols: 12 },
  horse_4x4:    { rows: 4, cols: 4 },
  icons_4x8:    { rows: 4, cols: 8 }
};

const ASSET_MANIFEST = {
  // 1. INTRO SCREEN & CREST (2 FILES)
  intro_backdrop:       { file: "intro_backdrop.png",       fallbacks: ["intro_backdrop.jpeg","intro_backdrop.jpg","intro_backdrop.jfif"], keyMode: "skip", category: "bg" },
  ui_intro_crest:       { file: "ui_intro_crest.png",       fallbacks: ["ui_intro_crest.jfif"],       keyMode: "flood",  category: "ui" },

  // 2. ITEMS, PROPS, STORY LEADS, MOUNTS & BAND (6 FILES)
  Items_UI:             { file: "Items_UI.png",             fallbacks: ["Items_UI.jfif"],             keyMode: "flood",  category: "ui",    layout: "icons_4x8" },
  Relics_And_Secrets:   { file: "Relics_And_Secrets.png",   fallbacks: [],                            keyMode: "skip",   category: "ui" },
  Kingdom_Map:          { file: "Kingdom_Map.jpg",          fallbacks: [],                            keyMode: "skip",   category: "bg" },
  Props_Taps_Memorials: { file: "Props_Taps_Memorials.png", fallbacks: ["Props_Taps_Memorials.jfif"], keyMode: "flood",  category: "prop" },
  Master_Barkeep:       { file: "Barkeep_Male_Lv1.png",     fallbacks: ["Master_Barkeep.png"],        keyMode: "flood",  category: "char",  layout: "barkeep_5x5" },
  Barkeep_Male_Lv1:     { file: "Barkeep_Male_Lv1.png",     fallbacks: ["Master_Barkeep.png"],        keyMode: "flood",  category: "char",  layout: "barkeep_5x5" },
  Barkeep_Male_Lv3:     { file: "Barkeep_Male_Lv3.png",     fallbacks: ["Barkeep_Male_Lv1.png"],      keyMode: "flood",  category: "char",  layout: "barkeep_5x5" },
  Barkeep_Male_Lv5:     { file: "Barkeep_Male_Lv5.png",     fallbacks: ["Barkeep_Male_Lv3.png"],      keyMode: "flood",  category: "char",  layout: "barkeep_5x5" },
  Barkeep_Female_Lv1:   { file: "Barkeep_Female_Lv1.png",   fallbacks: ["Barkeep_Male_Lv1.png"],      keyMode: "flood",  category: "char",  layout: "barkeep_5x5" },
  Barkeep_Female_Lv3:   { file: "Barkeep_Female_Lv3.png",   fallbacks: ["Barkeep_Female_Lv1.png"],    keyMode: "flood",  category: "char",  layout: "barkeep_5x5" },
  Barkeep_Female_Lv5:   { file: "Barkeep_Female_Lv5.png",   fallbacks: ["Barkeep_Female_Lv3.png"],    keyMode: "flood",  category: "char",  layout: "barkeep_5x5" },
  Barmaid_1_Lv1:        { file: "Barmaid_1_Lv1.png",        fallbacks: ["Barmaid_1.png"],             keyMode: "skip",   category: "char",  layout: "barkeep_5x5" },
  Barmaid_1:            { file: "Barmaid_1.png",            fallbacks: [],                            keyMode: "skip",   category: "char",  layout: "barkeep_5x5" },
  Barmaid_1_Lv5:        { file: "Barmaid_1_Lv5.png",        fallbacks: ["Barmaid_1.png"],             keyMode: "skip",   category: "char",  layout: "barkeep_5x5" },
  Barmaid_2_Lv1:        { file: "Barmaid_2_Lv1.png",        fallbacks: ["Barmaid_2.png"],             keyMode: "skip",   category: "char",  layout: "barkeep_5x5" },
  Barmaid_2:            { file: "Barmaid_2.png",            fallbacks: [],                            keyMode: "skip",   category: "char",  layout: "barkeep_5x5" },
  Barmaid_2_Lv5:        { file: "Barmaid_2_Lv5.png",        fallbacks: ["Barmaid_2.png"],             keyMode: "skip",   category: "char",  layout: "barkeep_5x5" },
  Barback_Male_Lv1:     { file: "Barback_Male_Lv1.png",     fallbacks: ["Barback_Male.png"],          keyMode: "skip",   category: "char",  layout: "barkeep_5x5" },
  Barback_Male:         { file: "Barback_Male.png",         fallbacks: [],                            keyMode: "skip",   category: "char",  layout: "barkeep_5x5" },
  Barback_Male_Lv5:     { file: "Barback_Male_Lv5.png",     fallbacks: ["Barback_Male.png"],          keyMode: "skip",   category: "char",  layout: "barkeep_5x5" },
  Vespera_Botanist:     { file: "Vespera_Botanist.png",     fallbacks: ["Vespera_Botanist.jfif"],     keyMode: "flood",  category: "char",  layout: "vespera_5x5" },
  Horses:               { file: "Horses.png",               fallbacks: ["Horses.jfif"],               keyMode: "flood",  category: "mount", layout: "horse_4x4" },
  Stage_Band:           { file: "Stage_Band.png",           fallbacks: ["Stage_Band.jfif"],           keyMode: "flood",  category: "char",  layout: "band_3x4" },

  // 2b. 10 UNIQUE WEEKEND BAND 3x12 STAGE ANIMATION SHEETS (8:00 Front-Left, Smooth 12-Frame 6-8s Choreography)
  Band_caitlin:         { file: "Band_Sheets/Band_01_caitlin.png",     keyMode: "flood", category: "band", layout: "band_3x12" },
  Band_velvet:          { file: "Band_Sheets/Band_02_velvet.png",      keyMode: "flood", category: "band", layout: "band_3x12" },
  Band_crows:           { file: "Band_Sheets/Band_03_crows.png",       keyMode: "flood", category: "band", layout: "band_3x12" },
  Band_lateshift:       { file: "Band_Sheets/Band_04_lateshift.png",   keyMode: "flood", category: "band", layout: "band_3x12" },
  Band_lowtide:         { file: "Band_Sheets/Band_05_lowtide.png",     keyMode: "flood", category: "band", layout: "band_3x12" },
  Band_heavyhearts:     { file: "Band_Sheets/Band_06_heavyhearts.png", keyMode: "flood", category: "band", layout: "band_3x12" },
  Band_coldfront:       { file: "Band_Sheets/Band_07_coldfront.png",   keyMode: "flood", category: "band", layout: "band_3x12" },
  Band_highwater:       { file: "Band_Sheets/Band_08_highwater.png",   keyMode: "flood", category: "band", layout: "band_3x12" },
  Band_glassharbor:     { file: "Band_Sheets/Band_09_glassharbor.png", keyMode: "flood", category: "band", layout: "band_3x12" },
  Band_silverline:      { file: "Band_Sheets/Band_10_silverline.png",  keyMode: "flood", category: "band", layout: "band_3x12" },
  Band_cobalt_choir:    { file: "Band_Sheets/Band_11_cobalt_choir.png", keyMode: "skip", category: "band", layout: "band_3x12" },

  // 3. GUILD ADVENTURER HEROES — 10 CLASSES x M/F (20 FILES — Unified 32-Bit Hi-Bit 5x5 with Seated Col 4)
  Alchemist_Male:       { file: "Alchemist_Male.png",       fallbacks: ["Alchemist_Male.jfif"],       keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Alchemist_Female:     { file: "Alchemist_Female.png",     fallbacks: ["Alchemist_Female.jfif"],     keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Archer_Male:          { file: "Archer_Male.png",          fallbacks: ["Archer_Male.jfif"],          keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Archer_Female:        { file: "Archer_Female.png",        fallbacks: ["Archer_Female.jfif"],        keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Assassin_Male:        { file: "Assassin_Male.png",        fallbacks: ["Assassin_Male.jfif"],        keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Assassin_Female:      { file: "Assassin_Female.png",      fallbacks: ["Assassin_Female.jfif"],      keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Bard_Male:            { file: "Bard_Male.png",            fallbacks: ["Bard_Male.jfif"],            keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Bard_Female:          { file: "Bard_Female.png",          fallbacks: ["Bard_Female.jfif"],          keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Cavalier_Male:        { file: "Cavalier_Male.png",        fallbacks: ["Cavalier_Male.jfif"],        keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Cavalier_Female:      { file: "Cavalier_Female.png",      fallbacks: ["Cavalier_Female.jfif"],      keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Fighter_Male:         { file: "Fighter_Male.png",         fallbacks: ["Fighter_Male.jfif"],         keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Fighter_Female:       { file: "Fighter_Female.png",       fallbacks: ["Fighter_Female.jfif"],       keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Knight_Male:          { file: "Knight_Male.png",          fallbacks: ["Knight_Male.jfif"],          keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Knight_Female:        { file: "Knight_Female.png",        fallbacks: ["Knight_Female.jfif"],        keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Nightwatch_Male:      { file: "Nightwatch_Male.png",      fallbacks: ["Nightwatch_Male.jfif"],      keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Nightwatch_Female:    { file: "Nightwatch_Female.png",    fallbacks: ["Nightwatch_Female.jfif"],    keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Professor_Male:       { file: "Professor_Male.png",       fallbacks: ["Professor_Male.jfif"],       keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Professor_Female:     { file: "Professor_Female.png",     fallbacks: ["Professor_Female.jfif"],     keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Smith_Male:           { file: "Smith_Male.png",           fallbacks: ["Smith_Male.jfif"],           keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },
  Smith_Female:         { file: "Smith_Female.png",         fallbacks: ["Smith_Female.jfif"],         keyMode: "flood",  category: "hero",  layout: "vespera_5x5" },

  // 3b. OPTION 2 BESPOKE ALTERNATE OUTFIT & HERITAGE HERO SHEETS (40 FILES — 20 CLASSES x 2 BESPOKE ALT LOOKS, 32-Bit Hi-Bit 5x5)
  Alchemist_Male_V2:    { file: "Hero_Variants/Alchemist_Male_V2.png",    keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Alchemist_Male_V3:    { file: "Hero_Variants/Alchemist_Male_V3.png",    keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Alchemist_Female_V2:  { file: "Hero_Variants/Alchemist_Female_V2.png",  keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Alchemist_Female_V3:  { file: "Hero_Variants/Alchemist_Female_V3.png",  keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Archer_Male_Alt:      { file: "Hero_Variants/Archer_Male_Alt.png",      keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Archer_Male_V3:       { file: "Hero_Variants/Archer_Male_V3.png",       keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Archer_Female_Alt:    { file: "Hero_Variants/Archer_Female_Alt.png",    keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Archer_Female_V3:     { file: "Hero_Variants/Archer_Female_V3.png",     keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Assassin_Male_V2:     { file: "Hero_Variants/Assassin_Male_V2.png",     keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Assassin_Male_V3:     { file: "Hero_Variants/Assassin_Male_V3.png",     keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Assassin_Female_V2:   { file: "Hero_Variants/Assassin_Female_V2.png",   keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Assassin_Female_V3:   { file: "Hero_Variants/Assassin_Female_V3.png",   keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Bard_Male_V2:         { file: "Hero_Variants/Bard_Male_V2.png",         keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Bard_Male_V3:         { file: "Hero_Variants/Bard_Male_V3.png",         keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Bard_Female_V2:       { file: "Hero_Variants/Bard_Female_V2.png",       keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Bard_Female_V3:       { file: "Hero_Variants/Bard_Female_V3.png",       keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Cavalier_Male_Alt:    { file: "Hero_Variants/Cavalier_Male_Alt.png",    keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Cavalier_Male_V3:     { file: "Hero_Variants/Cavalier_Male_V3.png",     keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Cavalier_Female_V2:   { file: "Hero_Variants/Cavalier_Female_V2.png",   keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Cavalier_Female_V3:   { file: "Hero_Variants/Cavalier_Female_V3.png",   keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Fighter_Male_Alt:     { file: "Hero_Variants/Fighter_Male_Alt.png",     keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Fighter_Male_V3:      { file: "Hero_Variants/Fighter_Male_V3.png",      keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Fighter_Female_Alt:   { file: "Hero_Variants/Fighter_Female_Alt.png",   keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Fighter_Female_V3:    { file: "Hero_Variants/Fighter_Female_V3.png",    keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Knight_Male_Alt:      { file: "Hero_Variants/Knight_Male_Alt.png",      keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Knight_Male_V3:       { file: "Hero_Variants/Knight_Male_V3.png",       keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Knight_Female_Alt:    { file: "Hero_Variants/Knight_Female_Alt.png",    keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Knight_Female_V3:     { file: "Hero_Variants/Knight_Female_V3.png",     keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Nightwatch_Male_V2:   { file: "Hero_Variants/Nightwatch_Male_V2.png",   keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Nightwatch_Male_V3:   { file: "Hero_Variants/Nightwatch_Male_V3.png",   keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Nightwatch_Female_V2: { file: "Hero_Variants/Nightwatch_Female_V2.png", keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Nightwatch_Female_V3: { file: "Hero_Variants/Nightwatch_Female_V3.png", keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Professor_Male_V2:    { file: "Hero_Variants/Professor_Male_V2.png",    keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Professor_Male_V3:    { file: "Hero_Variants/Professor_Male_V3.png",    keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Professor_Female_Alt: { file: "Hero_Variants/Professor_Female_Alt.png", keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Professor_Female_V3:  { file: "Hero_Variants/Professor_Female_V3.png",  keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Smith_Male_V2:        { file: "Hero_Variants/Smith_Male_V2.png",        keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Smith_Male_V3:        { file: "Hero_Variants/Smith_Male_V3.png",        keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Smith_Female_V2:      { file: "Hero_Variants/Smith_Female_V2.png",      keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },
  Smith_Female_V3:      { file: "Hero_Variants/Smith_Female_V3.png",      keyMode: "flood", category: "hero_alt", layout: "vespera_5x5" },

  // 4. PATRONS & REGIME FORCES — TIERS 1-5 (+ LV1/LV2 VARIETY STYLES) + REGIME x M/F (20 FILES — Unified 32-Bit Hi-Bit 5x6 Seated+Drinking)
  Patron_1_Male:        { file: "Patron_1_Male.png",        fallbacks: ["Patron_1_Male.jfif"],        keyMode: "flood",  category: "patron", layout: "patron_5x6" },
  Patron_1_Female:      { file: "Patron_1_Female.png",      fallbacks: ["Patron_1_Female.jfif"],      keyMode: "flood",  category: "patron", layout: "patron_5x6" },
  Patron_1B_Male:       { file: "Patron_1B_Male.png",       fallbacks: ["Patron_1_Male.png"],         keyMode: "skip",   category: "patron", layout: "patron_5x6" },
  Patron_1B_Female:     { file: "Patron_1B_Female.png",     fallbacks: ["Patron_1_Female.png"],       keyMode: "skip",   category: "patron", layout: "patron_5x6" },
  Patron_1C_Male:       { file: "Patron_1C_Male.png",       fallbacks: ["Patron_1_Male.png"],         keyMode: "skip",   category: "patron", layout: "patron_5x6" },
  Patron_1C_Female:     { file: "Patron_1C_Female.png",     fallbacks: ["Patron_1_Female.png"],       keyMode: "skip",   category: "patron", layout: "patron_5x6" },
  Patron_2_Male:        { file: "Patron_2_Male.png",        fallbacks: ["Patron_2_Male.jfif"],        keyMode: "flood",  category: "patron", layout: "patron_5x6" },
  Patron_2_Female:      { file: "Patron_2_Female.png",      fallbacks: ["Patron_2_Female.jfif"],      keyMode: "flood",  category: "patron", layout: "patron_5x6" },
  Patron_2B_Male:       { file: "Patron_2B_Male.png",       fallbacks: ["Patron_2_Male.png"],         keyMode: "skip",   category: "patron", layout: "patron_5x6" },
  Patron_2B_Female:     { file: "Patron_2B_Female.png",     fallbacks: ["Patron_2_Female.png"],       keyMode: "skip",   category: "patron", layout: "patron_5x6" },
  Patron_3_Male:        { file: "Patron_3_Male.png?v=2",    fallbacks: ["Patron_3_Male.jfif"],        keyMode: "flood",  category: "patron", layout: "patron_5x6" },
  Patron_3_Female:      { file: "Patron_3_Female.png",      fallbacks: ["Patron_3_Female.jfif"],      keyMode: "flood",  category: "patron", layout: "patron_5x6" },
  Patron_4_Male:        { file: "Patron_4_Male.png",        fallbacks: ["Patron_4_Male.jfif"],        keyMode: "flood",  category: "patron", layout: "patron_5x6" },
  Patron_4_Female:      { file: "Patron_4_Female.png",      fallbacks: ["Patron_4_Female.jfif"],      keyMode: "flood",  category: "patron", layout: "patron_5x6" },
  Patron_5_Male:        { file: "Patron_5_Male.png",        fallbacks: ["Patron_5_Male.jfif"],        keyMode: "flood",  category: "patron", layout: "patron_5x6" },
  Patron_5_Female:      { file: "Patron_5_Female.png",      fallbacks: ["Patron_5_Female.jfif"],      keyMode: "flood",  category: "patron", layout: "patron_5x6" },
  Patron_Hooded_Stranger:{ file: "Patron_Hooded_Stranger.png", fallbacks: ["Patron_4_Male.png"],       keyMode: "skip",   category: "patron", layout: "patron_5x6" },
  Regime_Officer_Male:  { file: "Regime_Officer_Male.png?v=2",  fallbacks: ["Regime_Officer_Male.jfif"],  keyMode: "flood",  category: "regime", layout: "patron_5x6" },
  Regime_Officer_Female:{ file: "Regime_Officer_Female.png?v=2",fallbacks: ["Regime_Officer_Female.jfif"],keyMode: "flood",  category: "regime", layout: "patron_5x6" },
  Regime_Soldier_Male:  { file: "Regime_Soldier_Male.png",  fallbacks: ["Regime_Soldier_Male.jfif"],  keyMode: "flood",  category: "regime", layout: "patron_5x6" },
  Regime_Soldier_Female:{ file: "Regime_Soldier_Female.png",fallbacks: ["Regime_Soldier_Female.jfif"],keyMode: "flood",  category: "regime", layout: "patron_5x6" },
  Brawl_Fight_Sheet:    { file: "Brawl_Fight_Sheet.png?v=2",fallbacks: [],                             keyMode: "skip",   category: "patron" },

  // 5. TAPROOM BACKGROUNDS, MODULAR LAYERS & UPSTAIRS SANCTUM (15 FILES)
  Taproom_Level_1:      { file: "Taproom_Level_1.jfif",     fallbacks: ["Taproom_Level_1.png"],       keyMode: "skip",   category: "bg" },
  Taproom_Level_2:      { file: "Taproom_Level_2.jfif?v=2", fallbacks: ["Taproom_Level_2.png"],       keyMode: "skip",   category: "bg" },
  Taproom_Level_3:      { file: "Taproom_Level_3.jfif",     fallbacks: ["Taproom_Level_3.png"],       keyMode: "skip",   category: "bg" },
  Taproom_Level_4:      { file: "Taproom_Level_4.jfif",     fallbacks: ["Taproom_Level_4.png"],       keyMode: "skip",   category: "bg" },
  Taproom_Level_5:      { file: "Taproom_Level_5.jfif",     fallbacks: ["Taproom_Level_5.png"],       keyMode: "skip",   category: "bg" },
  "Level_1-2_Chairs":   { file: "Level_1-2_Chairs.png",     fallbacks: ["Level_1-4_Chairs.png","Level_1-4_Chairs.jfif"], keyMode: "global", category: "layer" },
  "Level_1-2_ChairSeats":{ file: "Level_1-2_ChairSeats.png",fallbacks: [],                            keyMode: "skip",   category: "layer" },
  "Level_1-2_ChairBacks":{ file: "Level_1-2_ChairBacks.png",fallbacks: [],                            keyMode: "skip",   category: "layer" },
  "Level_3-4_Chairs":   { file: "Level_3-4_Chairs.png",     fallbacks: [],                            keyMode: "skip",   category: "layer" },
  "Level_3-4_ChairSeats":{ file: "Level_3-4_ChairSeats.png",fallbacks: [],                            keyMode: "skip",   category: "layer" },
  "Level_3-4_ChairBacks":{ file: "Level_3-4_ChairBacks.png",fallbacks: [],                            keyMode: "skip",   category: "layer" },
  Level_5_Chairs:       { file: "Level_5_Chairs.png",       fallbacks: ["Level_5_Chairs.jfif"],       keyMode: "global", category: "layer" },
  Level_5_ChairSeats:   { file: "Level_5_ChairSeats.png",   fallbacks: [],                            keyMode: "skip",   category: "layer" },
  Level_5_ChairBacks:   { file: "Level_5_ChairBacks.png",   fallbacks: [],                            keyMode: "skip",   category: "layer" },
  "Level_1-2_Bar":      { file: "Level_1-2_Bar.png",        fallbacks: ["Level_1-4_Bar.png","Level_1-4_Bar.jpeg"], keyMode: "global", category: "layer" },
  "Level_3-4_Bar":      { file: "Level_3-4_Bar.png",        fallbacks: [],                            keyMode: "skip",   category: "layer" },
  Level_5_Bar:          { file: "Level_5_Bar.png",          fallbacks: ["Level_5_Bar.jfif"],          keyMode: "global", category: "layer" },
  "Level_1-2_Tables":   { file: "Level_1-2_Tables.png",     fallbacks: ["Level_1-4_Tables.png","Level_1-4_Tables.jpeg"], keyMode: "global", category: "layer" },
  "Level_3-4_Tables":   { file: "Level_3-4_Tables.png",     fallbacks: [],                            keyMode: "skip",   category: "layer" },
  Level_5_Tables:       { file: "Level_5_Tables.png",       fallbacks: ["Level_5_Tables.jfif"],       keyMode: "global", category: "layer" },
  Railing:              { file: "Railing.png",              fallbacks: ["Railing.jfif"],              keyMode: "global", category: "layer" },
  "Level_1-3_Stage":    { file: "Level_1-3_Stage.png",      fallbacks: ["Level_1-3_Stage.jfif"],      keyMode: "global", category: "layer" },
  "Level_4-5_Stage":    { file: "Level_4-5_Stage.png",      fallbacks: ["Level_4-5_Stage.jfif"],      keyMode: "global", category: "layer" },
  Secret_Society_Room:          { file: "Secret_Society_Room.png",          fallbacks: ["Secret_Society_Room.jfif"], keyMode: "skip", category: "bg" },
  Secret_Society_Room_Upgraded: { file: "Secret_Society_Room_Upgraded.jpg", fallbacks: ["Secret_Society_Room.png"],  keyMode: "skip", category: "bg" },
  Sanctum_Table:                { file: "Sanctum_Table.png",                fallbacks: [],                            keyMode: "skip", category: "layer" },
  Sanctum_Table_Upgraded:       { file: "Sanctum_Table_Upgraded.png",       fallbacks: ["Sanctum_Table.png"],         keyMode: "skip", category: "layer" },
  Sanctum_ChairBacks:           { file: "Sanctum_ChairBacks.png",           fallbacks: [],                            keyMode: "skip", category: "layer" },
  Courtyard_RoadFoliage:{ file: "Courtyard_RoadFoliage.png",fallbacks: [],                            keyMode: "skip",   category: "layer" },
  Courtyard_Estate_Master:{ file: "Courtyard_Estate_Master.jpg", fallbacks: ["Courtyard_BS0-S0-5.png"], keyMode: "skip", category: "bg" },
  Road_Carriage:        { file: "Road_Carriage.png",        fallbacks: [],                            keyMode: "skip",   category: "prop" },
  Road_Carriage_Wheel:  { file: "Road_Carriage_Wheel.png",  fallbacks: [],                            keyMode: "skip",   category: "prop" },
  Road_CargoWagon:      { file: "Road_CargoWagon.png",      fallbacks: [],                            keyMode: "skip",   category: "prop" },
  Road_CargoWagon_Wheel:{ file: "Road_CargoWagon_Wheel.png",fallbacks: [],                            keyMode: "skip",   category: "prop" },
  Road_DraftHorse:      { file: "Road_DraftHorse.png",      fallbacks: [],                            keyMode: "skip",   category: "mount" },

  // 6. COURTYARD PERMUTATIONS (16 FILES)
  "Courtyard_BS0-S0":   { file: "Courtyard_BS0-S0.png",     fallbacks: ["Courtyard_BS0-S0.jpeg"],     keyMode: "skip",   category: "bg" },
  "Courtyard_BS1-S0":   { file: "Courtyard_BS1-S0.png",     fallbacks: ["Courtyard_BS1-S0.jpeg"],     keyMode: "skip",   category: "bg" },
  "Courtyard_BS2-S0":   { file: "Courtyard_BS2-S0.png",     fallbacks: ["Courtyard_BS2-S0.jpeg"],     keyMode: "skip",   category: "bg" },
  "Courtyard_BS3-S0":   { file: "Courtyard_BS3-S0.png",     fallbacks: ["Courtyard_BS3-S0.jpeg"],     keyMode: "skip",   category: "bg" },
  "Courtyard_BS0-S0-5": { file: "Courtyard_BS0-S0-5.png",   fallbacks: ["Courtyard_BS0-S0-5.jpeg"],   keyMode: "skip",   category: "bg" },
  "Courtyard_BS1-S0-5": { file: "Courtyard_BS1-S0-5.png",   fallbacks: ["Courtyard_BS1-S0-5.jpeg"],   keyMode: "skip",   category: "bg" },
  "Courtyard_BS2-S0-5": { file: "Courtyard_BS2-S0-5.png",   fallbacks: ["Courtyard_BS2-S0-5.jpeg"],   keyMode: "skip",   category: "bg" },
  "Courtyard_BS3-S0-5": { file: "Courtyard_BS3-S0-5.png",   fallbacks: ["Courtyard_BS3-S0-5.jpeg"],   keyMode: "skip",   category: "bg" },
  "Courtyard_BS0-S1":   { file: "Courtyard_BS0-S1.png",     fallbacks: ["Courtyard_BS0-S1.jpeg"],     keyMode: "skip",   category: "bg" },
  "Courtyard_BS1-S1":   { file: "Courtyard_BS1-S1.png",     fallbacks: ["Courtyard_BS1-S1.jpeg"],     keyMode: "skip",   category: "bg" },
  "Courtyard_BS2-S1":   { file: "Courtyard_BS2-S1.png",     fallbacks: ["Courtyard_BS2-S1.jpeg"],     keyMode: "skip",   category: "bg" },
  "Courtyard_BS3-S1":   { file: "Courtyard_BS3-S1.png",     fallbacks: ["Courtyard_BS3-S1.jpeg"],     keyMode: "skip",   category: "bg" },
  "Courtyard_BS0-S2-5": { file: "Courtyard_BS0-S2-5.png",   fallbacks: ["Courtyard_BS0-S2-5.jpeg"],   keyMode: "skip",   category: "bg" },
  "Courtyard_BS1-S2-5": { file: "Courtyard_BS1-S2-5.png",   fallbacks: ["Courtyard_BS1-S2-5.jpeg"],   keyMode: "skip",   category: "bg" },
  "Courtyard_BS2-S2-5": { file: "Courtyard_BS2-S2-5.png",   fallbacks: ["Courtyard_BS2-S2-5.jpeg"],   keyMode: "skip",   category: "bg" },
  "Courtyard_BS3-S2-5": { file: "Courtyard_BS3-S2-5.png",   fallbacks: ["Courtyard_BS3-S2-5.jpeg"],   keyMode: "skip",   category: "bg" }
};

// Pixel-verified normalized crop rects (0.0 - 1.0)
const UI_SLICE_DEFAULTS = {
  ui_hud: {
    topBanner:  { x: 0.025,  y: 0.0268, w: 0.9517, h: 0.1585 },
    statPill:   { x: 0.0733, y: 0.2254, w: 0.185,  h: 0.0938 },
    suspTrack:  { x: 0.085,  y: 0.346,  w: 0.75,   h: 0.1496 },
    suspRuby:   { x: 0.8667, y: 0.3728, w: 0.05,   h: 0.1004 },
    tapWood:    { x: 0.11,   y: 0.5134, w: 0.7817, h: 0.1049 },
    tapBrass:   { x: 0.1133, y: 0.6362, w: 0.775,  h: 0.0938 },
    tapAlch:    { x: 0.105,  y: 0.7478, w: 0.7917, h: 0.1094 },
    roomSwitch: { x: 0.3383, y: 0.8705, w: 0.3233, h: 0.1071 }
  },
  ui_menus: {
    oak:        { x: 0.0267, y: 0.0312, w: 0.4483, h: 0.4353 },
    parchment:  { x: 0.5233, y: 0.0312, w: 0.455,  h: 0.4397 },
    society:    { x: 0.0267, y: 0.5357, w: 0.4483, h: 0.433  },
    slate:      { x: 0.52,   y: 0.5357, w: 0.4617, h: 0.4375 }
  },
  ui_buttons: {
    gold:       { x: 0.04,   y: 0.058,  w: 0.285,  h: 0.1518 },
    oak:        { x: 0.04,   y: 0.2679, w: 0.285,  h: 0.1451 },
    cyan:       { x: 0.04,   y: 0.4688, w: 0.285,  h: 0.1496 },
    crimson:    { x: 0.04,   y: 0.6696, w: 0.285,  h: 0.1585 }
  },
  ui_intro_crest: {
    leftFrame:  { x: 0.0533, y: 0.058,  w: 0.425,  h: 0.8817 },
    titlePlaque:{ x: 0.5167, y: 0.0647, w: 0.4333, h: 0.3013 },
    swingSign:  { x: 0.5317, y: 0.4219, w: 0.2183, h: 0.4509 },
    medallion:  { x: 0.7917, y: 0.4821, w: 0.1583, h: 0.3571 }
  },
  props: {
    tapWood:       { x: 0.0433, y: 0.0748, w: 0.2633, h: 0.2969 },
    tapBrass:      { x: 0.3767, y: 0.0759, w: 0.2633, h: 0.3153 },
    tapAlch:       { x: 0.6983, y: 0.0273, w: 0.2488, h: 0.3834 },
    vesperaStatue: { x: 0.0767, y: 0.4219, w: 0.2633, h: 0.5312 },
    candles: [
      { x: 0.5283, y: 0.6362, w: 0.09,   h: 0.1942 },
      { x: 0.6667, y: 0.6562, w: 0.09,   h: 0.1741 },
      { x: 0.8033, y: 0.683,  w: 0.0917, h: 0.1473 }
    ]
  }
};

// Pixel-verified 4 table regions in Level_1-4_Tables.png & Level_5_Tables.png (960x450 canvas space)
// Each table footY sits cleanly BETWEEN its back-row chairs and front-row chairs!
const TABLE_SLICES = [
  { id: "BOOTH", x: 782, y: 202, w: 70, h: 50, footY: 244, reqLv: 1 },
  { id: "T2",    x: 274, y: 269, w: 86, h: 62, footY: 301, reqLv: 1 },
  { id: "T3",    x: 417, y: 316, w: 96, h: 68, footY: 348, reqLv: 1 },
  { id: "T1",    x: 172, y: 324, w: 94, h: 68, footY: 358, reqLv: 1 }
];

// Pixel-verified Y-sorted chair & barstool slices across 3 clean depth layers (960x450 canvas space):
//  - "chairs": 6 back-row chairs + 5 barstools (drawn behind their seated patron, in front of walking patrons behind them)
//  - "seats":  5 front-row chair seat cushions + front barstool S17 (drawn behind their seated patron, in front of tables/S6)
//  - "backs":  5 front-row chair tall backrests & foreground armrests (drawn IN FRONT OF their seated patron!)
const CHAIR_SLICES = [
  // Barstools (S1-S4, S6 in Chairs; S17 front barstool in ChairSeats; stoolSeatDrop defines front-rim + legs foreground occlusion!)
  { id: "S1",    layer: "chairs", x: 431, y: 251, w: 32, h: 40, footY: 256, stoolFrontDrop: 12 },
  { id: "S2",    layer: "chairs", x: 489, y: 255, w: 35, h: 40, footY: 260, stoolFrontDrop: 12 },
  { id: "S3",    layer: "chairs", x: 550, y: 261, w: 32, h: 41, footY: 268, stoolFrontDrop: 12 },
  { id: "S4",    layer: "chairs", x: 613, y: 267, w: 31, h: 41, footY: 272, stoolFrontDrop: 12 },
  { id: "S6",    layer: "chairs", x: 708, y: 239, w: 27, h: 46, footY: 245, stoolFrontDrop: 13 },
  { id: "S17",   layer: "seats",  x: 694, y: 254, w: 25, h: 41, footY: 260, stoolFrontDrop: 12 },

  // Back-row table chairs (facing toward camera/table — backrest behind patron, whole chair Y-sorted against walkers)
  { id: "T2_TR", layer: "chairs", x: 321, y: 246, w: 49, h: 65, footY: 284 },
  { id: "T2_TL", layer: "chairs", x: 251, y: 250, w: 53, h: 73, footY: 286,
    clipPoly: [[251,250],[304,250],[304,323],[281,323],[280.5,314.6],[273.5,311.7],[270,304.7],[265.8,304.1],[259.9,305.9],[251,305.9]] },
  { id: "T3_TR", layer: "chairs", x: 470, y: 294, w: 49, h: 67, footY: 329 },
  { id: "T3_TL", layer: "chairs", x: 397, y: 299, w: 51, h: 69, footY: 330 },
  { id: "T1_TR", layer: "chairs", x: 234, y: 297, w: 54, h: 71, footY: 343,
    clipPoly: [[234,305.9],[259.9,305.9],[265.8,304.1],[270,304.7],[273.5,311.7],[280.5,314.6],[288,314.6],[288,368],[234,368]] },
  { id: "T1_TL", layer: "chairs", x: 155, y: 308, w: 51, h: 66, footY: 349 },

  // Front-row table chair seat cushions (IN FRONT OF table, BEHIND patron sitting on them)
  { id: "T2_BR", layer: "seats",  x: 340, y: 290, w: 38, h: 45, footY: 305 },
  { id: "T3_BR", layer: "seats",  x: 493, y: 344, w: 41, h: 44, footY: 358 },
  { id: "T3_BL", layer: "seats",  x: 405, y: 335, w: 43, h: 62, footY: 360 },
  { id: "T1_BR", layer: "seats",  x: 234, y: 336, w: 44, h: 62, footY: 364 },
  { id: "C17",   layer: "seats",  x: 157, y: 340, w: 43, h: 59, footY: 369 },

  // Front-row table chair tall backrests & armrests (IN FRONT OF patron sitting on them!)
  { id: "T2_BR", layer: "backs",  x: 339, y: 274, w: 49, h: 64, footY: 311 },
  { id: "T3_BR", layer: "backs",  x: 491, y: 327, w: 52, h: 66, footY: 364 },
  { id: "T3_BL", layer: "backs",  x: 398, y: 332, w: 50, h: 67, footY: 366 },
  { id: "T1_BR", layer: "backs",  x: 234, y: 332, w: 52, h: 68, footY: 370 },
  { id: "C17",   layer: "backs",  x: 150, y: 338, w: 50, h: 68, footY: 375 }
];

const SPRITE_RENDER_CFG = {
  renderHeight: 96, // Upscaled ~1.42x across Taproom & Sanctum for authentic Octopath / Chrono Trigger character scale!
  hipOffset: 15,
  stoolHipOffset: 15, // Perches barstool patrons cleanly on top of stool cushions with zero stool rim clipping!
  chairHipOffset: 25, // Tucks back-row seated patrons firmly onto chair seat cushions without floating!
  frontChairHipOffset: 13, // Keeps front-row chair patrons & soldiers seated high and clear above front backrests!
  reducedEffects: false,
  sheetOverrides: {}
};

// Integrated hand-mapped coordinates (v15: front chairs elevated cleanly above backrests + off-stage standing spots!)
const DEFAULT_MAP_COORDS = {
  coordsVersion: 15,
  door: { x: 375, y: 441 },
  barkeepHome: { x: 536, y: 268, clock: 6 },
  barTap: { x: 565, y: 237 },
  stageCenter: { x: 836, y: 336 },
  roomCenter: { x: 480, y: 285 },
  bandPerformers: [
    { id: "BAND_1", x: 798, y: 338, clock: 8 },
    { id: "BAND_2", x: 852, y: 320, clock: 7 },
    { id: "BAND_3", x: 900, y: 348, clock: 9 }
  ],
  waypoints: [
    { id: "N1",     x: 375, y: 441 }, // Main entry mat
    { id: "N2",     x: 354, y: 392 }, // Open floor between T1 & T3 (well clear of both!)
    { id: "N4",     x: 274, y: 420 }, // Open south aisle below T1
    { id: "N5",     x: 168, y: 412 }, // Open southwest corner below C17
    { id: "N6",     x: 298, y: 334 }, // Gap between T1_TR & T2_TL
    { id: "N7",     x: 204, y: 318 }, // Above T1_TL
    { id: "N_MID",  x: 394, y: 320 }, // Open lane between T2_BR & T3_TL
    { id: "N_BAR1", x: 445, y: 304 }, // Bar-front walkway cleanly below S1 legs (y=291)
    { id: "N_BAR2", x: 508, y: 309 }, // Bar-front walkway cleanly below S2 legs (y=295) & behind T3_TR (footY=329)
    { id: "N_BAR3", x: 574, y: 317 }, // Wide open floor cleanly below S3 legs (y=302)
    { id: "N_BAR4", x: 632, y: 323 }, // Wide open floor cleanly below S4 legs (y=308)
    { id: "N11",    x: 742, y: 314 }, // East bar return cleanly below S17/S6 legs (y=295)
    { id: "N17",    x: 446, y: 422 }, // Open south aisle below T3_BL
    { id: "N18",    x: 560, y: 416 }, // Open southeast aisle below T3_BR
    { id: "N13",    x: 616, y: 380 }, // Wide open hardwood highway east of T3
    { id: "N_T3E",  x: 564, y: 336 }  // Clean east entry to T3_TR (no table clip!)
  ],
  edges: [
    // Entry & wide-open East Highway to Bar (zero table/chair overlaps!)
    ["N1", "N17"], ["N17", "N18"], ["N18", "N13"],
    ["N13", "N_T3E"], ["N_T3E", "N_BAR3"],
    ["N13", "N_BAR4"], ["N13", "N11"],
    // Continuous Bar-Front Aisle (strictly in open floor above T3 and below stools)
    ["N_BAR1", "N_BAR2"], ["N_BAR2", "N_BAR3"], ["N_BAR3", "N_BAR4"], ["N_BAR4", "N11"],
    // Left-side Table Aisles (T1, T2, T3_TL — cleanly separated from T3!)
    ["N1", "N2"], ["N1", "N4"], ["N2", "N4"], ["N4", "N5"],
    ["N2", "N6"], ["N6", "N7"], ["N2", "N_MID"]
  ],
  // 30 Drinking Locations (6 Barstools + 11 Table Chairs + 13 Open-Floor Standing Spots for bustling Triple Guest crowds!)
  seats: [
    // Seated Barstools & Tables (faster progressive unlock for 12-week pacing)
    { id: "S1",    type: "stool", reqLv: 1, seatX: 447, seatY: 258, approachX: 447, approachY: 304, clock: 12 },
    { id: "S2",    type: "stool", reqLv: 1, seatX: 509, seatY: 262, approachX: 509, approachY: 309, clock: 12 },
    { id: "S3",    type: "stool", reqLv: 1, seatX: 567, seatY: 270, approachX: 574, approachY: 317, clock: 12 },
    { id: "S4",    type: "stool", reqLv: 1, seatX: 628, seatY: 274, approachX: 632, approachY: 323, clock: 12 },
    { id: "T1_TL", type: "chair", reqLv: 1, seatX: 184, seatY: 351, approachX: 204, approachY: 318, clock: 4  },
    { id: "T1_TR", type: "chair", reqLv: 1, seatX: 255, seatY: 345, approachX: 298, approachY: 334, clock: 8  },
    { id: "T2_TL", type: "chair", reqLv: 1, seatX: 283, seatY: 288, approachX: 298, approachY: 334, clock: 4  },
    { id: "T2_TR", type: "chair", reqLv: 1, seatX: 344, seatY: 286, approachX: 394, approachY: 320, clock: 8  },
    { id: "T3_TL", type: "chair", reqLv: 2, seatX: 427, seatY: 332, approachX: 394, approachY: 320, clock: 4  },
    { id: "T3_TR", type: "chair", reqLv: 2, seatX: 491, seatY: 331, approachX: 564, approachY: 336, clock: 8  },
    { id: "S17",   type: "stool", reqLv: 2, seatX: 707, seatY: 262, approachX: 742, approachY: 314, clock: 9  },
    { id: "S6",    type: "stool", reqLv: 2, seatX: 720, seatY: 247, approachX: 742, approachY: 314, clock: 9  },
    { id: "T1_BR", type: "chair", reqLv: 2, frontChair: true, seatX: 263, seatY: 366, approachX: 354, approachY: 392, clock: 10 },
    { id: "T2_BR", type: "chair", reqLv: 2, frontChair: true, seatX: 362, seatY: 307, approachX: 394, approachY: 320, clock: 10 },
    { id: "T3_BL", type: "chair", reqLv: 3, frontChair: true, seatX: 425, seatY: 362, approachX: 446, approachY: 422, clock: 2  },
    { id: "T3_BR", type: "chair", reqLv: 3, frontChair: true, seatX: 518, seatY: 360, approachX: 560, approachY: 416, clock: 10 },
    { id: "C17",   type: "chair", reqLv: 3, frontChair: true, hipAdj: -3, seatX: 174, seatY: 371, approachX: 168, approachY: 412, clock: 12 },
    // 13 Standing Drinking Locations (progressive unlock from Renown I -> V — all cleanly off the stage!)
    { id: "ST_BAR_L",  type: "standing", reqLv: 1, seatX: 398, seatY: 300, approachX: 432, approachY: 312, clock: 2  },
    { id: "ST_BAR_E1", type: "standing", reqLv: 1, seatX: 650, seatY: 320, approachX: 632, approachY: 328, clock: 11 },
    { id: "ST_BAR_E2", type: "standing", reqLv: 2, seatX: 696, seatY: 304, approachX: 684, approachY: 326, clock: 10 },
    { id: "ST_HRTH_1", type: "standing", reqLv: 2, seatX: 282, seatY: 416, approachX: 334, approachY: 412, clock: 10 },
    { id: "ST_HRTH_2", type: "standing", reqLv: 3, seatX: 378, seatY: 352, approachX: 394, approachY: 320, clock: 8  },
    { id: "ST_HRTH_3", type: "standing", reqLv: 4, seatX: 214, seatY: 422, approachX: 280, approachY: 422, clock: 1  },
    { id: "ST_FLR_1",  type: "standing", reqLv: 3, seatX: 316, seatY: 364, approachX: 354, approachY: 392, clock: 4  },
    { id: "ST_FLR_2",  type: "standing", reqLv: 3, seatX: 584, seatY: 342, approachX: 564, approachY: 336, clock: 10 },
    { id: "ST_FLR_3",  type: "standing", reqLv: 4, seatX: 636, seatY: 364, approachX: 616, approachY: 380, clock: 9  },
    { id: "ST_FLR_4",  type: "standing", reqLv: 4, seatX: 572, seatY: 410, approachX: 560, approachY: 416, clock: 11 },
    { id: "ST_STG_1",  type: "standing", reqLv: 5, seatX: 676, seatY: 384, approachX: 616, approachY: 380, clock: 3  },
    { id: "ST_STG_2",  type: "standing", reqLv: 5, seatX: 704, seatY: 420, approachX: 616, approachY: 380, clock: 2  },
    { id: "ST_STG_3",  type: "standing", reqLv: 5, seatX: 630, seatY: 422, approachX: 560, approachY: 416, clock: 2  }
  ],
  // 20 Guild Floor Slots — G_01 seats Vespera on the Back Booth Bench; G_02 & G_03 seat heroes on the Left & Right Side Booth Benches!
  guildSlots: [
    { id: "G_01", zone: "Guild Booth (Vespera)", x: 822, y: 232, clock: 6,  lookMode: "fixed", seated: true },
    { id: "G_02", zone: "Guild Booth Left Bench", x: 784, y: 241, clock: 4,  lookMode: "fixed", seated: true },
    { id: "G_03", zone: "Guild Booth Right Bench",x: 856, y: 241, clock: 8,  lookMode: "fixed", seated: true },
    { id: "G_04", zone: "Stage South",           x: 685, y: 348, clock: 3,  lookMode: "stage_when_active" },
    { id: "G_05", zone: "Hearth Mantle",         x: 289, y: 204, clock: 5,  lookMode: "fixed" },
    { id: "G_06", zone: "Booth Lookout",         x: 842, y: 266, clock: 8,  lookMode: "stage_when_active" },
    { id: "G_07", zone: "Hearth Rug",            x: 242, y: 314, clock: 8,  lookMode: "center" },
    { id: "G_08", zone: "Hearth South L",        x: 222, y: 414, clock: 2,  lookMode: "center" },
    { id: "G_09", zone: "Hearth South R",        x: 274, y: 420, clock: 11, lookMode: "center" },
    { id: "G_10", zone: "Hearth Aisle",          x: 368, y: 334, clock: 4,  lookMode: "stage_when_active" },
    { id: "G_11", zone: "Stage Front L",         x: 628, y: 418, clock: 2,  lookMode: "stage_when_active" },
    { id: "G_12", zone: "Stage Front R",         x: 687, y: 422, clock: 2,  lookMode: "stage_when_active" },
    { id: "G_13", zone: "Hearth Upper",          x: 247, y: 204, clock: 4,  lookMode: "fixed" },
    { id: "G_14", zone: "Bar East L",            x: 701, y: 315, clock: 4,  lookMode: "center" },
    { id: "G_15", zone: "Stage North",           x: 790, y: 298, clock: 5,  lookMode: "stage_when_active" },
    { id: "G_16", zone: "Bar Corner Post",       x: 760, y: 306, clock: 5,  lookMode: "stage_when_active" },
    { id: "G_17", zone: "Floor Watch L",         x: 726, y: 372, clock: 3,  lookMode: "center" },
    { id: "G_18", zone: "Floor Watch R",         x: 749, y: 405, clock: 2,  lookMode: "center" },
    { id: "G_19", zone: "Lower Right Alcove L",  x: 799, y: 432, clock: 12, lookMode: "stage_when_active" },
    { id: "G_20", zone: "Lower Right Alcove R",  x: 851, y: 432, clock: 12, lookMode: "stage_when_active" }
  ],
  // 5 Upstairs Balcony Landing Slots (Render behind Railing.png in Taproom)
  societySlots: [
    { id: "SS_01", x: 459, y: 107, clock: 5 },
    { id: "SS_02", x: 508, y: 114, clock: 5 },
    { id: "SS_03", x: 548, y: 115, clock: 6 },
    { id: "SS_04", x: 614, y: 118, clock: 6 },
    { id: "SS_05", x: 674, y: 123, clock: 7 }
  ],
  // Courtyard Mapped Anchors, Workstations & 6 Horse Stalls
  courtyard: {
    door: { x: 418, y: 299 },
    vesperaStatue: { x: 588, y: 320 },
    gardenSlots: [
      { id: "HERB_1", x: 96,  y: 266, clock: 4  },
      { id: "HERB_2", x: 256, y: 334, clock: 12 },
      { id: "HERB_3", x: 326, y: 326, clock: 5  }
    ],
    forgeSlot: { id: "FORGE_1", x: 190, y: 296, clock: 2 },
    stableSlots: [
      { id: "STABLE_1", x: 682, y: 302, clock: 2  },
      { id: "STABLE_2", x: 752, y: 312, clock: 10 }
    ],
    horseSlots: [
      { id: "HORSE_1", x: 658, y: 344, clock: 4  },
      { id: "HORSE_2", x: 786, y: 332, clock: 8  },
      { id: "HORSE_3", x: 584, y: 350, clock: 4  },
      { id: "HORSE_4", x: 722, y: 348, clock: 8  },
      { id: "HORSE_5", x: 518, y: 356, clock: 4  },
      { id: "HORSE_6", x: 842, y: 340, clock: 8  }
    ]
  },
  // 5 Inner Circle Council Seats inside Upstairs Secret_Society_Room (front COUNCIL_4/5 tucked behind Sanctum_ChairBacks!)
  sanctumCouncil: [
    { id: "COUNCIL_1", x: 478, y: 318, clock: 6,  scale: 1.48 },
    { id: "COUNCIL_2", x: 350, y: 328, clock: 4,  scale: 1.50 },
    { id: "COUNCIL_3", x: 604, y: 328, clock: 8,  scale: 1.50 },
    { id: "COUNCIL_4", x: 318, y: 416, clock: 2,  scale: 1.56 },
    { id: "COUNCIL_5", x: 632, y: 416, clock: 10, scale: 1.56 }
  ],
  fallenCandles: [
    { id: "CANDLE_01", x: 678, y: 240 },
    { id: "CANDLE_02", x: 711, y: 240 },
    { id: "CANDLE_03", x: 696, y: 248 },
    { id: "CANDLE_04", x: 721, y: 248 },
    { id: "CANDLE_05", x: 742, y: 246 },
    { id: "CANDLE_06", x: 753, y: 256 },
    { id: "CANDLE_07", x: 766, y: 256 },
    { id: "CANDLE_08", x: 739, y: 258 },
    { id: "CANDLE_09", x: 774, y: 262 },
    { id: "CANDLE_10", x: 726, y: 253 }
  ]
};
