/**
 * QueryPage.tsx
 *
 * The main analyst interface. Users type natural language questions,
 * the LLM generates SQL, and results render as interactive charts.
 *
 * Features:
 *  - Suggested starter queries on the welcome screen
 *  - Model switcher (pills above the chat input)
 *  - Pin charts to the dashboard
 *  - Export charts as high-resolution PNG
 *  - Edit and re-run failed or incorrect SQL
 *  - Conversation history link
 *  - Session-persistent results (state lives in App.tsx)
 */

import { useState, useRef, useEffect } from 'react';
import { useTheme } from '../theme';
import { api } from '../services/api';
import type { QueryResponse, ChartConfig, DataRow } from '../types';
import ChartRenderer from '../components/ChartRenderer';
import ChatInput from '../components/ChatInput';
import html2canvas from 'html2canvas';
import { useToast } from '../components/Toast';

// ── Types ─────────────────────────────────────────────────────────────

interface Turn {
  id: string;
  query: string;
  loading: boolean;
  result: QueryResponse | null;
  error: string | null;
}

interface PinModalState {
  title: string;
  sql: string;
  chart_type: string;
  chart_config: ChartConfig;
  data: DataRow[];
}

// ── Error classifier ──────────────────────────────────────────────────
// Turns raw error strings into user-friendly messages

function classifyError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('cannot connect'))
    return 'Cannot reach the backend. Please ensure the server is running.';
  if (lower.includes('timed out') || lower.includes('timeout'))
    return 'Request timed out. The model may be overloaded. Please try again.';
  if (lower.includes('sql error') || lower.includes('sqlite'))
    return 'The generated SQL query could not be executed.';
  return raw;
}

// ── Suggested queries shown on the welcome screen ─────────────────────

const SUGGESTED = [
  'How has violence changed over time?',
  'Which actors are most active?',
  'Which regions saw the most conflict?',
  'Show me RSF activity by month',
  'Compare SAF and RSF event counts',
];

// ── Export helper ─────────────────────────────────────────────────────
// Temporarily expands the chart to full width, captures it, then restores

function exportChart(elementId: string, title: string) {
  const el = document.getElementById(elementId);
  if (!el) return;

  html2canvas(el, {
    backgroundColor:
      getComputedStyle(document.documentElement)
        .getPropertyValue('--color-bg').trim() || '#1a1a1a',
    scale: 3,
    useCORS: true,
    logging: false,
  }).then(canvas => {
    const link = document.createElement('a');
    const safeName = (title || 'chart')
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .replace(/\s+/g, '_')
      .substring(0, 50);
    link.download = `Anchor_${safeName}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  });
}

// ── Clock icon SVG (used for History button) ──────────────────────────

function ClockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l4 2" />
    </svg>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── MAIN COMPONENT ───────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

interface QueryPageProps {
  onHistory?: () => void;
  pendingQuery?: string | null;
  onPendingClear?: () => void;
  turns: Turn[];
  setTurns: (updater: any) => void;
}

export default function QueryPage({
  onHistory,
  pendingQuery,
  onPendingClear,
  turns,
  setTurns,
}: QueryPageProps) {

  // Pin modal state
  const [pinModal, setPinModal] = useState<PinModalState | null>(null);
  const [pinTitle, setPinTitle] = useState('');
  const [pinSaving, setPinSaving] = useState(false);
  const [pinSuccess, setPinSuccess] = useState(false);

  // Conversation ID persists for the session (enables follow-up queries)
  const [conversationId] = useState(() => crypto.randomUUID());

  // Model selector state
  const [models, setModels] = useState<string[]>([]);
  const [currentModel, setCurrentModel] = useState('');

  // Auto-scroll ref
  const bottomRef = useRef<HTMLDivElement>(null);

  // Guard to prevent double-firing from React StrictMode
  const lastPending = useRef<string | null>(null);

  // Load available models on mount
  useEffect(() => {
    api.getModels().then(res => {
      setModels(res.available || []);
      setCurrentModel(res.current || '');
    }).catch(() => {});
  }, []);

  // Auto-scroll when new results appear
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns]);

  // Handle re-run from History page
  useEffect(() => {
    if (pendingQuery && pendingQuery !== lastPending.current) {
      lastPending.current = pendingQuery;
      onPendingClear?.();
      handleSubmit(pendingQuery);
    }
  }, [pendingQuery]);

  // ── Submit a query to the LLM ──────────────────────────────────────

  const handleSubmit = async (query: string) => {
    const id = crypto.randomUUID();
    setTurns((prev: Turn[]) => [...prev, { id, query, loading: true, result: null, error: null }]);

    try {
      const result = await api.query({ query, conversation_id: conversationId });
      setTurns((prev: Turn[]) =>
        prev.map(t => t.id === id ? { ...t, loading: false, result, error: result.error ?? null } : t)
      );
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Request failed';
      setTurns((prev: Turn[]) =>
        prev.map(t => t.id === id ? { ...t, loading: false, result: null, error: raw } : t)
      );
    }
  };

  // ── Update a turn after SQL edit ───────────────────────────────────

  const handleUpdateTurn = (turnId: string, updated: QueryResponse) => {
    setTurns((prev: Turn[]) =>
      prev.map(t => t.id === turnId ? { ...t, result: updated, error: updated.error ?? null } : t)
    );
  };

  // ── Switch LLM model ──────────────────────────────────────────────

  const switchModel = (model: string) => {
    setCurrentModel(model);
    api.switchModel(model)
      .then(() => toast(`Switched to ${model}`))
      .catch(() => toast('Failed to switch model', 'error'));
  };

  // ── Clear all results ─────────────────────────────────────────────

  const clearAll = () => setTurns([]);

  // ── Pin a chart to the dashboard ──────────────────────────────────

  const openPin = (result: QueryResponse) => {
    setPinTitle(result.chart_config?.title ?? result.query);
    setPinModal({
      title: result.chart_config?.title ?? result.query,
      sql: result.sql_generated,
      chart_type: result.chart_type,
      chart_config: result.chart_config,
      data: result.data,
    });
    setPinSuccess(false);
  };

  const savePin = async () => {
    if (!pinModal || !pinTitle.trim()) return;
    setPinSaving(true);
    try {
      await api.pin({
        title: pinTitle.trim(),
        sql_query: pinModal.sql,
        chart_type: pinModal.chart_type as any,
        chart_config: pinModal.chart_config,
      });
      toast('Chart pinned to dashboard');
      setPinModal(null);
    } catch {
      toast('Failed to pin chart', 'error');
    }
    finally { setPinSaving(false); }
  };

  // ── Layout helpers ────────────────────────────────────────────────

  const hasResults = turns.length > 0;
  const multiCol = turns.length >= 2;
  const { toast } = useToast();

  // ── Render ────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full">

      {/* ── Results area (scrollable) ── */}
      <div className="flex-1 overflow-y-auto">
        {!hasResults ? (
          <WelcomeScreen onSelect={handleSubmit} onHistory={onHistory} />
        ) : (
          <div className="p-4 flex flex-col gap-4">

            {/* Top bar: History + Clear All */}
            <div className="flex justify-end gap-2">
              {onHistory && (
                <button onClick={onHistory}
                  className="flex items-center gap-1.5 font-mono text-xs px-3 py-1.5 rounded-lg transition-colors"
                  style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-muted)' }}>
                  <ClockIcon />
                  History
                </button>
              )}
              <button onClick={clearAll}
                className="font-mono text-xs px-3 py-1.5 rounded-lg border border-anchor-border text-anchor-muted hover:text-anchor-coral hover:border-anchor-coral transition-colors"
                style={{ background: 'var(--color-surface)' }}>
                ✕ Clear All
              </button>
            </div>

            {/* Results grid: single column for 1 result, 2 columns for 2+ */}
            <div className={`grid gap-4 ${
              multiCol ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 max-w-3xl mx-auto w-full'
            }`}>
              {turns.map(turn => (
                <ResultPanel
                  key={turn.id}
                  turn={turn}
                  onPin={openPin}
                  onUpdate={handleUpdateTurn}
                />
              ))}
            </div>

            {/* Scroll anchor */}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* ── Input area (fixed at bottom) ── */}
      <div className="border-t shrink-0" style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)' }}>
        <div className="max-w-3xl mx-auto p-4 flex flex-col gap-3">

          {/* Model selector pills */}
          <div className="flex items-center gap-2 flex-wrap">
            {models.map(m => (
              <button key={m} onClick={() => switchModel(m)}
                className="font-mono text-xs px-3 py-1 rounded-full transition-colors"
                style={{
                  background: m === currentModel ? 'rgba(232,72,85,0.12)' : 'var(--color-elevated)',
                  border: m === currentModel ? '1px solid var(--color-coral)' : '1px solid var(--color-border)',
                  color: m === currentModel ? 'var(--color-coral)' : 'var(--color-muted)',
                }}>
                {m}
              </button>
            ))}
          </div>

          <ChatInput onSubmit={handleSubmit} />
        </div>
      </div>

      {/* ── Pin modal overlay ── */}
      {pinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
             style={{ background: 'rgba(0,0,0,0.7)' }}
             onClick={() => setPinModal(null)}>
          <div className="rounded-2xl border border-anchor-border p-6 w-full max-w-sm fade-in"
               style={{ background: 'var(--color-surface)' }}
               onClick={e => e.stopPropagation()}>
            <h3 className="font-sans font-semibold text-anchor-text mb-4">Pin chart to dashboard</h3>
            <input autoFocus value={pinTitle}
              onChange={e => setPinTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && savePin()}
              placeholder="Chart title..."
              className="w-full rounded-lg px-3 py-2.5 text-sm font-sans text-anchor-text placeholder:text-anchor-muted outline-none border border-anchor-border mb-4"
              style={{ background: 'var(--color-elevated)' }} />
            {pinSuccess ? (
              <p className="font-mono text-xs text-center" style={{ color: 'var(--color-teal)' }}>
                Pinned successfully ✓
              </p>
            ) : (
              <div className="flex gap-3">
                <button onClick={() => setPinModal(null)}
                  className="flex-1 rounded-lg px-4 py-2 text-sm font-sans text-anchor-muted border border-anchor-border hover:text-anchor-text transition-colors"
                  style={{ background: 'var(--color-elevated)' }}>
                  Cancel
                </button>
                <button onClick={savePin} disabled={pinSaving || !pinTitle.trim()}
                  className="flex-1 rounded-lg px-4 py-2 text-sm font-sans transition-opacity disabled:opacity-40"
                  style={{ background: 'linear-gradient(135deg, var(--color-coral), var(--color-ember))', color: '#fff' }}>
                  {pinSaving ? 'Saving...' : 'Pin chart'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── RESULT PANEL ─────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════
// Each query result gets its own panel with chart, SQL viewer, and actions.

function ResultPanel({ turn, onPin, onUpdate }: {
  turn: Turn;
  onPin: (r: QueryResponse) => void;
  onUpdate: (id: string, r: QueryResponse) => void;
}) {
  const [sqlExpanded, setSqlExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editSql, setEditSql] = useState('');
  const [running, setRunning] = useState(false);

  const isError = !turn.loading && (!!turn.error || turn.result?.chart_type === 'error');

  // Run user-edited SQL directly (bypasses LLM)
  const handleRunEdited = async () => {
    if (!turn.result) return;
    setRunning(true);
    try {
      const res = await api.sql(editSql);
      if (res.error) {
        onUpdate(turn.id, { ...turn.result, data: [], error: res.error, sql_generated: editSql });
      } else {
        onUpdate(turn.id, {
          ...turn.result, data: res.data, sql_generated: editSql, error: null,
          chart_config: { ...turn.result.chart_config, columns: res.columns || [] },
        });
      }
      setEditing(false);
    } catch (err: any) {
      if (turn.result) onUpdate(turn.id, { ...turn.result, error: err.message, sql_generated: editSql });
    }
    setRunning(false);
  };

  const formatMs = (ms: number) => ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;

  return (
    <div className="rounded-xl border border-anchor-border overflow-hidden fade-in flex flex-col"
         style={{ background: 'var(--color-surface)' }}>

      {/* Panel header: query text */}
      <div className="px-4 py-3 border-b border-anchor-border">
        <p className="font-sans text-sm leading-snug line-clamp-2" style={{ color: 'var(--color-muted)' }}>
          {turn.query}
        </p>
      </div>

      {/* Metadata strip: timing or error badge */}
      {!turn.loading && (turn.result || turn.error) && (
        <div className="px-4 py-2 border-b border-anchor-border flex items-center gap-3"
             style={{ background: 'rgba(0,0,0,0.1)' }}>
          {turn.result && !isError && (
            <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>
              {formatMs(turn.result.response_time_ms)}
            </span>
          )}
          {isError && (
            <span className="font-mono text-xs" style={{ color: 'var(--color-coral)' }}>Error</span>
          )}
        </div>
      )}

      {/* Panel body */}
      <div className="p-4 flex-1">

        {/* ── Loading state ── */}
        {turn.loading && (
          <div className="flex items-center gap-2 py-4">
            <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>
              Analysing conflict data
            </span>
            <span className="dot-pulse flex gap-1">
              {[0, 1, 2].map(i => (
                <span key={i} className="w-1.5 h-1.5 rounded-full inline-block"
                      style={{ background: 'var(--color-coral)' }} />
              ))}
            </span>
          </div>
        )}

        {/* ── Error state ── */}
        {!turn.loading && isError && (
          <div className="rounded-xl border p-4"
               style={{ borderColor: 'rgba(255,209,102,0.25)', background: 'rgba(255,209,102,0.05)' }}>
            <p className="font-sans text-sm font-medium mb-1.5" style={{ color: 'var(--color-amber)' }}>
              Query failed
            </p>
            <p className="font-sans text-sm leading-relaxed" style={{ color: 'var(--color-muted)' }}>
              {classifyError(turn.error ?? turn.result?.error ?? 'Unknown error')}
            </p>

            {/* SQL viewer for errors */}
            {turn.result?.sql_generated && (
              <div className="mt-3">
                <button onClick={() => { setSqlExpanded(x => !x); setEditSql(turn.result?.sql_generated || ''); }}
                  className="font-mono text-xs flex items-center gap-1.5 transition-colors"
                  style={{ color: 'var(--color-amber)', opacity: 0.7 }}>
                  <span className="inline-block transition-transform"
                        style={{ transform: sqlExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}>▶</span>
                  {sqlExpanded ? 'Hide SQL' : 'Show generated SQL'}
                </button>

                {sqlExpanded && !editing && (
                  <div className="mt-2">
                    <pre className="p-3 rounded-lg overflow-x-auto font-mono text-xs leading-relaxed"
                         style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', color: 'var(--color-amber)', opacity: 0.8 }}>
                      {turn.result.sql_generated}
                    </pre>
                    <button onClick={() => { setEditing(true); setEditSql(turn.result?.sql_generated || ''); }}
                      className="mt-2 font-mono text-xs px-3 py-1.5 rounded-lg transition-colors"
                      style={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', color: 'var(--color-coral)' }}>
                      Edit SQL
                    </button>
                  </div>
                )}

                {editing && <SqlEditor sql={editSql} onChange={setEditSql} onRun={handleRunEdited} onCancel={() => setEditing(false)} running={running} />}
              </div>
            )}
          </div>
        )}

        {/* ── Success state: chart + actions ── */}
        {!turn.loading && !isError && turn.result && (
          <div className="flex flex-col gap-3">

            {/* Action buttons (outside capture zone) */}
            <div className="flex items-center justify-end gap-2">
              <button onClick={() => onPin(turn.result!)}
                className="shrink-0 font-mono text-xs px-2.5 py-1 rounded-lg border transition-colors"
                style={{ background: 'var(--color-elevated)', borderColor: 'var(--color-border)', color: 'var(--color-muted)' }}>
                ⊕ Pin
              </button>
              <button onClick={() => {
                exportChart(`chart-${turn.id}`, turn.result?.chart_config?.title || turn.query);
              }}
                className="shrink-0 font-mono text-xs px-2.5 py-1 rounded-lg border transition-colors"
                style={{ background: 'var(--color-elevated)', borderColor: 'var(--color-border)', color: 'var(--color-muted)' }}>
                ↓ Export
              </button>
            </div>

            {/* Chart capture zone (this div gets exported as PNG) */}
            <div id={`chart-${turn.id}`} style={{ padding: '12px 16px 8px' }}>
              <p className="font-sans text-sm font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
                {turn.result.chart_config?.title ?? turn.result.query}
              </p>
              <ChartRenderer
                chart_type={turn.result.chart_type}
                chart_config={turn.result.chart_config}
                data={turn.result.data}
              />
            </div>

            {/* SQL viewer + editor */}
            {turn.result.sql_generated && (
              <div>
                <div className="flex items-center gap-2">
                  <button onClick={() => { setSqlExpanded(x => !x); setEditSql(turn.result?.sql_generated || ''); }}
                    className="font-mono text-xs flex items-center gap-1.5 transition-colors"
                    style={{ color: 'var(--color-muted)' }}>
                    <span className="inline-block transition-transform"
                          style={{ transform: sqlExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}>▶</span>
                    {sqlExpanded ? 'Hide SQL' : 'Show SQL'}
                  </button>
                  {sqlExpanded && !editing && (
                    <button onClick={() => { setEditing(true); setEditSql(turn.result?.sql_generated || ''); }}
                      className="font-mono text-xs transition-colors"
                      style={{ color: 'var(--color-coral)' }}>
                      Edit
                    </button>
                  )}
                </div>

                {sqlExpanded && !editing && (
                  <pre className="mt-2 p-3 rounded-lg border overflow-x-auto font-mono text-xs leading-relaxed"
                       style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)', color: 'var(--color-teal)' }}>
                    {turn.result.sql_generated}
                  </pre>
                )}

                {editing && <SqlEditor sql={editSql} onChange={setEditSql} onRun={handleRunEdited} onCancel={() => setEditing(false)} running={running} />}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── SQL EDITOR ───────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════
// Reusable component for editing and running SQL (used in both error and success panels)

function SqlEditor({ sql, onChange, onRun, onCancel, running }: {
  sql: string;
  onChange: (s: string) => void;
  onRun: () => void;
  onCancel: () => void;
  running: boolean;
}) {
  return (
    <div className="mt-2">
      <textarea value={sql} onChange={e => onChange(e.target.value)}
        className="w-full rounded-lg p-3 font-mono text-xs leading-relaxed outline-none border"
        style={{
          background: 'var(--color-bg)',
          borderColor: 'var(--color-border)',
          color: 'var(--color-teal)',
          minHeight: 100,
          resize: 'vertical',
        }} />
      <div className="flex gap-2 mt-2">
        <button onClick={onRun} disabled={running}
          className="font-mono text-xs px-3 py-1.5 rounded-lg transition-opacity disabled:opacity-40"
          style={{ background: 'linear-gradient(135deg, var(--color-coral), var(--color-ember))', color: '#fff' }}>
          {running ? 'Running...' : 'Run Edited SQL'}
        </button>
        <button onClick={onCancel}
          className="font-mono text-xs px-3 py-1.5 rounded-lg border transition-colors"
          style={{ background: 'var(--color-elevated)', borderColor: 'var(--color-border)', color: 'var(--color-muted)' }}>
          Cancel
        </button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── WELCOME SCREEN ───────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════
// Shown when no queries have been submitted yet

function WelcomeScreen({ onSelect, onHistory }: {
  onSelect: (q: string) => void;
  onHistory?: () => void;
}) {
  const { theme } = useTheme();
  const logoSrc = theme === 'high-contrast' ? '/assets/logo_white.png' : '/assets/logo.png';

  return (
    <div className="flex flex-col items-center justify-center min-h-[65vh] gap-6 text-center px-4">
      <img src={logoSrc} alt="Anchor" style={{ height: 64, objectFit: 'contain' }} />

      <div>
        <h1 className="font-sans font-bold text-2xl mb-2" style={{ color: 'var(--color-text)' }}>
          Project <span className="text-gradient-coral">Anchor</span>
        </h1>
        <p className="font-sans text-sm max-w-md leading-relaxed" style={{ color: 'var(--color-muted)' }}>
          Sudan Conflict Intelligence Dashboard. Ask a natural language question to
          visualise GDELT event data.
        </p>
      </div>

      {/* Suggested queries */}
      <div className="flex flex-wrap justify-center gap-2 max-w-xl">
        {SUGGESTED.map(q => (
          <button key={q} onClick={() => onSelect(q)}
            className="font-sans text-xs rounded-full px-3 py-1.5 transition-colors"
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-muted)',
            }}>
            {q}
          </button>
        ))}
      </div>

      {/* History link */}
      {onHistory && (
        <button onClick={onHistory}
          className="flex items-center gap-1.5 font-mono text-xs px-3 py-1.5 rounded-lg transition-colors"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-muted)' }}>
          <ClockIcon />
          View Query History
        </button>
      )}
    </div>
  );
}
