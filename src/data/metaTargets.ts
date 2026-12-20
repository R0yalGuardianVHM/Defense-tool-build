import {
  BuffInputs,
  DefenseArchetype,
  EquipmentConfig,
  GhostingConfig,
  KeepProfile,
  SubGearTier,
  TroopMatrix,
  TroopTier,
  TroopType,
  WallGearSet,
} from '../types/defense';

export const TROOP_TYPES: TroopType[] = ['ground', 'ranged', 'mounted', 'siege'];

export const TROOP_TIERS: TroopTier[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
];

export const KEEP_LEVEL_OPTIONS = [
  36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50,
];

export const TROOP_META: Record<
  TroopType,
  { label: string; short: string; color: string; emblem: string; counters: string; weakTo: string }
> = {
  ground: {
    label: 'Ground',
    short: 'GRD',
    color: '#6c9a7a',
    emblem: './src/assets/images/troop_ground_emblem_1797690590510.jpg',
    counters: 'Ranged',
    weakTo: 'Mounted',
  },
  ranged: {
    label: 'Ranged',
    short: 'RNG',
    color: '#5d8cc4',
    emblem: './src/assets/images/troop_archer_emblem_1797690592302.jpg',
    counters: 'Mounted',
    weakTo: 'Ground',
  },
  mounted: {
    label: 'Mounted',
    short: 'MNT',
    color: '#c9a24b',
    emblem: './src/assets/images/troop_mounted_emblem_1797690591284.jpg',
    counters: 'Ground',
    weakTo: 'Ranged',
  },
  siege: {
    label: 'Siege',
    short: 'SGE',
    color: '#b86f58',
    emblem: './src/assets/images/troop_siege_emblem_1797690593133.jpg',
    counters: 'Ranged & Walls',
    weakTo: 'Mounted & High-Tier Siege',
  },
};

export const SUB_GEAR_OPTIONS: Record<
  SubGearTier,
  { label: string; approxPerSubAtkDebuff: number; note: string }
> = {
  none: {
    label: 'None / Starter Gear',
    approxPerSubAtkDebuff: 0,
    note: 'No meaningful enemy debuff set on subordinate city mayors.',
  },
  achaemenidae: {
    label: 'Achaemenidae (6-pc)',
    approxPerSubAtkDebuff: 65,
    note: 'Entry debuff baseline. Upgrade to Parthian all 6 pieces at once to keep the 6-piece bonus.',
  },
  parthian: {
    label: 'Parthian (6-pc, upgraded Achaemenidae)',
    approxPerSubAtkDebuff: 95,
    note: 'Strong mid-to-late debuff set. Next upgrade path is Apollo using Battle-Tested Fragments.',
  },
  apollo: {
    label: 'Apollo (6-pc, upgraded Parthian)',
    approxPerSubAtkDebuff: 135,
    note: 'Peak non-Civ subordinate city debuff set. Verify secondary attributes when evolving from Parthian.',
  },
  mixed_civ: {
    label: 'Apollo + Civilization Debuff Mix',
    approxPerSubAtkDebuff: 155,
    note: 'Endgame setup mixing Apollo pieces with premium Civilization debuff gear without dropping key set bonuses.',
  },
};

export const WALL_GEAR_OPTIONS: Record<
  WallGearSet,
  { label: string; note: string }
> = {
  dragon_ares: {
    label: 'Dragon / Ares',
    note: 'Early-game starter wall gear; transition to Parthian/Apollo or Asura/Civ when possible.',
  },
  imperial_asura: {
    label: 'Imperial / Asura',
    note: 'Strong combat stats for high-tier Ground, Ranged, and Siege walls; pairs well with 1–2 Apollo pieces on Siege/Ground hybrids.',
  },
  achaemenidae_parthian: {
    label: 'Achaemenidae / Parthian',
    note: 'Popular trap/budget wall set combining solid flat-refine slots with extra enemy debuffs.',
  },
  apollo: {
    label: 'Apollo (Upgraded Parthian)',
    note: 'Upgraded Parthian wall setup providing higher base attributes and strong enemy debuffs when full Civ sets are unavailable.',
  },
  koryo_civ: {
    label: 'Koryo / Civilization Set',
    note: 'Meta endgame wall gear (unlocks Advanced Gold Refining + Siege Attack Range pieces).',
  },
  mixed: {
    label: 'Mixed Hybrid (e.g. Asura + Apollo + Civ)',
    note: 'Mixed 2-pc/4-pc hybrid combining Civ range/flat slots with Apollo or Asura set thresholds.',
  },
};

export interface ArchetypeMeta {
  id: DefenseArchetype;
  category: 'T1 Traps' | 'High-Tier Walls' | 'Lean / Ghost';
  name: string;
  shortName: string;
  tagline: string;
  recommendedKeepMin: number;
  recommendedKeepMax: number;
  keepRangeLabel: string;
  description: string;
  flatRefinePriority: string;
  bestFor: string;
  biggestThreat: string;
  keyRequirement: string;
  recommendedPairings: string[];
  primarySources: string[];
}

export const TRUSTED_SOURCES: Array<{
  name: string;
  focus: string;
  url: string;
}> = [
  {
    name: 'TopGameStrategies',
    focus: 'T1 Mounted trap benchmarks, ghosting discipline, Achaemenidae->Parthian->Apollo gear paths, and general pairings.',
    url: 'https://topgamestrategies.com',
  },
  {
    name: 'Empire Build Academy',
    focus: 'Flat vs percentage refine math, K50/T17 scaling, Civ gear range bonuses, and T12+ defense analysis.',
    url: 'https://empirebuildacademy.com',
  },
  {
    name: 'Packsify Guides',
    focus: 'Trap mechanics (Abatis, Stones, Rolling Logs, Fire Arrows) and attrition point-exchange rules.',
    url: 'https://packsify.com',
  },
  {
    name: 'OneChilledGamer',
    focus: 'Wall general specialization tiers (Leo III siege defense, Dewey versatility) and event setups.',
    url: 'https://onechilledgamer.com',
  },
  {
    name: 'LDShop Meta Guides',
    focus: 'K35–K50 defense breakpoints, Achaemenidae->Parthian->Apollo debuff gear guide, and F2P ghosting rules.',
    url: 'https://ldshop.gg',
  },
  {
    name: 'Server 806 Mechanics',
    focus: 'Flat refine vs max-debuff floor math and siege attack range interaction testing.',
    url: 'https://server806.com',
  },
  {
    name: 'r/Evony_TKR Community',
    focus: 'Battle-report tested T11 Siege / T12+ Ranged ratios, Apollo vs Koryo Civ discussions, and micro-layers.',
    url: 'https://www.reddit.com/r/Evony_TKR/',
  },
];

export const ARCHETYPE_INFO: Record<DefenseArchetype, ArchetypeMeta> = {
  t1_mounted_trap: {
    id: 't1_mounted_trap',
    category: 'T1 Traps',
    name: 'T1 Mounted Flat-Refine Trap',
    shortName: 'T1 Mounted Trap',
    tagline: 'K33–K45+ Meta Trap Favorite',
    recommendedKeepMin: 33,
    recommendedKeepMax: 45,
    keepRangeLabel: 'K33–K45',
    description:
      'Relies on a massive T1 Mounted sponge (350M–1B+) backed by T2/T3 depth and boosted by flat Mounted HP/Def/Atk refines. Keeps high-tier Mounted lean (or ghosted) to force negative power trades on attackers.',
    flatRefinePriority: 'Mounted Flat HP > Mounted Flat Defense > Mounted Flat Attack',
    bestFor: 'F2P to mid-spenders tanking solos & rallies without maxed % buffs',
    biggestThreat: 'Maxed K46–K50 T17 rallies & unghosted high-tier Mounted',
    keyRequirement: 'Unified flat Mounted refines on wall gear + Parthian/Apollo sub-city debuffs',
    recommendedPairings: ['Boudica + George Dewey', 'Isaac Brock + George Dewey', 'Leo III + Boudica'],
    primarySources: ['TopGameStrategies', 'Packsify Guides', 'r/Evony_TKR'],
  },
  t1_ground_trap: {
    id: 't1_ground_trap',
    category: 'T1 Traps',
    name: 'T1 Ground Flat-Refine Trap',
    shortName: 'T1 Ground Trap',
    tagline: 'Food-Heavy Alternative Wall',
    recommendedKeepMin: 33,
    recommendedKeepMax: 44,
    keepRangeLabel: 'K33–K44',
    description:
      'Uses hundreds of millions of T1 Ground troops plus T2/T3 infantry depth as the primary meat shield, paired with flat Ground HP/Def refines. Popular for accounts with surplus food or heavy Ground research.',
    flatRefinePriority: 'Ground Flat HP > Ground Flat Defense > Ground Flat Attack',
    bestFor: 'Players with heavy surplus food facing frequent Ranged solo hits',
    biggestThreat: 'Heavy Mounted rallies & K46–K50 T17 cavalry marches',
    keyRequirement: 'Commit fully to flat Ground refines (avoid mixing Mounted flats)',
    recommendedPairings: ['Isaac Brock + George Dewey', 'Tran Hung Dao + Boudica', 'Zachary Taylor + Dewey'],
    primarySources: ['r/Evony_TKR', 'LDShop Meta Guides'],
  },
  hybrid_t1_wall: {
    id: 'hybrid_t1_wall',
    category: 'T1 Traps',
    name: 'Hybrid T1 Mounted & Ground Wall',
    shortName: 'Hybrid T1 Wall',
    tagline: 'Dual Meat Shield Protection',
    recommendedKeepMin: 35,
    recommendedKeepMax: 46,
    keepRangeLabel: 'K35–K46',
    description:
      'Pairs a strong T1 Mounted frontline with a thick T1 Ground secondary wall and healthy T11 Siege / T12+ Ranged kill layers. Smooths out rock-paper-scissors vulnerability against mixed SvS rallies.',
    flatRefinePriority: 'Mounted Flat HP/Def (primary) + high In-City Ground % HP/Def',
    bestFor: 'Growing K35–K46 rally traps transitioning toward balanced tanking',
    biggestThreat: 'Slow to rebuild if sub-city Parthian/Apollo Attack debuffs lag behind keep growth',
    keyRequirement: 'Full 100K+ T2–T10 micro-layers + Parthian/Apollo sub-city gear',
    recommendedPairings: ['Boudica + Isaac Brock', 'Leo III + Boudica', 'George Dewey + Marshall'],
    primarySources: ['Packsify Guides', 'Empire Build Academy', 'r/Evony_TKR'],
  },
  siege_ranged_wall: {
    id: 'siege_ranged_wall',
    category: 'High-Tier Walls',
    name: 'Siege Defense Style (T11–T17)',
    shortName: 'Siege Defense',
    tagline: 'K38–K50 Long-Range Rally Tank',
    recommendedKeepMin: 38,
    recommendedKeepMax: 50,
    keepRangeLabel: 'K38–K50',
    description:
      'Centers on a massive T11 Siege core ("siege bomb" range bracket) backed by deep T12–T17 Siege and Ranged lines. Destroys incoming marches at long range before melee connects.',
    flatRefinePriority: 'In-City % Siege/Ranged + Civ/Koryo Advanced Refines + Apollo/Asura Siege hybrids',
    bestFor: 'High-buff keeps with Civ/Apollo gear, MA 11 Charge/Sweep Mastery, and deep Siege debuffs',
    biggestThreat: 'Under-buffed siege melts against maxed K50 T17 Siege rallies',
    keyRequirement: '+15% Siege Attack Range Civ gear + Siege Range Bonus Lv4 + Apollo sub debuffs',
    recommendedPairings: ['Leo III + George Dewey', 'Leo III + Marshall', 'John of Gaunt + Leo III'],
    primarySources: ['OneChilledGamer', 'Server 806 Mechanics', 'LDShop Meta Guides'],
  },
  ranged_kill_wall: {
    id: 'ranged_kill_wall',
    category: 'High-Tier Walls',
    name: 'Ranged-Heavy Kill Wall',
    shortName: 'Ranged Defense',
    tagline: 'Archer Kill Line Behind T1 Screen',
    recommendedKeepMin: 35,
    recommendedKeepMax: 50,
    keepRangeLabel: 'K35–K50',
    description:
      'Uses T11–T17 Ranged troops as the main damage engine sitting safely behind a controlled T1 Mounted & Ground buffer. Excels at shredding incoming Mounted rallies and poorly layered solo marches.',
    flatRefinePriority: 'Flat Mounted HP/Def on buffer + high In-City % Ranged Attack',
    bestFor: 'Players whose strongest buffs and Civ/Asura gear already focus on Ranged',
    biggestThreat: 'Coordinated Ground rallies if Ground Atk debuff is under-built',
    keyRequirement: 'Ranged Range Bonus Lv4 skill book + Parthian/Apollo Ground & Mounted debuffs',
    recommendedPairings: ['Leo III + Isaac Brock', 'George Dewey + Boudica', 'John of Gaunt + Marshall'],
    primarySources: ['LDShop Meta Guides', 'Empire Build Academy'],
  },
  ground_heavy_keep: {
    id: 'ground_heavy_keep',
    category: 'High-Tier Walls',
    name: 'Ground-Heavy Defense Keep',
    shortName: 'Ground Defense',
    tagline: 'Anti-Ranged Infantry Fortress',
    recommendedKeepMin: 35,
    recommendedKeepMax: 50,
    keepRangeLabel: 'K35–K50',
    description:
      'Anchors defense on thick high-tier Ground (T12–T17) supported by a deep T1–T3 Ground screen and Ranged counter-fire. Built specifically to punish servers dominated by Ranged rallies.',
    flatRefinePriority: 'Ground % HP/Def (K40+) or Flat Ground HP/Def (K35–K39)',
    bestFor: 'Players facing Ranged-heavy servers with strong Ground gear (Asura + Apollo piece) & buffs',
    biggestThreat: 'High-tier T16/T17 Mounted rallies punching through infantry',
    keyRequirement: 'High enemy Mounted Attack debuff + complete micro-layers',
    recommendedPairings: ['Isaac Brock + Marshall', 'Zachary Taylor + Dewey', 'Tran Hung Dao + Brock'],
    primarySources: ['LDShop Meta Guides', 'TopGameStrategies', 'r/Evony_TKR'],
  },
  balanced_keep: {
    id: 'balanced_keep',
    category: 'High-Tier Walls',
    name: 'Balanced Rally Tank',
    shortName: 'Balanced Keep',
    tagline: 'All-Round Mixed-Tier Defense (up to T17)',
    recommendedKeepMin: 36,
    recommendedKeepMax: 50,
    keepRangeLabel: 'K36–K50',
    description:
      'Maintains thick meat shields across T1–T3 Ground and Mounted while developing deep T11–T17 layers across all four troop types. Handles unpredictable mixed SvS and Battlefield rallies well.',
    flatRefinePriority: 'Balanced Mounted/Ground Flat HP + strong In-City % across all 4 types',
    bestFor: 'All-rounders who want consistent survival against every march type up to K50',
    biggestThreat: 'Jack-of-all-trades can get out-traded by maxed specialized K50 T17 rallies',
    keyRequirement: 'Apollo sub-city debuffs across all 4 troop types + both Range Bonus books',
    recommendedPairings: ['Leo III + Isaac Brock', 'Isaac Brock + George Dewey', 'Marshall + Leo III'],
    primarySources: ['TopGameStrategies', 'r/Evony_TKR', 'LDShop Meta Guides'],
  },
  solo_trap: {
    id: 'solo_trap',
    category: 'T1 Traps',
    name: 'Compact Solo Trap',
    shortName: 'Solo Trap',
    tagline: 'Low-Power Bait Keep (~350M–650M)',
    recommendedKeepMin: 30,
    recommendedKeepMax: 38,
    keepRangeLabel: 'K30–K38',
    description:
      'Stays deliberately low power to entice overconfident solo attackers who skip scouting. Relies on a tight T1–T2 Mounted wall, micro 10K–25K layers, and a lean Ranged/Siege counter punch.',
    flatRefinePriority: 'Strict Mounted Flat HP & Defense (keep high tiers lean)',
    bestFor: 'SvS / Battlefield bait players hunting easy positive solo power trades',
    biggestThreat: 'Coordinated alliance rallies — bubble or port immediately',
    keyRequirement: 'Keep total power compact & ghost excess high-tier troops',
    recommendedPairings: ['Boudica + George Dewey', 'Kusunoki + George Dewey'],
    primarySources: ['TopGameStrategies', 'Packsify Guides', 'r/Evony_TKR'],
  },
  ghosting_lean: {
    id: 'ghosting_lean',
    category: 'Lean / Ghost',
    name: 'Ghost-Ready Lean Keep',
    shortName: 'Ghosting Keep',
    tagline: '"Ghost the Weapon, Leave Nothing"',
    recommendedKeepMin: 27,
    recommendedKeepMax: 44,
    keepRangeLabel: 'K27–K44',
    description:
      'Built for F2P and low-spenders avoiding the "too big to ghost, too weak to defend" trap against K45–K50 rallies. Keeps only focused PvP marches that fit cleanly inside your ghosting march capacity.',
    flatRefinePriority: 'Focus refines & gear on your primary offensive march first (not wall gear)',
    bestFor: 'F2P, growing keeps, and rally-joiners facing massive K45–K50 servers',
    biggestThreat: 'Getting caught unghosted without a Truce Agreement',
    keyRequirement: 'Keep total troops below Rally Spot March Size × March Slots + fast presets',
    recommendedPairings: ['Boudica (backup only)', 'George Dewey (backup only)'],
    primarySources: ['LDShop Meta Guides', 'TopGameStrategies', 'r/Evony_TKR'],
  },
};

export const ARCHETYPE_ORDER: DefenseArchetype[] = [
  't1_mounted_trap',
  't1_ground_trap',
  'hybrid_t1_wall',
  'solo_trap',
  'siege_ranged_wall',
  'ranged_kill_wall',
  'ground_heavy_keep',
  'balanced_keep',
  'ghosting_lean',
];

export const TROOP_POWER_BY_TIER: Record<TroopTier, number> = {
  1: 2,
  2: 3,
  3: 5,
  4: 7,
  5: 10,
  6: 14,
  7: 19,
  8: 25,
  9: 32,
  10: 40,
  11: 50,
  12: 62,
  13: 76,
  14: 92,
  15: 112,
  16: 135,
  17: 162,
};

export const BASE_STATS_SAMPLE: Record<
  TroopType,
  { t1: { atk: number; def: number; hp: number }; t14: { atk: number; def: number; hp: number } }
> = {
  ground: {
    t1: { atk: 20, def: 120, hp: 500 },
    t14: { atk: 1200, def: 4800, hp: 16500 },
  },
  ranged: {
    t1: { atk: 80, def: 60, hp: 300 },
    t14: { atk: 3400, def: 2100, hp: 8200 },
  },
  mounted: {
    t1: { atk: 60, def: 100, hp: 480 },
    t14: { atk: 2650, def: 3200, hp: 12800 },
  },
  siege: {
    t1: { atk: 100, def: 40, hp: 200 },
    t14: { atk: 3800, def: 1900, hp: 6900 },
  },
};

export function getMaxUnlockedTier(keepLevel: number): TroopTier {
  if (keepLevel >= 50) return 17;
  if (keepLevel >= 45) return 16;
  if (keepLevel >= 40) return 15;
  if (keepLevel >= 35) return 14;
  if (keepLevel >= 33) return 13;
  if (keepLevel >= 30) return 12;
  return 11;
}

export function getDefaultGhostingConfig(keepLevel: number): GhostingConfig {
  const marchSize =
    keepLevel >= 50
      ? 9_500_000
      : keepLevel >= 45
      ? 7_000_000
      : keepLevel >= 40
      ? 4_200_000
      : keepLevel >= 35
      ? 2_800_000
      : 1_800_000;
  return {
    marchSize,
    marchSlots: keepLevel >= 35 ? 6 : 5,
  };
}

export function getDefaultEquipmentConfig(
  keepLevel: number,
  archetype: DefenseArchetype
): EquipmentConfig {
  return {
    subCities: keepLevel >= 40 ? 9 : keepLevel >= 35 ? 8 : 7,
    subGearTier:
      keepLevel >= 45
        ? 'apollo'
        : keepLevel >= 38
        ? 'parthian'
        : keepLevel >= 33
        ? 'achaemenidae'
        : 'none',
    wallGearSet:
      keepLevel >= 42
        ? 'koryo_civ'
        : keepLevel >= 38
        ? 'apollo'
        : keepLevel >= 34
        ? 'achaemenidae_parthian'
        : 'dragon_ares',
    hasSiegeRangeCivPiece: keepLevel >= 40 && archetype === 'siege_ranged_wall',
  };
}

export function createEmptyTroops(): TroopMatrix {
  const mk = () =>
    TROOP_TIERS.reduce(
      (acc, t) => {
        acc[t] = 0;
        return acc;
      },
      {} as Record<TroopTier, number>
    );
  return {
    ground: mk(),
    ranged: mk(),
    mounted: mk(),
    siege: mk(),
  };
}

function getScaleFactor(keepLevel: number): number {
  if (keepLevel >= 50) return 3.2;
  if (keepLevel >= 46) return 2.55;
  if (keepLevel >= 45) return 2.3;
  if (keepLevel >= 42) return 1.85;
  if (keepLevel >= 40) return 1.5;
  if (keepLevel >= 38) return 1.25;
  if (keepLevel >= 35) return 1;
  if (keepLevel >= 33) return 0.78;
  if (keepLevel >= 30) return 0.58;
  return 0.42;
}

export function getMetaTroopTargets(
  keepLevel: number,
  archetype: DefenseArchetype
): TroopMatrix {
  const maxTier = getMaxUnlockedTier(keepLevel);
  const scale = getScaleFactor(keepLevel);
  const targets = createEmptyTroops();

  for (const tier of TROOP_TIERS) {
    if (tier > maxTier) continue;

    switch (archetype) {
      case 't1_mounted_trap':
        targets.mounted[tier] =
          tier === 1
            ? Math.round(400_000_000 * scale)
            : tier === 2
            ? Math.round(25_000_000 * scale)
            : tier === 3
            ? Math.round(5_000_000 * scale)
            : tier <= 10
            ? Math.round(100_000 * scale)
            : tier <= 13
            ? Math.round(200_000 * scale)
            : Math.round(120_000 * scale);

        targets.ground[tier] =
          tier === 1
            ? Math.round(30_000_000 * scale)
            : tier <= 10
            ? Math.round(100_000 * scale)
            : tier <= 12
            ? Math.round(500_000 * scale)
            : Math.round(1_200_000 * scale);

        targets.ranged[tier] =
          tier <= 10
            ? Math.round(100_000 * scale)
            : tier === 11
            ? Math.round(1_400_000 * scale)
            : tier === 12
            ? Math.round(2_500_000 * scale)
            : Math.round(1_800_000 * scale);

        targets.siege[tier] =
          tier <= 10
            ? Math.round(100_000 * scale)
            : tier === 11
            ? Math.round(2_200_000 * scale)
            : tier === 12
            ? Math.round(900_000 * scale)
            : Math.round(700_000 * scale);
        break;

      case 't1_ground_trap':
        targets.ground[tier] =
          tier === 1
            ? Math.round(380_000_000 * scale)
            : tier === 2
            ? Math.round(25_000_000 * scale)
            : tier === 3
            ? Math.round(5_000_000 * scale)
            : tier <= 10
            ? Math.round(100_000 * scale)
            : Math.round(1_400_000 * scale);

        targets.mounted[tier] =
          tier === 1
            ? Math.round(35_000_000 * scale)
            : tier <= 10
            ? Math.round(100_000 * scale)
            : Math.round(200_000 * scale);

        targets.ranged[tier] =
          tier <= 10
            ? Math.round(100_000 * scale)
            : tier === 12
            ? Math.round(2_400_000 * scale)
            : Math.round(1_600_000 * scale);

        targets.siege[tier] =
          tier <= 10
            ? Math.round(100_000 * scale)
            : tier === 11
            ? Math.round(1_800_000 * scale)
            : Math.round(700_000 * scale);
        break;

      case 'hybrid_t1_wall':
        targets.mounted[tier] =
          tier === 1
            ? Math.round(300_000_000 * scale)
            : tier === 2
            ? Math.round(20_000_000 * scale)
            : tier <= 10
            ? Math.round(120_000 * scale)
            : Math.round(450_000 * scale);

        targets.ground[tier] =
          tier === 1
            ? Math.round(180_000_000 * scale)
            : tier === 2
            ? Math.round(15_000_000 * scale)
            : tier <= 10
            ? Math.round(120_000 * scale)
            : Math.round(1_500_000 * scale);

        targets.ranged[tier] =
          tier <= 10
            ? Math.round(120_000 * scale)
            : tier === 12
            ? Math.round(3_000_000 * scale)
            : Math.round(2_100_000 * scale);

        targets.siege[tier] =
          tier <= 10
            ? Math.round(120_000 * scale)
            : tier === 11
            ? Math.round(2_800_000 * scale)
            : Math.round(1_100_000 * scale);
        break;

      case 'siege_ranged_wall':
        targets.mounted[tier] =
          tier === 1
            ? Math.round(160_000_000 * scale)
            : tier <= 10
            ? Math.round(250_000 * scale)
            : Math.round(900_000 * scale);

        targets.ground[tier] =
          tier === 1
            ? Math.round(50_000_000 * scale)
            : tier <= 10
            ? Math.round(250_000 * scale)
            : Math.round(1_800_000 * scale);

        targets.ranged[tier] =
          tier <= 10
            ? Math.round(300_000 * scale)
            : tier === 11
            ? Math.round(2_800_000 * scale)
            : tier === 12
            ? Math.round(4_500_000 * scale)
            : Math.round(3_800_000 * scale);

        targets.siege[tier] =
          tier <= 10
            ? Math.round(300_000 * scale)
            : tier === 11
            ? Math.round(5_500_000 * scale)
            : tier === 12
            ? Math.round(2_600_000 * scale)
            : Math.round(3_200_000 * scale);
        break;

      case 'ranged_kill_wall':
        targets.mounted[tier] =
          tier === 1
            ? Math.round(220_000_000 * scale)
            : tier === 2
            ? Math.round(12_000_000 * scale)
            : tier <= 10
            ? Math.round(120_000 * scale)
            : Math.round(400_000 * scale);

        targets.ground[tier] =
          tier === 1
            ? Math.round(60_000_000 * scale)
            : tier === 2
            ? Math.round(8_000_000 * scale)
            : tier <= 10
            ? Math.round(120_000 * scale)
            : Math.round(1_400_000 * scale);

        targets.ranged[tier] =
          tier <= 10
            ? Math.round(150_000 * scale)
            : tier === 11
            ? Math.round(2_800_000 * scale)
            : tier === 12
            ? Math.round(4_500_000 * scale)
            : Math.round(3_600_000 * scale);

        targets.siege[tier] =
          tier <= 10
            ? Math.round(120_000 * scale)
            : tier === 11
            ? Math.round(2_200_000 * scale)
            : Math.round(1_000_000 * scale);
        break;

      case 'ground_heavy_keep':
        targets.ground[tier] =
          tier === 1
            ? Math.round(240_000_000 * scale)
            : tier === 2
            ? Math.round(20_000_000 * scale)
            : tier <= 10
            ? Math.round(200_000 * scale)
            : tier <= 12
            ? Math.round(2_200_000 * scale)
            : Math.round(3_600_000 * scale);

        targets.mounted[tier] =
          tier === 1
            ? Math.round(100_000_000 * scale)
            : tier <= 10
            ? Math.round(150_000 * scale)
            : Math.round(600_000 * scale);

        targets.ranged[tier] =
          tier <= 10
            ? Math.round(180_000 * scale)
            : tier === 12
            ? Math.round(3_200_000 * scale)
            : Math.round(2_200_000 * scale);

        targets.siege[tier] =
          tier <= 10
            ? Math.round(150_000 * scale)
            : tier === 11
            ? Math.round(2_400_000 * scale)
            : Math.round(1_100_000 * scale);
        break;

      case 'balanced_keep':
        targets.mounted[tier] =
          tier === 1
            ? Math.round(180_000_000 * scale)
            : tier === 2
            ? Math.round(25_000_000 * scale)
            : tier <= 10
            ? Math.round(250_000 * scale)
            : Math.round(1_200_000 * scale);

        targets.ground[tier] =
          tier === 1
            ? Math.round(60_000_000 * scale)
            : tier === 2
            ? Math.round(10_000_000 * scale)
            : tier <= 10
            ? Math.round(250_000 * scale)
            : tier <= 12
            ? Math.round(1_000_000 * scale)
            : Math.round(2_200_000 * scale);

        targets.ranged[tier] =
          tier <= 10
            ? Math.round(250_000 * scale)
            : tier === 11
            ? Math.round(2_200_000 * scale)
            : tier === 12
            ? Math.round(3_500_000 * scale)
            : Math.round(3_000_000 * scale);

        targets.siege[tier] =
          tier <= 10
            ? Math.round(250_000 * scale)
            : tier === 11
            ? Math.round(3_000_000 * scale)
            : tier === 12
            ? Math.round(1_800_000 * scale)
            : Math.round(1_600_000 * scale);
        break;

      case 'solo_trap':
        targets.mounted[tier] =
          tier === 1
            ? Math.round(220_000_000 * scale)
            : tier === 2
            ? Math.round(8_000_000 * scale)
            : tier <= 10
            ? Math.round(25_000 * scale)
            : Math.round(50_000 * scale);

        targets.ground[tier] =
          tier === 1
            ? Math.round(12_000_000 * scale)
            : tier <= 10
            ? Math.round(25_000 * scale)
            : Math.round(150_000 * scale);

        targets.ranged[tier] =
          tier <= 10
            ? Math.round(25_000 * scale)
            : tier === 11
            ? Math.round(450_000 * scale)
            : Math.round(700_000 * scale);

        targets.siege[tier] =
          tier <= 10
            ? Math.round(25_000 * scale)
            : tier === 11
            ? Math.round(500_000 * scale)
            : Math.round(200_000 * scale);
        break;

      case 'ghosting_lean':
        targets.mounted[tier] =
          tier <= 10
            ? 10_000
            : tier === maxTier
            ? Math.round(1_100_000 * scale)
            : Math.round(150_000 * scale);
        targets.ground[tier] =
          tier <= 10
            ? 10_000
            : tier === maxTier
            ? Math.round(900_000 * scale)
            : Math.round(150_000 * scale);
        targets.ranged[tier] =
          tier <= 10
            ? 10_000
            : tier === maxTier
            ? Math.round(1_300_000 * scale)
            : Math.round(250_000 * scale);
        targets.siege[tier] =
          tier <= 10
            ? 10_000
            : tier === 11
            ? Math.round(500_000 * scale)
            : Math.round(100_000 * scale);
        break;
    }
  }

  return targets;
}

export function getMetaBuffTargets(
  keepLevel: number,
  archetype: DefenseArchetype
): BuffInputs {
  const tierFactor =
    keepLevel >= 50
      ? 2.15
      : keepLevel >= 46
      ? 1.82
      : keepLevel >= 45
      ? 1.65
      : keepLevel >= 42
      ? 1.38
      : keepLevel >= 40
      ? 1.2
      : keepLevel >= 38
      ? 1.06
      : keepLevel >= 35
      ? 0.9
      : keepLevel >= 33
      ? 0.78
      : 0.65;
  const r = (v: number) => Math.round(v * tierFactor);

  if (archetype === 'ghosting_lean') {
    return {
      inCity: {
        ground: { atk: r(450), def: r(450), hp: r(450) },
        ranged: { atk: r(700), def: r(500), hp: r(500) },
        mounted: { atk: r(600), def: r(450), hp: r(450) },
        siege: { atk: r(450), def: r(400), hp: r(400) },
      },
      enemyDebuff: {
        ground: { atk: r(450), def: r(350), hp: r(350) },
        ranged: { atk: r(650), def: r(400), hp: r(400) },
        mounted: { atk: r(550), def: r(350), hp: r(350) },
        siege: { atk: r(450), def: r(300), hp: r(300) },
      },
      flatRefines: {
        ground: { atk: 0, def: 0, hp: 0 },
        ranged: { atk: 0, def: 0, hp: 0 },
        mounted: { atk: 0, def: 0, hp: 0 },
        siege: { atk: 0, def: 0, hp: 0 },
      },
    };
  }

  if (archetype === 't1_ground_trap') {
    return {
      inCity: {
        ground: { atk: r(800), def: r(900), hp: r(950) },
        ranged: { atk: r(1050), def: r(800), hp: r(850) },
        mounted: { atk: r(650), def: r(700), hp: r(750) },
        siege: { atk: r(800), def: r(680), hp: r(680) },
      },
      enemyDebuff: {
        ground: { atk: r(800), def: r(700), hp: r(650) },
        ranged: { atk: r(1050), def: r(750), hp: r(700) },
        mounted: { atk: r(1100), def: r(780), hp: r(720) },
        siege: { atk: r(850), def: r(600), hp: r(550) },
      },
      flatRefines: {
        ground: { atk: r(4600), def: r(4800), hp: r(6000) },
        ranged: { atk: 0, def: 0, hp: 0 },
        mounted: { atk: 0, def: 0, hp: 0 },
        siege: { atk: 0, def: 0, hp: 0 },
      },
    };
  }

  if (archetype === 't1_mounted_trap' || archetype === 'solo_trap') {
    return {
      inCity: {
        ground: { atk: r(750), def: r(850), hp: r(900) },
        ranged: { atk: r(1050), def: r(800), hp: r(850) },
        mounted: { atk: r(700), def: r(750), hp: r(850) },
        siege: { atk: r(850), def: r(700), hp: r(700) },
      },
      enemyDebuff: {
        ground: { atk: r(800), def: r(700), hp: r(650) },
        ranged: { atk: r(1050), def: r(750), hp: r(700) },
        mounted: { atk: r(950), def: r(700), hp: r(650) },
        siege: { atk: r(950), def: r(650), hp: r(600) },
      },
      flatRefines: {
        ground: { atk: 0, def: 0, hp: 0 },
        ranged: { atk: 0, def: 0, hp: 0 },
        mounted: { atk: r(4800), def: r(4800), hp: r(6200) },
        siege: { atk: 0, def: 0, hp: 0 },
      },
    };
  }

  if (archetype === 'siege_ranged_wall') {
    return {
      inCity: {
        ground: { atk: r(950), def: r(1150), hp: r(1150) },
        ranged: { atk: r(1550), def: r(1150), hp: r(1200) },
        mounted: { atk: r(900), def: r(950), hp: r(1050) },
        siege: { atk: r(1550), def: r(1150), hp: r(1100) },
      },
      enemyDebuff: {
        ground: { atk: r(1000), def: r(850), hp: r(800) },
        ranged: { atk: r(1300), def: r(950), hp: r(850) },
        mounted: { atk: r(1150), def: r(850), hp: r(800) },
        siege: { atk: r(1250), def: r(900), hp: r(800) },
      },
      flatRefines: {
        ground: { atk: 0, def: 0, hp: 0 },
        ranged: { atk: 0, def: 0, hp: 0 },
        mounted: { atk: r(2200), def: r(2200), hp: r(3000) },
        siege: { atk: r(1800), def: 0, hp: 0 },
      },
    };
  }

  if (archetype === 'ranged_kill_wall') {
    return {
      inCity: {
        ground: { atk: r(850), def: r(950), hp: r(1000) },
        ranged: { atk: r(1450), def: r(1050), hp: r(1100) },
        mounted: { atk: r(800), def: r(850), hp: r(900) },
        siege: { atk: r(1050), def: r(850), hp: r(850) },
      },
      enemyDebuff: {
        ground: { atk: r(1050), def: r(850), hp: r(750) },
        ranged: { atk: r(1150), def: r(850), hp: r(750) },
        mounted: { atk: r(1100), def: r(800), hp: r(750) },
        siege: { atk: r(950), def: r(700), hp: r(650) },
      },
      flatRefines: {
        ground: { atk: 0, def: 0, hp: 0 },
        ranged: { atk: 0, def: 0, hp: 0 },
        mounted: { atk: r(3200), def: r(3600), hp: r(4800) },
        siege: { atk: 0, def: 0, hp: 0 },
      },
    };
  }

  if (archetype === 'ground_heavy_keep') {
    return {
      inCity: {
        ground: { atk: r(1200), def: r(1300), hp: r(1350) },
        ranged: { atk: r(1150), def: r(900), hp: r(950) },
        mounted: { atk: r(800), def: r(850), hp: r(900) },
        siege: { atk: r(950), def: r(800), hp: r(800) },
      },
      enemyDebuff: {
        ground: { atk: r(900), def: r(750), hp: r(700) },
        ranged: { atk: r(1150), def: r(850), hp: r(750) },
        mounted: { atk: r(1200), def: r(900), hp: r(820) },
        siege: { atk: r(950), def: r(700), hp: r(650) },
      },
      flatRefines: {
        ground: { atk: r(2800), def: r(3400), hp: r(4400) },
        ranged: { atk: 0, def: 0, hp: 0 },
        mounted: { atk: 0, def: 0, hp: 0 },
        siege: { atk: 0, def: 0, hp: 0 },
      },
    };
  }

  return {
    inCity: {
      ground: { atk: r(900), def: r(1000), hp: r(1050) },
      ranged: { atk: r(1250), def: r(950), hp: r(1000) },
      mounted: { atk: r(850), def: r(900), hp: r(950) },
      siege: { atk: r(1100), def: r(850), hp: r(850) },
    },
    enemyDebuff: {
      ground: { atk: r(900), def: r(750), hp: r(700) },
      ranged: { atk: r(1150), def: r(850), hp: r(750) },
      mounted: { atk: r(1050), def: r(800), hp: r(750) },
      siege: { atk: r(950), def: r(700), hp: r(650) },
    },
    flatRefines: {
      ground: { atk: 0, def: 0, hp: 0 },
      ranged: { atk: 0, def: 0, hp: 0 },
      mounted: { atk: r(3800), def: r(3800), hp: r(5000) },
      siege: { atk: 0, def: 0, hp: 0 },
    },
  };
}

export const STARTER_PRESETS: KeepProfile[] = [
  {
    id: 'preset-k35-trap',
    name: 'K35 T1 Mounted Trap',
    keepLevel: 35,
    archetype: 't1_mounted_trap',
    updatedAt: new Date().toISOString(),
    mainGeneral: {
      generalId: 'boudica',
      ascendedStars: 3,
      specialties: ['gold', 'purple', 'blue', 'orange'],
      covenantPartnersOwned: ['Richard I', 'Dewey'],
      covenantTierOverride: null,
      skillBookIds: ['ranged_range_bonus', 'mounted_atk', 'siege_range_bonus'],
    },
    assistantGeneral: {
      generalId: 'dewey',
      ascendedStars: 0,
      specialties: ['orange', 'purple', 'blue', 'none'],
      covenantPartnersOwned: [],
      covenantTierOverride: null,
      skillBookIds: ['mounted_hp', 'ranged_atk', 'ground_hp'],
    },
    troops: (() => {
      const m = createEmptyTroops();
      Object.assign(m.mounted, {
        1: 185_000_000, 2: 6_500_000, 3: 80_000, 4: 80_000, 5: 0, 6: 65_000,
        7: 80_000, 8: 80_000, 9: 80_000, 10: 80_000, 11: 220_000, 12: 680_000,
        13: 540_000, 14: 480_000,
      });
      Object.assign(m.ground, {
        1: 12_000_000, 2: 100_000, 3: 100_000, 4: 100_000, 5: 100_000, 6: 100_000,
        7: 100_000, 8: 100_000, 9: 0, 10: 100_000, 11: 350_000, 12: 400_000,
        13: 650_000, 14: 580_000,
      });
      Object.assign(m.ranged, {
        1: 100_000, 2: 100_000, 3: 100_000, 4: 100_000, 5: 100_000, 6: 100_000,
        7: 100_000, 8: 100_000, 9: 100_000, 10: 100_000, 11: 950_000,
        12: 1_800_000, 13: 1_250_000, 14: 1_100_000,
      });
      Object.assign(m.siege, {
        1: 100_000, 2: 100_000, 3: 100_000, 4: 100_000, 5: 0, 6: 100_000,
        7: 100_000, 8: 100_000, 9: 100_000, 10: 100_000, 11: 1_100_000,
        12: 650_000, 13: 520_000, 14: 380_000,
      });
      return m;
    })(),
    buffs: {
      inCity: {
        ground: { atk: 590, def: 640, hp: 680 },
        ranged: { atk: 810, def: 620, hp: 660 },
        mounted: { atk: 560, def: 600, hp: 690 },
        siege: { atk: 610, def: 520, hp: 510 },
      },
      enemyDebuff: {
        ground: { atk: 620, def: 510, hp: 480 },
        ranged: { atk: 740, def: 580, hp: 520 },
        mounted: { atk: 690, def: 540, hp: 500 },
        siege: { atk: 580, def: 440, hp: 410 },
      },
      flatRefines: {
        ground: { atk: 0, def: 0, hp: 0 },
        ranged: { atk: 420, def: 0, hp: 0 },
        mounted: { atk: 2850, def: 3120, hp: 3640 },
        siege: { atk: 0, def: 0, hp: 0 },
      },
    },
    ghosting: getDefaultGhostingConfig(35),
    equipment: {
      subCities: 8,
      subGearTier: 'achaemenidae',
      wallGearSet: 'achaemenidae_parthian',
      hasSiegeRangeCivPiece: false,
    },
  },
  {
    id: 'preset-k35-ground-trap',
    name: 'K35 T1 Ground Trap',
    keepLevel: 35,
    archetype: 't1_ground_trap',
    updatedAt: new Date().toISOString(),
    mainGeneral: {
      generalId: 'isaac_brock',
      ascendedStars: 4,
      specialties: ['gold', 'orange', 'purple', 'orange'],
      covenantPartnersOwned: ['Tecumseh', 'Dewey'],
      covenantTierOverride: null,
      skillBookIds: ['ranged_range_bonus', 'ground_hp', 'ground_def'],
    },
    assistantGeneral: {
      generalId: 'dewey',
      ascendedStars: 0,
      specialties: ['orange', 'purple', 'blue', 'none'],
      covenantPartnersOwned: [],
      covenantTierOverride: null,
      skillBookIds: ['siege_range_bonus', 'mounted_hp', 'ranged_def'],
    },
    troops: getMetaTroopTargets(35, 't1_ground_trap'),
    buffs: getMetaBuffTargets(35, 't1_ground_trap'),
    ghosting: getDefaultGhostingConfig(35),
    equipment: getDefaultEquipmentConfig(35, 't1_ground_trap'),
  },
  {
    id: 'preset-k38-hybrid-t1',
    name: 'K38 Hybrid T1 Wall',
    keepLevel: 38,
    archetype: 'hybrid_t1_wall',
    updatedAt: new Date().toISOString(),
    mainGeneral: {
      generalId: 'boudica',
      ascendedStars: 5,
      specialties: ['gold', 'gold', 'orange', 'gold'],
      covenantPartnersOwned: ['Richard I', 'King Arthur', 'Dewey'],
      covenantTierOverride: null,
      skillBookIds: ['ranged_range_bonus', 'siege_range_bonus', 'ground_hp'],
    },
    assistantGeneral: {
      generalId: 'isaac_brock',
      ascendedStars: 0,
      specialties: ['gold', 'orange', 'purple', 'orange'],
      covenantPartnersOwned: [],
      covenantTierOverride: null,
      skillBookIds: ['mounted_hp', 'mounted_def', 'ranged_def'],
    },
    troops: getMetaTroopTargets(38, 'hybrid_t1_wall'),
    buffs: getMetaBuffTargets(38, 'hybrid_t1_wall'),
    ghosting: getDefaultGhostingConfig(38),
    equipment: getDefaultEquipmentConfig(38, 'hybrid_t1_wall'),
  },
  {
    id: 'preset-k33-solo-trap',
    name: 'K33 Compact Solo Trap',
    keepLevel: 33,
    archetype: 'solo_trap',
    updatedAt: new Date().toISOString(),
    mainGeneral: {
      generalId: 'boudica',
      ascendedStars: 3,
      specialties: ['orange', 'purple', 'blue', 'purple'],
      covenantPartnersOwned: ['Dewey'],
      covenantTierOverride: null,
      skillBookIds: ['ranged_range_bonus', 'mounted_atk', 'ground_hp'],
    },
    assistantGeneral: {
      generalId: 'kusunoki',
      ascendedStars: 0,
      specialties: ['purple', 'blue', 'blue', 'none'],
      covenantPartnersOwned: [],
      covenantTierOverride: null,
      skillBookIds: ['mounted_hp', 'ranged_atk', 'siege_range_bonus'],
    },
    troops: getMetaTroopTargets(33, 'solo_trap'),
    buffs: getMetaBuffTargets(33, 'solo_trap'),
    ghosting: getDefaultGhostingConfig(33),
    equipment: getDefaultEquipmentConfig(33, 'solo_trap'),
  },
  {
    id: 'preset-k40-siege',
    name: 'K40 Siege Defense Wall',
    keepLevel: 40,
    archetype: 'siege_ranged_wall',
    updatedAt: new Date().toISOString(),
    mainGeneral: {
      generalId: 'leo_iii',
      ascendedStars: 5,
      specialties: ['gold', 'gold', 'gold', 'gold'],
      covenantPartnersOwned: ['Theodora', 'Justinian I', 'Basil II'],
      covenantTierOverride: null,
      skillBookIds: ['siege_range_bonus', 'ranged_range_bonus', 'mounted_hp'],
    },
    assistantGeneral: {
      generalId: 'dewey',
      ascendedStars: 0,
      specialties: ['gold', 'gold', 'orange', 'gold'],
      covenantPartnersOwned: [],
      covenantTierOverride: null,
      skillBookIds: ['siege_def', 'ground_hp', 'ranged_hp'],
    },
    troops: getMetaTroopTargets(40, 'siege_ranged_wall'),
    buffs: getMetaBuffTargets(40, 'siege_ranged_wall'),
    ghosting: getDefaultGhostingConfig(40),
    equipment: getDefaultEquipmentConfig(40, 'siege_ranged_wall'),
  },
  {
    id: 'preset-k50-endgame',
    name: 'K50 T17 Siege Wall',
    keepLevel: 50,
    archetype: 'siege_ranged_wall',
    updatedAt: new Date().toISOString(),
    mainGeneral: {
      generalId: 'leo_iii',
      ascendedStars: 5,
      specialties: ['gold', 'gold', 'gold', 'gold'],
      covenantPartnersOwned: ['Theodora', 'Justinian I', 'Basil II'],
      covenantTierOverride: null,
      skillBookIds: ['siege_range_bonus', 'ranged_range_bonus', 'mounted_hp'],
    },
    assistantGeneral: {
      generalId: 'dewey',
      ascendedStars: 0,
      specialties: ['gold', 'gold', 'gold', 'gold'],
      covenantPartnersOwned: [],
      covenantTierOverride: null,
      skillBookIds: ['siege_def', 'ground_hp', 'ranged_hp'],
    },
    troops: getMetaTroopTargets(50, 'siege_ranged_wall'),
    buffs: getMetaBuffTargets(50, 'siege_ranged_wall'),
    ghosting: getDefaultGhostingConfig(50),
    equipment: {
      subCities: 10,
      subGearTier: 'apollo',
      wallGearSet: 'koryo_civ',
      hasSiegeRangeCivPiece: true,
    },
  },
  {
    id: 'preset-k38-ranged',
    name: 'K38 Ranged Defense Keep',
    keepLevel: 38,
    archetype: 'ranged_kill_wall',
    updatedAt: new Date().toISOString(),
    mainGeneral: {
      generalId: 'leo_iii',
      ascendedStars: 4,
      specialties: ['gold', 'orange', 'orange', 'gold'],
      covenantPartnersOwned: ['Theodora', 'Justinian I'],
      covenantTierOverride: null,
      skillBookIds: ['ranged_range_bonus', 'ranged_hp', 'mounted_hp'],
    },
    assistantGeneral: {
      generalId: 'isaac_brock',
      ascendedStars: 0,
      specialties: ['orange', 'gold', 'purple', 'orange'],
      covenantPartnersOwned: [],
      covenantTierOverride: null,
      skillBookIds: ['ranged_def', 'ground_hp', 'siege_range_bonus'],
    },
    troops: getMetaTroopTargets(38, 'ranged_kill_wall'),
    buffs: getMetaBuffTargets(38, 'ranged_kill_wall'),
    ghosting: getDefaultGhostingConfig(38),
    equipment: getDefaultEquipmentConfig(38, 'ranged_kill_wall'),
  },
  {
    id: 'preset-k38-ground',
    name: 'K38 Ground Defense Keep',
    keepLevel: 38,
    archetype: 'ground_heavy_keep',
    updatedAt: new Date().toISOString(),
    mainGeneral: {
      generalId: 'isaac_brock',
      ascendedStars: 5,
      specialties: ['gold', 'orange', 'gold', 'orange'],
      covenantPartnersOwned: ['Tecumseh', 'Andrew Jackson', 'Dewey'],
      covenantTierOverride: null,
      skillBookIds: ['ranged_range_bonus', 'ground_hp', 'ground_def'],
    },
    assistantGeneral: {
      generalId: 'marshall',
      ascendedStars: 0,
      specialties: ['gold', 'orange', 'purple', 'orange'],
      covenantPartnersOwned: [],
      covenantTierOverride: null,
      skillBookIds: ['siege_range_bonus', 'mounted_hp', 'ranged_def'],
    },
    troops: getMetaTroopTargets(38, 'ground_heavy_keep'),
    buffs: getMetaBuffTargets(38, 'ground_heavy_keep'),
    ghosting: getDefaultGhostingConfig(38),
    equipment: getDefaultEquipmentConfig(38, 'ground_heavy_keep'),
  },
  {
    id: 'preset-k38-balanced',
    name: 'K38 Balanced Keep',
    keepLevel: 38,
    archetype: 'balanced_keep',
    updatedAt: new Date().toISOString(),
    mainGeneral: {
      generalId: 'leo_iii',
      ascendedStars: 5,
      specialties: ['gold', 'gold', 'orange', 'gold'],
      covenantPartnersOwned: ['Theodora', 'Justinian I', 'Basil II'],
      covenantTierOverride: null,
      skillBookIds: ['ranged_range_bonus', 'siege_range_bonus', 'mounted_hp'],
    },
    assistantGeneral: {
      generalId: 'isaac_brock',
      ascendedStars: 0,
      specialties: ['gold', 'orange', 'purple', 'orange'],
      covenantPartnersOwned: [],
      covenantTierOverride: null,
      skillBookIds: ['ground_hp', 'ranged_def', 'mounted_def'],
    },
    troops: getMetaTroopTargets(38, 'balanced_keep'),
    buffs: getMetaBuffTargets(38, 'balanced_keep'),
    ghosting: getDefaultGhostingConfig(38),
    equipment: getDefaultEquipmentConfig(38, 'balanced_keep'),
  },
  {
    id: 'preset-k35-ghost',
    name: 'K35 Ghost-Ready Lean Keep',
    keepLevel: 35,
    archetype: 'ghosting_lean',
    updatedAt: new Date().toISOString(),
    mainGeneral: {
      generalId: 'boudica',
      ascendedStars: 1,
      specialties: ['purple', 'blue', 'none', 'none'],
      covenantPartnersOwned: [],
      covenantTierOverride: null,
      skillBookIds: ['ranged_range_bonus', 'mounted_atk', 'ground_hp'],
    },
    assistantGeneral: {
      generalId: 'dewey',
      ascendedStars: 0,
      specialties: ['blue', 'blue', 'none', 'none'],
      covenantPartnersOwned: [],
      covenantTierOverride: null,
      skillBookIds: ['mounted_hp', 'ranged_atk', 'none'],
    },
    troops: getMetaTroopTargets(35, 'ghosting_lean'),
    buffs: getMetaBuffTargets(35, 'ghosting_lean'),
    ghosting: getDefaultGhostingConfig(35),
    equipment: getDefaultEquipmentConfig(35, 'ghosting_lean'),
  },
];
