import { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { PinnedChart } from '../types';
import ChartRenderer from '../components/ChartRenderer';

export default function DashboardPage() {
  const [charts, setCharts] = useState<PinnedChart[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    api.pinned()
      .then(setCharts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleUnpin = async (id: number) => {
    try {
      await api.unpin(id);
      setCharts((prev) => prev.filter((c) => c.id !== id));
    } catch {
      // silently ignore — chart remains visible
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full gap-3">
        <img src="/assets/logo.svg" alt="" className="logo-pulse" style={{ height: 40 }}
             onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/assets/logo.png'; }} />
        <span className="font-mono text-sm text-anchor-muted">Loading dashboard…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full px-6">
        <div className="rounded-xl border border-red-500/30 p-6 text-center max-w-md" style={{ background: 'rgba(232,72,85,0.06)' }}>
          <p className="font-sans font-medium text-red-400 mb-1">Failed to load dashboard</p>
          <p className="font-mono text-xs text-anchor-muted">{error}</p>
          <button onClick={load}
                  className="mt-3 font-sans text-xs text-anchor-muted border border-anchor-border rounded-lg px-3 py-1.5 hover:text-anchor-text transition-colors"
                  style={{ background: 'var(--color-elevated)' }}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (charts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-6">
        <svg width="64" height="64" viewBox="0 0 64 64" fill="none" opacity={0.25}>
          <rect x="4" y="4" width="24" height="16" rx="3" stroke="currentColor" strokeWidth="2" />
          <rect x="36" y="4" width="24" height="16" rx="3" stroke="currentColor" strokeWidth="2" />
          <rect x="4" y="28" width="24" height="16" rx="3" stroke="currentColor" strokeWidth="2" />
          <rect x="36" y="28" width="24" height="16" rx="3" stroke="currentColor" strokeWidth="2" />
          <line x1="10" y1="12" x2="22" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="42" y1="12" x2="54" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="56" r="6" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
          <line x1="29" y1="56" x2="35" y2="56" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="32" y1="53" x2="32" y2="59" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div>
          <p className="font-sans text-sm font-medium mb-1" style={{ color: 'var(--color-text)', opacity: 0.6 }}>No pinned charts yet</p>
          <p className="font-sans text-xs" style={{ color: 'var(--color-muted)' }}>Ask questions in the Query page and pin charts you want to keep here.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-6 py-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-sans font-bold text-xl text-anchor-text">Pinned Dashboard</h2>
          <span className="font-mono text-xs text-anchor-muted">{charts.length} chart{charts.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {charts.map((chart) => (
            <PinnedCard key={chart.id} chart={chart} onUnpin={() => handleUnpin(chart.id)} />
          ))}
        </div>
      </div>
    </div>
  );
}

function PinnedCard({ chart, onUnpin }: { chart: PinnedChart; onUnpin: () => void }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="rounded-xl border border-anchor-border overflow-hidden fade-in" style={{ background: 'var(--color-surface)' }}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-anchor-border">
        <span className="font-sans text-sm font-medium text-anchor-text truncate flex-1 mr-3">
          {chart.title}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-xs text-anchor-muted">
            {new Date(chart.pinned_at).toLocaleDateString()}
          </span>
          {confirming ? (
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs text-anchor-muted">Remove?</span>
              <button
                onClick={onUnpin}
                className="font-mono text-xs px-2 py-0.5 rounded text-red-400 border border-red-500/40 hover:bg-red-500/10 transition-colors"
              >
                Yes
              </button>
              <button
                onClick={() => setConfirming(false)}
                className="font-mono text-xs px-2 py-0.5 rounded text-anchor-muted border border-anchor-border hover:text-anchor-text transition-colors"
              >
                No
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              className="font-mono text-xs px-2.5 py-1 rounded-lg border border-anchor-border text-anchor-muted hover:text-red-400 hover:border-red-500/40 transition-colors"
              style={{ background: 'var(--color-elevated)' }}
              title="Unpin chart"
            >
              ✕
            </button>
          )}
        </div>
      </div>
      <div className="p-4">
        {chart.error ? (
          <div className="text-center py-6">
            <p className="font-mono text-xs text-anchor-muted">Failed to refresh data</p>
            <p className="font-mono text-xs text-red-400 mt-1">{chart.error}</p>
          </div>
        ) : (
          <ChartRenderer
            chart_type={chart.chart_type}
            chart_config={chart.chart_config}
            data={chart.data}
            animate={false}
          />
        )}
      </div>
    </div>
  );
}
