import {
  Component,
  useState,
  useEffect,
  useMemo,
  useRef,
  type ChangeEvent,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import {
  Menu,
  Save,
  Download,
  Upload,
  Plus,
  Trash2,
  X,
  RotateCcw,
} from 'lucide-react';
import {
  ARCHETYPE_INFO,
  createEmptyTroops,
  getDefaultEquipmentConfig,
  getDefaultGhostingConfig,
  getMetaBuffTargets,
  getMetaTroopTargets,
  STARTER_PRESETS,
  TROOP_TIERS,
  TROOP_TYPES,
} from './data/metaTargets';
import {
  BuffInputs,
  DefenseArchetype,
  EquipmentConfig,
  GeneralSlotConfig,
  GhostingConfig,
  KeepProfile,
  NavView,
  Recommendation,
  ThreatLevel,
  TroopMatrix,
  TroopStatSet,
  TroopTier,
  TroopType,
} from './types/defense';
import { generateRecommendations } from './utils/recommendations';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { QuickSetupView } from './components/QuickSetupView';
import { GeneralsView } from './components/GeneralsView';
import { TroopsView } from './components/TroopsView';
import { BuffsView } from './components/BuffsView';
import { RecommendationsView } from './components/RecommendationsView';

const LEGACY_V1_KEY = 'citadel_ward_profiles_v1';
const LEGACY_V2_KEY = 'citadel_ward_profiles_v2';
const STORAGE_PROFILES_KEY = 'citadel_ward_profiles_v3';
const STORAGE_ACTIVE_ID_KEY = 'citadel_ward_active_id_v3';

const VIEW_LABELS: Record<NavView, string> = {
  overview: 'Overview',
  quicksetup: 'Enter My Keep',
  generals: 'Wall Generals',
  troops: 'Troop Layers',
  buffs: 'Buffs & Gear',
  recommendations: 'Recommendations',
};

function cloneProfiles(): KeepProfile[] {
  return JSON.parse(JSON.stringify(STARTER_PRESETS)) as KeepProfile[];
}

function sanitizeProfile(raw: unknown, fallbackIndex = 0): KeepProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<KeepProfile>;
  const fallback = STARTER_PRESETS[fallbackIndex % STARTER_PRESETS.length];

  const archetype: DefenseArchetype =
    p.archetype && p.archetype in ARCHETYPE_INFO ? p.archetype : fallback.archetype;

  const threatLevel: ThreatLevel =
    p.threatLevel === 'solos' ||
    p.threatLevel === 'mid_rallies' ||
    p.threatLevel === 'whale_rallies'
      ? p.threatLevel
      : fallback.threatLevel;

  const keepLevel =
    typeof p.keepLevel === 'number' && Number.isFinite(p.keepLevel)
      ? Math.max(36, Math.min(50, Math.round(p.keepLevel)))
      : Math.max(36, fallback.keepLevel);

  const troops = createEmptyTroops();
  for (const type of TROOP_TYPES) {
    for (const tier of TROOP_TIERS) {
      const val = p.troops?.[type]?.[tier];
      troops[type][tier] =
        typeof val === 'number' && Number.isFinite(val) ? Math.max(0, Math.floor(val)) : 0;
    }
  }

  const normalizeGroup = (grp?: Partial<BuffInputs['inCity']>) => ({
    ground: { atk: grp?.ground?.atk ?? 0, def: grp?.ground?.def ?? 0, hp: grp?.ground?.hp ?? 0 },
    ranged: { atk: grp?.ranged?.atk ?? 0, def: grp?.ranged?.def ?? 0, hp: grp?.ranged?.hp ?? 0 },
    mounted: { atk: grp?.mounted?.atk ?? 0, def: grp?.mounted?.def ?? 0, hp: grp?.mounted?.hp ?? 0 },
    siege: { atk: grp?.siege?.atk ?? 0, def: grp?.siege?.def ?? 0, hp: grp?.siege?.hp ?? 0 },
  });

  const normalizeGeneral = (
    slot: Partial<GeneralSlotConfig> | undefined,
    def: GeneralSlotConfig
  ): GeneralSlotConfig => ({
    generalId: typeof slot?.generalId === 'string' ? slot.generalId : def.generalId,
    ascendedStars:
      typeof slot?.ascendedStars === 'number' && slot.ascendedStars >= 0 && slot.ascendedStars <= 5
        ? (slot.ascendedStars as GeneralSlotConfig['ascendedStars'])
        : def.ascendedStars,
    specialties:
      Array.isArray(slot?.specialties) && slot.specialties.length === 4
        ? (slot.specialties as GeneralSlotConfig['specialties'])
        : [...def.specialties],
    covenantPartnersOwned: Array.isArray(slot?.covenantPartnersOwned)
      ? slot.covenantPartnersOwned
      : [...def.covenantPartnersOwned],
    covenantTierOverride:
      typeof slot?.covenantTierOverride === 'number' ? slot.covenantTierOverride : null,
    skillBookIds:
      Array.isArray(slot?.skillBookIds) && slot.skillBookIds.length === 3
        ? (slot.skillBookIds as GeneralSlotConfig['skillBookIds'])
        : [...def.skillBookIds],
  });

  const defGhost = getDefaultGhostingConfig(keepLevel);
  const defEquip = getDefaultEquipmentConfig(keepLevel, archetype);

  return {
    id: typeof p.id === 'string' && p.id ? p.id : `profile-${Date.now()}-${fallbackIndex}`,
    name: typeof p.name === 'string' && p.name ? p.name : fallback.name,
    keepLevel,
    archetype,
    threatLevel,
    updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
    mainGeneral: normalizeGeneral(p.mainGeneral, fallback.mainGeneral),
    assistantGeneral: normalizeGeneral(p.assistantGeneral, fallback.assistantGeneral),
    troops,
    buffs: {
      inCity: normalizeGroup(p.buffs?.inCity),
      enemyDebuff: normalizeGroup(p.buffs?.enemyDebuff),
      flatRefines: normalizeGroup(p.buffs?.flatRefines),
    },
    ghosting: {
      marchSize:
        typeof p.ghosting?.marchSize === 'number' && p.ghosting.marchSize > 0
          ? p.ghosting.marchSize
          : defGhost.marchSize,
      marchSlots:
        typeof p.ghosting?.marchSlots === 'number' && p.ghosting.marchSlots > 0
          ? p.ghosting.marchSlots
          : defGhost.marchSlots,
    },
    equipment: {
      subCities:
        typeof p.equipment?.subCities === 'number' ? p.equipment.subCities : defEquip.subCities,
      subGearTier: p.equipment?.subGearTier ?? defEquip.subGearTier,
      wallGearSet: p.equipment?.wallGearSet ?? defEquip.wallGearSet,
      hasSiegeRangeCivPiece:
        typeof p.equipment?.hasSiegeRangeCivPiece === 'boolean'
          ? p.equipment.hasSiegeRangeCivPiece
          : defEquip.hasSiegeRangeCivPiece,
    },
  };
}

function loadInitialProfiles(): KeepProfile[] {
  try {
    const rawV3 = localStorage.getItem(STORAGE_PROFILES_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3);
      if (Array.isArray(parsed)) {
        const cleaned = parsed
          .map((item, idx) => sanitizeProfile(item, idx))
          .filter((item): item is KeepProfile => item !== null);
        if (cleaned.length > 0) return cleaned;
      }
    }

    const presets = cloneProfiles();
    for (const oldKey of [LEGACY_V2_KEY, LEGACY_V1_KEY]) {
      const rawOld = localStorage.getItem(oldKey);
      if (!rawOld) continue;
      const parsedOld = JSON.parse(rawOld);
      if (Array.isArray(parsedOld)) {
        const customOld = parsedOld
          .filter((item) => item && typeof item.id === 'string' && !item.id.startsWith('preset-'))
          .map((item, idx) => sanitizeProfile(item, idx))
          .filter((item): item is KeepProfile => item !== null);
        if (customOld.length > 0) return [...customOld, ...presets];
      }
    }
    return presets;
  } catch {
    return cloneProfiles();
  }
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Citadel Ward render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0c0e12] text-[#e8ecf2] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#14181f] border border-[#2c3442] rounded-lg p-6 space-y-4">
            <h1 className="font-display text-lg font-bold text-[#f2f5f9]">
              Unable to load saved keep data
            </h1>
            <p className="text-xs text-[#9aa5b6]">{this.state.message}</p>
            <button
              onClick={() => {
                localStorage.removeItem(STORAGE_PROFILES_KEY);
                localStorage.removeItem(STORAGE_ACTIVE_ID_KEY);
                localStorage.removeItem(LEGACY_V2_KEY);
                localStorage.removeItem(LEGACY_V1_KEY);
                window.location.reload();
              }}
              className="px-4 py-2 rounded-md bg-[#c9a24b] text-[#0c0e12] text-xs font-semibold"
            >
              Reset Saved Profiles & Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function CitadelWardApp() {
  const [profiles, setProfiles] = useState<KeepProfile[]>(loadInitialProfiles);
  const [activeId, setActiveId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACTIVE_ID_KEY);
      if (saved) return saved;
    } catch {
      // ignore storage errors
    }
    return STARTER_PRESETS[0].id;
  });
  const [activeView, setActiveView] = useState<NavView>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeId) || profiles[0],
    [profiles, activeId]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profiles));
      localStorage.setItem(STORAGE_ACTIVE_ID_KEY, activeProfile.id);
    } catch {
      // ignore storage quota errors
    }
  }, [profiles, activeProfile.id]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const updateActive = (updater: (prev: KeepProfile) => KeepProfile) => {
    setProfiles((prevList) =>
      prevList.map((p) =>
        p.id === activeProfile.id
          ? { ...updater(p), updatedAt: new Date().toISOString() }
          : p
      )
    );
  };

  const recommendations = useMemo(
    () => generateRecommendations(activeProfile),
    [activeProfile]
  );
  const criticalCount = useMemo(
    () => recommendations.filter((r) => r.severity === 'critical').length,
    [recommendations]
  );

  const handleChangeKeepLevel = (keepLevel: number) => {
    updateActive((p) => ({
      ...p,
      keepLevel,
      name: p.id.startsWith('preset-')
        ? `K${keepLevel} ${ARCHETYPE_INFO[p.archetype].shortName}`
        : p.name,
    }));
  };

  const handleChangeArchetype = (archetype: DefenseArchetype) => {
    updateActive((p) => ({
      ...p,
      archetype,
      name: p.id.startsWith('preset-')
        ? `K${p.keepLevel} ${ARCHETYPE_INFO[archetype].shortName}`
        : p.name,
    }));
  };

  const handleChangeThreatLevel = (threatLevel: ThreatLevel) => {
    updateActive((p) => ({ ...p, threatLevel }));
  };

  const handleUpdateMainGeneral = (next: GeneralSlotConfig) => {
    updateActive((p) => ({ ...p, mainGeneral: next }));
  };

  const handleUpdateAssistantGeneral = (next: GeneralSlotConfig) => {
    updateActive((p) => ({ ...p, assistantGeneral: next }));
  };

  const handleUpdateGhosting = (patch: Partial<GhostingConfig>) => {
    updateActive((p) => ({
      ...p,
      ghosting: { ...p.ghosting, ...patch },
    }));
  };

  const handleUpdateEquipment = (patch: Partial<EquipmentConfig>) => {
    updateActive((p) => ({
      ...p,
      equipment: { ...p.equipment, ...patch },
    }));
  };

  const handleUpdateTroop = (type: TroopType, tier: TroopTier, count: number) => {
    updateActive((p) => ({
      ...p,
      troops: {
        ...p.troops,
        [type]: {
          ...p.troops[type],
          [tier]: Math.max(0, Math.floor(count)),
        },
      },
    }));
  };

  const handleReplaceTroops = (matrix: TroopMatrix) => {
    updateActive((p) => ({ ...p, troops: matrix }));
    showToast('Troop layers updated.');
  };

  const handleUpdateBuff = (
    section: keyof BuffInputs,
    troopType: TroopType,
    stat: keyof TroopStatSet,
    value: number
  ) => {
    updateActive((p) => ({
      ...p,
      buffs: {
        ...p.buffs,
        [section]: {
          ...p.buffs[section],
          [troopType]: {
            ...p.buffs[section][troopType],
            [stat]: value,
          },
        },
      },
    }));
  };

  const handleApplyMetaBuffs = () => {
    updateActive((p) => ({
      ...p,
      buffs: getMetaBuffTargets(p.keepLevel, p.archetype, p.threatLevel),
    }));
    showToast(`Applied K${activeProfile.keepLevel} benchmark buffs.`);
  };

  const handleClearBuffs = () => {
    const zeroSet = () => ({ atk: 0, def: 0, hp: 0 });
    const zeroGroup = () => ({
      ground: zeroSet(),
      ranged: zeroSet(),
      mounted: zeroSet(),
      siege: zeroSet(),
    });
    updateActive((p) => ({
      ...p,
      buffs: {
        inCity: zeroGroup(),
        enemyDebuff: zeroGroup(),
        flatRefines: zeroGroup(),
      },
    }));
    showToast('Cleared buffs and debuffs to zero.');
  };

  const handleApplyRecommendation = (rec: Recommendation) => {
    if (rec.actionType === 'apply_troop_layer' && rec.actionPayload) {
      const { troopType, tier, targetCount } = rec.actionPayload;
      if (troopType && tier && typeof targetCount === 'number') {
        handleUpdateTroop(troopType, tier, targetCount);
        showToast(`Updated T${tier} ${troopType} layer to meta target.`);
      }
      return;
    }

    if (rec.actionType === 'apply_all_layers') {
      const targets = getMetaTroopTargets(
        activeProfile.keepLevel,
        activeProfile.archetype,
        activeProfile.threatLevel
      );
      updateActive((p) => {
        const next: TroopMatrix = {
          ground: { ...p.troops.ground },
          ranged: { ...p.troops.ranged },
          mounted: { ...p.troops.mounted },
          siege: { ...p.troops.siege },
        };
        TROOP_TYPES.forEach((type) => {
          (Object.keys(targets[type]) as unknown as TroopTier[]).forEach((tierKey) => {
            const tier = Number(tierKey) as TroopTier;
            if ((next[type][tier] || 0) === 0 && targets[type][tier] > 0) {
              next[type][tier] = Math.min(targets[type][tier], 250_000);
            }
          });
        });
        return { ...p, troops: next };
      });
      showToast('Filled missing troop layers with buffer troops.');
      return;
    }

    if (rec.actionType === 'apply_general_fix' && rec.actionPayload) {
      const { generalRole, newGeneralId, equipBookId, zeroAssistantStars } = rec.actionPayload;
      if (zeroAssistantStars) {
        updateActive((p) => ({
          ...p,
          assistantGeneral: { ...p.assistantGeneral, ascendedStars: 0 },
        }));
        showToast('Cleared Assistant ascension stars (only Main General stars count).');
        return;
      }
      if (newGeneralId && generalRole === 'main') {
        updateActive((p) => ({
          ...p,
          mainGeneral: { ...p.mainGeneral, generalId: newGeneralId },
        }));
        showToast('Updated Main Wall General.');
        return;
      }
      if (equipBookId) {
        updateActive((p) => {
          const mainBooks: [string, string, string] = [...p.mainGeneral.skillBookIds];
          const asstBooks: [string, string, string] = [...p.assistantGeneral.skillBookIds];
          const emptyMain = mainBooks.findIndex((b) => b === 'none');
          if (emptyMain !== -1) {
            mainBooks[emptyMain] = equipBookId;
            return { ...p, mainGeneral: { ...p.mainGeneral, skillBookIds: mainBooks } };
          }
          const emptyAsst = asstBooks.findIndex((b) => b === 'none');
          if (emptyAsst !== -1) {
            asstBooks[emptyAsst] = equipBookId;
            return { ...p, assistantGeneral: { ...p.assistantGeneral, skillBookIds: asstBooks } };
          }
          asstBooks[2] = equipBookId;
          return { ...p, assistantGeneral: { ...p.assistantGeneral, skillBookIds: asstBooks } };
        });
        showToast('Equipped skill book onto Wall pairing.');
        return;
      }
    }

    if (rec.actionType === 'open_generals') setActiveView('generals');
    else if (rec.actionType === 'open_buffs') setActiveView('buffs');
    else if (rec.actionType === 'open_troops') setActiveView('troops');
  };

  const handleSaveNewCopy = () => {
    const label = newProfileName.trim() || `${activeProfile.name} (Copy)`;
    const id = `profile-${Date.now()}`;
    const copy: KeepProfile = {
      ...(JSON.parse(JSON.stringify(activeProfile)) as KeepProfile),
      id,
      name: label,
      updatedAt: new Date().toISOString(),
    };
    setProfiles((prev) => [...prev, copy]);
    setActiveId(id);
    setNewProfileName('');
    showToast(`Saved "${label}".`);
  };

  const handleDeleteProfile = (id: string) => {
    if (profiles.length <= 1) return;
    const remaining = profiles.filter((p) => p.id !== id);
    setProfiles(remaining);
    if (activeId === id) {
      setActiveId(remaining[0].id);
    }
    showToast('Removed profile.');
  };

  const handleResetPresets = () => {
    const fresh = cloneProfiles();
    setProfiles(fresh);
    setActiveId(fresh[0].id);
    setManageOpen(false);
    showToast('Restored starter presets.');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(activeProfile, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProfile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported keep JSON.');
  };

  const handleImportJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const sanitized = sanitizeProfile(parsed, 0);
        if (!sanitized) {
          showToast('Invalid profile JSON format.');
          return;
        }
        const imported: KeepProfile = {
          ...sanitized,
          id: `profile-${Date.now()}`,
          updatedAt: new Date().toISOString(),
        };
        setProfiles((prev) => [...prev, imported]);
        setActiveId(imported.id);
        setManageOpen(false);
        showToast(`Imported "${imported.name}".`);
      } catch {
        showToast('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen flex bg-[#0c0e12] text-[#e8ecf2]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        criticalCount={criticalCount}
        totalRecCount={recommendations.length}
        keepLevel={activeProfile.keepLevel}
        archetypeLabel={ARCHETYPE_INFO[activeProfile.archetype].shortName}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-8 border-b border-[#252b36] bg-[#0c0e12]/95 sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-md text-[#9aa5b6] hover:text-[#f0f3f7] hover:bg-[#1b2029]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#788396] hidden sm:inline whitespace-nowrap">
                Defense Planner
              </span>
              <span className="text-[#4a5464] hidden sm:inline">/</span>
              <span className="font-medium text-[#f0f3f7] truncate">
                {VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <select
              value={activeProfile.id}
              onChange={(e) => setActiveId(e.target.value)}
              aria-label="Select keep profile"
              className="h-9 max-w-[185px] sm:max-w-[230px] px-2.5 rounded-md bg-[#14181f] border border-[#2c3442] text-xs font-medium text-[#e8ecf2] focus:outline-none focus:ring-2 focus:ring-[#c9a24b] truncate"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <button
              onClick={() => setManageOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-[#c9a24b] text-[#0c0e12] text-xs font-semibold hover:bg-[#d8b460] transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>Profiles</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeView === 'overview' && (
            <OverviewView
              profile={activeProfile}
              recommendations={recommendations}
              onChangeKeepLevel={handleChangeKeepLevel}
              onChangeArchetype={handleChangeArchetype}
              onChangeThreatLevel={handleChangeThreatLevel}
              onNavigate={setActiveView}
              onApplyRecommendation={handleApplyRecommendation}
            />
          )}

          {activeView === 'quicksetup' && (
            <QuickSetupView
              profile={activeProfile}
              recommendations={recommendations}
              onChangeKeepLevel={handleChangeKeepLevel}
              onChangeArchetype={handleChangeArchetype}
              onChangeThreatLevel={handleChangeThreatLevel}
              onReplaceTroops={handleReplaceTroops}
              onUpdateTroop={handleUpdateTroop}
              onUpdateBuff={handleUpdateBuff}
              onUpdateGhosting={handleUpdateGhosting}
              onUpdateEquipment={handleUpdateEquipment}
              onClearBuffs={handleClearBuffs}
              onNavigate={setActiveView}
              onApplyRecommendation={handleApplyRecommendation}
            />
          )}

          {activeView === 'generals' && (
            <GeneralsView
              profile={activeProfile}
              onUpdateMain={handleUpdateMainGeneral}
              onUpdateAssistant={handleUpdateAssistantGeneral}
            />
          )}

          {activeView === 'troops' && (
            <TroopsView
              profile={activeProfile}
              onUpdateTroop={handleUpdateTroop}
              onReplaceTroops={handleReplaceTroops}
            />
          )}

          {activeView === 'buffs' && (
            <BuffsView
              profile={activeProfile}
              onUpdateBuff={handleUpdateBuff}
              onUpdateEquipment={handleUpdateEquipment}
              onApplyMetaBuffs={handleApplyMetaBuffs}
              onClearBuffs={handleClearBuffs}
            />
          )}

          {activeView === 'recommendations' && (
            <RecommendationsView
              profile={activeProfile}
              recommendations={recommendations}
              onApplyRecommendation={handleApplyRecommendation}
            />
          )}
        </main>
      </div>

      {manageOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-lg rounded-lg bg-[#14181f] border border-[#2c3442] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#252b36] flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#f2f5f9]">
                Manage Keep Profiles
              </h2>
              <button
                onClick={() => setManageOpen(false)}
                aria-label="Close modal"
                className="p-1 rounded-md text-[#8b96a8] hover:text-[#f0f3f7] hover:bg-[#1b2029]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#b4bece]">
                  Rename Current Profile
                </label>
                <input
                  type="text"
                  value={activeProfile.name}
                  onChange={(e) => updateActive((p) => ({ ...p, name: e.target.value }))}
                  className="w-full h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-sm text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-[#252b36]">
                <label className="block text-xs font-medium text-[#b4bece]">
                  Save Snapshot Copy
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder="e.g. SvS Defense Snapshot"
                    className="flex-1 h-9 px-3 rounded-md bg-[#1b2029] border border-[#323a48] text-sm text-[#f0f3f7] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]"
                  />
                  <button
                    onClick={handleSaveNewCopy}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-[#c9a24b] text-[#0c0e12] text-xs font-semibold hover:bg-[#d8b460] whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Save Copy
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#252b36]">
                <div className="text-xs font-medium text-[#b4bece]">Saved Profiles</div>
                <div className="max-h-48 overflow-y-auto divide-y divide-[#252b36] border border-[#252b36] rounded-md">
                  {profiles.map((p) => (
                    <div
                      key={p.id}
                      className="px-3 py-2.5 flex items-center justify-between gap-3 bg-[#11151b]"
                    >
                      <button
                        onClick={() => {
                          setActiveId(p.id);
                          setManageOpen(false);
                        }}
                        className="text-left min-w-0 flex-1"
                      >
                        <div
                          className={`text-sm font-medium truncate ${
                            p.id === activeProfile.id ? 'text-[#c9a24b]' : 'text-[#e8ecf2]'
                          }`}
                        >
                          {p.name}
                        </div>
                        <div className="text-[11px] text-[#788396]">
                          K{p.keepLevel} · {ARCHETYPE_INFO[p.archetype].shortName}
                        </div>
                      </button>
                      {profiles.length > 1 && (
                        <button
                          onClick={() => handleDeleteProfile(p.id)}
                          aria-label={`Delete ${p.name}`}
                          className="p-1.5 rounded-md text-[#788396] hover:text-[#e56868] hover:bg-[#1b2029]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#252b36] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#323a48] bg-[#1b2029] text-xs font-medium text-[#e8ecf2] hover:border-[#c9a24b]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export JSON
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#323a48] bg-[#1b2029] text-xs font-medium text-[#e8ecf2] hover:border-[#c9a24b]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                </div>
                <button
                  onClick={handleResetPresets}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#9aa5b6] hover:text-[#e56868]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Presets
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-md bg-[#1b2029] border border-[#c9a24b]/60 text-xs font-medium text-[#f0f3f7] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <CitadelWardApp />
    </AppErrorBoundary>
  );
}
