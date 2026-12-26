import { useState, useEffect } from 'react';
import { api } from '../services/api';

interface LogEntry {
  id: number;
  timestamp: string;
  user_query: string;
  model_used: string;
  llm_response_ms: number;
  sql_generated: string;
  sql_valid: boolean;
  sql_execution_ms: number;
  rows_returned: number;
  chart_type: string;
  total_response_ms: number;
  error: string | null;
}

export default function HistoryPage({ onBack, onRerun }: { onBack: () => void; onRerun: (query: string) => void }) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.queryHistory()
      .then(data => { setLogs(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = logs.filter(l =>
    !search || l.user_query?.toLowerCase().includes(search.toLowerCase())
  );

  const formatTime = (ms: number | null) => {
    if (!ms) return '-';
    return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <span className="font-mono text-sm" style={{ color: 'var(--color-muted)' }}>Loading history…</span>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-6 py-6">
      <div className="max-w-4xl mx-auto">

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button onClick={onBack}
              className="font-mono text-xs px-3 py-1.5 rounded-lg transition-colors"
              style={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', color: 'var(--color-muted)' }}>
              ← Back
            </button>
            <h2 className="font-sans font-bold text-xl" style={{ color: 'var(--color-text)' }}>Query History</h2>
          </div>
          <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>{logs.length} queries logged</span>
        </div>

        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search queries…"
          className="w-full rounded-lg px-4 py-2.5 font-sans text-sm outline-none mb-4"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }} />

        {filtered.length === 0 ? (
          <div className="text-center py-12">
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none" opacity={0.25}>
              <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="2" />
              <polyline points="32,18 32,32 42,38" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M14 48 L8 54" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M8 48 L8 54 L14 54" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="mt-3">
              <p className="font-sans text-sm font-medium mb-1" style={{ color: 'var(--color-text)', opacity: 0.6 }}>
                {search ? 'No matching queries' : 'No query history yet'}
              </p>
              <p className="font-sans text-xs" style={{ color: 'var(--color-muted)' }}>
                {search ? 'Try a different search term.' : 'Ask a question to start building your history.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filtered.map(log => {
              const isExpanded = expandedId === log.id;
              const hasError = !!log.error;

              return (
                <div key={log.id} className="rounded-xl overflow-hidden"
                     style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>

                  <button onClick={() => setExpandedId(isExpanded ? null : log.id)}
                    className="w-full text-left px-4 py-3 flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-sans text-sm truncate" style={{ color: 'var(--color-text)' }}>
                        {log.user_query}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>
                          {new Date(log.timestamp).toLocaleString()}
                        </span>
                        <span className="font-mono text-xs" style={{ color: hasError ? 'var(--color-coral)' : 'var(--color-teal)' }}>
                          {hasError ? '✕ Error' : `✓ ${log.rows_returned} rows`}
                        </span>
                        <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>
                          {formatTime(log.total_response_ms)}
                        </span>
                      </div>
                    </div>
                    <span className="font-mono text-xs shrink-0 mt-1 transition-transform"
                          style={{ color: 'var(--color-muted)', transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}>▶</span>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4" style={{ borderTop: '1px solid var(--color-border)' }}>
                      <div className="grid grid-cols-2 gap-x-6 gap-y-2 mt-3 mb-3">
                        <div>
                          <span className="font-mono text-xs block" style={{ color: 'var(--color-muted)' }}>Model</span>
                          <span className="font-mono text-xs" style={{ color: 'var(--color-text)' }}>{log.model_used || '-'}</span>
                        </div>
                        <div>
                          <span className="font-mono text-xs block" style={{ color: 'var(--color-muted)' }}>Chart type</span>
                          <span className="font-mono text-xs" style={{ color: 'var(--color-text)' }}>{log.chart_type || '-'}</span>
                        </div>
                        <div>
                          <span className="font-mono text-xs block" style={{ color: 'var(--color-muted)' }}>LLM time</span>
                          <span className="font-mono text-xs" style={{ color: 'var(--color-text)' }}>{formatTime(log.llm_response_ms)}</span>
                        </div>
                        <div>
                          <span className="font-mono text-xs block" style={{ color: 'var(--color-muted)' }}>SQL time</span>
                          <span className="font-mono text-xs" style={{ color: 'var(--color-text)' }}>{formatTime(log.sql_execution_ms)}</span>
                        </div>
                      </div>

                      {log.sql_generated && (
                        <div className="mb-3">
                          <span className="font-mono text-xs block mb-1" style={{ color: 'var(--color-muted)' }}>Generated SQL</span>
                          <pre className="rounded-lg p-3 font-mono text-xs overflow-x-auto"
                               style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', color: 'var(--color-teal)' }}>
                            {log.sql_generated}
                          </pre>
                        </div>
                      )}

                      {log.error && (
                        <div className="mb-3">
                          <span className="font-mono text-xs block mb-1" style={{ color: 'var(--color-muted)' }}>Error</span>
                          <p className="font-mono text-xs" style={{ color: 'var(--color-coral)' }}>{log.error}</p>
                        </div>
                      )}

                      <button onClick={() => onRerun(log.user_query)}
                        className="font-mono text-xs px-4 py-1.5 rounded-lg"
                        style={{ background: 'linear-gradient(135deg, var(--color-coral), var(--color-ember))', color: '#fff' }}>
                        Re-run this query
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}