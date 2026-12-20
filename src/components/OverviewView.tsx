import { useState } from 'react';
import { ArrowRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { getGeneralById } from '../data/generals';
import {
  ARCHETYPE_INFO,
  ARCHETYPE_ORDER,
  getMaxUnlockedTier,
  KEEP_LEVEL_OPTIONS,
  SUB_GEAR_OPTIONS,
  THREAT_LEVEL_INFO,
  THREAT_LEVEL_ORDER,
  TROOP_META,
  TROOP_TYPES,
} from '../data/metaTargets';
import {
  DefenseArchetype,
  KeepProfile,
  MatchupRating,
  NavView,
  Recommendation,
  ThreatLevel,
} from '../types/defense';
import {
  computeGeneralContributions,
  computeMatchups,
  computeTroopSummary,
  flatRefineToPercent,
  formatCompact,
} from '../utils/recommendations';
import { TroopEmblem } from './TroopEmblem';

interface OverviewViewProps {
  profile: KeepProfile;
  recommendations: Recommendation[];
  onChangeKeepLevel: (level: number) => void;
  onChangeArchetype: (archetype: DefenseArchetype) => void;
  onChangeThreatLevel: (level: ThreatLevel) => void;
  onNavigate: (view: NavView) => void;
  onApplyRecommendation: (rec: Recommendation) => void;
}

const BANNER_URL = './src/assets/images/keep_citadel_banner_1797690589691.jpg';

const STATUS_STYLE: Record<MatchupRating['status'], { text: string; bar: string }> = {
  Strong: { text: 'text-[#4bc08b]', bar: '#34a873' },
  Moderate: { text: 'text-[#e0a846]', bar: '#d99126' },
  Vulnerable: { text: 'text-[#e68452]', bar: '#d67442' },
  Critical: { text: 'text-[#e56868]', bar: '#d64545' },
};

const SEV_TEXT: Record<Recommendation['severity'], { label: string; cls: string }> = {
  critical: { label: 'Critical', cls: 'text-[#e56868]' },
  high: { label: 'High Priority', cls: 'text-[#e0a846]' },
  optimize: { label: 'Optimization', cls: 'text-[#7ba5d8]' },
};

export function OverviewView({
  profile,
  recommendations,
  onChangeKeepLevel,
  onChangeArchetype,
  onChangeThreatLevel,
  onNavigate,
  onApplyRecommendation,
}: OverviewViewProps) {
  const [bannerError, setBannerError] = useState(false);

  const mainGen = getGeneralById(profile.mainGeneral.generalId);
  const asstGen = getGeneralById(profile.assistantGeneral.generalId);
  const genEval = computeGeneralContributions(profile.mainGeneral, profile.assistantGeneral);
  const summary = computeTroopSummary(
    profile.troops,
    profile.keepLevel,
    profile.archetype,
    profile.ghosting,
    profile.threatLevel
  );
  const matchups = computeMatchups(profile, summary);
  const maxTier = getMaxUnlockedTier(profile.keepLevel);
  const arch = ARCHETYPE_INFO[profile.archetype];

  const t1MntFlatHpPct = Math.round(
    flatRefineToPercent(profile.buffs.flatRefines.mounted.hp, 'mounted', 'hp', 't1')
  );
  const criticalCount = recommendations.filter((r) => r.severity === 'critical').length;
  const topRecs = recommendations.slice(0, 4);

  return (
    <div className="space-y-8">
      <section className="relative rounded-lg overflow-hidden border border-[#252b36] bg-[#14181f]">
        {!bannerError && (
          <img
            src={BANNER_URL}
            alt="Medieval fortress battlements at dusk"
            referrerPolicy="no-referrer"
            onError={() => setBannerError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-60"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, rgba(12,14,18,0.96) 0%, rgba(12,14,18,0.86) 54%, rgba(12,14,18,0.48) 100%)',
          }}
        />
        <div className="relative p-6 lg:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#c9a24b]">
              <span>Keep {profile.keepLevel}</span>
              <span aria-hidden="true" className="text-[#566071]">
                ·
              </span>
              <span>Unlocks up to T{maxTier}</span>
              <span aria-hidden="true" className="text-[#566071]">
                ·
              </span>
              <span>{THREAT_LEVEL_INFO[profile.threatLevel ?? 'mid_rallies'].shortLabel}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f2f5f9] text-balance">
              {profile.name}
            </h1>
            <p className="text-sm text-[#b4bece] leading-relaxed max-w-xl">
              {arch.description}
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3 shrink-0">
            <label className="flex flex-col gap-1 text-xs text-[#9aa5b6]">
              <span>Keep Level</span>
              <select
                value={profile.keepLevel}
                onChange={(e) => onChangeKeepLevel(Number(e.target.value))}
                className="h-10 px-3 rounded-md bg-[#0c0e12]/90 border border-[#323a48] text-sm font-mono text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
              >
                {KEEP_LEVEL_OPTIONS.map((lv) => (
                  <option key={lv} value={lv}>
                    K{lv} (T{getMaxUnlockedTier(lv)})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs text-[#9aa5b6]">
              <span>Defense Style</span>
              <select
                value={profile.archetype}
                onChange={(e) => onChangeArchetype(e.target.value as DefenseArchetype)}
                className="h-10 px-3 rounded-md bg-[#0c0e12]/90 border border-[#323a48] text-sm text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
              >
                {ARCHETYPE_ORDER.map((key) => (
                  <option key={key} value={key}>
                    {ARCHETYPE_INFO[key].shortName}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs text-[#9aa5b6]">
              <span>Threat Level</span>
              <select
                value={profile.threatLevel ?? 'mid_rallies'}
                onChange={(e) => onChangeThreatLevel(e.target.value as ThreatLevel)}
                className="h-10 px-3 rounded-md bg-[#0c0e12]/90 border border-[#323a48] text-sm text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
              >
                {THREAT_LEVEL_ORDER.map((key) => (
                  <option key={key} value={key}>
                    {THREAT_LEVEL_INFO[key].shortLabel}
                  </option>
                ))}
              </select>
            </label>

            <button
              onClick={() => onNavigate('quicksetup')}
              className="h-10 px-4 rounded-md bg-[#c9a24b] text-[#0c0e12] text-sm font-semibold hover:bg-[#d8b460] transition-colors whitespace-nowrap shrink-0"
            >
              Enter My Keep
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-[#252b36] rounded-lg bg-[#14181f] divide-y sm:divide-y-0 sm:divide-x divide-[#252b36]">
        <div className="p-5 space-y-1.5">
          <div className="text-xs text-[#8b96a8]">Total Troops</div>
          <div className="font-mono text-2xl font-semibold text-[#f2f5f9] tabular-nums">
            {formatCompact(summary.totalCount)}
          </div>
          <div className="text-xs text-[#8b96a8] font-mono tabular-nums">
            Est. {formatCompact(summary.totalPower)} pwr · Ghost cap {formatCompact(summary.ghostCapacity)}
          </div>
        </div>

        <div className="p-5 space-y-1.5">
          <div className="text-xs text-[#8b96a8]">Layer Coverage</div>
          <div className="font-mono text-2xl font-semibold text-[#f2f5f9] tabular-nums">
            {summary.filledUnlockedSlots}/{summary.totalUnlockedSlots}
          </div>
          <div
            className={`text-xs tabular-nums ${
              summary.missingLayers.length > 0 ? 'text-[#e56868]' : 'text-[#4bc08b]'
            }`}
          >
            {summary.missingLayers.length > 0
              ? `${summary.missingLayers.length} missing tier${summary.missingLayers.length > 1 ? 's' : ''}`
              : 'All unlocked tiers layered'}
          </div>
        </div>

        <div className="p-5 space-y-1.5">
          <div className="text-xs text-[#8b96a8]">Wall Pairing</div>
          <div className="text-lg font-semibold text-[#f2f5f9] truncate">
            {mainGen.name}
          </div>
          <div className="text-xs text-[#9aa5b6] truncate">
            Asst: {asstGen.name} · {profile.mainGeneral.ascendedStars}★ Red · Cov T{genEval.mainCovenantTier}
          </div>
        </div>

        <div className="p-5 space-y-1.5">
          <div className="text-xs text-[#8b96a8]">Flat & Sub Gear</div>
          <div className="font-mono text-2xl font-semibold text-[#c9a24b] tabular-nums">
            +{t1MntFlatHpPct}%
          </div>
          <div className="text-xs text-[#8b96a8] truncate">
            Sub: {SUB_GEAR_OPTIONS[profile.equipment.subGearTier].label.split(' ')[0]} ({profile.equipment.subCities}x) · {criticalCount} critical
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-5 bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
              Rally Matchup Profile
            </h2>
            <button
              onClick={() => onNavigate('buffs')}
              className="text-xs font-medium text-[#c9a24b] hover:text-[#e0be6f] whitespace-nowrap shrink-0"
            >
              Adjust Buffs & Gear
            </button>
          </div>

          <div className="divide-y divide-[#252b36]">
            {matchups.map((m) => {
              const st = STATUS_STYLE[m.status];
              return (
                <div key={m.attackType} className="py-4 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <TroopEmblem type={m.attackType} size="sm" />
                      <span className="text-sm font-medium text-[#eef2f6] truncate">
                        {m.label}
                      </span>
                    </div>
                    <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${st.text}`}>
                      {m.status}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#222834] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${m.score}%`, backgroundColor: st.bar }}
                    />
                  </div>
                  <p className="text-xs text-[#9aa5b6] leading-relaxed">{m.reason}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="xl:col-span-7 bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
                Top Meta Fixes
              </h2>
              <p className="text-xs text-[#8b96a8]">
                {recommendations.length} recommendation{recommendations.length === 1 ? '' : 's'} generated from your current setup
              </p>
            </div>
            <button
              onClick={() => onNavigate('recommendations')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c9a24b] hover:text-[#e0be6f] whitespace-nowrap shrink-0"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {topRecs.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-[#4bc08b] mx-auto" />
              <p className="text-sm font-medium text-[#f0f3f7]">
                Keep configuration aligns cleanly with K{profile.keepLevel} meta targets
              </p>
              <p className="text-xs text-[#8b96a8]">
                Update your troop counts or battle report buffs anytime to re-audit.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#252b36]">
              {topRecs.map((rec) => {
                const sev = SEV_TEXT[rec.severity];
                return (
                  <div
                    key={rec.id}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`font-semibold inline-flex items-center gap-1 ${sev.cls}`}>
                          {rec.severity === 'critical' && (
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          )}
                          {sev.label}
                        </span>
                        <span aria-hidden="true" className="text-[#566071]">
                          ·
                        </span>
                        <span className="text-[#8b96a8]">{rec.category}</span>
                        {rec.currentValue && rec.targetValue && (
                          <>
                            <span aria-hidden="true" className="text-[#566071]">
                              ·
                            </span>
                            <span className="font-mono text-[#c5cedb] tabular-nums">
                              {rec.currentValue} → {rec.targetValue}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-[#f0f3f7]">{rec.title}</h3>
                      <p className="text-xs text-[#9aa5b6] leading-relaxed">{rec.summary}</p>
                    </div>

                    {rec.actionLabel && (
                      <button
                        onClick={() => onApplyRecommendation(rec)}
                        className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#323a48] bg-[#1b2029] text-[#e8ecf2] hover:border-[#c9a24b] hover:text-[#e9cb7e] transition-colors whitespace-nowrap shrink-0 self-start"
                      >
                        {rec.actionLabel}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section className="bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
              Troop Composition
            </h2>
            <p className="text-xs text-[#8b96a8]">
              Current troop share by count across all unlocked tiers (T1–T{maxTier})
            </p>
          </div>
          <button
            onClick={() => onNavigate('troops')}
            className="text-xs font-medium text-[#c9a24b] hover:text-[#e0be6f] whitespace-nowrap shrink-0"
          >
            Edit Layers
          </button>
        </div>

        <div className="h-3.5 w-full bg-[#1b2029] rounded-md overflow-hidden flex">
          {TROOP_TYPES.map((type) => {
            const pct = summary.byType[type].sharePct;
            if (pct <= 0) return null;
            return (
              <div
                key={type}
                style={{ width: `${pct}%`, backgroundColor: TROOP_META[type].color }}
                title={`${TROOP_META[type].label}: ${pct.toFixed(1)}%`}
                className="h-full transition-all duration-300"
              />
            );
          })}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 pt-1">
          {TROOP_TYPES.map((type) => {
            const meta = TROOP_META[type];
            const stats = summary.byType[type];
            return (
              <div key={type} className="flex items-center gap-3 min-w-0">
                <TroopEmblem type={type} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs text-[#9aa5b6]">
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="font-medium text-[#eef2f6]">{meta.label}</span>
                  </div>
                  <div className="font-mono text-sm font-semibold text-[#f2f5f9] tabular-nums">
                    {formatCompact(stats.count)}
                  </div>
                  <div className="font-mono text-[11px] text-[#8b96a8] tabular-nums">
                    {stats.sharePct.toFixed(1)}% · {formatCompact(stats.power)} pwr
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
