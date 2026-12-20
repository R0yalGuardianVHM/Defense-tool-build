import { useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Info, ExternalLink } from 'lucide-react';
import { ARCHETYPE_INFO, TRUSTED_SOURCES } from '../data/metaTargets';
import {
  KeepProfile,
  Recommendation,
  RecommendationCategory,
  RecommendationSeverity,
} from '../types/defense';

interface RecommendationsViewProps {
  profile: KeepProfile;
  recommendations: Recommendation[];
  onApplyRecommendation: (rec: Recommendation) => void;
}

const SEVERITY_META: Record<
  RecommendationSeverity,
  { label: string; textCls: string; icon: typeof AlertTriangle }
> = {
  critical: { label: 'Critical', textCls: 'text-[#e56868]', icon: AlertTriangle },
  high: { label: 'High Priority', textCls: 'text-[#e0a846]', icon: ArrowUpRight },
  optimize: { label: 'Optimization', textCls: 'text-[#7ba5d8]', icon: Info },
};

const CATEGORIES: Array<'All' | RecommendationCategory> = [
  'All',
  'Generals',
  'Gear',
  'Troops',
  'Buffs',
  'Debuffs',
];

export function RecommendationsView({
  profile,
  recommendations,
  onApplyRecommendation,
}: RecommendationsViewProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | RecommendationSeverity>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | RecommendationCategory>('All');

  const counts = {
    all: recommendations.length,
    critical: recommendations.filter((r) => r.severity === 'critical').length,
    high: recommendations.filter((r) => r.severity === 'high').length,
    optimize: recommendations.filter((r) => r.severity === 'optimize').length,
  };

  const filtered = recommendations.filter((r) => {
    if (severityFilter !== 'all' && r.severity !== severityFilter) return false;
    if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-[#f2f5f9]">
          Meta Defense Recommendations
        </h1>
        <p className="text-sm text-[#9aa5b6]">
          Prioritized action plan tailored to your{' '}
          <span className="text-[#c9a24b]">
            K{profile.keepLevel} {ARCHETYPE_INFO[profile.archetype].name}
          </span>
          . Updates live as you modify generals, gear, layers, buffs, or debuffs.
        </p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[#252b36]">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#14181f] border border-[#252b36] rounded-md">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'critical', label: `Critical (${counts.critical})` },
              { id: 'high', label: `High (${counts.high})` },
              { id: 'optimize', label: `Optimize (${counts.optimize})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSeverityFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                severityFilter === tab.id
                  ? 'bg-[#c9a24b] text-[#0c0e12]'
                  : 'text-[#9aa5b6] hover:text-[#eef2f6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'border-[#c9a24b]/60 bg-[#c9a24b]/12 text-[#f0d386]'
                  : 'border-[#252b36] bg-[#14181f] text-[#9aa5b6] hover:text-[#eef2f6]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#14181f] border border-[#252b36] rounded-lg p-12 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-[#4bc08b] mx-auto" />
          <h2 className="text-base font-semibold text-[#f0f3f7]">
            No items match the current filter
          </h2>
          <p className="text-xs text-[#8b96a8]">
            {recommendations.length === 0
              ? 'Your keep setup meets all meta benchmarks for this Keep Level and archetype.'
              : 'Clear a filter tab above to inspect other recommendation categories.'}
          </p>
        </div>
      ) : (
        <div className="bg-[#14181f] border border-[#252b36] rounded-lg divide-y divide-[#252b36]">
          {filtered.map((rec) => {
            const sev = SEVERITY_META[rec.severity];
            const Icon = sev.icon;
            return (
              <article
                key={rec.id}
                className="p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-5"
              >
                <div className="space-y-2 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`font-semibold inline-flex items-center gap-1 ${sev.textCls}`}>
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      {sev.label}
                    </span>
                    <span aria-hidden="true" className="text-[#4f596a]">
                      ·
                    </span>
                    <span className="text-[#9aa5b6]">{rec.category}</span>
                    {rec.metricLabel && rec.currentValue && rec.targetValue && (
                      <>
                        <span aria-hidden="true" className="text-[#4f596a]">
                          ·
                        </span>
                        <span className="text-[#c5cedb] font-mono tabular-nums">
                          {rec.metricLabel}: {rec.currentValue} → {rec.targetValue}
                        </span>
                      </>
                    )}
                  </div>

                  <h2 className="text-base font-semibold text-[#f2f5f9]">{rec.title}</h2>
                  <p className="text-sm text-[#c6cfdc] leading-relaxed">{rec.summary}</p>
                  <p className="text-xs text-[#8b96a8] leading-relaxed">{rec.detail}</p>
                  {rec.sourceBasis && (
                    <div className="pt-1 text-[11px] text-[#788396]">
                      Basis: <span className="text-[#9aa5b6]">{rec.sourceBasis}</span>
                    </div>
                  )}
                </div>

                {rec.actionLabel && (
                  <button
                    onClick={() => onApplyRecommendation(rec)}
                    className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 self-start ${
                      rec.actionType === 'apply_troop_layer' ||
                      rec.actionType === 'apply_all_layers' ||
                      rec.actionType === 'apply_general_fix'
                        ? 'bg-[#c9a24b] text-[#0c0e12] hover:bg-[#d8b460]'
                        : 'border border-[#323a48] bg-[#1b2029] text-[#e8ecf2] hover:border-[#c9a24b] hover:text-[#e9cb7e]'
                    }`}
                  >
                    {rec.actionLabel}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      <section className="bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-4">
        <div className="space-y-0.5">
          <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
            Trusted Evony Defense Sources
          </h2>
          <p className="text-xs text-[#8b96a8]">
            Layering ratios, flat-refine scaling, Apollo/Parthian/Civ gear progression, siege range thresholds, and general pairing rules are synthesized from these established community guides and battle-report tests.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 pt-2 border-t border-[#252b36]">
          {TRUSTED_SOURCES.map((src) => (
            <div key={src.name} className="space-y-1">
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#c9a24b] hover:text-[#e5c576] transition-colors"
              >
                <span>{src.name}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
              <p className="text-xs text-[#8b96a8] leading-relaxed">{src.focus}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
