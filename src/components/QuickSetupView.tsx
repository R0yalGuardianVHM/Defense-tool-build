import { useState, useEffect } from 'react';
import { ArrowRight, AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import {
  createEmptyTroops,
  getMaxUnlockedTier,
  getMetaTroopTargets,
  SUB_GEAR_OPTIONS,
  TROOP_META,
  TROOP_TIERS,
  TROOP_TYPES,
  WALL_GEAR_OPTIONS,
} from '../data/metaTargets';
import { DefenseStylePicker } from './DefenseStylePicker';
import {
  BuffInputs,
  DefenseArchetype,
  EquipmentConfig,
  GhostingConfig,
  KeepProfile,
  NavView,
  Recommendation,
  SubGearTier,
  ThreatLevel,
  TroopMatrix,
  TroopStatSet,
  TroopTier,
  TroopType,
  WallGearSet,
} from '../types/defense';
import {
  computeTroopSummary,
  flatRefineToPercent,
  formatCompact,
  parseCompactInput,
} from '../utils/recommendations';
import { TroopEmblem } from './TroopEmblem';

interface QuickSetupViewProps {
  profile: KeepProfile;
  recommendations: Recommendation[];
  onChangeKeepLevel: (level: number) => void;
  onChangeArchetype: (archetype: DefenseArchetype) => void;
  onChangeThreatLevel: (level: ThreatLevel) => void;
  onReplaceTroops: (matrix: TroopMatrix) => void;
  onUpdateTroop: (type: TroopType, tier: TroopTier, count: number) => void;
  onUpdateBuff: (
    section: keyof BuffInputs,
    troopType: TroopType,
    stat: keyof TroopStatSet,
    value: number
  ) => void;
  onUpdateGhosting: (patch: Partial<GhostingConfig>) => void;
  onUpdateEquipment: (patch: Partial<EquipmentConfig>) => void;
  onClearBuffs: () => void;
  onNavigate: (view: NavView) => void;
  onApplyRecommendation: (rec: Recommendation) => void;
}

function ShorthandInput({
  value,
  label,
  onCommit,
  placeholder = '0',
}: {
  value: number;
  label: string;
  onCommit: (next: number) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState(value > 0 ? formatCompact(value) : '');
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(value > 0 ? formatCompact(value) : '');
    }
  }, [value, focused]);

  return (
    <input
      type="text"
      value={draft}
      aria-label={label}
      placeholder={placeholder}
      onFocus={(e) => {
        const el = e.currentTarget;
        setFocused(true);
        setDraft(value > 0 ? formatCompact(value) : '');
        requestAnimationFrame(() => el.select());
      }}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        if (!next.trim().endsWith('.')) {
          onCommit(parseCompactInput(next));
        }
      }}
      onBlur={() => {
        setFocused(false);
        onCommit(parseCompactInput(draft));
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
      className="w-full h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-right font-mono text-sm text-[#f0f3f7] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
    />
  );
}

const SEV_COLOR: Record<Recommendation['severity'], string> = {
  critical: 'text-[#e56868]',
  high: 'text-[#e0a846]',
  optimize: 'text-[#7ba5d8]',
};

const SEV_LABEL: Record<Recommendation['severity'], string> = {
  critical: 'Critical',
  high: 'High',
  optimize: 'Optimize',
};

export function QuickSetupView({
  profile,
  recommendations,
  onChangeKeepLevel,
  onChangeArchetype,
  onChangeThreatLevel,
  onReplaceTroops,
  onUpdateTroop,
  onUpdateBuff,
  onUpdateGhosting,
  onUpdateEquipment,
  onClearBuffs,
  onNavigate,
  onApplyRecommendation,
}: QuickSetupViewProps) {
  const [lowLayerDraft, setLowLayerDraft] = useState('100k');
  const [showFullDebuffs, setShowFullDebuffs] = useState(false);

  const maxTier = getMaxUnlockedTier(profile.keepLevel);
  const targets = getMetaTroopTargets(
    profile.keepLevel,
    profile.archetype,
    profile.threatLevel
  );
  const summary = computeTroopSummary(
    profile.troops,
    profile.keepLevel,
    profile.archetype,
    profile.ghosting,
    profile.threatLevel
  );
  const highTiers = ([11, 12, 13, 14, 15, 16, 17] as TroopTier[]).filter((t) => t <= maxTier);

  const applyUniformLowLayers = (amountStr: string) => {
    const amount = parseCompactInput(amountStr);
    const next: TroopMatrix = {
      ground: { ...profile.troops.ground },
      ranged: { ...profile.troops.ranged },
      mounted: { ...profile.troops.mounted },
      siege: { ...profile.troops.siege },
    };
    for (const type of TROOP_TYPES) {
      for (const tier of TROOP_TIERS) {
        if (tier > maxTier || tier > 10) continue;
        if (tier === 1 && (type === 'mounted' || type === 'ground')) {
          if (next[type][1] < amount) next[type][1] = amount;
          continue;
        }
        next[type][tier] = amount;
      }
    }
    onReplaceTroops(next);
  };

  const handleStartBlank = () => {
    onReplaceTroops(createEmptyTroops());
    onClearBuffs();
  };

  const flatTroopType: TroopType =
    profile.archetype === 't1_ground_trap' || profile.archetype === 'ground_heavy_keep'
      ? 'ground'
      : 'mounted';
  const flatTroopLabel = TROOP_META[flatTroopType].label;
  const t1FlatHpPct = Math.round(
    flatRefineToPercent(profile.buffs.flatRefines[flatTroopType].hp, flatTroopType, 'hp', 't1')
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-[#f2f5f9]">
            Enter My Keep
          </h1>
          <p className="text-sm text-[#9aa5b6]">
            Plug in what is currently inside your keep, your in-city battle report buffs, debuffs, ghosting capacity, and gear tier. Recommendations update live on the right.
          </p>
        </div>

        <button
          onClick={handleStartBlank}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-[#323a48] bg-[#1b2029] text-xs font-medium text-[#c5cedb] hover:border-[#d64545] hover:text-[#f29595] transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear All to Zero
        </button>
      </div>

      <DefenseStylePicker
        keepLevel={profile.keepLevel}
        archetype={profile.archetype}
        threatLevel={profile.threatLevel ?? 'mid_rallies'}
        onChangeKeepLevel={onChangeKeepLevel}
        onChangeArchetype={onChangeArchetype}
        onChangeThreatLevel={onChangeThreatLevel}
        onApplyStyleTargets={() =>
          onReplaceTroops(
            getMetaTroopTargets(profile.keepLevel, profile.archetype, profile.threatLevel)
          )
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          {/* Step 1: Troop Layers */}
          <section className="bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
                  1. Troop Layers Inside My Keep
                </h2>
                <p className="text-xs text-[#8b96a8]">
                  Use shorthand like <span className="font-mono text-[#e8ecf2]">250m</span>,{' '}
                  <span className="font-mono text-[#e8ecf2]">1.5m</span>, or{' '}
                  <span className="font-mono text-[#e8ecf2]">100k</span>.
                </p>
              </div>
              <button
                onClick={() => onNavigate('troops')}
                className="text-xs font-medium text-[#c9a24b] hover:text-[#e0be6f] whitespace-nowrap shrink-0"
              >
                Open Full T1–T{maxTier} Grid →
              </button>
            </div>

            <div className="pt-4 border-t border-[#252b36] space-y-3">
              <div className="text-xs font-medium text-[#b4bece]">
                Frontline T1 Meat Shield
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(['mounted', 'ground'] as TroopType[]).map((type) => (
                  <div key={type} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 text-[#e8ecf2]">
                        <TroopEmblem type={type} size="sm" />
                        T1 {TROOP_META[type].label}
                      </span>
                      <span className="font-mono text-[#788396] tabular-nums">
                        Target {formatCompact(targets[type][1])}
                      </span>
                    </div>
                    <ShorthandInput
                      value={profile.troops[type][1] || 0}
                      label={`T1 ${TROOP_META[type].label} count`}
                      onCommit={(val) => onUpdateTroop(type, 1, val)}
                      placeholder="e.g. 200m"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#252b36] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-medium text-[#b4bece]">
                  Quick-Set Standard Layers (T2–T10 All Troops + T1 RNG/SGE)
                </div>
                <span className="font-mono text-[11px] text-[#8b96a8] tabular-nums">
                  {summary.filledUnlockedSlots}/{summary.totalUnlockedSlots} tiers filled
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={lowLayerDraft}
                  onChange={(e) => setLowLayerDraft(e.target.value)}
                  placeholder="100k"
                  aria-label="Uniform layer count"
                  className="w-28 h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-right font-mono text-sm text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
                />
                {['25k', '50k', '100k', '250k', '500k'].map((preset) => (
                  <button
                    key={preset}
                    onClick={() => {
                      setLowLayerDraft(preset);
                      applyUniformLowLayers(preset);
                    }}
                    className="h-9 px-2.5 rounded-md border border-[#2c3442] bg-[#1b2029] font-mono text-xs text-[#c5cedb] hover:border-[#c9a24b] hover:text-[#e9cb7e] transition-colors whitespace-nowrap shrink-0"
                  >
                    {preset}
                  </button>
                ))}
                <button
                  onClick={() => applyUniformLowLayers(lowLayerDraft)}
                  className="h-9 px-3.5 rounded-md bg-[#c9a24b] text-[#0c0e12] text-xs font-semibold hover:bg-[#d8b460] transition-colors whitespace-nowrap shrink-0"
                >
                  Apply to Layers
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-[#252b36] space-y-3">
              <div className="text-xs font-medium text-[#b4bece]">
                High-Tier Troops (T11–T{maxTier})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="text-left text-xs text-[#8b96a8] border-b border-[#252b36]">
                      <th className="py-2 pr-3 font-medium">Tier</th>
                      {TROOP_TYPES.map((type) => (
                        <th key={type} className="py-2 px-1.5 font-medium">
                          {TROOP_META[type].label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#202631]">
                    {highTiers.map((tier) => (
                      <tr key={tier}>
                        <td className="py-2 pr-3 font-mono text-xs font-semibold text-[#e8ecf2] whitespace-nowrap">
                          T{tier}
                        </td>
                        {TROOP_TYPES.map((type) => (
                          <td key={type} className="py-2 px-1.5 min-w-[100px]">
                            <ShorthandInput
                              value={profile.troops[type][tier] || 0}
                              label={`T${tier} ${TROOP_META[type].label} count`}
                              onCommit={(val) => onUpdateTroop(type, tier, val)}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Step 2: Current In-City Buffs */}
          <section className="bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
                2. Current In-City Buffs (%)
              </h2>
              <p className="text-xs text-[#8b96a8]">
                Copy the green defending percentages straight from a recent defense battle report.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="text-left text-xs text-[#8b96a8] border-b border-[#252b36]">
                    <th className="py-2 pr-3 font-medium">Troop</th>
                    <th className="py-2 px-1.5 font-medium">Attack %</th>
                    <th className="py-2 px-1.5 font-medium">Defense %</th>
                    <th className="py-2 px-1.5 font-medium">HP %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#202631]">
                  {TROOP_TYPES.map((type) => (
                    <tr key={type}>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 text-sm text-[#eef2f6]">
                          <TroopEmblem type={type} size="sm" />
                          {TROOP_META[type].label}
                        </span>
                      </td>
                      {(['atk', 'def', 'hp'] as const).map((stat) => {
                        const val = profile.buffs.inCity[type][stat];
                        return (
                          <td key={stat} className="py-2 px-1.5 min-w-[104px]">
                            <input
                              type="number"
                              min={0}
                              value={val === 0 ? '' : val}
                              placeholder="0"
                              aria-label={`In-city ${TROOP_META[type].label} ${stat}`}
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(e) =>
                                onUpdateBuff(
                                  'inCity',
                                  type,
                                  stat,
                                  Math.max(0, Number(e.target.value) || 0)
                                )
                              }
                              className="w-full h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-right font-mono text-sm text-[#f0f3f7] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Step 3: Basic Debuffs & Flat Refines */}
          <section className="bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
                  3. Basic Enemy Debuffs & Flat Refines
                </h2>
                <p className="text-xs text-[#8b96a8]">
                  Enter debuffs as positive numbers (e.g. enter <span className="font-mono text-[#e8ecf2]">750</span> for <span className="font-mono text-[#e8ecf2]">-750%</span> enemy attack).
                </p>
              </div>
              <button
                onClick={() => setShowFullDebuffs((v) => !v)}
                className="text-xs font-medium text-[#c9a24b] hover:text-[#e0be6f] whitespace-nowrap shrink-0"
              >
                {showFullDebuffs ? 'Show Attack Debuffs Only' : 'Add Def & HP Debuffs'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {TROOP_TYPES.map((type) => {
                const atkVal = profile.buffs.enemyDebuff[type].atk;
                return (
                  <div key={type} className="space-y-1.5">
                    <label className="text-xs text-[#b4bece] block">
                      Enemy {TROOP_META[type].label} Atk (-%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={atkVal === 0 ? '' : atkVal}
                      placeholder="0"
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        onUpdateBuff(
                          'enemyDebuff',
                          type,
                          'atk',
                          Math.max(0, Number(e.target.value) || 0)
                        )
                      }
                      className="w-full h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-right font-mono text-sm text-[#f0f3f7] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
                    />
                    {showFullDebuffs && (
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        {(['def', 'hp'] as const).map((stat) => {
                          const subVal = profile.buffs.enemyDebuff[type][stat];
                          return (
                            <label key={stat} className="space-y-0.5 text-[11px] text-[#788396]">
                              <span className="uppercase">{stat} -%</span>
                              <input
                                type="number"
                                min={0}
                                value={subVal === 0 ? '' : subVal}
                                placeholder="0"
                                onFocus={(e) => e.currentTarget.select()}
                                onChange={(e) =>
                                  onUpdateBuff(
                                    'enemyDebuff',
                                    type,
                                    stat,
                                    Math.max(0, Number(e.target.value) || 0)
                                  )
                                }
                                className="w-full h-8 px-2 rounded-md bg-[#11151b] border border-[#2c3442] text-right font-mono text-xs text-[#e8ecf2] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
                              />
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#252b36] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#b4bece]">
                  Wall Gear Flat {flatTroopLabel} Refines (numeric, non-%)
                </span>
                <span className="font-mono text-[#c9a24b] tabular-nums">
                  Flat HP = +{t1FlatHpPct}% on T1 {flatTroopLabel}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['atk', 'def', 'hp'] as const).map((stat) => {
                  const flatVal = profile.buffs.flatRefines[flatTroopType][stat];
                  return (
                    <label key={stat} className="space-y-1 text-xs text-[#8b96a8]">
                      <span>
                        {flatTroopLabel} Flat {stat === 'atk' ? 'Attack' : stat === 'def' ? 'Defense' : 'HP'}
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={flatVal === 0 ? '' : flatVal}
                        placeholder="0"
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) =>
                          onUpdateBuff(
                            'flatRefines',
                            flatTroopType,
                            stat,
                            Math.max(0, Number(e.target.value) || 0)
                          )
                        }
                        className="w-full h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-right font-mono text-sm text-[#f0f3f7] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Step 4: Ghosting Capacity & Gear Tier */}
          <section className="bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
                  4. Ghosting Capacity & Gear Tier
                </h2>
                <p className="text-xs text-[#8b96a8]">
                  Used for exact Ghost-Ready limits and T12–T{maxTier} cavalry exposure warnings.
                </p>
              </div>
              <span className="font-mono text-xs text-[#c9a24b] tabular-nums">
                Total Ghost Cap: {formatCompact(summary.ghostCapacity)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="space-y-1 text-xs text-[#b4bece]">
                <span>Rally Spot March Size</span>
                <ShorthandInput
                  value={profile.ghosting.marchSize}
                  label="Rally Spot March Size"
                  onCommit={(val) => onUpdateGhosting({ marchSize: Math.max(100_000, val) })}
                  placeholder="e.g. 2.8m"
                />
              </label>

              <label className="space-y-1 text-xs text-[#b4bece]">
                <span>March Slots (5 or 6)</span>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={profile.ghosting.marchSlots}
                  onChange={(e) =>
                    onUpdateGhosting({
                      marchSlots: Math.max(1, Math.min(8, Number(e.target.value) || 5)),
                    })
                  }
                  className="w-full h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-right font-mono text-sm text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
                />
              </label>

              <label className="space-y-1 text-xs text-[#b4bece]">
                <span>Sub-City Gear</span>
                <select
                  value={profile.equipment.subGearTier}
                  onChange={(e) => onUpdateEquipment({ subGearTier: e.target.value as SubGearTier })}
                  className="w-full h-9 px-2.5 rounded-md bg-[#1b2029] border border-[#323a48] text-xs text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
                >
                  {(Object.keys(SUB_GEAR_OPTIONS) as SubGearTier[]).map((k) => (
                    <option key={k} value={k}>
                      {SUB_GEAR_OPTIONS[k].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs text-[#b4bece]">
                <span>Wall Gear Set</span>
                <select
                  value={profile.equipment.wallGearSet}
                  onChange={(e) => onUpdateEquipment({ wallGearSet: e.target.value as WallGearSet })}
                  className="w-full h-9 px-2.5 rounded-md bg-[#1b2029] border border-[#323a48] text-xs text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
                >
                  {(Object.keys(WALL_GEAR_OPTIONS) as WallGearSet[]).map((k) => (
                    <option key={k} value={k}>
                      {WALL_GEAR_OPTIONS[k].label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>
        </div>

        {/* Right: Sticky Live Recommendations Feed */}
        <aside className="xl:col-span-4 xl:sticky xl:top-20 bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
              How to Strengthen
            </h2>
            <p className="text-xs text-[#8b96a8]">
              Live upgrades computed from your current numbers above.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-md bg-[#11151b] border border-[#252b36] text-xs">
            <div>
              <div className="text-[#788396]">Total Troops</div>
              <div className="font-mono text-base font-semibold text-[#f0f3f7] tabular-nums">
                {formatCompact(summary.totalCount)}
              </div>
            </div>
            <div>
              <div className="text-[#788396]">Est. Power</div>
              <div className="font-mono text-base font-semibold text-[#f0f3f7] tabular-nums">
                {formatCompact(summary.totalPower)}
              </div>
            </div>
          </div>

          {recommendations.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 className="w-7 h-7 text-[#4bc08b] mx-auto" />
              <p className="text-sm font-medium text-[#f0f3f7]">
                All K{profile.keepLevel} targets met
              </p>
              <p className="text-xs text-[#8b96a8]">
                Your current troops, buffs, and debuffs match the recommended meta build.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#252b36]">
              {recommendations.slice(0, 6).map((rec) => (
                <div key={rec.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className={`font-semibold inline-flex items-center gap-1 ${SEV_COLOR[rec.severity]}`}>
                      {rec.severity === 'critical' && <AlertTriangle className="w-3 h-3 shrink-0" />}
                      {SEV_LABEL[rec.severity]}
                    </span>
                    <span className="text-[#4f596a]">·</span>
                    <span className="text-[#8b96a8]">{rec.category}</span>
                  </div>
                  <div className="text-sm font-medium text-[#eef2f6] leading-snug">
                    {rec.title}
                  </div>
                  {rec.currentValue && rec.targetValue && (
                    <div className="font-mono text-[11px] text-[#c5cedb] tabular-nums">
                      {rec.currentValue} → {rec.targetValue}
                    </div>
                  )}
                  <p className="text-xs text-[#8b96a8] leading-relaxed">{rec.summary}</p>
                  {rec.actionLabel &&
                    (rec.actionType === 'apply_troop_layer' ||
                      rec.actionType === 'apply_all_layers' ||
                      rec.actionType === 'apply_general_fix') && (
                      <button
                        onClick={() => onApplyRecommendation(rec)}
                        className="mt-1 px-2.5 py-1 text-[11px] font-semibold rounded-sm bg-[#c9a24b]/15 text-[#e9cb7e] border border-[#c9a24b]/40 hover:bg-[#c9a24b] hover:text-[#0c0e12] transition-colors"
                      >
                        {rec.actionLabel}
                      </button>
                    )}
                </div>
              ))}
            </div>
          )}

          <button
            onClick={() => onNavigate('recommendations')}
            className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-md bg-[#c9a24b] text-[#0c0e12] text-xs font-semibold hover:bg-[#d8b460] transition-colors"
          >
            View All {recommendations.length} Recommendations
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </aside>
      </div>
    </div>
  );
}
