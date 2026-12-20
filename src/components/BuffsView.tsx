import { useState, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  ARCHETYPE_INFO,
  getMetaBuffTargets,
  SUB_GEAR_OPTIONS,
  TROOP_META,
  TROOP_TYPES,
  WALL_GEAR_OPTIONS,
} from '../data/metaTargets';
import {
  BuffInputs,
  EquipmentConfig,
  KeepProfile,
  SubGearTier,
  TroopStatSet,
  TroopType,
  WallGearSet,
} from '../types/defense';
import { flatRefineToPercent, formatExact } from '../utils/recommendations';
import { TroopEmblem } from './TroopEmblem';

interface BuffsViewProps {
  profile: KeepProfile;
  onUpdateBuff: (
    section: keyof BuffInputs,
    troopType: TroopType,
    stat: keyof TroopStatSet,
    value: number
  ) => void;
  onUpdateEquipment: (patch: Partial<EquipmentConfig>) => void;
  onApplyMetaBuffs: () => void;
  onClearBuffs: () => void;
}

const ALL_STAT_COLS: Array<{ key: keyof TroopStatSet; label: string }> = [
  { key: 'atk', label: 'Attack' },
  { key: 'def', label: 'Defense' },
  { key: 'hp', label: 'HP' },
];

function StatMatrixSection({
  title,
  subtitle,
  prefix,
  suffix,
  cols = ALL_STAT_COLS,
  headerAction,
  values,
  targets,
  onUpdate,
}: {
  title: string;
  subtitle: string;
  prefix: string;
  suffix: string;
  cols?: Array<{ key: keyof TroopStatSet; label: string }>;
  headerAction?: ReactNode;
  values: Record<TroopType, TroopStatSet>;
  targets: Record<TroopType, TroopStatSet>;
  onUpdate: (type: TroopType, stat: keyof TroopStatSet, val: number) => void;
}) {
  return (
    <section className="bg-[#14181f] border border-[#252b36] rounded-lg overflow-hidden">
      <div className="px-6 py-4 border-b border-[#252b36] flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">{title}</h2>
          <p className="text-xs text-[#8b96a8]">{subtitle}</p>
        </div>
        {headerAction}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-[#252b36] bg-[#11151b] text-left text-xs font-semibold text-[#9aa5b6]">
              <th className="px-6 py-3 whitespace-nowrap">Troop Type</th>
              {cols.map((c) => (
                <th key={c.key} className="px-4 py-3 whitespace-nowrap">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#202631]">
            {TROOP_TYPES.map((type) => (
              <tr key={type} className="hover:bg-[#191e27] transition-colors">
                <td className="px-6 py-3.5 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <TroopEmblem type={type} size="sm" />
                    <span className="text-sm font-medium text-[#eef2f6]">
                      {TROOP_META[type].label}
                    </span>
                  </div>
                </td>
                {cols.map((col) => {
                  const val = values[type][col.key];
                  const target = targets[type][col.key];
                  const ratio = target > 0 ? val / target : 1;
                  const pctBar = target > 0 ? Math.min(100, Math.round(ratio * 100)) : 100;
                  const statusColor =
                    target === 0
                      ? '#5d8cc4'
                      : ratio >= 0.9
                      ? '#34a873'
                      : ratio >= 0.72
                      ? '#d99126'
                      : '#d64545';

                  return (
                    <td key={col.key} className="px-4 py-3 min-w-[175px]">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-mono text-[#6e7889]">{prefix}</span>
                          <input
                            type="number"
                            min={0}
                            value={val === 0 ? '' : val}
                            placeholder="0"
                            onFocus={(e) => e.currentTarget.select()}
                            onChange={(e) =>
                              onUpdate(type, col.key, Math.max(0, Number(e.target.value) || 0))
                            }
                            aria-label={`${TROOP_META[type].label} ${col.label}`}
                            className="w-full h-8 px-2.5 rounded-md bg-[#1b2029] border border-[#323a48] text-right font-mono text-xs text-[#f0f3f7] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
                          />
                          {suffix && (
                            <span className="text-xs font-mono text-[#6e7889]">{suffix}</span>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#788396]">
                          <span>
                            {target > 0 ? `Meta ${prefix}${formatExact(target)}${suffix}` : 'Optional'}
                          </span>
                          {target > 0 && (
                            <span style={{ color: statusColor }}>
                              {Math.round(ratio * 100)}%
                            </span>
                          )}
                        </div>
                        {target > 0 && (
                          <div className="h-1 w-full bg-[#222834] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-200"
                              style={{ width: `${pctBar}%`, backgroundColor: statusColor }}
                            />
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function BuffsView({
  profile,
  onUpdateBuff,
  onUpdateEquipment,
  onApplyMetaBuffs,
  onClearBuffs,
}: BuffsViewProps) {
  const [debuffMode, setDebuffMode] = useState<'basic' | 'full'>('basic');
  const targets = getMetaBuffTargets(
    profile.keepLevel,
    profile.archetype,
    profile.threatLevel
  );
  const arch = ARCHETYPE_INFO[profile.archetype];
  const flatTroopType: TroopType =
    profile.archetype === 't1_ground_trap' || profile.archetype === 'ground_heavy_keep'
      ? 'ground'
      : 'mounted';
  const flatTroopLabel = TROOP_META[flatTroopType].label;
  const activeFlat = profile.buffs.flatRefines[flatTroopType];

  const eq = profile.equipment;
  const subOption = SUB_GEAR_OPTIONS[eq.subGearTier];
  const wallOption = WALL_GEAR_OPTIONS[eq.wallGearSet];
  const estSubDebuff = eq.subCities * subOption.approxPerSubAtkDebuff;

  const debuffCols =
    debuffMode === 'basic'
      ? [{ key: 'atk' as const, label: 'Enemy Attack (-%)' }]
      : ALL_STAT_COLS;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-[#f2f5f9]">
            Buffs, Refines, Debuffs & Gear
          </h1>
          <p className="text-sm text-[#9aa5b6]">
            Enter the exact percentages from your latest defense battle report, wall refines, and subordinate city gear (Achaemenidae → Parthian → Apollo → Civ).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={onClearBuffs}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#323a48] bg-[#1b2029] text-[#9aa5b6] hover:border-[#d64545] hover:text-[#f29595] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear to 0
          </button>
          <button
            onClick={onApplyMetaBuffs}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-[#323a48] bg-[#1b2029] text-[#e8ecf2] hover:border-[#c9a24b] hover:text-[#e9cb7e] transition-colors whitespace-nowrap shrink-0"
          >
            Fill Benchmark Values
          </button>
        </div>
      </div>

      {/* Sub-City & Wall Gear Progression Tracker */}
      <section className="bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
              Sub-City & Wall Gear Setup (Apollo / Parthian / Civ)
            </h2>
            <p className="text-xs text-[#8b96a8]">
              Tracks your debuff gear tier (Achaemenidae → Parthian → Apollo) and Civilization Siege Range piece.
            </p>
          </div>
          <span className="font-mono text-xs text-[#c9a24b] tabular-nums">
            Est. Sub Gear Contribution: ~-{estSubDebuff}% Enemy Atk
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="space-y-1.5 text-xs text-[#b4bece]">
            <span>Subordinate Cities ({eq.subCities})</span>
            <input
              type="number"
              min={1}
              max={12}
              value={eq.subCities}
              onChange={(e) =>
                onUpdateEquipment({
                  subCities: Math.max(1, Math.min(12, Number(e.target.value) || 1)),
                })
              }
              className="w-full h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] font-mono text-sm text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
            />
          </label>

          <label className="space-y-1.5 text-xs text-[#b4bece]">
            <span>Sub-City Mayor Gear Tier</span>
            <select
              value={eq.subGearTier}
              onChange={(e) => onUpdateEquipment({ subGearTier: e.target.value as SubGearTier })}
              className="w-full h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-xs text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
            >
              {(Object.keys(SUB_GEAR_OPTIONS) as SubGearTier[]).map((k) => (
                <option key={k} value={k}>
                  {SUB_GEAR_OPTIONS[k].label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs text-[#b4bece]">
            <span>Main Wall General Gear Set</span>
            <select
              value={eq.wallGearSet}
              onChange={(e) => onUpdateEquipment({ wallGearSet: e.target.value as WallGearSet })}
              className="w-full h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-xs text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
            >
              {(Object.keys(WALL_GEAR_OPTIONS) as WallGearSet[]).map((k) => (
                <option key={k} value={k}>
                  {WALL_GEAR_OPTIONS[k].label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#252b36] text-xs text-[#9aa5b6]">
          <div className="space-y-1">
            <div>
              <strong className="text-[#e8ecf2]">Sub-City Note:</strong> {subOption.note}
            </div>
            <div>
              <strong className="text-[#e8ecf2]">Wall Gear Note:</strong> {wallOption.note}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#e8ecf2] cursor-pointer select-none whitespace-nowrap shrink-0">
            <input
              type="checkbox"
              checked={eq.hasSiegeRangeCivPiece}
              onChange={(e) => onUpdateEquipment({ hasSiegeRangeCivPiece: e.target.checked })}
              className="accent-[#c9a24b] rounded"
            />
            +15% Siege Attack Range Civ Gear
          </label>
        </div>
      </section>

      {/* Flat Refine Efficiency Insight */}
      <section className="bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-4">
        <div className="space-y-0.5">
          <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
            Flat Refine Impact: T1 vs T14 {flatTroopLabel}
          </h2>
          <p className="text-xs text-[#8b96a8]">
            Recommended refine priority for {arch.shortName}:{' '}
            <span className="text-[#c9a24b]">{arch.flatRefinePriority}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {ALL_STAT_COLS.map((stat) => {
            const val = activeFlat[stat.key];
            const t1Pct = flatRefineToPercent(val, flatTroopType, stat.key, 't1');
            const t14Pct = flatRefineToPercent(val, flatTroopType, stat.key, 't14');
            return (
              <div
                key={stat.key}
                className="p-4 rounded-md bg-[#11151b] border border-[#252b36] space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9aa5b6]">{flatTroopLabel} Flat {stat.label}</span>
                  <span className="font-mono font-semibold text-[#e8ecf2] tabular-nums">
                    +{formatExact(val)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3 pt-1">
                  <div>
                    <div className="text-[11px] text-[#788396]">Effective on T1</div>
                    <div className="font-mono text-xl font-semibold text-[#c9a24b] tabular-nums">
                      +{Math.round(t1Pct)}%
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[#788396]">Effective on T14</div>
                    <div className="font-mono text-sm font-medium text-[#9aa5b6] tabular-nums">
                      +{t14Pct.toFixed(1)}%
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <StatMatrixSection
        title="In-City Troop Buffs (%)"
        subtitle="Total defending percentages shown in your battle report (Research, Generals, Gear, Duty Officers, Dragons & Blazons)."
        prefix="+"
        suffix="%"
        values={profile.buffs.inCity}
        targets={targets.inCity}
        onUpdate={(type, stat, val) => onUpdateBuff('inCity', type, stat, val)}
      />

      <StatMatrixSection
        title="Enemy Troop Debuffs (%)"
        subtitle="Enter as positive numbers (e.g. enter 1050 for -1050%). Switch to Full to enter Defense and HP debuffs."
        prefix="-"
        suffix="%"
        cols={debuffCols}
        headerAction={
          <div className="flex items-center gap-1 p-1 bg-[#11151b] border border-[#252b36] rounded-md shrink-0">
            <button
              onClick={() => setDebuffMode('basic')}
              className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                debuffMode === 'basic'
                  ? 'bg-[#c9a24b] text-[#0c0e12]'
                  : 'text-[#9aa5b6] hover:text-[#eef2f6]'
              }`}
            >
              Basic (Atk)
            </button>
            <button
              onClick={() => setDebuffMode('full')}
              className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                debuffMode === 'full'
                  ? 'bg-[#c9a24b] text-[#0c0e12]'
                  : 'text-[#9aa5b6] hover:text-[#eef2f6]'
              }`}
            >
              Full (All)
            </button>
          </div>
        }
        values={profile.buffs.enemyDebuff}
        targets={targets.enemyDebuff}
        onUpdate={(type, stat, val) => onUpdateBuff('enemyDebuff', type, stat, val)}
      />

      <StatMatrixSection
        title="Wall General Flat Refines"
        subtitle="Sum of numeric (non-percentage) refines across your Main Wall General's 6 gear pieces."
        prefix="+"
        suffix=""
        values={profile.buffs.flatRefines}
        targets={targets.flatRefines}
        onUpdate={(type, stat, val) => onUpdateBuff('flatRefines', type, stat, val)}
      />
    </div>
  );
}
