import { useState, useEffect, useMemo, useRef } from 'react';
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
  getMetaBuffTargets,
  getMetaTroopTargets,
  STARTER_PRESETS,
} from './data/metaTargets';
import {
  BuffInputs,
  DefenseArchetype,
  GeneralSlotConfig,
  KeepProfile,
  NavView,
  Recommendation,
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

const STORAGE_PROFILES_KEY = 'citadel_ward_profiles_v1';
const STORAGE_ACTIVE_ID_KEY = 'citadel_ward_active_id_v1';

const VIEW_LABELS: Record<NavView, string> = {
  overview: 'Overview',
  quicksetup: 'Enter My Keep',
  generals: 'Wall Generals',
  troops: 'Troop Layers',
  buffs: 'Buffs & Debuffs',
  recommendations: 'Recommendations',
};

function cloneProfiles(): KeepProfile[] {
  return JSON.parse(JSON.stringify(STARTER_PRESETS)) as KeepProfile[];
}

function loadInitialProfiles(): KeepProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILES_KEY);
    if (!raw) return cloneProfiles();
    const parsed = JSON.parse(raw) as KeepProfile[];
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].troops) {
      return parsed;
    }
    return cloneProfiles();
  } catch {
    return cloneProfiles();
  }
}

export default function App() {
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
    }, 2600);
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
    updateActive((p) => ({ ...p, keepLevel }));
  };

  const handleChangeArchetype = (archetype: DefenseArchetype) => {
    updateActive((p) => ({ ...p, archetype }));
  };

  const handleUpdateMainGeneral = (next: GeneralSlotConfig) => {
    updateActive((p) => ({ ...p, mainGeneral: next }));
  };

  const handleUpdateAssistantGeneral = (next: GeneralSlotConfig) => {
    updateActive((p) => ({ ...p, assistantGeneral: next }));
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
      buffs: getMetaBuffTargets(p.keepLevel, p.archetype),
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
      const targets = getMetaTroopTargets(activeProfile.keepLevel, activeProfile.archetype);
      updateActive((p) => {
        const next: TroopMatrix = {
          ground: { ...p.troops.ground },
          ranged: { ...p.troops.ranged },
          mounted: { ...p.troops.mounted },
          siege: { ...p.troops.siege },
        };
        (['ground', 'ranged', 'mounted', 'siege'] as TroopType[]).forEach((type) => {
          (Object.keys(targets[type]) as unknown as TroopTier[]).forEach((tierKey) => {
            const tier = Number(tierKey) as TroopTier;
            if ((next[type][tier] || 0) === 0 && targets[type][tier] > 0) {
              next[type][tier] = Math.min(targets[type][tier], 100_000);
            }
          });
        });
        return { ...p, troops: next };
      });
      showToast('Filled missing troop layers with 100K buffers.');
      return;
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

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as KeepProfile;
        if (!parsed.troops || !parsed.mainGeneral || !parsed.buffs) {
          showToast('Invalid profile JSON format.');
          return;
        }
        const imported: KeepProfile = {
          ...parsed,
          id: `profile-${Date.now()}`,
          name: parsed.name || 'Imported Keep',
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
        {/* Top Bar Contract */}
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
              className="h-9 max-w-[185px] sm:max-w-[220px] px-2.5 rounded-md bg-[#14181f] border border-[#2c3442] text-xs font-medium text-[#e8ecf2] focus:outline-none focus:ring-2 focus:ring-[#c9a24b] truncate"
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

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeView === 'overview' && (
            <OverviewView
              profile={activeProfile}
              recommendations={recommendations}
              onChangeKeepLevel={handleChangeKeepLevel}
              onChangeArchetype={handleChangeArchetype}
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
              onReplaceTroops={handleReplaceTroops}
              onUpdateTroop={handleUpdateTroop}
              onUpdateBuff={handleUpdateBuff}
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

      {/* Profiles Modal */}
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
              {/* Save copy */}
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

              {/* Saved Profiles List */}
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

              {/* Import / Export / Reset */}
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

      {/* Quiet Toast Feedback */}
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
