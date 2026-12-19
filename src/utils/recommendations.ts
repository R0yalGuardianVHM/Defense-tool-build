import {
  getGeneralById,
  getSkillBookById,
  SPECIALTY_MULTIPLIER,
} from '../data/generals';
import {
  ARCHETYPE_INFO,
  BASE_STATS_SAMPLE,
  getMaxUnlockedTier,
  getMetaBuffTargets,
  getMetaTroopTargets,
  TROOP_META,
  TROOP_POWER_BY_TIER,
  TROOP_TIERS,
  TROOP_TYPES,
} from '../data/metaTargets';
import {
  GeneralDef,
  GeneralSlotConfig,
  KeepProfile,
  MatchupRating,
  Recommendation,
  StatBundle,
  StatKey,
  TroopMatrix,
  TroopTier,
  TroopType,
} from '../types/defense';

export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2).replace(/\.00$/, '')}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(abs >= 100_000_000 ? 1 : 2).replace(/\.00?$/, '')}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(abs >= 100_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  return Math.round(value).toLocaleString();
}

export function formatExact(value: number): string {
  return Math.round(value).toLocaleString();
}

export function parseCompactInput(raw: string): number {
  const cleaned = raw.trim().toLowerCase().replace(/[,\s_]/g, '');
  if (!cleaned) return 0;
  const match = cleaned.match(/^(\d*\.?\d+)([kmb])?$/);
  if (!match) {
    const digitsOnly = cleaned.replace(/[^\d]/g, '');
    return digitsOnly ? Number(digitsOnly) : 0;
  }
  const num = parseFloat(match[1]);
  const suffix = match[2];
  if (suffix === 'b') return Math.round(num * 1_000_000_000);
  if (suffix === 'm') return Math.round(num * 1_000_000);
  if (suffix === 'k') return Math.round(num * 1_000);
  return Math.round(num);
}

function addStats(target: StatBundle, source: StatBundle, multiplier = 1) {
  for (const [key, val] of Object.entries(source)) {
    if (typeof val === 'number') {
      const k = key as StatKey;
      target[k] = (target[k] ?? 0) + val * multiplier;
    }
  }
}

export function getEffectiveCovenantTier(config: GeneralSlotConfig, general: GeneralDef): number {
  if (!general.hasCovenant) return 0;
  if (config.covenantTierOverride !== null) {
    return Math.max(0, Math.min(6, config.covenantTierOverride));
  }
  const owned = config.covenantPartnersOwned.length;
  // In Evony, 3 partners scale up to 6 covenant tiers depending on partner upgrades
  if (owned >= 3) return 6;
  if (owned === 2) return 4;
  if (owned === 1) return 2;
  return 0;
}

export interface ConflictItem {
  scope: 'pairing' | 'main_book' | 'assistant_book' | 'duplicate_book';
  message: string;
  slotIndex?: number;
}

export function analyzeGeneralConflicts(
  mainConfig: GeneralSlotConfig,
  assistantConfig: GeneralSlotConfig
): ConflictItem[] {
  const main = getGeneralById(mainConfig.generalId);
  const assistant = getGeneralById(assistantConfig.generalId);
  const conflicts: ConflictItem[] = [];

  if (main.id === assistant.id) {
    conflicts.push({
      scope: 'pairing',
      message: `Cannot pair ${main.name} with another copy of ${main.name}. Choose a distinct assistant general.`,
    });
  }

  if (
    main.incompatibleWith?.includes(assistant.id) ||
    assistant.incompatibleWith?.includes(main.id)
  ) {
    conflicts.push({
      scope: 'pairing',
      message: `${main.name} and ${assistant.name} have a main-skill conflict in Evony. The assistant's main skill will be greyed out.`,
    });
  }

  const overlapMain = main.mainSkillConflicts.filter((c) =>
    assistant.mainSkillConflicts.includes(c)
  );
  if (overlapMain.length > 0 && main.id !== assistant.id) {
    conflicts.push({
      scope: 'pairing',
      message: `Main skill overlap between ${main.name} and ${assistant.name} (${overlapMain
        .map((c) => c.replace(/_/g, ' '))
        .join(', ')}). Verify in-game whether the assistant skill stays highlighted.`,
    });
  }

  const seenGroups = new Map<string, string>();
  const allMainConflicts = new Set(main.mainSkillConflicts);
  const allAssistantConflicts = new Set(assistant.mainSkillConflicts);

  mainConfig.skillBookIds.forEach((bookId, idx) => {
    if (bookId === 'none') return;
    const book = getSkillBookById(bookId);
    if (allMainConflicts.has(book.conflictGroup)) {
      conflicts.push({
        scope: 'main_book',
        slotIndex: idx,
        message: `Main slot ${idx + 1} (${book.name}) conflicts with ${main.name}'s main skill (${main.mainSkillName}).`,
      });
    }
    if (allAssistantConflicts.has(book.conflictGroup)) {
      conflicts.push({
        scope: 'main_book',
        slotIndex: idx,
        message: `Main slot ${idx + 1} (${book.name}) may grey out ${assistant.name}'s main skill.`,
      });
    }
    if (seenGroups.has(book.conflictGroup)) {
      conflicts.push({
        scope: 'duplicate_book',
        slotIndex: idx,
        message: `Duplicate ${book.name} detected. Identical skill books do not stack between Main and Assistant.`,
      });
    } else {
      seenGroups.set(book.conflictGroup, `Main slot ${idx + 1}`);
    }
  });

  assistantConfig.skillBookIds.forEach((bookId, idx) => {
    if (bookId === 'none') return;
    const book = getSkillBookById(bookId);
    if (allAssistantConflicts.has(book.conflictGroup)) {
      conflicts.push({
        scope: 'assistant_book',
        slotIndex: idx,
        message: `Assistant slot ${idx + 1} (${book.name}) conflicts with ${assistant.name}'s main skill.`,
      });
    }
    if (allMainConflicts.has(book.conflictGroup)) {
      conflicts.push({
        scope: 'assistant_book',
        slotIndex: idx,
        message: `Assistant slot ${idx + 1} (${book.name}) conflicts with ${main.name}'s main skill.`,
      });
    }
    if (seenGroups.has(book.conflictGroup)) {
      conflicts.push({
        scope: 'duplicate_book',
        slotIndex: idx,
        message: `Duplicate ${book.name} on Assistant slot ${idx + 1} (already equipped in ${seenGroups.get(
          book.conflictGroup
        )}).`,
      });
    } else {
      seenGroups.set(book.conflictGroup, `Assistant slot ${idx + 1}`);
    }
  });

  return conflicts;
}

export interface GeneralContributionResult {
  totalStats: StatBundle;
  mainStats: StatBundle;
  assistantStats: StatBundle;
  mainCovenantTier: number;
  conflicts: ConflictItem[];
}

export function computeGeneralContributions(
  mainConfig: GeneralSlotConfig,
  assistantConfig: GeneralSlotConfig
): GeneralContributionResult {
  const main = getGeneralById(mainConfig.generalId);
  const assistant = getGeneralById(assistantConfig.generalId);
  const conflicts = analyzeGeneralConflicts(mainConfig, assistantConfig);

  const mainStats: StatBundle = {};
  const assistantStats: StatBundle = {};

  // Main General: Main Skill + Ascension + Specialties + Covenant + Skill Books
  addStats(mainStats, main.mainSkillStats);
  main.ascension.forEach((a) => {
    if (a.star <= mainConfig.ascendedStars) {
      addStats(mainStats, a.stats);
    }
  });
  main.specialties.forEach((spec, idx) => {
    const mult = SPECIALTY_MULTIPLIER[mainConfig.specialties[idx]];
    if (mult > 0) addStats(mainStats, spec.maxStats, mult);
  });
  const mainCovenantTier = getEffectiveCovenantTier(mainConfig, main);
  main.covenantTiers.forEach((cov) => {
    if (cov.tier <= mainCovenantTier) {
      addStats(mainStats, cov.stats);
    }
  });

  const usedGroups = new Set<string>();
  mainConfig.skillBookIds.forEach((bookId) => {
    if (bookId === 'none') return;
    const book = getSkillBookById(bookId);
    if (!main.mainSkillConflicts.includes(book.conflictGroup) && !usedGroups.has(book.conflictGroup)) {
      addStats(mainStats, book.stats);
      usedGroups.add(book.conflictGroup);
    }
  });

  // Assistant General: Main Skill (if compatible) + Specialties + Skill Books ONLY
  // In Evony, Assistant Ascension Stars, Equipment, Refines, and Covenants do NOT apply!
  const pairingBlocked =
    main.id === assistant.id ||
    main.incompatibleWith?.includes(assistant.id) ||
    assistant.incompatibleWith?.includes(main.id);

  if (!pairingBlocked) {
    addStats(assistantStats, assistant.mainSkillStats);
  }
  assistant.specialties.forEach((spec, idx) => {
    const mult = SPECIALTY_MULTIPLIER[assistantConfig.specialties[idx]];
    if (mult > 0) addStats(assistantStats, spec.maxStats, mult);
  });
  assistantConfig.skillBookIds.forEach((bookId) => {
    if (bookId === 'none') return;
    const book = getSkillBookById(bookId);
    if (
      !assistant.mainSkillConflicts.includes(book.conflictGroup) &&
      !main.mainSkillConflicts.includes(book.conflictGroup) &&
      !usedGroups.has(book.conflictGroup)
    ) {
      addStats(assistantStats, book.stats);
      usedGroups.add(book.conflictGroup);
    }
  });

  const totalStats: StatBundle = {};
  addStats(totalStats, mainStats);
  addStats(totalStats, assistantStats);

  return {
    totalStats,
    mainStats,
    assistantStats,
    mainCovenantTier,
    conflicts,
  };
}

export interface TroopSummary {
  totalCount: number;
  totalPower: number;
  byType: Record<TroopType, { count: number; power: number; sharePct: number }>;
  missingLayers: Array<{ troopType: TroopType; tier: TroopTier; target: number }>;
  thinLayers: Array<{ troopType: TroopType; tier: TroopTier; current: number; target: number }>;
  highTierMountedCount: number;
  t1MountedCount: number;
  t1GroundCount: number;
  layerCoveragePct: number;
  totalUnlockedSlots: number;
  filledUnlockedSlots: number;
}

export function computeTroopSummary(
  troops: TroopMatrix,
  keepLevel: number,
  archetype: KeepProfile['archetype']
): TroopSummary {
  const maxTier = getMaxUnlockedTier(keepLevel);
  const targets = getMetaTroopTargets(keepLevel, archetype);

  let totalCount = 0;
  let totalPower = 0;
  const byType: Record<TroopType, { count: number; power: number; sharePct: number }> = {
    ground: { count: 0, power: 0, sharePct: 0 },
    ranged: { count: 0, power: 0, sharePct: 0 },
    mounted: { count: 0, power: 0, sharePct: 0 },
    siege: { count: 0, power: 0, sharePct: 0 },
  };
  const missingLayers: TroopSummary['missingLayers'] = [];
  const thinLayers: TroopSummary['thinLayers'] = [];

  let totalUnlockedSlots = 0;
  let filledUnlockedSlots = 0;

  for (const type of TROOP_TYPES) {
    for (const tier of TROOP_TIERS) {
      const count = Math.max(0, Math.floor(troops[type][tier] || 0));
      const power = count * TROOP_POWER_BY_TIER[tier];
      totalCount += count;
      totalPower += power;
      byType[type].count += count;
      byType[type].power += power;

      if (tier <= maxTier) {
        totalUnlockedSlots += 1;
        if (count > 0) filledUnlockedSlots += 1;
        const target = targets[type][tier];
        if (count === 0 && target > 0) {
          missingLayers.push({ troopType: type, tier, target });
        } else if (target > 0 && count < target * 0.55) {
          thinLayers.push({ troopType: type, tier, current: count, target });
        }
      }
    }
  }

  for (const type of TROOP_TYPES) {
    byType[type].sharePct = totalCount > 0 ? (byType[type].count / totalCount) * 100 : 0;
  }

  const highTierMountedCount = ([12, 13, 14, 15, 16] as TroopTier[]).reduce(
    (sum, tier) => sum + (troops.mounted[tier] || 0),
    0
  );

  return {
    totalCount,
    totalPower,
    byType,
    missingLayers,
    thinLayers,
    highTierMountedCount,
    t1MountedCount: troops.mounted[1] || 0,
    t1GroundCount: troops.ground[1] || 0,
    layerCoveragePct:
      totalUnlockedSlots > 0 ? Math.round((filledUnlockedSlots / totalUnlockedSlots) * 100) : 0,
    totalUnlockedSlots,
    filledUnlockedSlots,
  };
}

export function flatRefineToPercent(
  flatValue: number,
  troopType: TroopType,
  stat: 'atk' | 'def' | 'hp',
  tierSample: 't1' | 't14'
): number {
  const base = BASE_STATS_SAMPLE[troopType][tierSample][stat];
  if (!base || flatValue <= 0) return 0;
  return (flatValue / base) * 100;
}

export function computeMatchups(
  profile: KeepProfile,
  summary: TroopSummary
): MatchupRating[] {
  const targets = getMetaBuffTargets(profile.keepLevel, profile.archetype);
  const b = profile.buffs;
  const maxTier = getMaxUnlockedTier(profile.keepLevel);

  const clamp = (n: number) => Math.max(10, Math.min(98, Math.round(n)));
  const toStatus = (score: number): MatchupRating['status'] =>
    score >= 76 ? 'Strong' : score >= 56 ? 'Moderate' : score >= 36 ? 'Vulnerable' : 'Critical';

  // 1. Incoming Ranged Attack (checks enemy Ranged Atk debuff, Mounted T1 wall + flat HP, high-tier cav exposure, Ground layers)
  const rngDebuffRatio = b.enemyDebuff.ranged.atk / Math.max(1, targets.enemyDebuff.ranged.atk);
  const flatMntHpRatio = b.flatRefines.mounted.hp / Math.max(1, targets.flatRefines.mounted.hp || 4000);
  const t1MntPenalty = summary.t1MountedCount < 100_000_000 && profile.archetype === 't1_mounted_trap' ? -18 : 0;
  const highCavPenalty =
    profile.archetype === 't1_mounted_trap' && summary.highTierMountedCount > 1_200_000 ? -20 : 0;
  const rangedIncomingScore = clamp(
    45 + rngDebuffRatio * 28 + Math.min(1.2, flatMntHpRatio) * 20 + t1MntPenalty + highCavPenalty
  );

  // 2. Incoming Ground Attack (checks enemy Ground Atk debuff, Ranged & Mounted Atk buffs, T1 mounted wall)
  const grdDebuffRatio = b.enemyDebuff.ground.atk / Math.max(1, targets.enemyDebuff.ground.atk);
  const rngAtkRatio = b.inCity.ranged.atk / Math.max(1, targets.inCity.ranged.atk);
  const groundIncomingScore = clamp(
    35 + grdDebuffRatio * 30 + Math.min(1.2, rngAtkRatio) * 25 + (summary.t1MountedCount > 120_000_000 ? 10 : -8)
  );

  // 3. Incoming Mounted Attack (checks enemy Mounted Atk debuff, Ranged/Ground depth, T1-T10 layers)
  const mntDebuffRatio = b.enemyDebuff.mounted.atk / Math.max(1, targets.enemyDebuff.mounted.atk);
  const layerRatio = summary.layerCoveragePct / 100;
  const mountedIncomingScore = clamp(32 + mntDebuffRatio * 32 + layerRatio * 28);

  // 4. Incoming Siege Bomb (checks enemy Siege Atk debuff, own Siege Atk & T11+ Siege volume)
  const sgeDebuffRatio = b.enemyDebuff.siege.atk / Math.max(1, targets.enemyDebuff.siege.atk);
  const ownSgeAtkRatio = b.inCity.siege.atk / Math.max(1, targets.inCity.siege.atk);
  const highSiege = ([11, 12, 13, 14, 15, 16] as TroopTier[])
    .filter((t) => t <= maxTier)
    .reduce((acc, t) => acc + (profile.troops.siege[t] || 0), 0);
  const siegeBonus = highSiege >= 3_500_000 ? 14 : highSiege >= 2_000_000 ? 6 : -10;
  const siegeIncomingScore = clamp(
    30 + sgeDebuffRatio * 30 + Math.min(1.2, ownSgeAtkRatio) * 26 + siegeBonus
  );

  return [
    {
      attackType: 'ranged',
      label: 'vs Ranged Rally',
      status: toStatus(rangedIncomingScore),
      score: rangedIncomingScore,
      reason:
        highCavPenalty < 0
          ? `Over-exposed high-tier Mounted (${formatCompact(summary.highTierMountedCount)}) risks negative power trade.`
          : rngDebuffRatio < 0.8
          ? `Enemy Ranged Atk debuff (-${b.enemyDebuff.ranged.atk}%) is below target (-${targets.enemyDebuff.ranged.atk}%).`
          : `Ranged debuff and Mounted HP wall hold strong against incoming archer marches.`,
    },
    {
      attackType: 'ground',
      label: 'vs Ground Rally',
      status: toStatus(groundIncomingScore),
      score: groundIncomingScore,
      reason:
        grdDebuffRatio < 0.8
          ? `Raise enemy Ground Atk debuff from -${b.enemyDebuff.ground.atk}% toward -${targets.enemyDebuff.ground.atk}%.`
          : `Your Mounted buffer and Ranged counter-fire punish heavy infantry rallies.`,
    },
    {
      attackType: 'mounted',
      label: 'vs Mounted Rally',
      status: toStatus(mountedIncomingScore),
      score: mountedIncomingScore,
      reason:
        summary.missingLayers.length > 0
          ? `${summary.missingLayers.length} missing troop layer${summary.missingLayers.length > 1 ? 's' : ''} let cavalry punch deeper into your Ranged line.`
          : `Complete layering and Mounted debuffs stop cavalry charges early.`,
    },
    {
      attackType: 'siege',
      label: 'vs Siege Bomb',
      status: toStatus(siegeIncomingScore),
      score: siegeIncomingScore,
      reason:
        highSiege < 2_500_000
          ? `Thin T11–T${maxTier} Siege count (${formatCompact(highSiege)}) leaves you vulnerable to long-range siege hits.`
          : sgeDebuffRatio < 0.8
          ? `Boost enemy Siege Atk debuff from -${b.enemyDebuff.siege.atk}% toward -${targets.enemyDebuff.siege.atk}%.`
          : `Strong Siege depth and debuffs neutralize incoming artillery waves.`,
    },
  ];
}

export function generateRecommendations(profile: KeepProfile): Recommendation[] {
  const recs: Recommendation[] = [];
  const main = getGeneralById(profile.mainGeneral.generalId);
  const assistant = getGeneralById(profile.assistantGeneral.generalId);
  const archMeta = ARCHETYPE_INFO[profile.archetype];
  const genEval = computeGeneralContributions(profile.mainGeneral, profile.assistantGeneral);
  const summary = computeTroopSummary(profile.troops, profile.keepLevel, profile.archetype);
  const troopTargets = getMetaTroopTargets(profile.keepLevel, profile.archetype);
  const buffTargets = getMetaBuffTargets(profile.keepLevel, profile.archetype);
  const maxTier = getMaxUnlockedTier(profile.keepLevel);

  const isGhosting = profile.archetype === 'ghosting_lean';
  const isMountedTrap = profile.archetype === 't1_mounted_trap' || profile.archetype === 'solo_trap';
  const isGroundTrap = profile.archetype === 't1_ground_trap';
  const isHybridTrap = profile.archetype === 'hybrid_t1_wall';
  const isSiegeWall = profile.archetype === 'siege_ranged_wall';
  const isRangedWall = profile.archetype === 'ranged_kill_wall';
  const isGroundWall = profile.archetype === 'ground_heavy_keep';

  // --- 0. KEEP LEVEL VS STYLE FIT ---
  if (profile.keepLevel < archMeta.recommendedKeepMin) {
    recs.push({
      id: 'style-keep-low',
      severity: isSiegeWall ? 'critical' : 'high',
      category: 'Troops',
      title: `${archMeta.shortName} typically starts at K${archMeta.recommendedKeepMin}+`,
      summary: `Your keep is K${profile.keepLevel}, below the recommended ${archMeta.keepRangeLabel} range for ${archMeta.name}.`,
      detail: isSiegeWall
        ? 'Siege Defense requires K38–K45+ buffs, +15% Siege Range Civ gear, and heavy sub-city debuffs. Consider Ghost-Ready Lean Keep or T1 Mounted Trap until K38+.'
        : `Building this style early stretches resources thin. Compare options inside the Keep Level & Defense Style picker for a smoother climb.`,
      metricLabel: 'Keep Range',
      currentValue: `K${profile.keepLevel}`,
      targetValue: archMeta.keepRangeLabel,
      sourceBasis: 'LDShop Meta Guides · r/Evony_TKR',
    });
  }

  // --- 0B. GHOST-READY LEAN KEEP SPECIALIZED CHECKS ---
  if (isGhosting) {
    if (summary.totalCount > 25_000_000) {
      recs.push({
        id: 'ghost-too-big',
        severity: 'critical',
        category: 'Troops',
        title: 'Avoid the "too big to ghost, too weak to defend" zone',
        summary: `You have ${formatCompact(summary.totalCount)} total troops inside a Ghost-Ready Lean Keep setup.`,
        detail:
          'When total troops exceed your ghosting march capacity across all slots, enemies can zero your unghosted high-tier troops in SvS or Battlefield. Either trim down to ghostable marches or transition to a T1 Mounted Trap with flat refines.',
        metricLabel: 'Total Troops',
        currentValue: formatCompact(summary.totalCount),
        targetValue: '≤ Ghostable March Cap',
        sourceBasis: 'LDShop Meta Guides · TopGameStrategies',
        actionType: 'open_troops',
        actionLabel: 'Trim Layers',
      });
    } else {
      recs.push({
        id: 'ghost-preset-tip',
        severity: 'optimize',
        category: 'Troops',
        title: 'Keep fast ghosting presets & Truce ready',
        summary: 'Your lean troop count stays manageable for fast evacuation during PvP events.',
        detail:
          'Save long-duration rally ghost presets for your offensive Ranged, Mounted, and Ground marches. Focus wall general & gear upgrades later once you are ready to build a 350M+ T1 Mounted Trap.',
        sourceBasis: 'TopGameStrategies · r/Evony_TKR',
      });
    }
  }

  // --- 1. GENERALS & SKILLS AUDIT ---
  if (main.role === 'Caution / Non-PvP' && !isGhosting) {
    recs.push({
      id: 'gen-non-pvp-main',
      severity: 'critical',
      category: 'Generals',
      title: `Replace ${main.name} on the wall before PvP`,
      summary: `${main.name} is designed for resource protection, not combat defense.`,
      detail: `She provides minimal in-city troop buffs compared to S-tier wall mains like Boudica, Leo III, Isaac Brock, or George Dewey. Keep her strictly as a farming/bubble wall general.`,
      sourceBasis: 'TopGameStrategies · r/Evony_TKR',
      actionType: 'open_generals',
      actionLabel: 'Edit Generals',
    });
  }

  genEval.conflicts.forEach((c, idx) => {
    recs.push({
      id: `gen-conflict-${idx}`,
      severity: 'critical',
      category: 'Generals',
      title:
        c.scope === 'pairing'
          ? 'Main & Assistant general conflict'
          : c.scope === 'duplicate_book'
          ? 'Duplicate skill book equipped'
          : 'Skill book conflict detected',
      summary: c.message,
      detail:
        'Conflicting skills or duplicate books do not stack in Evony battle calculations, wasting a full general skill slot.',
      sourceBasis: 'TopGameStrategies · r/Evony_TKR',
      actionType: 'open_generals',
      actionLabel: 'Fix Skills',
    });
  });

  if (profile.assistantGeneral.ascendedStars > 0) {
    recs.push({
      id: 'gen-assistant-stars',
      severity: 'high',
      category: 'Generals',
      title: 'Assistant Ascension Stars do not apply',
      summary: `${assistant.name} is set to ${profile.assistantGeneral.ascendedStars} red star${
        profile.assistantGeneral.ascendedStars > 1 ? 's' : ''
      } — those bonuses are ignored on the wall.`,
      detail:
        'In Evony: The King’s Return, an Assistant General only contributes their Main Skill, Specialties, and Skill Books. Equipment, refines, dragons, covenants, and ascension stars only count on your Main Wall General.',
      metricLabel: 'Assistant Red Stars',
      currentValue: `${profile.assistantGeneral.ascendedStars}★`,
      targetValue: '0★ (focus Blood of Ares on Main)',
      sourceBasis: 'r/Evony_TKR · TopGameStrategies',
      actionType: 'open_generals',
      actionLabel: 'Review Assistant',
    });
  }

  if (profile.mainGeneral.ascendedStars < 5 && main.metaTier !== 'C' && !isGhosting) {
    recs.push({
      id: 'gen-main-ascend',
      severity: profile.mainGeneral.ascendedStars < 3 ? 'high' : 'optimize',
      category: 'Generals',
      title: `Continue ascending ${main.name} (${profile.mainGeneral.ascendedStars}★ → 5★)`,
      summary: `Unlocking the remaining ${5 - profile.mainGeneral.ascendedStars} red star tiers adds substantial in-city buffs and enemy debuffs.`,
      detail: `Check ${main.name}'s ascension breakdown in the Generals tab to plan your Blood of Ares priority.`,
      metricLabel: 'Ascension Stars',
      currentValue: `${profile.mainGeneral.ascendedStars} / 5 Red Stars`,
      targetValue: '5 / 5 Red Stars',
      sourceBasis: 'TopGameStrategies · OneChilledGamer',
      actionType: 'open_generals',
      actionLabel: 'View Ascension',
    });
  }

  if (main.hasCovenant && genEval.mainCovenantTier < 6 && !isGhosting) {
    const missingPartners = main.covenantPartners.filter(
      (p) => !profile.mainGeneral.covenantPartnersOwned.includes(p)
    );
    recs.push({
      id: 'gen-covenant',
      severity: genEval.mainCovenantTier < 3 ? 'high' : 'optimize',
      category: 'Generals',
      title: `Upgrade ${main.name}'s Covenant (Tier ${genEval.mainCovenantTier} → 6)`,
      summary:
        missingPartners.length > 0
          ? `Acquire or link covenant partners: ${missingPartners.join(', ')}.`
          : `All covenant partners owned — level their attributes to activate higher Covenant tiers.`,
      detail:
        'Covenant bonuses apply passively as soon as unlocked on your Main Wall General and provide some of the highest ROI stat bumps in the current meta.',
      metricLabel: 'Covenant Tier',
      currentValue: `Tier ${genEval.mainCovenantTier}`,
      targetValue: 'Tier 6',
      sourceBasis: 'r/Evony_TKR · TopGameStrategies',
      actionType: 'open_generals',
      actionLabel: 'Open Covenant',
    });
  } else if (!main.hasCovenant && !isGhosting) {
    recs.push({
      id: 'gen-no-covenant',
      severity: 'optimize',
      category: 'Generals',
      title: `Consider a Covenant Wall Main long-term`,
      summary: `${main.name} does not currently have a Covenant tree.`,
      detail:
        'S-tier Covenant mains like Boudica, Leo III, Isaac Brock, George Dewey, or George C. Marshall add up to 6 extra passive stat tiers over non-Covenant generals.',
      sourceBasis: 'TopGameStrategies · r/Evony_TKR',
      actionType: 'open_generals',
      actionLabel: 'Compare Generals',
    });
  }

  const equippedBookIds = [
    ...profile.mainGeneral.skillBookIds,
    ...profile.assistantGeneral.skillBookIds,
  ];
  if (!equippedBookIds.includes('ranged_range_bonus') && !isGhosting) {
    recs.push({
      id: 'gen-missing-rng-range',
      severity: isRangedWall ? 'critical' : 'high',
      category: 'Generals',
      title: 'Equip Ranged Troop Range Bonus (Lv4)',
      summary: 'Missing Ranged Range Bonus costs your archers early firing rounds.',
      detail:
        'Extra range lets defending archers shoot enemy cavalry and ground troops earlier before melee contact—one of the highest-impact wall skill books in Evony.',
      sourceBasis: 'r/Evony_TKR · Empire Build Academy',
      actionType: 'open_generals',
      actionLabel: 'Add Skill Book',
    });
  }
  if (
    (profile.archetype === 'balanced_keep' || isSiegeWall || isHybridTrap) &&
    !equippedBookIds.includes('siege_range_bonus')
  ) {
    recs.push({
      id: 'gen-missing-siege-range',
      severity: isSiegeWall ? 'critical' : 'high',
      category: 'Generals',
      title: 'Equip Siege Machine Range Bonus (Lv4)',
      summary: `Siege Range Bonus is essential for ${archMeta.shortName}.`,
      detail:
        'Adds +200 range to defending siege engines so T11–T15 siege strike opposing ranged/siege waves first. Also equip +15% Siege Attack Range Civ gear (bracers/rings) on your Main Wall General.',
      sourceBasis: 'Server 806 Mechanics · OneChilledGamer',
      actionType: 'open_generals',
      actionLabel: 'Add Skill Book',
    });
  }

  if (isSiegeWall) {
    recs.push({
      id: 'siege-civ-gear-check',
      severity: 'high',
      category: 'Buffs',
      title: 'Verify +15% Siege Attack Range Civ Gear',
      summary: 'Siege Defense fails without extra Siege Attack Range on wall general gear.',
      detail:
        'Trusted Siege Defense guides emphasize pairing Siege Range Bonus (Lv4 skill book) with Civ gear pieces providing +15% Siege Attack Range so T11–T15 siege fire before enemy marches close the gap.',
      sourceBasis: 'Server 806 Mechanics · LDShop Meta Guides',
    });
  }

  // --- 2. TROOP LAYERING AUDIT ---
  if (summary.missingLayers.length > 0 && !isGhosting) {
    const preview = summary.missingLayers
      .slice(0, 4)
      .map((l) => `T${l.tier} ${TROOP_META[l.troopType].short}`)
      .join(', ');
    const more = summary.missingLayers.length > 4 ? ` +${summary.missingLayers.length - 4} more` : '';
    recs.push({
      id: 'troop-missing-layers',
      severity: 'critical',
      category: 'Troops',
      title: `Fill ${summary.missingLayers.length} missing troop layer${summary.missingLayers.length > 1 ? 's' : ''}`,
      summary: `Zero troops in: ${preview}${more}.`,
      detail:
        'Even a 50K–100K micro-layer forces enemy marches to waste an entire attack round targeting that tier. Empty tiers allow enemy troops to skip straight to your high-value backline.',
      metricLabel: 'Layer Coverage',
      currentValue: `${summary.filledUnlockedSlots}/${summary.totalUnlockedSlots} tiers`,
      targetValue: `${summary.totalUnlockedSlots}/${summary.totalUnlockedSlots} tiers`,
      sourceBasis: 'r/Evony_TKR · Packsify Guides',
      actionType: 'apply_all_layers',
      actionLabel: 'Fill Meta Layers',
    });
  }

  const t1MntTarget = troopTargets.mounted[1];
  if (!isGhosting && profile.troops.mounted[1] < t1MntTarget * 0.75) {
    recs.push({
      id: 'troop-t1-mounted',
      severity: isMountedTrap || isHybridTrap ? 'critical' : 'high',
      category: 'Troops',
      title: 'Expand your T1 Mounted meat shield',
      summary: `Add ~${formatCompact(t1MntTarget - profile.troops.mounted[1])} T1 Mounted to hit the K${profile.keepLevel} ${archMeta.shortName} target.`,
      detail:
        'T1 Mounted troops gain huge percentage returns from flat refines while keeping total keep power low—forcing positive power exchanges against heavy Ranged and Ground marches.',
      metricLabel: 'T1 Mounted',
      currentValue: formatCompact(profile.troops.mounted[1]),
      targetValue: formatCompact(t1MntTarget),
      sourceBasis: 'TopGameStrategies · Packsify Guides',
      actionType: 'apply_troop_layer',
      actionLabel: 'Set to Target',
      actionPayload: { troopType: 'mounted', tier: 1, targetCount: t1MntTarget },
    });
  }

  if (isMountedTrap && summary.highTierMountedCount > 1_250_000) {
    recs.push({
      id: 'troop-high-cav-risk',
      severity: 'critical',
      category: 'Troops',
      title: 'Reduce high-tier Mounted exposure (T12–T16)',
      summary: `You hold ${formatCompact(summary.highTierMountedCount)} high-tier Mounted troops in a ${archMeta.shortName}.`,
      detail:
        'High-tier cavalry carry massive power per troop and get shredded fast by enemy Ranged rallies—causing brutal negative power trades. Either keep only small layers (~100K–200K) or ghost excess cavs when defending.',
      metricLabel: 'T12+ Mounted',
      currentValue: formatCompact(summary.highTierMountedCount),
      targetValue: '< 1.0M (ghost excess)',
      sourceBasis: 'TopGameStrategies · r/Evony_TKR',
      actionType: 'open_troops',
      actionLabel: 'Inspect Layers',
    });
  }

  const t1GroundTarget = troopTargets.ground[1];
  if (!isGhosting && profile.troops.ground[1] < t1GroundTarget * 0.65) {
    recs.push({
      id: 'troop-t1-ground',
      severity: isGroundTrap || isHybridTrap || isGroundWall ? 'critical' : 'high',
      category: 'Troops',
      title: 'Thicken T1 Ground buffer',
      summary: `Raise T1 Ground from ${formatCompact(profile.troops.ground[1])} toward ${formatCompact(t1GroundTarget)}.`,
      detail:
        isGroundTrap
          ? 'In a T1 Ground Trap, T1 infantry are your primary sponge. Back them up with T2/T3 Ground depth and unified Flat Ground HP/Def refines.'
          : 'Ground T1 absorbs enemy ranged damage alongside Mounted T1 and shields higher-tier infantry layers during multi-hit rallies.',
      metricLabel: 'T1 Ground',
      currentValue: formatCompact(profile.troops.ground[1]),
      targetValue: formatCompact(t1GroundTarget),
      sourceBasis: 'LDShop Meta Guides · r/Evony_TKR',
      actionType: 'apply_troop_layer',
      actionLabel: 'Set to Target',
      actionPayload: { troopType: 'ground', tier: 1, targetCount: t1GroundTarget },
    });
  }

  // Check T11 Siege & T12+ Ranged core damage lines
  if (!isGhosting && profile.troops.siege[11] < troopTargets.siege[11] * 0.7) {
    recs.push({
      id: 'troop-t11-siege',
      severity: isSiegeWall ? 'critical' : 'high',
      category: 'Troops',
      title: 'Build your T11 Siege core layer',
      summary: `T11 Siege shares top-tier attack range while trading far better on healing cost and power ratio.`,
      detail: `Current meta uses T11 Siege ("siege bombs") to punish incoming ranged marches from distance. Target ~${formatCompact(
        troopTargets.siege[11]
      )} for K${profile.keepLevel} ${archMeta.shortName}.`,
      metricLabel: 'T11 Siege',
      currentValue: formatCompact(profile.troops.siege[11]),
      targetValue: formatCompact(troopTargets.siege[11]),
      sourceBasis: 'r/Evony_TKR · Server 806 Mechanics',
      actionType: 'apply_troop_layer',
      actionLabel: 'Set to Target',
      actionPayload: { troopType: 'siege', tier: 11, targetCount: troopTargets.siege[11] },
    });
  }

  const highRanged = ([12, 13, 14, 15, 16] as TroopTier[])
    .filter((t) => t <= maxTier)
    .reduce((s, t) => s + (profile.troops.ranged[t] || 0), 0);
  const targetHighRanged = ([12, 13, 14, 15, 16] as TroopTier[])
    .filter((t) => t <= maxTier)
    .reduce((s, t) => s + (troopTargets.ranged[t] || 0), 0);
  if (!isGhosting && highRanged < targetHighRanged * 0.75) {
    recs.push({
      id: 'troop-high-ranged',
      severity: isRangedWall ? 'critical' : 'optimize',
      category: 'Troops',
      title: `Strengthen T12–T${maxTier} Ranged backbone`,
      summary: `Your top-tier archers drive the bulk of your in-city counter damage against Mounted and Ground.`,
      detail: `Increasing high-tier Ranged from ${formatCompact(highRanged)} toward ${formatCompact(
        targetHighRanged
      )} significantly improves solo and rally kills.`,
      metricLabel: `T12–T${maxTier} Ranged`,
      currentValue: formatCompact(highRanged),
      targetValue: formatCompact(targetHighRanged),
      sourceBasis: 'Empire Build Academy · LDShop Meta Guides',
      actionType: 'open_troops',
      actionLabel: 'Adjust Ranged',
    });
  }

  // --- 3. FLAT REFINES & IN-CITY BUFFS AUDIT ---
  const mntFlat = profile.buffs.flatRefines.mounted;
  const mntFlatTarget = buffTargets.flatRefines.mounted;
  if (
    (isMountedTrap || isHybridTrap || isRangedWall || summary.t1MountedCount >= 100_000_000) &&
    mntFlatTarget.hp > 0 &&
    mntFlat.hp < mntFlatTarget.hp * 0.75
  ) {
    const equivPct = Math.round(flatRefineToPercent(mntFlat.hp, 'mounted', 'hp', 't1'));
    const targetPct = Math.round(flatRefineToPercent(mntFlatTarget.hp, 'mounted', 'hp', 't1'));
    recs.push({
      id: 'buff-flat-mnt-hp',
      severity: isMountedTrap ? 'critical' : 'high',
      category: 'Buffs',
      title: 'Prioritize Flat Mounted HP Refines on Wall Gear',
      summary: `Current +${formatExact(mntFlat.hp)} flat HP yields ~+${equivPct}% on T1 Mounted (target ~+${targetPct}%).`,
      detail:
        'Flat refines massively outperform % refines on T1 troops because base HP is only ~480 and flat values are less exposed to enemy % debuffs. Focus wall gear refining on flat Mounted HP first, then flat Defense and flat Attack.',
      metricLabel: 'Mounted Flat HP',
      currentValue: `+${formatExact(mntFlat.hp)}`,
      targetValue: `+${formatExact(mntFlatTarget.hp)}`,
      sourceBasis: 'Empire Build Academy · Server 806 Mechanics',
      actionType: 'open_buffs',
      actionLabel: 'Edit Refines',
    });
  }

  // T1 Ground Trap / Ground Heavy flat Ground HP check
  const grdFlat = profile.buffs.flatRefines.ground;
  const grdFlatTarget = buffTargets.flatRefines.ground;
  if ((isGroundTrap || isGroundWall) && grdFlatTarget.hp > 0 && grdFlat.hp < grdFlatTarget.hp * 0.75) {
    const equivPct = Math.round(flatRefineToPercent(grdFlat.hp, 'ground', 'hp', 't1'));
    const targetPct = Math.round(flatRefineToPercent(grdFlatTarget.hp, 'ground', 'hp', 't1'));
    recs.push({
      id: 'buff-flat-grd-hp',
      severity: isGroundTrap ? 'critical' : 'high',
      category: 'Buffs',
      title: 'Prioritize Flat Ground HP Refines on Wall Gear',
      summary: `Current +${formatExact(grdFlat.hp)} flat Ground HP yields ~+${equivPct}% on T1 Ground (target ~+${targetPct}%).`,
      detail:
        'For Ground-anchored T1 walls, unify your wall gear refines onto Flat Ground HP, Defense, and Attack rather than splitting slots with Mounted flats.',
      metricLabel: 'Ground Flat HP',
      currentValue: `+${formatExact(grdFlat.hp)}`,
      targetValue: `+${formatExact(grdFlatTarget.hp)}`,
      sourceBasis: 'r/Evony_TKR · Empire Build Academy',
      actionType: 'open_buffs',
      actionLabel: 'Edit Refines',
    });
  }

  if (
    profile.archetype === 't1_mounted_trap' &&
    (profile.buffs.flatRefines.ranged.atk > 0 || profile.buffs.flatRefines.siege.atk > 0)
  ) {
    recs.push({
      id: 'buff-mixed-flat',
      severity: 'optimize',
      category: 'Buffs',
      title: 'Avoid splitting flat refines across troop types',
      summary: 'Non-zero flat refines detected on Ranged or Siege gear for a T1 Mounted Trap.',
      detail:
        'Meta guides advise unifying wall gear refines across all pieces onto Mounted Flat HP, Defense, and Attack so your main sponge scales cleanly.',
      sourceBasis: 'r/Evony_TKR · Packsify Guides',
      actionType: 'open_buffs',
      actionLabel: 'Review Refines',
    });
  }

  if (!isGhosting) {
    for (const type of TROOP_TYPES) {
      const atkCur = profile.buffs.inCity[type].atk;
      const atkTgt = buffTargets.inCity[type].atk;
      if (atkCur < atkTgt * 0.78) {
        recs.push({
          id: `buff-atk-${type}`,
          severity:
            (type === 'ranged' && isRangedWall) ||
            (type === 'siege' && isSiegeWall) ||
            (type === 'ground' && isGroundWall) ||
            type === 'ranged'
              ? 'high'
              : 'optimize',
          category: 'Buffs',
          title: `Raise In-City ${TROOP_META[type].label} Attack`,
          summary: `Currently ${atkCur}% vs K${profile.keepLevel} ${archMeta.shortName} target of ${atkTgt}%.`,
          detail: `Focus Military Academy research, wall general specialties, duty officers, dragon/spiritual beast talents, and blazons to close the ${atkTgt - atkCur}% gap.`,
          metricLabel: `${TROOP_META[type].label} Atk`,
          currentValue: `${atkCur}%`,
          targetValue: `${atkTgt}%`,
          sourceBasis: 'LDShop Meta Guides · Empire Build Academy',
          actionType: 'open_buffs',
          actionLabel: 'Update Buffs',
        });
      }
    }
  }

  // --- 4. ENEMY DEBUFFS AUDIT ---
  if (!isGhosting) {
    const debuffChecks: Array<{ type: TroopType; priority: Recommendation['severity'] }> = [
      { type: 'ranged', priority: 'critical' },
      { type: 'siege', priority: isMountedTrap || isSiegeWall ? 'critical' : 'high' },
      { type: 'mounted', priority: isGroundTrap || isGroundWall ? 'critical' : 'high' },
      { type: 'ground', priority: isRangedWall ? 'critical' : 'high' },
    ];

    debuffChecks.forEach(({ type, priority }) => {
      const cur = profile.buffs.enemyDebuff[type].atk;
      const tgt = buffTargets.enemyDebuff[type].atk;
      if (cur < tgt * 0.8) {
        recs.push({
          id: `debuff-${type}-atk`,
          severity: priority,
          category: 'Debuffs',
          title: `Increase Enemy ${TROOP_META[type].label} Attack Debuff`,
          summary: `Current -${cur}% leaves a ${tgt - cur}% gap versus the K${profile.keepLevel} benchmark (-${tgt}%).`,
          detail:
            'Attack debuffs reduce enemy buffs up to half their total attack and protect every tier inside your keep. Upgrade Sub-City Mayor gear (Achaemenidae / Parthian pieces) and recruit debuff mayors like Baldwin, Mark Antony, or Hojo Ujiyasu.',
          metricLabel: `Enemy ${TROOP_META[type].short} Atk`,
          currentValue: `-${cur}%`,
          targetValue: `-${tgt}%`,
          sourceBasis: 'r/Evony_TKR · TopGameStrategies',
          actionType: 'open_buffs',
          actionLabel: 'Edit Debuffs',
        });
      }
    });
  }

  const severityOrder: Record<Recommendation['severity'], number> = {
    critical: 0,
    high: 1,
    optimize: 2,
  };
  return recs.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
}

export function formatStatName(key: StatKey): string {
  const labels: Record<StatKey, string> = {
    groundAtk: 'Ground Atk',
    groundDef: 'Ground Def',
    groundHp: 'Ground HP',
    rangedAtk: 'Ranged Atk',
    rangedDef: 'Ranged Def',
    rangedHp: 'Ranged HP',
    mountedAtk: 'Mounted Atk',
    mountedDef: 'Mounted Def',
    mountedHp: 'Mounted HP',
    siegeAtk: 'Siege Atk',
    siegeDef: 'Siege Def',
    siegeHp: 'Siege HP',
    enemyGroundAtk: 'Enemy Grd Atk',
    enemyGroundDef: 'Enemy Grd Def',
    enemyGroundHp: 'Enemy Grd HP',
    enemyRangedAtk: 'Enemy Rng Atk',
    enemyRangedDef: 'Enemy Rng Def',
    enemyRangedHp: 'Enemy Rng HP',
    enemyMountedAtk: 'Enemy Mnt Atk',
    enemyMountedDef: 'Enemy Mnt Def',
    enemyMountedHp: 'Enemy Mnt HP',
    enemySiegeAtk: 'Enemy Sge Atk',
    enemySiegeDef: 'Enemy Sge Def',
    enemySiegeHp: 'Enemy Sge HP',
    marchSize: 'March Size',
    siegeRange: 'Siege Range',
    rangedRange: 'Ranged Range',
  };
  return labels[key];
}

export function isDebuffStat(key: StatKey): boolean {
  return key.startsWith('enemy');
}

export function isFlatRangeStat(key: StatKey): boolean {
  return key === 'siegeRange' || key === 'rangedRange';
}
