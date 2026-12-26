import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useTheme, type Theme } from '../theme';
import type { HealthResponse } from '../types';
import { useToast } from '../components/Toast';

const THEMES: { id: Theme; label: string; desc: string }[] = [
  { id: 'dark',          label: 'Dark',          desc: 'Dark grey tones, easy on the eyes' },
  { id: 'light',         label: 'Light',         desc: 'Clean white background with warm tones' },
  { id: 'high-contrast', label: 'High Contrast', desc: 'Pitch black with maximum readability' },
];

export default function SettingsPage({ onHistory }: { onHistory?: () => void }) {
  const { theme, setTheme } = useTheme();

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState<string | null>(null);

  const [models, setModels] = useState<string[]>([]);
  const [currentModel, setCurrentModel] = useState('');
  const [modelMessage, setModelMessage] = useState('');

  const [prompt, setPrompt] = useState('');
  const [promptSaving, setPromptSaving] = useState(false);
  const [promptMessage, setPromptMessage] = useState('');

  const [config, setConfig] = useState<Record<string, any> | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [configSaving, setConfigSaving] = useState(false);
  const [configMessage, setConfigMessage] = useState('');
  const [newPattern, setNewPattern] = useState('');
  const [newCanonical, setNewCanonical] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [mapSearch, setMapSearch] = useState('');
  const [locSearch, setLocSearch] = useState('');

  const [backfilling, setBackfilling] = useState(false);
  const [backfillMessage, setBackfillMessage] = useState('');
  const [updateInterval, setUpdateInterval] = useState(15);
  const { toast } = useToast();
  const [system, setSystem] = useState<any>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(e => setHealthError(e.message)).finally(() => setHealthLoading(false));
    api.getModels().then(res => { setModels(res.available || []); setCurrentModel(res.current || ''); }).catch(() => {});
    api.getPrompt().then(res => setPrompt(res.prompt)).catch(() => {});
    api.getActorConfig().then(data => { setConfig(data); setConfigLoading(false); }).catch(() => setConfigLoading(false));
    api.getUpdateInterval().then(res => setUpdateInterval(res.minutes)).catch(() => {});
    api.system().then(setSystem).catch(() => {});
  }, []);

  const addMapping = () => {
    if (!newPattern.trim() || !newCanonical.trim() || !config) return;
    const updated = { ...config };
    updated.actor_name_map[newPattern.trim().toUpperCase()] = newCanonical.trim();
    setConfig(updated);
    setNewPattern('');
    setNewCanonical('');
  };

  const removeMapping = (key: string) => {
    if (!config) return;
    const updated = { ...config };
    delete updated.actor_name_map[key];
    setConfig(updated);
  };

  const addLocation = () => {
    if (!newLocation.trim() || !config) return;
    const updated = { ...config };
    const upper = newLocation.trim().toUpperCase();
    if (!updated.location_actors.includes(upper)) {
      updated.location_actors.push(upper);
      updated.location_actors.sort();
    }
    setConfig(updated);
    setNewLocation('');
  };

  const removeLocation = (loc: string) => {
    if (!config) return;
    const updated = { ...config };
    updated.location_actors = updated.location_actors.filter((l: string) => l !== loc);
    setConfig(updated);
  };

  const actorMap = config?.actor_name_map || {};
  const locationActors = config?.location_actors || [];

  const filteredMap = Object.entries(actorMap).filter(([key, val]) => {
    if (!mapSearch) return true;
    const s = mapSearch.toUpperCase();
    return key.toUpperCase().includes(s) || String(val).toUpperCase().includes(s);
  });

  const filteredLocs = locationActors.filter((loc: string) => {
    if (!locSearch) return true;
    return loc.toUpperCase().includes(locSearch.toUpperCase());
  });

  return (
    <div className="h-full overflow-y-auto px-6 py-6">
      <div className="max-w-2xl mx-auto flex flex-col gap-6">

        <h2 className="font-sans font-bold text-xl" style={{ color: 'var(--color-text)' }}>Settings</h2>

        {/* Theme Toggle */}
        <Section title="Appearance" subtitle="Choose your preferred visual mode">
          <div className="grid grid-cols-3 gap-3 mt-3">
            {THEMES.map(t => (
              <button key={t.id} onClick={() => setTheme(t.id)}
                className="rounded-xl p-4 text-left transition-all duration-200"
                style={{
                  background: theme === t.id ? 'var(--color-elevated)' : 'var(--color-bg)',
                  border: theme === t.id
                    ? '2px solid var(--color-coral)'
                    : '1px solid var(--color-border)',
                }}>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-4 h-4 rounded-full" style={{
                    background: t.id === 'dark' ? '#1a1a1a' : t.id === 'light' ? '#f8f7f4' : '#000000',
                    border: '2px solid var(--color-border)',
                  }} />
                  <span className="font-sans text-sm font-medium" style={{
                    color: theme === t.id ? 'var(--color-coral)' : 'var(--color-text)',
                  }}>{t.label}</span>
                </div>
                <p className="font-sans text-xs leading-relaxed" style={{ color: 'var(--color-muted)' }}>{t.desc}</p>
              </button>
            ))}
          </div>
        </Section>

        {/* Backend Connection */}
        <Section title="Backend Connection" subtitle="Live status from /api/health">
          {healthLoading ? (
            <p className="font-mono text-xs py-2" style={{ color: 'var(--color-muted)' }}>Checking connection…</p>
          ) : healthError ? (
            <div className="rounded-lg p-3 mt-1" style={{ background: 'rgba(232,72,85,0.06)', border: '1px solid rgba(232,72,85,0.3)' }}>
              <p className="font-mono text-xs text-red-400">Backend unreachable</p>
              <p className="font-mono text-xs mt-1" style={{ color: 'var(--color-muted)' }}>{healthError}</p>
            </div>
          ) : health ? (
            <div className="flex flex-col gap-2 mt-1">
              <Row label="Status">
                <span className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${health.status === 'healthy' ? 'bg-teal-400' : 'bg-amber-400'}`} />
                  <span className="font-mono text-xs" style={{ color: 'var(--color-text)' }}>{health.status}</span>
                </span>
              </Row>
              <Row label="Model"><span className="font-mono text-xs" style={{ color: 'var(--color-text)' }}>{health.model}</span></Row>
              <Row label="Events in DB"><span className="font-mono text-xs" style={{ color: 'var(--color-text)' }}>{health.total_events?.toLocaleString()}</span></Row>
              <Row label="Latest event"><span className="font-mono text-xs" style={{ color: 'var(--color-text)' }}>{health.latest_event_date ?? '—'}</span></Row>
            </div>
          ) : null}
        </Section>

        {/* System Resources */}
        {system && (
          <Section title="System Resources" subtitle="Hardware usage on the host machine">
            <div className="grid grid-cols-3 gap-4 mt-2">
              <ResourceCard
                label="CPU"
                value={`${system.cpu_percent}%`}
                bar={system.cpu_percent}
              />
              <ResourceCard
                label="Memory"
                value={`${system.memory_used_gb} / ${system.memory_total_gb} GB`}
                bar={system.memory_percent}
              />
              <ResourceCard
                label="Disk"
                value={`${system.disk_used_gb} / ${system.disk_total_gb} GB`}
                bar={system.disk_percent}
              />
            </div>
            <div className="flex gap-4 mt-3">
              <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>
                {system.platform} · {system.machine}
              </span>
            </div>
          </Section>
        )}

        {/* Data Management */}
        <Section title="Data Management" subtitle="Backfill and update frequency">
          <div className="flex items-center gap-3 mt-2 mb-4">
            <button onClick={() => {
              setBackfilling(true); setBackfillMessage('');
              api.backfill().then(res => toast(res.message)).catch(() => toast('Failed to start backfill', 'error')).finally(() => setBackfilling(false));
            }} disabled={backfilling}
              className="font-mono text-xs px-4 py-2 rounded-lg transition-opacity disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, var(--color-coral), var(--color-ember))', color: '#fff' }}>
              {backfilling ? 'Starting…' : 'Backfill to Now'}
            </button>
            {backfillMessage && <span className="font-mono text-xs" style={{ color: 'var(--color-teal)' }}>{backfillMessage}</span>}
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>Pull frequency:</span>
            <select value={updateInterval} onChange={e => {
              const val = Number(e.target.value);
              setUpdateInterval(val);
              api.setUpdateInterval(val).catch(() => {});
            }}
              className="font-mono text-xs rounded-lg px-3 py-1.5 outline-none"
              style={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}>
              <option value={15}>Every 15 minutes</option>
              <option value={30}>Every 30 minutes</option>
              <option value={60}>Every hour</option>
              <option value={360}>Every 6 hours</option>
              <option value={1440}>Every day</option>
              <option value={10080}>Every week</option>
              <option value={43200}>Every month</option>
            </select>
          </div>
        </Section>

        {/* Model Switching */}
        <Section title="LLM Model" subtitle="Switch between available Ollama models">
          <div className="flex flex-wrap gap-2 mt-2">
            {models.map(model => (
              <button key={model} onClick={() => {
                api.switchModel(model).then(() => {
                  setCurrentModel(model);
                  toast(`Switched to ${model}`);
                }).catch(() => toast('Failed to switch model', 'error'));
              }}
                className="font-mono text-xs px-3 py-1.5 rounded-full transition-colors"
                style={{
                  background: model === currentModel ? 'rgba(232,72,85,0.12)' : 'var(--color-elevated)',
                  border: model === currentModel ? '1px solid var(--color-coral)' : '1px solid var(--color-border)',
                  color: model === currentModel ? 'var(--color-coral)' : 'var(--color-muted)',
                }}>
                {model}
              </button>
            ))}
          </div>
          {modelMessage && <p className="font-mono text-xs mt-2" style={{ color: 'var(--color-teal)' }}>{modelMessage}</p>}
        </Section>

        {/* System Prompt */}
        <Section title="System Prompt" subtitle="The prompt template sent to the LLM with every query">
          <textarea value={prompt} onChange={e => setPrompt(e.target.value)}
            className="w-full rounded-lg p-3 font-mono text-xs leading-relaxed outline-none mt-2"
            style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', color: 'var(--color-text)', minHeight: 250, resize: 'vertical' }} />
          <div className="flex items-center gap-3 mt-3">
            <button disabled={promptSaving} onClick={() => {
              setPromptSaving(true);
              api.updatePrompt(prompt).then(() => toast('Prompt saved'))
                .catch(() => toast('Failed to save prompt', 'error')).finally(() => setPromptSaving(false));
            }}
              className="font-mono text-xs px-4 py-2 rounded-lg transition-opacity disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, var(--color-coral), var(--color-ember))', color: '#fff' }}>
              {promptSaving ? 'Saving…' : 'Save Prompt'}
            </button>
            {promptMessage && <span className="font-mono text-xs" style={{ color: 'var(--color-teal)' }}>{promptMessage}</span>}
          </div>
        </Section>

        {/* Conflict Configuration */}
        {config && (
          <Section title="Conflict Configuration" subtitle="Filter keywords and country codes for data ingestion">
            <div className="flex flex-col gap-3 mt-2">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>Conflict name:</span>
                <input value={config.conflict_name || ''} onChange={e => setConfig({ ...config, conflict_name: e.target.value })}
                  className="flex-1 font-mono text-xs rounded-lg px-3 py-2 outline-none"
                  style={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }} />
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>Country codes:</span>
                <input value={(config.country_codes || []).join(', ')}
                  onChange={e => setConfig({ ...config, country_codes: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
                  className="flex-1 font-mono text-xs rounded-lg px-3 py-2 outline-none"
                  style={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }} />
              </div>
            </div>
          </Section>
        )}

        {/* Actor Name Map */}
        {config && (
          <Section title={`Actor Name Mappings (${Object.keys(actorMap).length})`} subtitle="Map raw GDELT names to canonical names">
            <div className="flex gap-2 mt-2 mb-3">
              <input value={mapSearch} onChange={e => setMapSearch(e.target.value)} placeholder="Search…"
                className="font-mono text-xs rounded-lg px-3 py-1.5 outline-none w-40"
                style={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }} />
            </div>
            <div className="flex gap-2 mb-3">
              <input value={newPattern} onChange={e => setNewPattern(e.target.value)} placeholder="Pattern (e.g. GREEK)"
                className="flex-1 font-mono text-xs rounded-lg px-3 py-2 outline-none"
                style={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }} />
              <input value={newCanonical} onChange={e => setNewCanonical(e.target.value)} placeholder="Maps to (e.g. Greece)"
                onKeyDown={e => e.key === 'Enter' && addMapping()}
                className="flex-1 font-mono text-xs rounded-lg px-3 py-2 outline-none"
                style={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }} />
              <button onClick={addMapping}
                className="font-mono text-xs px-4 py-2 rounded-lg shrink-0"
                style={{ background: 'linear-gradient(135deg, var(--color-coral), var(--color-ember))', color: '#fff' }}>Add</button>
            </div>
            <div className="max-h-60 overflow-y-auto rounded-lg" style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
              {filteredMap.map(([key, val]) => (
                <div key={key} className="flex items-center justify-between px-3 py-1.5" style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <span className="font-mono text-xs flex-1" style={{ color: 'var(--color-muted)' }}>{key}</span>
                  <span className="font-mono text-xs flex-1" style={{ color: 'var(--color-text)' }}>{String(val)}</span>
                  <button onClick={() => removeMapping(key)} className="font-mono text-xs text-red-400 hover:text-red-300 px-2">✕</button>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Location Actors */}
        {config && (
          <Section title={`Location Actors (${locationActors.length})`} subtitle="Names GDELT misclassifies as actors — tagged with [LOC]">
            <div className="flex gap-2 mt-2 mb-3">
              <input value={newLocation} onChange={e => setNewLocation(e.target.value)} placeholder="Location (e.g. DAMASCUS)"
                onKeyDown={e => e.key === 'Enter' && addLocation()}
                className="flex-1 font-mono text-xs rounded-lg px-3 py-2 outline-none"
                style={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }} />
              <button onClick={addLocation}
                className="font-mono text-xs px-4 py-2 rounded-lg shrink-0"
                style={{ background: 'linear-gradient(135deg, var(--color-coral), var(--color-ember))', color: '#fff' }}>Add</button>
            </div>
            <input value={locSearch} onChange={e => setLocSearch(e.target.value)} placeholder="Search…"
              className="font-mono text-xs rounded-lg px-3 py-1.5 outline-none w-40 mb-3"
              style={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }} />
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {filteredLocs.map((loc: string) => (
                <span key={loc} className="inline-flex items-center gap-1 font-mono text-xs rounded-full px-2.5 py-1"
                      style={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', color: 'var(--color-muted)' }}>
                  {loc}
                  <button onClick={() => removeLocation(loc)} className="text-red-400 hover:text-red-300">✕</button>
                </span>
              ))}
            </div>
          </Section>
        )}

        {/* Save Config */}
        {config && (
          <div className="flex items-center gap-3">
            <button disabled={configSaving} onClick={() => {
              setConfigSaving(true); setConfigMessage('');
              api.updateActorConfig(config).then(() => toast('Config saved. Re-run ingestion to apply.'))
                .catch(() => toast('Failed to save config', 'error')).finally(() => setConfigSaving(false));
            }}
              className="font-mono text-sm px-6 py-2.5 rounded-lg transition-opacity disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, var(--color-coral), var(--color-ember))', color: '#fff' }}>
              {configSaving ? 'Saving…' : 'Save All Config Changes'}
            </button>
            {configMessage && <span className="font-mono text-xs" style={{ color: 'var(--color-teal)' }}>{configMessage}</span>}
          </div>
        )}

        {/* Query History */}
        <Section title="Query History" subtitle="View all past queries and their results">
          <button onClick={onHistory}
            className="font-mono text-xs px-4 py-2 rounded-lg mt-1"
            style={{ background: 'linear-gradient(135deg, var(--color-coral), var(--color-ember))', color: '#fff' }}>
            Open Query History
          </button>
        </Section>

        {/* About */}
        <Section title="About" subtitle="">
          <div className="flex flex-col gap-1.5 mt-1">
            <Row label="Project"><span className="font-mono text-xs" style={{ color: 'var(--color-text)' }}>Project Anchor v1.0</span></Row>
            <Row label="Client"><span className="font-mono text-xs" style={{ color: 'var(--color-text)' }}>Australian Government client</span></Row>
            <Row label="Data source"><span className="font-mono text-xs" style={{ color: 'var(--color-text)' }}>GDELT Event Database</span></Row>
          </div>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl overflow-hidden" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
      <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--color-border)' }}>
        <p className="font-sans text-sm font-semibold" style={{ color: 'var(--color-text)' }}>{title}</p>
        {subtitle && <p className="font-sans text-xs mt-0.5" style={{ color: 'var(--color-muted)' }}>{subtitle}</p>}
      </div>
      <div className="px-5 py-4">{children}</div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5" style={{ borderBottom: '1px solid var(--color-border)' }}>
      <span className="font-sans text-xs shrink-0" style={{ color: 'var(--color-muted)' }}>{label}</span>
      <div className="text-right">{children}</div>
    </div>
  );
}

function ResourceCard({ label, value, bar }: { label: string; value: string; bar: number }) {
  const barColor = bar > 85 ? 'var(--color-coral)' : bar > 60 ? 'var(--color-amber)' : 'var(--color-teal)';

  return (
    <div className="rounded-lg p-3" style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
      <span className="font-mono text-xs block mb-1" style={{ color: 'var(--color-muted)' }}>{label}</span>
      <span className="font-mono text-sm font-semibold block mb-2" style={{ color: 'var(--color-text)' }}>{value}</span>
      <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--color-border)' }}>
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${bar}%`, background: barColor }} />
      </div>
    </div>
  );
}
