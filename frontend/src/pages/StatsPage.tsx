import { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { StatsResponse } from '../types';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';

const SERIES = ['#E84855', '#FF6B35', '#4ECDC4', '#FFD166', '#A78BFA'];
const TICK = { fill: 'var(--color-text)', fontSize: 11, fontFamily: 'IBM Plex Mono' };
const GRID = { strokeDasharray: '3 3', stroke: 'var(--color-border)' };

export default function StatsPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.stats()
      .then(setStats)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const tooltipStyle = {
    contentStyle: { background: 'var(--tooltip-bg)', border: '1px solid var(--color-border)', borderRadius: 8, color: 'var(--color-text)', fontFamily: 'IBM Plex Sans' },
    labelStyle: { color: 'var(--color-muted)', fontSize: 12 },
  };

  if (loading) return <PageLoading />;
  if (error)   return <PageError message={error} />;
  if (!stats)  return null;

  return (
    <div className="h-full overflow-y-auto px-6 py-6">
      <div className="max-w-5xl mx-auto flex flex-col gap-6">

        <div>
          <h2 className="font-sans font-bold text-xl" style={{ color: 'var(--color-text)' }}>Database Overview</h2>
          <p className="font-sans text-sm mt-0.5" style={{ color: 'var(--color-muted)' }}>
            {stats.date_range.earliest} → {stats.date_range.latest}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total Events',  value: stats.total_events.toLocaleString()    },
            { label: 'Unique Actors', value: stats.total_actors.toLocaleString()   },
            { label: 'Locations',     value: stats.total_locations.toLocaleString() },
          ].map((s) => (
            <div key={s.label}
                 className="rounded-xl p-5 flex flex-col gap-1"
                 style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
              <span className="font-mono text-xs uppercase tracking-wider" style={{ color: 'var(--color-muted)' }}>{s.label}</span>
              <span className="font-sans font-bold text-3xl" style={{ color: 'var(--color-text)' }}>{s.value}</span>
            </div>
          ))}
        </div>

        <ChartCard title="Top 10 Actors by Event Count">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={stats.top_actors} layout="vertical" margin={{ top: 10, right: 20, left: 180, bottom: 0 }}>
              <CartesianGrid {...GRID} horizontal={false} />
              <XAxis type="number" tick={TICK} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" tick={{ ...TICK, fontFamily: 'IBM Plex Sans' }} tickLine={false} axisLine={false} width={180} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} name="Events">
                {stats.top_actors.map((_, i) => (
                  <Cell key={i} fill={i < 2 ? SERIES[0] : SERIES[1]} fillOpacity={1 - i * 0.06} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Top 10 Locations by Event Count">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={stats.top_locations} layout="vertical" margin={{ top: 10, right: 20, left: 180, bottom: 0 }}>
              <CartesianGrid {...GRID} horizontal={false} />
              <XAxis type="number" tick={TICK} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" tick={{ ...TICK, fontFamily: 'IBM Plex Sans' }} tickLine={false} axisLine={false} width={180} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} name="Events">
                {stats.top_locations.map((_, i) => (
                  <Cell key={i} fill={SERIES[2]} fillOpacity={1 - i * 0.06} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Events by CAMEO Category">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={stats.events_by_bucket} margin={{ top: 10, right: 20, left: 0, bottom: 60 }}>
              <CartesianGrid {...GRID} vertical={false} />
              <XAxis dataKey="bucket" tick={{ ...TICK, fontFamily: 'IBM Plex Sans' }} tickLine={false} angle={-35} textAnchor="end" interval={0} />
              <YAxis tick={TICK} tickLine={false} axisLine={false} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} name="Events">
                {stats.events_by_bucket.map((_, i) => (
                  <Cell key={i} fill={SERIES[i % 3]} fillOpacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl overflow-hidden" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
      <div className="px-5 py-3" style={{ borderBottom: '1px solid var(--color-border)' }}>
        <span className="font-sans text-sm font-medium" style={{ color: 'var(--color-text)' }}>{title}</span>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function PageLoading() {
  return (
    <div className="flex items-center justify-center h-full gap-3">
      <span className="font-mono text-sm" style={{ color: 'var(--color-muted)' }}>Loading statistics…</span>
    </div>
  );
}

function PageError({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center h-full px-6">
      <div className="rounded-xl p-6 text-center max-w-md" style={{ background: 'rgba(232,72,85,0.06)', border: '1px solid rgba(232,72,85,0.3)' }}>
        <p className="font-sans font-medium text-red-400 mb-1">Failed to load statistics</p>
        <p className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>{message}</p>
      </div>
    </div>
  );
}
