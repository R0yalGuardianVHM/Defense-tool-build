import { Star, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import {
  getGeneralById,
  SKILL_BOOKS,
  SPECIALTY_LABEL,
  WALL_GENERALS,
} from '../data/generals';
import { ARCHETYPE_INFO } from '../data/metaTargets';
import {
  GeneralDef,
  GeneralSlotConfig,
  KeepProfile,
  SpecialtyLevel,
  StatKey,
} from '../types/defense';
import {
  computeGeneralContributions,
  formatStatName,
  getEffectiveCovenantTier,
  isDebuffStat,
  isFlatRangeStat,
} from '../utils/recommendations';

interface GeneralsViewProps {
  profile: KeepProfile;
  onUpdateMain: (next: GeneralSlotConfig) => void;
  onUpdateAssistant: (next: GeneralSlotConfig) => void;
}

const SPECIALTY_LEVELS: SpecialtyLevel[] = [
  'none',
  'green',
  'blue',
  'purple',
  'orange',
  'gold',
];

function AscensionStarBar({
  stars,
  onChange,
  isAssistant,
}: {
  stars: 0 | 1 | 2 | 3 | 4 | 5;
  onChange: (next: 0 | 1 | 2 | 3 | 4 | 5) => void;
  isAssistant: boolean;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#b4bece]">
          Ascended Red Stars
        </span>
        <span className="font-mono text-xs text-[#e8ecf2] tabular-nums">
          {stars === 0 ? '5 Gold (Base)' : `${stars} / 5 Red`}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => onChange(0)}
          className={`px-2.5 py-1.5 text-xs rounded-md font-medium transition-colors whitespace-nowrap shrink-0 ${
            stars === 0
              ? 'bg-[#c9a24b] text-[#0c0e12]'
              : 'bg-[#1b2029] text-[#9aa5b6] hover:text-[#eef2f6]'
          }`}
        >
          Base
        </button>
        {([1, 2, 3, 4, 5] as const).map((s) => {
          const active = s <= stars;
          return (
            <button
              key={s}
              onClick={() => onChange(s)}
              aria-label={`Set ${s} ascended red stars`}
              className={`p-1.5 rounded-md transition-colors ${
                active
                  ? isAssistant
                    ? 'bg-[#d99126]/20 text-[#e0a846]'
                    : 'bg-[#d64545]/20 text-[#ef6464]'
                  : 'bg-[#1b2029] text-[#525c6e] hover:text-[#9aa5b6]'
              }`}
            >
              <Star className="w-4 h-4" fill={active ? 'currentColor' : 'none'} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function GeneralPanel({
  title,
  slotType,
  config,
  otherGeneralId,
  archetype,
  onChange,
}: {
  title: string;
  slotType: 'main' | 'assistant';
  config: GeneralSlotConfig;
  otherGeneralId: string;
  archetype: KeepProfile['archetype'];
  onChange: (next: GeneralSlotConfig) => void;
}) {
  const isAssistant = slotType === 'assistant';
  const general: GeneralDef = getGeneralById(config.generalId);
  const covenantTier = getEffectiveCovenantTier(config, general);

  const handleSelectGeneral = (generalId: string) => {
    const nextGen = getGeneralById(generalId);
    onChange({
      ...config,
      generalId,
      covenantPartnersOwned: nextGen.hasCovenant
        ? config.covenantPartnersOwned.filter((p) => nextGen.covenantPartners.includes(p))
        : [],
      covenantTierOverride: null,
    });
  };

  const togglePartner = (partner: string) => {
    const exists = config.covenantPartnersOwned.includes(partner);
    const updated = exists
      ? config.covenantPartnersOwned.filter((p) => p !== partner)
      : [...config.covenantPartnersOwned, partner];
    onChange({
      ...config,
      covenantPartnersOwned: updated,
      covenantTierOverride: null,
    });
  };

  const setSpecialty = (idx: number, level: SpecialtyLevel) => {
    const next: [SpecialtyLevel, SpecialtyLevel, SpecialtyLevel, SpecialtyLevel] = [
      ...config.specialties,
    ];
    next[idx] = level;
    onChange({ ...config, specialties: next });
  };

  const setSkillBook = (idx: number, bookId: string) => {
    const next: [string, string, string] = [...config.skillBookIds];
    next[idx] = bookId;
    onChange({ ...config, skillBookIds: next });
  };

  const otherGen = getGeneralById(otherGeneralId);
  const recommendedFit = general.bestFor.includes(archetype);

  return (
    <section className="bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-6">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
              {title}
            </h2>
            <p className="text-xs text-[#8b96a8]">
              {general.role} · Meta Tier {general.metaTier}
              {recommendedFit ? ` · Recommended for ${ARCHETYPE_INFO[archetype].shortName}` : ''}
            </p>
          </div>
        </div>

        <select
          value={config.generalId}
          onChange={(e) => handleSelectGeneral(e.target.value)}
          className="w-full h-11 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-sm font-medium text-[#f2f5f9] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
        >
          {WALL_GENERALS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name} — {g.role} (Tier {g.metaTier})
              {g.id === otherGeneralId ? ' [Equipped in other slot]' : ''}
            </option>
          ))}
        </select>

        {isAssistant && (
          <div className="flex items-start gap-2.5 p-3 rounded-md bg-[#1b2029] border border-[#2c3442] text-xs text-[#b4bece]">
            <Info className="w-4 h-4 text-[#c9a24b] shrink-0 mt-0.5" />
            <span>
              In Evony, an Assistant contributes only their <strong>Main Skill</strong>,{' '}
              <strong>Specialties</strong>, and <strong>Skill Books</strong>. Ascension stars,
              gear, refines, dragons, and covenants apply only to your Main Wall General.
            </span>
          </div>
        )}

        {/* Main Skill Summary */}
        <div className="pt-1 border-t border-[#252b36] space-y-1.5">
          <div className="flex items-center justify-between gap-2 pt-3">
            <span className="text-xs text-[#8b96a8]">Main Skill</span>
            <span className="text-xs font-semibold text-[#c9a24b]">{general.mainSkillName}</span>
          </div>
          <p className="text-sm text-[#e1e6ee] leading-relaxed">{general.mainSkillSummary}</p>
          <p className="text-xs text-[#8b96a8] leading-relaxed">{general.notes}</p>
        </div>
      </div>

      {/* Ascension Stars */}
      <div className="pt-4 border-t border-[#252b36] space-y-3">
        <AscensionStarBar
          stars={config.ascendedStars}
          onChange={(next) => onChange({ ...config, ascendedStars: next })}
          isAssistant={isAssistant}
        />
        {isAssistant && config.ascendedStars > 0 && (
          <p className="text-xs text-[#e0a846] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            These {config.ascendedStars} red star bonuses do not count on an Assistant General.
          </p>
        )}
        {!isAssistant && (
          <div className="space-y-1.5">
            {general.ascension.map((tier) => {
              const unlocked = tier.star <= config.ascendedStars;
              return (
                <div
                  key={tier.star}
                  className={`flex items-center justify-between gap-3 text-xs py-1 ${
                    unlocked ? 'text-[#e8ecf2]' : 'text-[#667082]'
                  }`}
                >
                  <span className="font-mono shrink-0 tabular-nums">{tier.star}★</span>
                  <span className="flex-1 text-right">{tier.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Covenant (Main General Only or Informative on Assistant) */}
      {!isAssistant && (
        <div className="pt-4 border-t border-[#252b36] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#b4bece]">Covenant</span>
            {general.hasCovenant ? (
              <span className="font-mono text-xs text-[#c9a24b] tabular-nums">
                Active Tier {covenantTier} / 6
              </span>
            ) : (
              <span className="text-xs text-[#6e7889]">Not available for this general</span>
            )}
          </div>

          {general.hasCovenant && (
            <>
              <div className="space-y-2">
                <div className="text-[11px] text-[#8b96a8]">
                  Toggle owned Covenant partners to auto-calculate tier, or set manually below:
                </div>
                <div className="flex flex-wrap gap-2">
                  {general.covenantPartners.map((partner) => {
                    const owned = config.covenantPartnersOwned.includes(partner);
                    return (
                      <button
                        key={partner}
                        onClick={() => togglePartner(partner)}
                        className={`px-3 py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                          owned
                            ? 'bg-[#c9a24b]/15 border-[#c9a24b]/60 text-[#f0d386]'
                            : 'bg-[#1b2029] border-[#2c3442] text-[#8b96a8] hover:text-[#eef2f6]'
                        }`}
                      >
                        {owned ? '✓ ' : '+ '}
                        {partner}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-[#8b96a8] whitespace-nowrap">Override Tier:</span>
                <select
                  value={config.covenantTierOverride ?? 'auto'}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      covenantTierOverride:
                        e.target.value === 'auto' ? null : Number(e.target.value),
                    })
                  }
                  className="h-8 px-2.5 rounded-md bg-[#1b2029] border border-[#323a48] text-xs font-mono text-[#e8ecf2] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
                >
                  <option value="auto">Auto (Tier {covenantTier})</option>
                  {[0, 1, 2, 3, 4, 5, 6].map((t) => (
                    <option key={t} value={t}>
                      Tier {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="divide-y divide-[#252b36]">
                {general.covenantTiers.map((cov) => {
                  const unlocked = cov.tier <= covenantTier;
                  return (
                    <div
                      key={cov.tier}
                      className={`py-1.5 flex items-center justify-between gap-3 text-xs ${
                        unlocked ? 'text-[#e8ecf2]' : 'text-[#667082]'
                      }`}
                    >
                      <span className="shrink-0 font-medium">
                        T{cov.tier} {cov.name.replace(' Covenant', '')}
                      </span>
                      <span className="text-right">{cov.description}</span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* Skill Books (3 Slots) */}
      <div className="pt-4 border-t border-[#252b36] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#b4bece]">Skill Books (Lv4)</span>
          <span className="text-[11px] text-[#8b96a8]">
            Checks conflicts with {otherGen.name}
          </span>
        </div>

        <div className="space-y-2.5">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="flex items-center gap-3">
              <span className="text-xs font-mono text-[#6e7889] w-11 shrink-0">
                Slot {idx + 1}
              </span>
              <select
                value={config.skillBookIds[idx]}
                onChange={(e) => setSkillBook(idx, e.target.value)}
                className="flex-1 h-9 px-2.5 rounded-md bg-[#1b2029] border border-[#323a48] text-xs text-[#e8ecf2] focus:outline-none focus:ring-2 focus:ring-[#c9a24b] min-w-0"
              >
                {SKILL_BOOKS.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.name} {book.id !== 'none' ? `— ${book.level4Summary}` : ''}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Specialties (4 Slots) */}
      <div className="pt-4 border-t border-[#252b36] space-y-3">
        <span className="block text-xs font-medium text-[#b4bece]">Specialties</span>
        <div className="space-y-2.5">
          {general.specialties.map((spec, idx) => (
            <div key={spec.name} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#e8ecf2] truncate">{spec.name}</div>
                <div className="text-[11px] text-[#8b96a8] truncate">{spec.maxSummary}</div>
              </div>
              <select
                value={config.specialties[idx]}
                onChange={(e) => setSpecialty(idx, e.target.value as SpecialtyLevel)}
                className="h-8 px-2.5 rounded-md bg-[#1b2029] border border-[#323a48] text-xs text-[#e8ecf2] focus:outline-none focus:ring-2 focus:ring-[#c9a24b] shrink-0"
              >
                {SPECIALTY_LEVELS.map((lv) => (
                  <option key={lv} value={lv}>
                    {SPECIALTY_LABEL[lv]}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function GeneralsView({
  profile,
  onUpdateMain,
  onUpdateAssistant,
}: GeneralsViewProps) {
  const mainGen = getGeneralById(profile.mainGeneral.generalId);
  const contribution = computeGeneralContributions(
    profile.mainGeneral,
    profile.assistantGeneral
  );

  const statEntries = (Object.entries(contribution.totalStats) as Array<[StatKey, number]>)
    .filter(([, v]) => v !== 0)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));

  return (
    <div className="space-y-6">
      {/* Header & Conflict Banner */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-[#f2f5f9]">
            Wall Generals & Covenant
          </h1>
          <p className="text-sm text-[#9aa5b6]">
            Configure your Main Wall General and Assistant, ascension stars, covenant tiers, specialties, and skill books.
          </p>
        </div>

        <div className="text-xs text-[#8b96a8]">
          Suggested assistants for {mainGen.name}:{' '}
          <span className="text-[#c9a24b]">
            {mainGen.recommendedAssistants
              .slice(0, 3)
              .map((id) => getGeneralById(id).name)
              .join(', ')}
          </span>
        </div>
      </div>

      {/* Live Conflict / Compatibility Check */}
      {contribution.conflicts.length > 0 ? (
        <div className="p-4 rounded-lg bg-[#d64545]/10 border border-[#d64545]/40 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#f08383]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {contribution.conflicts.length} Skill or Pairing Conflict
              {contribution.conflicts.length > 1 ? 's' : ''} Detected
            </span>
          </div>
          <ul className="space-y-1 text-xs text-[#f2c6c6] pl-6 list-disc">
            {contribution.conflicts.map((c, idx) => (
              <li key={idx}>{c.message}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="p-3.5 rounded-lg bg-[#34a873]/10 border border-[#34a873]/30 flex items-center gap-2.5 text-xs text-[#86dbb4]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            No skill conflicts detected between your Main Wall General, Assistant, and equipped skill books.
          </span>
        </div>
      )}

      {/* Main + Assistant 2-Column Builder */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <GeneralPanel
          title="Main Wall General"
          slotType="main"
          config={profile.mainGeneral}
          otherGeneralId={profile.assistantGeneral.generalId}
          archetype={profile.archetype}
          onChange={onUpdateMain}
        />
        <GeneralPanel
          title="Assistant Wall General"
          slotType="assistant"
          config={profile.assistantGeneral}
          otherGeneralId={profile.mainGeneral.generalId}
          archetype={profile.archetype}
          onChange={onUpdateAssistant}
        />
      </div>

      {/* Combined Active General Contribution Summary */}
      <section className="bg-[#14181f] border border-[#252b36] rounded-lg p-6 space-y-4">
        <div className="space-y-0.5">
          <h2 className="font-display text-lg font-semibold text-[#f0f3f7]">
            Active Wall General Buff Contribution
          </h2>
          <p className="text-xs text-[#8b96a8]">
            Combined effective buffs from Main (Skill, Ascension, Specialties, Covenant, Books) + Assistant (Skill, Specialties, Books). Excludes gear, research, and dragons.
          </p>
        </div>

        {statEntries.length === 0 ? (
          <p className="text-xs text-[#8b96a8]">No combat stats active yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-3 pt-2 border-t border-[#252b36]">
            {statEntries.map(([key, value]) => {
              const debuff = isDebuffStat(key);
              const range = isFlatRangeStat(key);
              return (
                <div key={key} className="flex items-center justify-between gap-2 text-xs py-1">
                  <span className="text-[#9aa5b6] truncate">{formatStatName(key)}</span>
                  <span
                    className={`font-mono font-semibold tabular-nums shrink-0 ${
                      debuff ? 'text-[#7ba5d8]' : 'text-[#c9a24b]'
                    }`}
                  >
                    {debuff ? `-${Math.round(value)}%` : range ? `+${Math.round(value)}` : `+${Math.round(value)}%`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
