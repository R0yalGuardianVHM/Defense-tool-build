export type TroopType = 'ground' | 'ranged' | 'mounted' | 'siege';

export type TroopTier =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17;

export type DefenseArchetype =
  | 't1_mounted_trap'
  | 't1_ground_trap'
  | 'hybrid_t1_wall'
  | 'siege_ranged_wall'
  | 'ranged_kill_wall'
  | 'ground_heavy_keep'
  | 'balanced_keep'
  | 'solo_trap'
  | 'ghosting_lean';

export type ThreatLevel = 'solos' | 'mid_rallies' | 'whale_rallies';

export type SpecialtyLevel = 'none' | 'green' | 'blue' | 'purple' | 'orange' | 'gold';

export type SubGearTier =
  | 'none'
  | 'achaemenidae'
  | 'parthian'
  | 'apollo'
  | 'mixed_civ';

export type WallGearSet =
  | 'dragon_ares'
  | 'imperial_asura'
  | 'achaemenidae_parthian'
  | 'apollo'
  | 'koryo_civ'
  | 'mixed';

export interface GhostingConfig {
  marchSize: number;
  marchSlots: number;
}

export interface EquipmentConfig {
  subCities: number;
  subGearTier: SubGearTier;
  wallGearSet: WallGearSet;
  hasSiegeRangeCivPiece: boolean;
}

export type StatKey =
  | 'groundAtk'
  | 'groundDef'
  | 'groundHp'
  | 'rangedAtk'
  | 'rangedDef'
  | 'rangedHp'
  | 'mountedAtk'
  | 'mountedDef'
  | 'mountedHp'
  | 'siegeAtk'
  | 'siegeDef'
  | 'siegeHp'
  | 'enemyGroundAtk'
  | 'enemyGroundDef'
  | 'enemyGroundHp'
  | 'enemyRangedAtk'
  | 'enemyRangedDef'
  | 'enemyRangedHp'
  | 'enemyMountedAtk'
  | 'enemyMountedDef'
  | 'enemyMountedHp'
  | 'enemySiegeAtk'
  | 'enemySiegeDef'
  | 'enemySiegeHp'
  | 'marchSize'
  | 'siegeRange'
  | 'rangedRange';

export type StatBundle = Partial<Record<StatKey, number>>;

export interface AscensionTier {
  star: 1 | 2 | 3 | 4 | 5;
  label: string;
  stats: StatBundle;
}

export interface CovenantTier {
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  description: string;
  stats: StatBundle;
}

export interface SpecialtyDef {
  name: string;
  maxSummary: string;
  maxStats: StatBundle;
}

export type SkillConflictGroup =
  | 'mounted_atk'
  | 'mounted_def'
  | 'mounted_hp'
  | 'ranged_atk'
  | 'ranged_def'
  | 'ranged_hp'
  | 'ground_atk'
  | 'ground_def'
  | 'ground_hp'
  | 'siege_atk'
  | 'siege_def'
  | 'siege_hp'
  | 'ranged_range'
  | 'siege_range'
  | 'march_size'
  | 'wall_mixed_atk'
  | 'trap_atk'
  | 'resource_protect';

export interface GeneralDef {
  id: string;
  name: string;
  role: 'Wall Main' | 'Versatile Wall' | 'Trap Specialist' | 'Caution / Non-PvP';
  bestFor: DefenseArchetype[];
  metaTier: 'S' | 'A' | 'B' | 'C';
  mainSkillName: string;
  mainSkillSummary: string;
  mainSkillStats: StatBundle;
  mainSkillConflicts: SkillConflictGroup[];
  hasCovenant: boolean;
  covenantPartners: string[];
  covenantTiers: CovenantTier[];
  ascension: AscensionTier[];
  specialties: [SpecialtyDef, SpecialtyDef, SpecialtyDef, SpecialtyDef];
  notes: string;
  recommendedAssistants: string[];
  incompatibleWith?: string[];
  isAssistantSafe: boolean;
}

export interface SkillBookDef {
  id: string;
  name: string;
  level4Summary: string;
  conflictGroup: SkillConflictGroup;
  stats: StatBundle;
  recommendedFor: DefenseArchetype[];
}

export interface GeneralSlotConfig {
  generalId: string;
  ascendedStars: 0 | 1 | 2 | 3 | 4 | 5;
  specialties: [SpecialtyLevel, SpecialtyLevel, SpecialtyLevel, SpecialtyLevel];
  covenantPartnersOwned: string[];
  covenantTierOverride: number | null;
  skillBookIds: [string, string, string];
}

export type TroopMatrix = Record<TroopType, Record<TroopTier, number>>;

export interface TroopStatSet {
  atk: number;
  def: number;
  hp: number;
}

export interface BuffInputs {
  inCity: Record<TroopType, TroopStatSet>;
  enemyDebuff: Record<TroopType, TroopStatSet>;
  flatRefines: Record<TroopType, TroopStatSet>;
}

export interface KeepProfile {
  id: string;
  name: string;
  keepLevel: number;
  archetype: DefenseArchetype;
  threatLevel: ThreatLevel;
  updatedAt: string;
  mainGeneral: GeneralSlotConfig;
  assistantGeneral: GeneralSlotConfig;
  troops: TroopMatrix;
  buffs: BuffInputs;
  ghosting: GhostingConfig;
  equipment: EquipmentConfig;
}

export type RecommendationSeverity = 'critical' | 'high' | 'optimize';
export type RecommendationCategory = 'Generals' | 'Gear' | 'Troops' | 'Buffs' | 'Debuffs';

export interface Recommendation {
  id: string;
  severity: RecommendationSeverity;
  category: RecommendationCategory;
  title: string;
  summary: string;
  detail: string;
  metricLabel?: string;
  currentValue?: string;
  targetValue?: string;
  sourceBasis?: string;
  actionType?:
    | 'apply_troop_layer'
    | 'apply_all_layers'
    | 'apply_general_fix'
    | 'open_generals'
    | 'open_buffs'
    | 'open_troops';
  actionLabel?: string;
  actionPayload?: {
    troopType?: TroopType;
    tier?: TroopTier;
    targetCount?: number;
    generalRole?: 'main' | 'assistant';
    newGeneralId?: string;
    equipBookId?: string;
    zeroAssistantStars?: boolean;
  };
}

export interface MatchupRating {
  attackType: TroopType;
  label: string;
  status: 'Strong' | 'Moderate' | 'Vulnerable' | 'Critical';
  score: number;
  reason: string;
}

export type NavView =
  | 'overview'
  | 'quicksetup'
  | 'generals'
  | 'troops'
  | 'buffs'
  | 'recommendations';
