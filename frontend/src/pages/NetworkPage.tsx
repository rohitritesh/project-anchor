import { useState, useEffect, useCallback, useRef } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { api } from '../services/api';
import { useTheme } from '../theme';

interface Node {
  id: string;
  events: number;
  x?: number;
  y?: number;
}

interface Link {
  source: string;
  target: string;
  weight: number;
  avg_intensity: number;
  violent_events: number;
}

export default function NetworkPage() {
  const { theme } = useTheme();
  const [data, setData] = useState<{ nodes: Node[]; links: Link[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [hovered, setHovered] = useState<Node | null>(null);
  const [minWeight, setMinWeight] = useState(10);

  useEffect(() => {
    api.network()
      .then(res => { setData(res); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = data ? {
    nodes: data.nodes,
    links: data.links.filter(l => l.weight >= minWeight),
  } : null;

  // Remove orphan nodes (nodes with no remaining links)
  const linkedIds = new Set<string>();
  if (filtered) {
    filtered.links.forEach(l => {
      const src = typeof l.source === 'object' ? (l.source as any).id : l.source;
      const tgt = typeof l.target === 'object' ? (l.target as any).id : l.target;
      linkedIds.add(src);
      linkedIds.add(tgt);
    });
    filtered.nodes = filtered.nodes.filter(n => linkedIds.has(n.id));
  }

  const maxEvents = data ? Math.max(...data.nodes.map(n => n.events), 1) : 1;

  const nodeColor = useCallback((node: any) => {
    const n = node as Node;
    if (n.id === 'RSF' || n.id === 'SAF') return '#E84855';
    if (n.id === 'Hemedti' || n.id === 'Burhan') return '#FF6B35';
    if (n.id.startsWith('Sudan') || n.id.startsWith('South Sudan')) return '#FFD166';
    return theme === 'high-contrast' ? '#ffffff' : '#4ECDC4';
  }, [theme]);

  const textColor = theme === 'high-contrast' ? '#ffffff' : theme === 'light' ? '#1a1a1a' : '#f0f0f0';
  const linkColor = theme === 'high-contrast' ? 'rgba(255,255,255,0.15)' : theme === 'light' ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.08)';
  const bgColor = theme === 'high-contrast' ? '#000000' : theme === 'light' ? '#f8f7f4' : '#1a1a1a';
  const graphRef = useRef<any>();

  useEffect(() => {
    if (graphRef.current) {
      graphRef.current.d3Force('charge').strength(-300).distanceMax(500);
      graphRef.current.d3Force('link').distance(100);
      graphRef.current.d3ReheatSimulation();
    }
  }, [filtered]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full gap-3">
        <span className="font-mono text-sm" style={{ color: 'var(--color-muted)' }}>Loading network data…</span>
      </div>
    );
  }

  if (!filtered || filtered.nodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-6">
        <svg width="64" height="64" viewBox="0 0 64 64" fill="none" opacity={0.25}>
          <circle cx="32" cy="16" r="5" stroke="currentColor" strokeWidth="2" />
          <circle cx="16" cy="44" r="5" stroke="currentColor" strokeWidth="2" />
          <circle cx="48" cy="44" r="5" stroke="currentColor" strokeWidth="2" />
          <line x1="29" y1="20" x2="19" y2="40" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
          <line x1="35" y1="20" x2="45" y2="40" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
          <line x1="21" y1="44" x2="43" y2="44" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
        </svg>
        <div>
          <p className="font-sans text-sm font-medium mb-1" style={{ color: 'var(--color-text)', opacity: 0.6 }}>No relationship data available</p>
          <p className="font-sans text-xs" style={{ color: 'var(--color-muted)' }}>Ingest more GDELT data to see actor connections.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: 'calc(100vh - 52px)', position: 'relative' }}>
      {/* Controls */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-3 rounded-xl p-4"
           style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
        <div>
          <span className="font-mono text-xs block mb-1" style={{ color: 'var(--color-muted)' }}>
            Min. interactions: {minWeight}
          </span>
          <input type="range" min={1} max={30} value={minWeight}
            onChange={e => setMinWeight(Number(e.target.value))}
            className="w-32" />
        </div>
        <div className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>
          {filtered.nodes.length} actors · {filtered.links.length} links
        </div>
      </div>

      {/* Hover tooltip */}
      {hovered && (
        <div className="absolute top-4 right-4 z-10 rounded-xl p-4"
             style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', minWidth: 180 }}>
          <p className="font-sans text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>{hovered.id}</p>
          <p className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>{hovered.events} total events</p>
        </div>
      )}

      {/* Legend */}
      <div className="absolute bottom-4 left-4 z-10 flex gap-4 rounded-xl px-4 py-2"
           style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
        {[
          { color: '#E84855', label: 'Military (RSF/SAF)' },
          { color: '#FF6B35', label: 'Leaders' },
          { color: '#FFD166', label: 'Sudan/S. Sudan' },
          { color: '#4ECDC4', label: 'Other actors' },
        ].map(item => (
          <div key={item.label} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
            <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>{item.label}</span>
          </div>
        ))}
      </div>

      <ForceGraph2D
        ref={graphRef}
        graphData={filtered}
        backgroundColor={bgColor}
        warmupTicks={50}
        nodeLabel=""
        nodeRelSize={3}
        nodeVal={(node: any) => Math.max(2, (node.events / maxEvents) * 20)}
        nodeColor={nodeColor}
        nodeCanvasObjectMode={() => 'after'}
        nodeCanvasObject={(node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
          const label = node.id;
          const fontSize = Math.max(10 / globalScale, 2);
          ctx.font = `${fontSize}px IBM Plex Sans`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = textColor;
          ctx.fillText(label, node.x!, node.y! + (Math.max(2, (node.events / maxEvents) * 20) * 0.3) + fontSize + 2);
        }}
        linkWidth={(link: any) => Math.max(0.5, Math.min(4, link.weight / 10))}
        linkColor={() => linkColor}
        linkDirectionalParticles={0}
        onNodeHover={(node: any) => setHovered(node as Node | null)}
        cooldownTicks={200}
        width={typeof window !== 'undefined' ? window.innerWidth - 240 : 800}
        height={typeof window !== 'undefined' ? window.innerHeight - 52 : 600}
      />
    </div>
  );
}