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
  SUB_GEAR_OPTIONS,
  THREAT_LEVEL_INFO,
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
  ThreatLevel,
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
  ghostCapacity: number;
}

export function computeTroopSummary(
  troops: TroopMatrix,
  keepLevel: number,
  archetype: KeepProfile['archetype'],
  ghosting?: KeepProfile['ghosting'],
  threatLevel: ThreatLevel = 'mid_rallies'
): TroopSummary {
  const maxTier = getMaxUnlockedTier(keepLevel);
  const targets = getMetaTroopTargets(keepLevel, archetype, threatLevel);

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

  const highTierMountedCount = ([12, 13, 14, 15, 16, 17] as TroopTier[]).reduce(
    (sum, tier) => sum + (troops.mounted[tier] || 0),
    0
  );

  const ghostCapacity =
    ghosting && ghosting.marchSize > 0 && ghosting.marchSlots > 0
      ? ghosting.marchSize * ghosting.marchSlots
      : 16_800_000;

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
    ghostCapacity,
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
  const threat = profile.threatLevel ?? 'mid_rallies';
  const targets = getMetaBuffTargets(profile.keepLevel, profile.archetype, threat);
  const troopTargets = getMetaTroopTargets(profile.keepLevel, profile.archetype, threat);
  const b = profile.buffs;
  const maxTier = getMaxUnlockedTier(profile.keepLevel);
  const genEval = computeGeneralContributions(profile.mainGeneral, profile.assistantGeneral);
  const gs = genEval.totalStats;

  const effInCityRngAtk = Math.max(b.inCity.ranged.atk, gs.rangedAtk ?? 0);
  const effInCitySgeAtk = Math.max(b.inCity.siege.atk, gs.siegeAtk ?? 0);
  const effDebuffRngAtk = Math.max(b.enemyDebuff.ranged.atk, gs.enemyRangedAtk ?? 0);
  const effDebuffGrdAtk = Math.max(b.enemyDebuff.ground.atk, gs.enemyGroundAtk ?? 0);
  const effDebuffMntAtk = Math.max(b.enemyDebuff.mounted.atk, gs.enemyMountedAtk ?? 0);
  const effDebuffSgeAtk = Math.max(b.enemyDebuff.siege.atk, gs.enemySiegeAtk ?? 0);

  const clamp = (n: number) => Math.max(10, Math.min(98, Math.round(n)));
  const toStatus = (score: number): MatchupRating['status'] =>
    score >= 76 ? 'Strong' : score >= 56 ? 'Moderate' : score >= 36 ? 'Vulnerable' : 'Critical';

  // Effective T1 synergy combines T1 count with flat Mounted HP multiplier
  const t1CountRatio =
    troopTargets.mounted[1] > 0 ? Math.min(1.2, summary.t1MountedCount / troopTargets.mounted[1]) : 1;
  const flatMntHpRatio =
    b.flatRefines.mounted.hp / Math.max(1, targets.flatRefines.mounted.hp || 4800);
  const effectiveT1Factor = Math.min(1.25, t1CountRatio * 0.55 + Math.min(1.25, flatMntHpRatio) * 0.55);

  const rngDebuffRatio = effDebuffRngAtk / Math.max(1, targets.enemyDebuff.ranged.atk);
  const highCavSafeLimit = Math.max(1_500_000, Math.round(profile.ghosting.marchSize * 0.45));
  const highCavPenalty =
    profile.archetype === 't1_mounted_trap' && summary.highTierMountedCount > highCavSafeLimit ? -20 : 0;
  const rngRangeBonus = (gs.rangedRange ?? 0) > 0 ? 5 : -6;
  const rangedIncomingScore = clamp(
    24 + Math.min(1.2, rngDebuffRatio) * 32 + effectiveT1Factor * 34 + highCavPenalty + rngRangeBonus
  );

  const grdDebuffRatio = effDebuffGrdAtk / Math.max(1, targets.enemyDebuff.ground.atk);
  const rngAtkRatio = effInCityRngAtk / Math.max(1, targets.inCity.ranged.atk);
  const groundIncomingScore = clamp(
    18 + Math.min(1.15, grdDebuffRatio) * 38 + Math.min(1.2, rngAtkRatio) * 28 + effectiveT1Factor * 12
  );

  const mntDebuffRatio = effDebuffMntAtk / Math.max(1, targets.enemyDebuff.mounted.atk);
  const layerRatio = summary.layerCoveragePct / 100;
  const mountedIncomingScore = clamp(24 + Math.min(1.2, mntDebuffRatio) * 36 + layerRatio * 32);

  const sgeDebuffRatio = effDebuffSgeAtk / Math.max(1, targets.enemyDebuff.siege.atk);
  const ownSgeAtkRatio = effInCitySgeAtk / Math.max(1, targets.inCity.siege.atk);
  const highSiege = ([11, 12, 13, 14, 15, 16, 17] as TroopTier[])
    .filter((t) => t <= maxTier)
    .reduce((acc, t) => acc + (profile.troops.siege[t] || 0), 0);
  const siegeBonus =
    (highSiege >= 4_500_000 ? 12 : highSiege >= 2_500_000 ? 5 : -10) +
    ((gs.siegeRange ?? 0) > 0 ? 4 : 0) +
    (profile.equipment.hasSiegeRangeCivPiece ? 5 : 0);
  const siegeIncomingScore = clamp(
    24 + Math.min(1.2, sgeDebuffRatio) * 32 + Math.min(1.2, ownSgeAtkRatio) * 28 + siegeBonus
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
          ? `Enemy Ranged Atk debuff (-${effDebuffRngAtk}%) is below target (-${targets.enemyDebuff.ranged.atk}%).`
          : `Ranged debuff (-${effDebuffRngAtk}%) and T1 Mounted HP wall hold strong against archer marches.`,
    },
    {
      attackType: 'ground',
      label: 'vs Ground Rally',
      status: toStatus(groundIncomingScore),
      score: groundIncomingScore,
      reason:
        grdDebuffRatio < 0.78
          ? `Low Enemy Ground Atk debuff (-${effDebuffGrdAtk}% vs -${targets.enemyDebuff.ground.atk}%) leaves your frontline exposed to heavy Ground marches.`
          : `Your Ground debuff (-${effDebuffGrdAtk}%) and Ranged counter-fire punish heavy infantry rallies.`,
    },
    {
      attackType: 'mounted',
      label: 'vs Mounted Rally',
      status: toStatus(mountedIncomingScore),
      score: mountedIncomingScore,
      reason:
        summary.missingLayers.length > 0
          ? `${summary.missingLayers.length} missing troop layer${summary.missingLayers.length > 1 ? 's' : ''} let cavalry punch deeper into your Ranged line.`
          : `Complete layering and Mounted debuffs (-${effDebuffMntAtk}%) stop cavalry charges early.`,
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
          ? `Boost enemy Siege Atk debuff from -${effDebuffSgeAtk}% toward -${targets.enemyDebuff.siege.atk}%.`
          : `Strong Siege depth, range bonuses, and debuffs neutralize incoming artillery waves.`,
    },
  ];
}

export function generateRecommendations(profile: KeepProfile): Recommendation[] {
  const recs: Recommendation[] = [];
  const main = getGeneralById(profile.mainGeneral.generalId);
  const assistant = getGeneralById(profile.assistantGeneral.generalId);
  const archMeta = ARCHETYPE_INFO[profile.archetype];
  const threat = profile.threatLevel ?? 'mid_rallies';
  const threatMeta = THREAT_LEVEL_INFO[threat];
  const genEval = computeGeneralContributions(profile.mainGeneral, profile.assistantGeneral);
  const summary = computeTroopSummary(
    profile.troops,
    profile.keepLevel,
    profile.archetype,
    profile.ghosting,
    threat
  );
  const troopTargets = getMetaTroopTargets(profile.keepLevel, profile.archetype, threat);
  const buffTargets = getMetaBuffTargets(profile.keepLevel, profile.archetype, threat);
  const maxTier = getMaxUnlockedTier(profile.keepLevel);

  const isGhosting = profile.archetype === 'ghosting_lean';
  const isMountedTrap = profile.archetype === 't1_mounted_trap' || profile.archetype === 'solo_trap';
  const isGroundTrap = profile.archetype === 't1_ground_trap';
  const isHybridTrap = profile.archetype === 'hybrid_t1_wall';
  const isSiegeWall = profile.archetype === 'siege_ranged_wall';
  const isRangedWall = profile.archetype === 'ranged_kill_wall';
  const isGroundWall = profile.archetype === 'ground_heavy_keep';

  if (profile.keepLevel < archMeta.recommendedKeepMin) {
    recs.push({
      id: 'style-keep-low',
      severity: isSiegeWall ? 'critical' : 'high',
      category: 'Troops',
      title: `${archMeta.shortName} typically starts at K${archMeta.recommendedKeepMin}+`,
      summary: `Your keep is K${profile.keepLevel}, below the recommended ${archMeta.keepRangeLabel} range for ${archMeta.name}.`,
      detail: isSiegeWall
        ? 'Siege Defense requires K38–K50 buffs, +15% Siege Range Civ gear, and heavy sub-city debuffs (Parthian/Apollo). Consider Ghost-Ready Lean Keep or T1 Mounted Trap until K38+.'
        : `Building this style early stretches resources thin. Compare options inside the Keep Level & Defense Style picker for a smoother climb.`,
      metricLabel: 'Keep Range',
      currentValue: `K${profile.keepLevel}`,
      targetValue: archMeta.keepRangeLabel,
      sourceBasis: 'LDShop Meta Guides · r/Evony_TKR',
    });
  }

  if (isGhosting) {
    if (summary.totalCount > summary.ghostCapacity) {
      recs.push({
        id: 'ghost-too-big',
        severity: 'critical',
        category: 'Troops',
        title: 'Total troops exceed your exact Ghosting Capacity',
        summary: `You hold ${formatCompact(summary.totalCount)} troops vs ${formatCompact(
          summary.ghostCapacity
        )} ghost capacity (${profile.ghosting.marchSlots} × ${formatCompact(
          profile.ghosting.marchSize
        )}).`,
        detail:
          'When total troops exceed Rally Spot March Size × March Slots, enemies can zero your unghosted high-tier troops in SvS or Battlefield. Trim excess troops or pivot to a T1 Mounted Trap.',
        metricLabel: 'Ghosting Limit',
        currentValue: formatCompact(summary.totalCount),
        targetValue: `≤ ${formatCompact(summary.ghostCapacity)}`,
        sourceBasis: 'LDShop Meta Guides · TopGameStrategies',
        actionType: 'open_troops',
        actionLabel: 'Trim Layers',
      });
    } else {
      recs.push({
        id: 'ghost-preset-tip',
        severity: 'optimize',
        category: 'Troops',
        title: 'Troops fit inside your Ghosting Capacity',
        summary: `${formatCompact(summary.totalCount)} / ${formatCompact(
          summary.ghostCapacity
        )} capacity used across ${profile.ghosting.marchSlots} march slots.`,
        detail:
          'Save long-duration rally ghost presets for your offensive marches. You can safely stay lean while avoiding K45–K50 zeroing risk.',
        sourceBasis: 'TopGameStrategies · r/Evony_TKR',
      });
    }
  }

  if (main.role === 'Caution / Non-PvP' && !isGhosting) {
    recs.push({
      id: 'gen-non-pvp-main',
      severity: 'critical',
      category: 'Generals',
      title: `Replace ${main.name} on the wall before PvP`,
      summary: `${main.name} is designed for resource protection, not combat defense.`,
      detail: `She provides minimal in-city troop buffs compared to S-tier wall mains like Boudica, Leo III, Isaac Brock, or George Dewey.`,
      sourceBasis: 'TopGameStrategies · r/Evony_TKR',
      actionType: 'apply_general_fix',
      actionLabel: 'Swap to Boudica',
      actionPayload: {
        generalRole: 'main',
        newGeneralId: 'boudica',
      },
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
        'In Evony, an Assistant General only contributes their Main Skill, Specialties, and Skill Books. Equipment, refines, dragons, covenants, and ascension stars only count on your Main Wall General.',
      metricLabel: 'Assistant Red Stars',
      currentValue: `${profile.assistantGeneral.ascendedStars}★`,
      targetValue: '0★ (focus Blood of Ares on Main)',
      sourceBasis: 'r/Evony_TKR · TopGameStrategies',
      actionType: 'apply_general_fix',
      actionLabel: 'Clear Asst Stars',
      actionPayload: { zeroAssistantStars: true },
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
      actionType: 'apply_general_fix',
      actionLabel: 'Equip Book',
      actionPayload: { equipBookId: 'ranged_range_bonus' },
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
        'Adds +200 range to defending siege engines so T11–T17 siege strike opposing ranged/siege waves first.',
      sourceBasis: 'Server 806 Mechanics · OneChilledGamer',
      actionType: 'apply_general_fix',
      actionLabel: 'Equip Book',
      actionPayload: { equipBookId: 'siege_range_bonus' },
    });
  }

  if (!isGhosting) {
    const eq = profile.equipment;
    if (isSiegeWall && !eq.hasSiegeRangeCivPiece) {
      recs.push({
        id: 'gear-siege-civ-range',
        severity: 'critical',
        category: 'Gear',
        title: 'Equip +15% Siege Attack Range Civilization Gear',
        summary: 'Siege Defense underperforms without extra Siege Attack Range on wall general gear.',
        detail:
          'Pair Siege Range Bonus (Lv4 skill book) with a Civilization gear piece providing +15% Siege Attack Range (e.g. Koryo / Civ weapon or ring) so T11–T17 siege fire first.',
        sourceBasis: 'Server 806 Mechanics · LDShop Meta Guides',
        actionType: 'open_buffs',
        actionLabel: 'Update Gear',
      });
    }

    if (profile.keepLevel >= 38 && (eq.subGearTier === 'none' || eq.subGearTier === 'achaemenidae')) {
      const estCurrent = eq.subCities * SUB_GEAR_OPTIONS[eq.subGearTier].approxPerSubAtkDebuff;
      const estApollo = eq.subCities * SUB_GEAR_OPTIONS.apollo.approxPerSubAtkDebuff;
      recs.push({
        id: 'gear-sub-apollo',
        severity: profile.keepLevel >= 42 ? 'critical' : 'high',
        category: 'Gear',
        title: 'Upgrade Sub-City Mayors along Achaemenidae → Parthian → Apollo',
        summary: `With ${eq.subCities} subordinate cities on ${SUB_GEAR_OPTIONS[eq.subGearTier].label} (~-${estCurrent}%), advancing to Parthian/Apollo can reach ~-${estApollo}% Enemy Atk debuff.`,
        detail:
          'Important: Upgrade all 6 pieces of a Mayor’s set together rather than 1 piece at a time—breaking a 6-piece Achaemenidae or Parthian set removes its 6-piece debuff bonus. Use Battle-Tested Fragments from SvS to evolve Parthian into Apollo and verify secondary stats per piece.',
        metricLabel: 'Est. Sub Gear Debuff',
        currentValue: `~-${estCurrent}%`,
        targetValue: `~-${estApollo}% (Apollo)`,
        sourceBasis: 'LDShop Debuff Gear Guide · TopGameStrategies',
        actionType: 'open_buffs',
        actionLabel: 'Review Sub Gear',
      });
    } else if (profile.keepLevel >= 45 && eq.subGearTier === 'parthian') {
      recs.push({
        id: 'gear-parthian-to-apollo',
        severity: 'high',
        category: 'Gear',
        title: 'Evolve Sub-City Parthian sets to Apollo for K45–K50 rallies',
        summary: 'Apollo is the top non-Civilization debuff set required to blunt maxed T16/T17 marches.',
        detail:
          'Save Battle-Tested Fragments from SvS chests and upgrade each Mayor’s full 6-piece Parthian set to Apollo together so you never lose 6-piece set debuffs.',
        sourceBasis: 'LDShop Debuff Gear Guide · r/Evony_TKR',
        actionType: 'open_buffs',
        actionLabel: 'Update Sub Gear',
      });
    }

    if (
      profile.keepLevel >= 40 &&
      (eq.wallGearSet === 'dragon_ares' || eq.wallGearSet === 'achaemenidae_parthian')
    ) {
      recs.push({
        id: 'gear-wall-upgrade',
        severity: 'optimize',
        category: 'Gear',
        title: 'Plan Wall Gear evolution to Apollo, Asura, or Koryo Civilization',
        summary: `Currently on ${eq.wallGearSet.replace(/_/g, ' ')}.`,
        detail:
          'For non-Civ walls, upgrading Parthian → Apollo or mixing Asura with 1–2 Apollo pieces raises base combat/debuff stats. Long-term, a full Koryo Civilization set unlocks Gold Advanced Refining.',
        sourceBasis: 'r/Evony_TKR · TopGameStrategies',
        actionType: 'open_buffs',
        actionLabel: 'Check Wall Gear',
      });
    }
  }

  // --- TROOP LAYERING & WALL RATIO CHECKS ---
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
        'Even a micro-layer forces enemy marches to waste an entire attack round targeting that tier. Empty tiers allow enemy troops to skip straight to your high-value backline.',
      metricLabel: 'Layer Coverage',
      currentValue: `${summary.filledUnlockedSlots}/${summary.totalUnlockedSlots} tiers`,
      targetValue: `${summary.totalUnlockedSlots}/${summary.totalUnlockedSlots} tiers`,
      sourceBasis: 'r/Evony_TKR · Packsify Guides',
      actionType: 'apply_all_layers',
      actionLabel: 'Fill Meta Layers',
    });
  }

  // Effective T1 + Flat HP Synergy check for Mounted Traps
  const t1MntTarget = troopTargets.mounted[1];
  const mntFlat = profile.buffs.flatRefines.mounted;
  const mntFlatTarget = buffTargets.flatRefines.mounted;
  const hasStrongFlatMnt = mntFlatTarget.hp > 0 && mntFlat.hp >= mntFlatTarget.hp * 0.85;

  if (!isGhosting && profile.troops.mounted[1] < t1MntTarget * (hasStrongFlatMnt ? 0.65 : 0.78)) {
    recs.push({
      id: 'troop-t1-mounted',
      severity: isMountedTrap || isHybridTrap ? 'critical' : 'high',
      category: 'Troops',
      title: 'Expand your T1 Mounted meat shield',
      summary: `Add ~${formatCompact(t1MntTarget - profile.troops.mounted[1])} T1 Mounted for K${profile.keepLevel} ${threatMeta.shortLabel} (${archMeta.shortName}).`,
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

  // Personalized Wall Cushion Ratio Check (T2 & T3 relative to the player's own T1 size!)
  if (!isGhosting && (isMountedTrap || isHybridTrap) && profile.troops.mounted[1] >= 250_000_000) {
    const t1Mnt = profile.troops.mounted[1];
    const t2Mnt = profile.troops.mounted[2] || 0;
    const t3Mnt = profile.troops.mounted[3] || 0;
    const recT2 = Math.max(troopTargets.mounted[2], Math.round(t1Mnt * 0.15));
    const recT3 = Math.max(troopTargets.mounted[3], Math.round(t1Mnt * 0.045));

    if (t2Mnt < t1Mnt * 0.12) {
      recs.push({
        id: 'troop-t2-mounted-ratio',
        severity: t2Mnt < t1Mnt * 0.06 ? 'critical' : 'high',
        category: 'Troops',
        title: 'Build T2 Mounted cushion to protect your T1 wall',
        summary: `With ${formatCompact(t1Mnt)} T1 Mounted, having only ${formatCompact(
          t2Mnt
        )} T2 lets multi-tick hits burn straight into your T1s.`,
        detail: `Aim for T2 Mounted at ~15%–20% of your T1 count (~${formatCompact(
          recT2
        )}) so T2 absorbs heavy initial waves alongside your T1 flat-refine wall.`,
        metricLabel: 'T2 Mounted Cushion',
        currentValue: formatCompact(t2Mnt),
        targetValue: formatCompact(recT2),
        sourceBasis: 'r/Evony_TKR · TopGameStrategies',
        actionType: 'apply_troop_layer',
        actionLabel: 'Set to Target',
        actionPayload: { troopType: 'mounted', tier: 2, targetCount: recT2 },
      });
    }

    if (t3Mnt < t1Mnt * 0.035) {
      recs.push({
        id: 'troop-t3-mounted-ratio',
        severity: 'high',
        category: 'Troops',
        title: 'Build T3 Mounted cushion layer',
        summary: `T3 Mounted (${formatCompact(t3Mnt)}) is thin relative to your ${formatCompact(t1Mnt)} T1 wall.`,
        detail: `Target ~4%–6% of your T1 count (~${formatCompact(
          recT3
        )}) in T3 Mounted so attackers burn extra rounds clearing T3 before touching T2/T1.`,
        metricLabel: 'T3 Mounted Cushion',
        currentValue: formatCompact(t3Mnt),
        targetValue: formatCompact(recT3),
        sourceBasis: 'r/Evony_TKR · TopGameStrategies',
        actionType: 'apply_troop_layer',
        actionLabel: 'Set to Target',
        actionPayload: { troopType: 'mounted', tier: 3, targetCount: recT3 },
      });
    }
  }

  if (!isGhosting && isGroundTrap && profile.troops.ground[1] >= 250_000_000) {
    const t1Grd = profile.troops.ground[1];
    const t2Grd = profile.troops.ground[2] || 0;
    const recT2Grd = Math.max(troopTargets.ground[2], Math.round(t1Grd * 0.15));
    if (t2Grd < t1Grd * 0.12) {
      recs.push({
        id: 'troop-t2-ground-ratio',
        severity: 'high',
        category: 'Troops',
        title: 'Build T2 Ground cushion to support your T1 infantry wall',
        summary: `With ${formatCompact(t1Grd)} T1 Ground, target ~${formatCompact(recT2Grd)} T2 Ground.`,
        detail: 'A thicker T2 Ground layer prevents ranged & mounted hits from shredding straight through your T1 sponge.',
        metricLabel: 'T2 Ground Cushion',
        currentValue: formatCompact(t2Grd),
        targetValue: formatCompact(recT2Grd),
        sourceBasis: 'r/Evony_TKR · LDShop Meta Guides',
        actionType: 'apply_troop_layer',
        actionLabel: 'Set to Target',
        actionPayload: { troopType: 'ground', tier: 2, targetCount: recT2Grd },
      });
    }
  }

  const trapHighCavThreshold = Math.max(1_500_000, Math.round(profile.ghosting.marchSize * 0.45));
  if (isMountedTrap && summary.highTierMountedCount > trapHighCavThreshold) {
    recs.push({
      id: 'troop-high-cav-risk',
      severity: 'critical',
      category: 'Troops',
      title: `Reduce high-tier Mounted exposure (T12–T${maxTier})`,
      summary: `You hold ${formatCompact(summary.highTierMountedCount)} high-tier Mounted troops vs safe unghosted cap (~${formatCompact(
        trapHighCavThreshold
      )}).`,
      detail:
        'High-tier cavalry carry massive power per troop and get shredded fast by enemy Ranged rallies. Ghost excess T12+ Mounted using your Rally Spot slots when defending.',
      metricLabel: `T12–T${maxTier} Mounted`,
      currentValue: formatCompact(summary.highTierMountedCount),
      targetValue: `≤ ${formatCompact(trapHighCavThreshold)} (ghost excess)`,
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

  if (!isGhosting && profile.troops.siege[11] < troopTargets.siege[11] * 0.7) {
    recs.push({
      id: 'troop-t11-siege',
      severity: isSiegeWall ? 'critical' : 'high',
      category: 'Troops',
      title: 'Build your T11 Siege core layer',
      summary: `T11 Siege shares top-tier attack range while trading far better on healing cost and power ratio.`,
      detail: `Current meta uses T11 Siege ("siege bombs") to punish incoming ranged marches from distance. Target ~${formatCompact(
        troopTargets.siege[11]
      )} for K${profile.keepLevel} ${threatMeta.shortLabel}.`,
      metricLabel: 'T11 Siege',
      currentValue: formatCompact(profile.troops.siege[11]),
      targetValue: formatCompact(troopTargets.siege[11]),
      sourceBasis: 'r/Evony_TKR · Server 806 Mechanics',
      actionType: 'apply_troop_layer',
      actionLabel: 'Set to Target',
      actionPayload: { troopType: 'siege', tier: 11, targetCount: troopTargets.siege[11] },
    });
  }

  const highRanged = ([12, 13, 14, 15, 16, 17] as TroopTier[])
    .filter((t) => t <= maxTier)
    .reduce((s, t) => s + (profile.troops.ranged[t] || 0), 0);
  const targetHighRanged = ([12, 13, 14, 15, 16, 17] as TroopTier[])
    .filter((t) => t <= maxTier)
    .reduce((s, t) => s + (troopTargets.ranged[t] || 0), 0);
  if (!isGhosting && highRanged < targetHighRanged * 0.72) {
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

  // --- FLAT REFINES & IN-CITY BUFFS ---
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
        'Flat refines massively outperform % refines on T1 troops because base HP is only ~480 and flat values are less exposed to enemy % debuffs.',
      metricLabel: 'Mounted Flat HP',
      currentValue: `+${formatExact(mntFlat.hp)}`,
      targetValue: `+${formatExact(mntFlatTarget.hp)}`,
      sourceBasis: 'Empire Build Academy · Server 806 Mechanics',
      actionType: 'open_buffs',
      actionLabel: 'Edit Refines',
    });
  }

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
      if (atkCur < atkTgt * 0.8) {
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
          summary: `Currently ${atkCur}% vs K${profile.keepLevel} ${threatMeta.shortLabel} benchmark of ${atkTgt}%.`,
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

  // --- ENEMY DEBUFFS & LOPSIDED HOLE DETECTION ---
  if (!isGhosting) {
    const maxAtkDebuff = Math.max(
      profile.buffs.enemyDebuff.ground.atk,
      profile.buffs.enemyDebuff.ranged.atk,
      profile.buffs.enemyDebuff.mounted.atk,
      profile.buffs.enemyDebuff.siege.atk
    );

    const debuffChecks: Array<{ type: TroopType; priority: Recommendation['severity'] }> = [
      { type: 'ranged', priority: 'critical' },
      { type: 'siege', priority: isMountedTrap || isSiegeWall ? 'critical' : 'high' },
      { type: 'mounted', priority: isGroundTrap || isGroundWall ? 'critical' : 'high' },
      { type: 'ground', priority: isRangedWall ? 'critical' : 'high' },
    ];

    debuffChecks.forEach(({ type, priority }) => {
      const cur = profile.buffs.enemyDebuff[type].atk;
      const tgt = buffTargets.enemyDebuff[type].atk;
      const isLopsidedHole = maxAtkDebuff >= 900 && cur < maxAtkDebuff * 0.6;

      if (isLopsidedHole || cur < tgt * 0.8) {
        recs.push({
          id: `debuff-${type}-atk`,
          severity: isLopsidedHole ? 'critical' : priority,
          category: 'Debuffs',
          title: isLopsidedHole
            ? `Fix lopsided Enemy ${TROOP_META[type].label} Attack debuff hole`
            : `Increase Enemy ${TROOP_META[type].label} Attack Debuff`,
          summary: isLopsidedHole
            ? `Your ${TROOP_META[type].label} Atk debuff (-${cur}%) lags far behind your best debuff (-${maxAtkDebuff}%). Attackers hitting with ${TROOP_META[type].label} will exploit this gap.`
            : `Current -${cur}% leaves a ${tgt - cur}% gap versus the K${profile.keepLevel} ${threatMeta.shortLabel} benchmark (-${tgt}%).`,
          detail:
            'In Evony, debuffs cut up to 50% of an attacker’s stats. Swap in Sub-City Mayor gear pieces or mayors targeting this troop type (e.g. Achaemenidae → Parthian → Apollo rings/weapons and debuff mayors like Baldwin, Mark Antony, or Hojo Ujiyasu).',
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
