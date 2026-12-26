import { useState, Component } from 'react';
import type { ReactNode } from 'react';
import type { Page } from './types';
import Sidebar from './components/Sidebar';
import QueryPage from './pages/QueryPage';
import StatsPage from './pages/StatsPage';
import DashboardPage from './pages/DashboardPage';
import MapPage from './pages/MapPage';
import SettingsPage from './pages/SettingsPage';
import NetworkPage from './pages/NetworkPage';
import HistoryPage from './pages/HistoryPage';

class RootErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null };
  static getDerivedStateFromError(e: Error) { return { error: e }; }
  componentDidCatch(error: Error) { console.error('[RootErrorBoundary]', error); }
  render() {
    if (this.state.error) {
      return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--color-bg)', flexDirection: 'column', gap: 12, padding: 32 }}>
          <p style={{ color: 'var(--color-coral)', fontFamily: 'monospace', fontSize: 14 }}>Render error (see console):</p>
          <pre style={{ color: 'var(--color-amber)', fontFamily: 'monospace', fontSize: 12, background: 'var(--color-surface)', padding: 16, borderRadius: 8, maxWidth: 700, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {(this.state.error as Error).message}
          </pre>
          <button style={{ color: 'var(--color-muted)', fontFamily: 'monospace', fontSize: 12, background: 'none', border: '1px solid var(--color-border)', padding: '6px 16px', borderRadius: 8, cursor: 'pointer' }}
                  onClick={() => this.setState({ error: null })}>
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [page, setPage] = useState<Page>('query');
  const [pendingQuery, setPendingQuery] = useState<string | null>(null);
  const [turns, setTurns] = useState<any[]>([]);

  return (
    <RootErrorBoundary>
    <div className="flex h-screen overflow-hidden light-pattern" style={{ background: 'var(--color-bg)' }}>
      <Sidebar isOpen={sidebarOpen} activePage={page} onNavigate={setPage} />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <header
          className="flex items-center justify-between px-4 shrink-0"
          style={{ height: 52, background: 'var(--color-bg)', borderBottom: '1px solid var(--color-border)' }}
        >
          <button
            onClick={() => setSidebarOpen((o) => !o)}
            className="flex flex-col gap-1.5 p-2 rounded-lg transition-colors"
            style={{ background: 'transparent' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--color-surface)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            <span className="block w-5 h-0.5 rounded" style={{ background: 'var(--color-muted)' }} />
            <span className="block w-4 h-0.5 rounded" style={{ background: 'var(--color-muted)' }} />
            <span className="block w-5 h-0.5 rounded" style={{ background: 'var(--color-muted)' }} />
          </button>

          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: 'var(--color-coral)' }} />
            <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>Sudan Conflict · GDELT</span>
          </div>
        </header>

        <main className="flex-1 overflow-hidden">
          {page === 'query'     && <QueryPage onHistory={() => setPage('history')} pendingQuery={pendingQuery} onPendingClear={() => setPendingQuery(null)} turns={turns} setTurns={setTurns} />}
          {page === 'stats'     && <StatsPage />}
          {page === 'dashboard' && <DashboardPage />}
          {page === 'map'       && <MapPage />}
          {page === 'network'   && <NetworkPage />}
          {page === 'history'   && <HistoryPage onBack={() => setPage('query')} onRerun={(q) => { setPendingQuery(q); setPage('query'); }} />}
          {page === 'settings'  && <SettingsPage onHistory={() => setPage('history')} />}
        </main>
      </div>
    </div>
    </RootErrorBoundary>
  );
}
