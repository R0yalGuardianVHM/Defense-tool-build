import { useState, useEffect, useMemo } from 'react';
import { ClipboardPaste, SlidersHorizontal, RotateCcw, X } from 'lucide-react';
import {
  ARCHETYPE_INFO,
  createEmptyTroops,
  getMaxUnlockedTier,
  getMetaTroopTargets,
  TROOP_META,
  TROOP_POWER_BY_TIER,
  TROOP_TIERS,
  TROOP_TYPES,
} from '../data/metaTargets';
import { KeepProfile, TroopMatrix, TroopTier, TroopType } from '../types/defense';
import {
  computeTroopSummary,
  formatCompact,
  parseCompactInput,
} from '../utils/recommendations';
import { TroopEmblem } from './TroopEmblem';

interface TroopsViewProps {
  profile: KeepProfile;
  onUpdateTroop: (type: TroopType, tier: TroopTier, count: number) => void;
  onReplaceTroops: (matrix: TroopMatrix) => void;
}

interface ParsedPasteEntry {
  type: TroopType;
  tier: TroopTier;
  count: number;
}

function parsePasteBlock(
  raw: string,
  defaultType: TroopType,
  maxTier: TroopTier
): ParsedPasteEntry[] {
  const results: ParsedPasteEntry[] = [];
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return results;

  const detectType = (line: string): TroopType | null => {
    const l = line.toLowerCase();
    if (/\b(ground|grd|infantry|inf)\b/.test(l)) return 'ground';
    if (/\b(ranged|rng|archer|archers|arch)\b/.test(l)) return 'ranged';
    if (/\b(mounted|mnt|cavalry|cav|cavs|horse)\b/.test(l)) return 'mounted';
    if (/\b(siege|sge|artillery)\b/.test(l)) return 'siege';
    return null;
  };

  let structuredHits = 0;

  for (const line of lines) {
    // Pattern: optional type + "T1-T10: 100k" or "t1 250m"
    const rangeMatch = line.match(
      /t\s*(\d{1,2})\s*(?:-|–|to)\s*t?\s*(\d{1,2})\s*[:=\s]+\s*([0-9.,]+\s*[kmb]?)/i
    );
    if (rangeMatch) {
      const from = Math.max(1, Math.min(16, Number(rangeMatch[1])));
      const to = Math.max(1, Math.min(16, Number(rangeMatch[2])));
      const start = Math.min(from, to);
      const end = Math.min(maxTier, Math.max(from, to));
      const count = parseCompactInput(rangeMatch[3]);
      const lineType = detectType(line) || defaultType;
      for (let t = start; t <= end; t++) {
        results.push({ type: lineType, tier: t as TroopTier, count });
      }
      structuredHits++;
      continue;
    }

    const singleMatch = line.match(
      /t\s*(\d{1,2})\s*[:=\s]+\s*([0-9.,]+\s*[kmb]?)/i
    );
    if (singleMatch) {
      const tierNum = Number(singleMatch[1]);
      if (tierNum >= 1 && tierNum <= maxTier) {
        const count = parseCompactInput(singleMatch[2]);
        const lineType = detectType(line) || defaultType;
        results.push({ type: lineType, tier: tierNum as TroopTier, count });
        structuredHits++;
      }
    }
  }

  // Fallback: plain list of numbers separated by newline / comma / spaces mapped T1..Tmax
  if (structuredHits === 0) {
    const tokens = raw
      .split(/[\n,;\t]+/)
      .flatMap((part) => part.trim().split(/\s+/))
      .filter(Boolean);
    tokens.forEach((tok, idx) => {
      const tierNum = idx + 1;
      if (tierNum > maxTier) return;
      if (/^\d/.test(tok)) {
        results.push({
          type: defaultType,
          tier: tierNum as TroopTier,
          count: parseCompactInput(tok),
        });
      }
    });
  }

  return results;
}

function TroopCountCell({
  value,
  target,
  isTrapHighCav,
  locked,
  onCommit,
}: {
  value: number;
  target: number;
  isTrapHighCav: boolean;
  locked: boolean;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState(value > 0 ? formatCompact(value) : '0');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) {
      setDraft(value > 0 ? formatCompact(value) : '0');
    }
  }, [value, editing]);

  if (locked) {
    return (
      <td className="px-3 py-2 text-right font-mono text-xs text-[#4b5362]">
        Locked
      </td>
    );
  }

  const isMissing = value === 0 && target > 0;
  const isOverCav = isTrapHighCav && value > Math.max(400_000, target * 2.2);
  const isThin = !isMissing && !isOverCav && target > 0 && value < target * 0.55;
  const pct = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 100;
  const delta = target - value;

  const statusColor = isOverCav
    ? '#d64545'
    : isMissing
    ? '#d64545'
    : isThin
    ? '#d99126'
    : '#34a873';

  return (
    <td className="px-2.5 py-2 align-top min-w-[178px]">
      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={draft}
            aria-label="Troop count"
            onFocus={(e) => {
              setEditing(true);
              setDraft(value > 0 ? formatCompact(value) : '');
              requestAnimationFrame(() => e.target.select());
            }}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              setEditing(false);
              onCommit(parseCompactInput(draft));
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            placeholder="0"
            className={`w-full h-8 px-2 rounded-md bg-[#1b2029] border text-right font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#c9a24b] ${
              isMissing || isOverCav
                ? 'border-[#d64545]/60 text-[#f59c9c]'
                : isThin
                ? 'border-[#d99126]/50 text-[#f0cb7e]'
                : 'border-[#2c3442] text-[#f0f3f7]'
            }`}
          />
          {(isMissing || isThin) && target > 0 && (
            <button
              onClick={() => onCommit(target)}
              title={`Set to meta target (${formatCompact(target)})`}
              className="h-8 px-2 rounded-md bg-[#1b2029] border border-[#2c3442] text-[10px] font-medium text-[#c9a24b] hover:border-[#c9a24b] hover:bg-[#c9a24b]/15 transition-colors whitespace-nowrap shrink-0"
            >
              Set
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
          <span style={{ color: statusColor }}>
            {isOverCav
              ? `-${formatCompact(value - target)}`
              : delta > 0
              ? `+${formatCompact(delta)}`
              : 'OK'}
          </span>
          <span className="text-[#788396]">Meta {formatCompact(target)}</span>
        </div>

        <div className="h-1 w-full bg-[#222834] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{ width: `${pct}%`, backgroundColor: statusColor }}
          />
        </div>
      </div>
    </td>
  );
}

export function TroopsView({
  profile,
  onUpdateTroop,
  onReplaceTroops,
}: TroopsViewProps) {
  const maxTier = getMaxUnlockedTier(profile.keepLevel);
  const [showLocked, setShowLocked] = useState(false);
  const [activeTool, setActiveTool] = useState<'bulk' | 'paste' | null>('bulk');

  // Bulk Range Setter state
  const [bulkScope, setBulkScope] = useState<'all' | TroopType>('all');
  const [bulkFrom, setBulkFrom] = useState<number>(1);
  const [bulkTo, setBulkTo] = useState<number>(Math.min(10, maxTier));
  const [bulkAmount, setBulkAmount] = useState<string>('100k');

  // Quick Paste state
  const [pasteDefaultType, setPasteDefaultType] = useState<TroopType>('mounted');
  const [pasteText, setPasteText] = useState<string>('');

  const targets = getMetaTroopTargets(profile.keepLevel, profile.archetype);
  const summary = computeTroopSummary(profile.troops, profile.keepLevel, profile.archetype);
  const visibleTiers = showLocked
    ? TROOP_TIERS
    : TROOP_TIERS.filter((t) => t <= maxTier);

  const isTrapArchetype =
    profile.archetype === 't1_mounted_trap' || profile.archetype === 'solo_trap';

  const parsedPaste = useMemo(
    () => parsePasteBlock(pasteText, pasteDefaultType, maxTier),
    [pasteText, pasteDefaultType, maxTier]
  );

  const handleApplyAllMetaTargets = () => {
    onReplaceTroops(getMetaTroopTargets(profile.keepLevel, profile.archetype));
  };

  const handleApplyBulk = () => {
    const start = Math.max(1, Math.min(bulkFrom, bulkTo));
    const end = Math.min(maxTier, Math.max(bulkFrom, bulkTo));
    const amount = parseCompactInput(bulkAmount);
    const scopeTypes = bulkScope === 'all' ? TROOP_TYPES : [bulkScope];

    const next: TroopMatrix = {
      ground: { ...profile.troops.ground },
      ranged: { ...profile.troops.ranged },
      mounted: { ...profile.troops.mounted },
      siege: { ...profile.troops.siege },
    };

    for (const type of scopeTypes) {
      for (let t = start; t <= end; t++) {
        next[type][t as TroopTier] = amount;
      }
    }
    onReplaceTroops(next);
  };

  const handleApplyPaste = () => {
    if (parsedPaste.length === 0) return;
    const next: TroopMatrix = {
      ground: { ...profile.troops.ground },
      ranged: { ...profile.troops.ranged },
      mounted: { ...profile.troops.mounted },
      siege: { ...profile.troops.siege },
    };
    parsedPaste.forEach((entry) => {
      next[entry.type][entry.tier] = entry.count;
    });
    onReplaceTroops(next);
    setPasteText('');
    setActiveTool(null);
  };

  const handleClearAll = () => {
    onReplaceTroops(createEmptyTroops());
  };

  const handleClearType = (type: TroopType) => {
    const next: TroopMatrix = {
      ground: { ...profile.troops.ground },
      ranged: { ...profile.troops.ranged },
      mounted: { ...profile.troops.mounted },
      siege: { ...profile.troops.siege },
    };
    for (const tier of TROOP_TIERS) {
      next[type][tier] = 0;
    }
    onReplaceTroops(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-[#f2f5f9]">
            Troop Layering Matrix
          </h1>
          <p className="text-sm text-[#9aa5b6]">
            Type shorthand like <span className="font-mono text-[#e8ecf2]">250m</span> or{' '}
            <span className="font-mono text-[#e8ecf2]">100k</span>, use the bulk range filler, or paste counts from notes. Each cell shows how much to add to reach{' '}
            <span className="text-[#c9a24b]">
              K{profile.keepLevel} {ARCHETYPE_INFO[profile.archetype].shortName}
            </span>{' '}
            targets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setActiveTool(activeTool === 'bulk' ? null : 'bulk')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              activeTool === 'bulk'
                ? 'border-[#c9a24b]/60 bg-[#c9a24b]/14 text-[#f0d386]'
                : 'border-[#323a48] bg-[#1b2029] text-[#e8ecf2] hover:border-[#c9a24b]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Bulk Range Fill
          </button>
          <button
            onClick={() => setActiveTool(activeTool === 'paste' ? null : 'paste')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              activeTool === 'paste'
                ? 'border-[#c9a24b]/60 bg-[#c9a24b]/14 text-[#f0d386]'
                : 'border-[#323a48] bg-[#1b2029] text-[#e8ecf2] hover:border-[#c9a24b]'
            }`}
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Paste Counts
          </button>
          <button
            onClick={handleClearAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#323a48] bg-[#1b2029] text-[#9aa5b6] hover:border-[#d64545] hover:text-[#f29595] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Start Empty
          </button>
          <button
            onClick={handleApplyAllMetaTargets}
            className="px-3.5 py-2 text-xs font-semibold rounded-md bg-[#c9a24b] text-[#0c0e12] hover:bg-[#d8b460] transition-colors whitespace-nowrap shrink-0"
          >
            Apply Meta Targets
          </button>
        </div>
      </div>

      {/* Bulk Range Setter Drawer */}
      {activeTool === 'bulk' && (
        <section className="bg-[#14181f] border border-[#2c3442] rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#f0f3f7]">Bulk Range Fill</h2>
              <p className="text-xs text-[#8b96a8]">
                Quickly set a range of tiers (for example, set all T1–T10 layers to 100K in one click).
              </p>
            </div>
            <button
              onClick={() => setActiveTool(null)}
              aria-label="Close bulk fill"
              className="p-1 text-[#788396] hover:text-[#f0f3f7]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <label className="space-y-1 text-xs text-[#9aa5b6]">
              <span>Troop Type</span>
              <select
                value={bulkScope}
                onChange={(e) => setBulkScope(e.target.value as 'all' | TroopType)}
                className="h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-xs text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
              >
                <option value="all">All 4 Troop Types</option>
                {TROOP_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TROOP_META[t].label} Only
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs text-[#9aa5b6]">
              <span>From</span>
              <select
                value={bulkFrom}
                onChange={(e) => setBulkFrom(Number(e.target.value))}
                className="h-9 px-2.5 rounded-md bg-[#1b2029] border border-[#323a48] text-xs font-mono text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
              >
                {TROOP_TIERS.filter((t) => t <= maxTier).map((t) => (
                  <option key={t} value={t}>
                    T{t}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs text-[#9aa5b6]">
              <span>To</span>
              <select
                value={bulkTo}
                onChange={(e) => setBulkTo(Number(e.target.value))}
                className="h-9 px-2.5 rounded-md bg-[#1b2029] border border-[#323a48] text-xs font-mono text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
              >
                {TROOP_TIERS.filter((t) => t <= maxTier).map((t) => (
                  <option key={t} value={t}>
                    T{t}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs text-[#9aa5b6]">
              <span>Amount</span>
              <input
                type="text"
                value={bulkAmount}
                onChange={(e) => setBulkAmount(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleApplyBulk();
                }}
                placeholder="e.g. 100k"
                className="w-28 h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-right font-mono text-xs text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
              />
            </label>

            <button
              onClick={handleApplyBulk}
              className="h-9 px-4 rounded-md bg-[#c9a24b] text-[#0c0e12] text-xs font-semibold hover:bg-[#d8b460] transition-colors whitespace-nowrap shrink-0"
            >
              Set Range
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[#788396] mr-1">Quick amounts:</span>
            {['0', '25k', '50k', '100k', '250k', '500k', '1m', '10m', '200m'].map((amt) => (
              <button
                key={amt}
                onClick={() => setBulkAmount(amt)}
                className={`px-2.5 py-1 rounded-sm font-mono text-[11px] border transition-colors ${
                  bulkAmount === amt
                    ? 'border-[#c9a24b] bg-[#c9a24b]/15 text-[#f0d386]'
                    : 'border-[#2c3442] bg-[#1b2029] text-[#9aa5b6] hover:text-[#eef2f6]'
                }`}
              >
                {amt.toUpperCase()}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Paste Counts Drawer */}
      {activeTool === 'paste' && (
        <section className="bg-[#14181f] border border-[#2c3442] rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#f0f3f7]">Paste Layer Counts</h2>
              <p className="text-xs text-[#8b96a8]">
                Paste lines like <span className="font-mono text-[#e8ecf2]">T1 220m</span>,{' '}
                <span className="font-mono text-[#e8ecf2]">Mounted T2-T10: 100k</span>, or a plain list of numbers (T1 to T{maxTier}).
              </p>
            </div>
            <button
              onClick={() => setActiveTool(null)}
              aria-label="Close paste drawer"
              className="p-1 text-[#788396] hover:text-[#f0f3f7]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="text-[#9aa5b6]">Default Troop Type (when omitted):</span>
            <div className="flex flex-wrap gap-1.5">
              {TROOP_TYPES.map((type) => (
                <button
                  key={type}
                  onClick={() => setPasteDefaultType(type)}
                  className={`px-3 py-1.5 rounded-md border text-xs transition-colors ${
                    pasteDefaultType === type
                      ? 'border-[#c9a24b]/60 bg-[#c9a24b]/14 text-[#f0d386]'
                      : 'border-[#2c3442] bg-[#1b2029] text-[#9aa5b6] hover:text-[#eef2f6]'
                  }`}
                >
                  {TROOP_META[type].label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={4}
            placeholder={'Mounted T1: 220m\nMounted T2-T10: 100k\nRanged T11: 1.5m\nRanged T12: 2.2m'}
            className="w-full p-3 rounded-md bg-[#11151b] border border-[#323a48] font-mono text-xs text-[#e8ecf2] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#8b96a8] font-mono tabular-nums">
              {parsedPaste.length > 0
                ? `Detected ${parsedPaste.length} tier update${parsedPaste.length > 1 ? 's' : ''}`
                : 'Paste counts above to preview detected updates'}
            </span>
            <button
              onClick={handleApplyPaste}
              disabled={parsedPaste.length === 0}
              className="h-9 px-4 rounded-md bg-[#c9a24b] text-[#0c0e12] text-xs font-semibold hover:bg-[#d8b460] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              Apply Pasted Counts
            </button>
          </div>
        </section>
      )}

      {/* Troop Type Totals Header Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-[#252b36] rounded-lg bg-[#14181f] divide-y sm:divide-y-0 sm:divide-x divide-[#252b36]">
        {TROOP_TYPES.map((type) => {
          const meta = TROOP_META[type];
          const st = summary.byType[type];
          return (
            <div key={type} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <TroopEmblem type={type} size="md" />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#9aa5b6]">{meta.label}</div>
                  <div className="font-mono text-lg font-semibold text-[#f2f5f9] tabular-nums">
                    {formatCompact(st.count)}
                  </div>
                  <div className="font-mono text-[11px] text-[#788396] tabular-nums">
                    {formatCompact(st.power)} pwr · {st.sharePct.toFixed(1)}%
                  </div>
                </div>
              </div>
              <button
                onClick={() => handleClearType(type)}
                className="text-[11px] text-[#788396] hover:text-[#e56868] transition-colors whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            </div>
          );
        })}
      </section>

      {/* Main Editable T1-T16 Table */}
      <section className="bg-[#14181f] border border-[#252b36] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#252b36] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#8b96a8]">
            <span>
              Unlocked Layers:{' '}
              <strong className="font-mono text-[#e8ecf2] tabular-nums">
                {summary.filledUnlockedSlots}/{summary.totalUnlockedSlots}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#454f5e]">
              ·
            </span>
            <span>
              Total Est. Power:{' '}
              <strong className="font-mono text-[#e8ecf2] tabular-nums">
                {formatCompact(summary.totalPower)}
              </strong>
            </span>
            {isTrapArchetype && (
              <>
                <span aria-hidden="true" className="text-[#454f5e]">
                  ·
                </span>
                <span
                  className={
                    summary.highTierMountedCount > 1_250_000
                      ? 'text-[#e56868]'
                      : 'text-[#9aa5b6]'
                  }
                >
                  T12+ Mounted:{' '}
                  <strong className="font-mono tabular-nums">
                    {formatCompact(summary.highTierMountedCount)}
                  </strong>
                </span>
              </>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#9aa5b6] cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={showLocked}
              onChange={(e) => setShowLocked(e.target.checked)}
              className="accent-[#c9a24b] rounded"
            />
            Show locked tiers (up to T16)
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-[#252b36] bg-[#11151b] text-left text-xs font-semibold text-[#9aa5b6]">
                <th className="px-4 py-3 whitespace-nowrap sticky left-0 bg-[#11151b] z-10">
                  Tier
                </th>
                {TROOP_TYPES.map((type) => (
                  <th key={type} className="px-3 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ backgroundColor: TROOP_META[type].color }}
                      />
                      {TROOP_META[type].label}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202631]">
              {visibleTiers.map((tier) => {
                const locked = tier > maxTier;
                return (
                  <tr
                    key={tier}
                    className={`hover:bg-[#191e27] transition-colors ${
                      locked ? 'opacity-50' : ''
                    }`}
                  >
                    <td className="px-4 py-2.5 whitespace-nowrap sticky left-0 bg-[#14181f] z-10 border-r border-[#202631]">
                      <div className="font-mono text-sm font-semibold text-[#f0f3f7] tabular-nums">
                        T{tier}
                      </div>
                      <div className="font-mono text-[11px] text-[#6e7889] tabular-nums">
                        {TROOP_POWER_BY_TIER[tier]} pwr/ea
                      </div>
                    </td>
                    {TROOP_TYPES.map((type) => (
                      <TroopCountCell
                        key={type}
                        value={profile.troops[type][tier] || 0}
                        target={targets[type][tier] || 0}
                        locked={locked}
                        isTrapHighCav={
                          isTrapArchetype && type === 'mounted' && tier >= 12
                        }
                        onCommit={(val) => onUpdateTroop(type, tier, val)}
                      />
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
