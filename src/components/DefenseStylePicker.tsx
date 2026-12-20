import { useState } from 'react';
import { Check } from 'lucide-react';
import {
  ARCHETYPE_INFO,
  ARCHETYPE_ORDER,
  getMaxUnlockedTier,
  KEEP_LEVEL_OPTIONS,
  THREAT_LEVEL_INFO,
  THREAT_LEVEL_ORDER,
} from '../data/metaTargets';
import { DefenseArchetype, ThreatLevel } from '../types/defense';

interface DefenseStylePickerProps {
  keepLevel: number;
  archetype: DefenseArchetype;
  threatLevel: ThreatLevel;
  onChangeKeepLevel: (level: number) => void;
  onChangeArchetype: (archetype: DefenseArchetype) => void;
  onChangeThreatLevel: (level: ThreatLevel) => void;
  onApplyStyleTargets?: () => void;
}

type CategoryFilter = 'All' | 'T1 Traps' | 'High-Tier Walls' | 'Lean / Ghost';

export function DefenseStylePicker({
  keepLevel,
  archetype,
  threatLevel,
  onChangeKeepLevel,
  onChangeArchetype,
  onChangeThreatLevel,
  onApplyStyleTargets,
}: DefenseStylePickerProps) {
  const [filter, setFilter] = useState<CategoryFilter>('All');
  const maxTier = getMaxUnlockedTier(keepLevel);
  const selected = ARCHETYPE_INFO[archetype];

  const styles = ARCHETYPE_ORDER.map((id) => ARCHETYPE_INFO[id]).filter(
    (s) => filter === 'All' || s.category === filter
  );

  return (
    <section className="bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b border-[#252b36]">
        <div className="space-y-1 max-w-2xl">
          <h2 className="font-display text-xl font-bold text-[#f2f5f9]">
            Keep Level, Threat Level & Defense Style
          </h2>
          <p className="text-xs text-[#9aa5b6] leading-relaxed">
            Pick your Keep Level and what kind of hits you want to stop. Troop targets, buff benchmarks, and recommendations adjust automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3 shrink-0">
          <label className="space-y-1 text-xs text-[#9aa5b6]">
            <span>Available Keep Level</span>
            <select
              value={keepLevel}
              onChange={(e) => onChangeKeepLevel(Number(e.target.value))}
              className="h-10 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-sm font-mono text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
            >
              {KEEP_LEVEL_OPTIONS.map((lv) => (
                <option key={lv} value={lv}>
                  K{lv} (Max T{getMaxUnlockedTier(lv)})
                </option>
              ))}
            </select>
          </label>

          {onApplyStyleTargets && (
            <button
              onClick={onApplyStyleTargets}
              className="h-10 px-4 rounded-md border border-[#c9a24b]/60 bg-[#c9a24b]/14 text-xs font-semibold text-[#f0d386] hover:bg-[#c9a24b] hover:text-[#0c0e12] transition-colors whitespace-nowrap shrink-0"
            >
              Load Style Targets
            </button>
          )}
        </div>
      </div>

      {/* Target Threat Level Selector */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#b4bece]">Target Threat Level</span>
          <span className="text-[#8b96a8]">{THREAT_LEVEL_INFO[threatLevel].description}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {THREAT_LEVEL_ORDER.map((id) => {
            const info = THREAT_LEVEL_INFO[id];
            const active = threatLevel === id;
            return (
              <button
                key={id}
                onClick={() => onChangeThreatLevel(id)}
                className={`px-3.5 py-2.5 rounded-md border text-left transition-colors ${
                  active
                    ? 'border-[#c9a24b]/70 bg-[#c9a24b]/14 text-[#f0d386]'
                    : 'border-[#252b36] bg-[#11151b] text-[#9aa5b6] hover:text-[#eef2f6] hover:border-[#3c4657]'
                }`}
              >
                <div className="text-xs font-semibold">{info.label}</div>
                <div className="text-[11px] opacity-80 truncate">{info.shortLabel} benchmark</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#11151b] border border-[#252b36] rounded-md">
          {(['All', 'T1 Traps', 'High-Tier Walls', 'Lean / Ghost'] as CategoryFilter[]).map(
            (cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  filter === cat
                    ? 'bg-[#c9a24b] text-[#0c0e12]'
                    : 'text-[#9aa5b6] hover:text-[#eef2f6]'
                }`}
              >
                {cat}
              </button>
            )
          )}
        </div>

        <span className="text-xs text-[#8b96a8]">
          Your Keep: <strong className="font-mono text-[#f0f3f7]">K{keepLevel}</strong> · Unlocks up to{' '}
          <strong className="font-mono text-[#f0f3f7]">T{maxTier}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {styles.map((style) => {
          const isSelected = style.id === archetype;
          const isKeepFit =
            keepLevel >= style.recommendedKeepMin &&
            keepLevel <= style.recommendedKeepMax;
          return (
            <button
              key={style.id}
              onClick={() => onChangeArchetype(style.id)}
              className={`text-left p-4 rounded-lg border transition-colors flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a24b] ${
                isSelected
                  ? 'bg-[#c9a24b]/10 border-[#c9a24b]/70'
                  : 'bg-[#11151b] border-[#252b36] hover:border-[#3c4657] hover:bg-[#171c24]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-[11px] text-[#8b96a8] flex items-center gap-1.5 flex-wrap">
                      <span>{style.category}</span>
                      <span aria-hidden="true" className="text-[#4a5464]">
                        ·
                      </span>
                      <span
                        className={`font-mono ${
                          isKeepFit ? 'text-[#4bc08b]' : 'text-[#e0a846]'
                        }`}
                      >
                        {style.keepRangeLabel}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#f2f5f9] leading-snug">
                      {style.shortName}
                    </h3>
                  </div>

                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-[#c9a24b] text-[#0c0e12] flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#9aa5b6] leading-relaxed">
                  {style.tagline}. {style.bestFor}.
                </p>
              </div>

              <div className="pt-2 border-t border-[#202631] text-[11px] text-[#788396] space-y-1">
                <div className="truncate">
                  <span className="text-[#9aa5b6]">Refines:</span> {style.flatRefinePriority}
                </div>
                <div className="truncate">
                  <span className="text-[#9aa5b6]">Watch out:</span> {style.biggestThreat}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Note: primarySources remains stored in src/data/metaTargets.ts for reference */}
      <div className="p-4 rounded-md bg-[#11151b] border border-[#252b36] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="space-y-1">
          <div className="text-[#788396]">Selected Strategy Requirement</div>
          <div className="text-[#e8ecf2] leading-relaxed">{selected.keyRequirement}</div>
        </div>
        <div className="space-y-1">
          <div className="text-[#788396]">Top Meta Wall Pairings</div>
          <div className="text-[#c9a24b] leading-relaxed">
            {selected.recommendedPairings.join(' · ')}
          </div>
        </div>
      </div>
    </section>
  );
}
