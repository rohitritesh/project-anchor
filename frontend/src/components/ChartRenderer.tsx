import {
  LineChart, Line,
  BarChart, Bar,
  AreaChart, Area,
  ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Cell, Label,
} from 'recharts';
import type { ChartType, ChartConfig, DataRow } from '../types';
import { useTheme } from '../theme';
import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';

// ── Theme-aware palettes ──────────────────────────────────────────────

function usePalette() {
  const { theme } = useTheme();

  if (theme === 'high-contrast') {
    return {
      primary: ['#ffffff', '#cccccc', '#aaaaaa', '#888888'],
      series: ['#ffffff', '#88ccff', '#ffcc88', '#88ffcc', '#cc88ff', '#ffaaaa'],
      gradStart: '#ffffff',
      gradEnd: '#888888',
      gridStroke: 'rgba(255,255,255,0.1)',
      axisStroke: 'rgba(255,255,255,0.15)',
      tickFill: '#cccccc',
      labelFill: '#aaaaaa',
      cursorFill: 'rgba(255,255,255,0.05)',
      tooltipBg: 'rgba(0, 0, 0, 0.95)',
      tooltipBorder: 'rgba(255,255,255,0.2)',
      tooltipTitle: '#ffffff',
      tooltipLabel: '#aaaaaa',
      tooltipValue: '#ffffff',
      dotStroke: '#000000',
      emptyBg: 'rgba(255,255,255,0.03)',
      emptyBorder: 'rgba(255,255,255,0.08)',
    };
  }

  if (theme === 'light') {
    return {
      primary: ['#e84855', '#ff6b35', '#d63b48', '#cc5522'],
      series: ['#c43e4b', '#eab308', '#0f766e', '#ca8a04', '#7c3aed', '#475569'],
      gradStart: '#e84855',
      gradEnd: '#ff6b35',
      gridStroke: 'rgba(0,0,0,0.06)',
      axisStroke: 'rgba(0,0,0,0.1)',
      tickFill: '#666666',
      labelFill: '#888888',
      cursorFill: 'rgba(232,72,85,0.06)',
      tooltipBg: 'rgba(255, 255, 255, 0.97)',
      tooltipBorder: 'rgba(0,0,0,0.1)',
      tooltipTitle: '#1a1a1a',
      tooltipLabel: '#777777',
      tooltipValue: '#1a1a1a',
      dotStroke: '#ffffff',
      emptyBg: 'rgba(232,72,85,0.03)',
      emptyBorder: 'rgba(232,72,85,0.1)',
    };
  }

  // Dark mode (default)
  return {
    primary: ['#e84855', '#ff6b35', '#ff8c5a', '#cc3e4a'],
    series: ['#e84855', '#ff6b35', '#ffd166', '#4ecdc4', '#a78bfa', '#ff8c5a'],
    gradStart: '#e84855',
    gradEnd: '#ff6b35',
    gridStroke: 'rgba(255,255,255,0.06)',
    axisStroke: 'rgba(255,255,255,0.1)',
    tickFill: '#94a3b8',
    labelFill: '#64748b',
    cursorFill: 'rgba(232,72,85,0.08)',
    tooltipBg: 'rgba(15, 15, 20, 0.95)',
    tooltipBorder: 'rgba(255,255,255,0.1)',
    tooltipTitle: '#e2e8f0',
    tooltipLabel: '#94a3b8',
    tooltipValue: '#f1f5f9',
    dotStroke: '#1a1a1a',
    emptyBg: 'rgba(232,72,85,0.04)',
    emptyBorder: 'rgba(232,72,85,0.1)',
  };
}

// ── Label formatting ──────────────────────────────────────────────────

const LABEL_MAP: Record<string, string> = {
  'num_events': 'Events',
  'total_events': 'Total Events',
  'violent_events': 'Violent Events',
  'material_conflict_events': 'Material Conflict',
  'num_articles': 'Articles',
  'total_articles': 'Total Articles',
  'num_mentions': 'Mentions',
  'total_mentions': 'Total Mentions',
  'avg_intensity': 'Avg Intensity',
  'avg_hostility': 'Avg Hostility',
  'avg_score': 'Avg Score',
  'avg_media_tone': 'Media Tone',
  'score_range': 'Score Range',
  'avg_tone': 'Avg Tone',
  'actor1_name': 'Actor',
  'actor2_name': 'Second Actor',
  'action_geo_name': 'Location',
  'cameo_bucket': 'Category',
  'event_description': 'Event Type',
  'goldstein_scale': 'Goldstein Scale',
  'week': 'Week',
  'month': 'Month',
  'year': 'Year',
  'year_week': 'Week',
  'year_month': 'Month',
  'unique_locations': 'Unique Locations',
  'khartoum_events': 'Khartoum',
  'darfur_events': 'Darfur',
  'rsf_events': 'RSF',
  'saf_events': 'SAF',
  'armed_conflict': 'Armed Conflict',
  'diplomacy': 'Diplomacy',
  'protest': 'Protest',
  'total': 'Total',
  'weight': 'Interactions',
  'count': 'Count',
  'event_date': 'Date',
  'quad_class': 'Event Class',
  'num_sources': 'Sources',
};

// X-axis label mapping (what should appear as axis title)
const X_AXIS_LABELS: Record<string, string> = {
  'week': 'Week',
  'month': 'Month',
  'year': 'Year',
  'year_week': 'Week',
  'year_month': 'Month',
  'event_date': 'Date',
  'actor1_name': 'Actor',
  'actor2_name': 'Actor',
  'action_geo_name': 'Location',
  'cameo_bucket': 'Event Category',
  'event_description': 'Event Type',
};

function formatLabel(raw: string): string {
  if (LABEL_MAP[raw]) return LABEL_MAP[raw];
  return raw.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function getXAxisLabel(key: string): string {
  return X_AXIS_LABELS[key] || formatLabel(key);
}

function getYAxisLabel(keys: string[]): string {
  if (keys.length === 1) return formatLabel(keys[0]);
  // Multiple y keys, try to find a common theme
  const hasEvents = keys.some(k => k.includes('event'));
  const hasCount = keys.some(k => k.includes('count'));
  if (hasEvents || hasCount) return 'Count';
  return 'Value';
}

function formatValue(val: any): string {
  if (val === null || val === undefined) return '-';
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return val.toLocaleString();
    return val.toFixed(2);
  }
  return String(val);
}

// Truncate long x-axis labels
function truncateLabel(label: any, maxLen: number = 18): string {
  if (label === null || label === undefined) return '';
  const str = String(label);
  if (str.length <= maxLen) return str;
  return str.substring(0, maxLen - 1) + '…';
}

function formatAxisDate(value: any): string {
  const str = String(value);

  // Weekly format: "2023-15" → "Apr 14 '23"
  const weekMatch = str.match(/^(\d{4})-(\d{1,2})$/);
  if (weekMatch) {
    const year = parseInt(weekMatch[1]);
    const weekOrMonth = parseInt(weekMatch[2]);

    // If number > 12, it's a week number
    if (weekOrMonth > 12) {
      const jan1 = new Date(year, 0, 1);
      const dayOffset = (weekOrMonth - 1) * 7;
      const weekDate = new Date(jan1.getTime() + dayOffset * 86400000);
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${monthNames[weekDate.getMonth()]} ${weekDate.getDate()} '${String(year).slice(2)}`;
    }

    // If number <= 12, it's a month
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${monthNames[weekOrMonth - 1]} '${String(year).slice(2)}`;
  }

  // Full date: "2023-04-15" → "Apr 15 '23"
  const dateMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateMatch) {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${monthNames[parseInt(dateMatch[2]) - 1]} ${parseInt(dateMatch[3])} '${dateMatch[1].slice(2)}`;
  }

  return str;
}

// ── Custom Tooltip ────────────────────────────────────────────────────

function ThemedTooltip({ active, payload, label, palette }: any) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div style={{
      background: palette.tooltipBg,
      border: `1px solid ${palette.tooltipBorder}`,
      borderRadius: 12,
      padding: '14px 18px',
      boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
      backdropFilter: 'blur(12px)',
      minWidth: 160,
      maxWidth: 280,
    }}>
      <p style={{
        margin: '0 0 10px',
        fontSize: 13,
        fontWeight: 700,
        color: palette.tooltipTitle,
        fontFamily: 'IBM Plex Sans, system-ui',
        borderBottom: `1px solid ${palette.tooltipBorder}`,
        paddingBottom: 8,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}>
        {formatAxisDate(label)}
      </p>
      {payload.map((entry: any, i: number) => (
        <div key={i} style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
          padding: '4px 0',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              width: 9,
              height: 9,
              borderRadius: '50%',
              background: (entry.color && !entry.color.startsWith('url')) ? entry.color : palette.series[i % palette.series.length],
              display: 'inline-block',
              flexShrink: 0,
              boxShadow: `0 0 4px ${(entry.color && !entry.color.startsWith('url')) ? entry.color : palette.series[i % palette.series.length]}40`,
            }} />
            <span style={{
              fontSize: 12,
              color: palette.tooltipLabel,
              fontFamily: 'IBM Plex Sans, system-ui',
              fontWeight: 500,
            }}>
              {formatLabel(entry.dataKey)}
            </span>
          </div>
          <span style={{
            fontSize: 14,
            fontWeight: 700,
            color: palette.tooltipValue,
            fontFamily: 'IBM Plex Mono, monospace',
            letterSpacing: '-0.02em',
          }}>
            {formatValue(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Shared axis/grid config builders ──────────────────────────────────

function tickStyle(palette: any) {
  return { fill: palette.tickFill, fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' };
}

function gridStyle(palette: any) {
  return { strokeDasharray: '3 3', stroke: palette.gridStroke };
}

interface Props {
  chart_type: ChartType;
  chart_config: ChartConfig;
  data: DataRow[];
  animate?: boolean;
}

export default function ChartRenderer({ chart_type, chart_config, data, animate = true }: Props) {
  const palette = usePalette();
  const { columns } = chart_config;
  const xKey = columns[0] ?? 'x';
  const yKeys = columns.slice(1);

  const xAxisTitle = getXAxisLabel(xKey);
  const yAxisTitle = getYAxisLabel(yKeys);

  const tick = tickStyle(palette);
  const grid = gridStyle(palette);
  const legendStyle = {
    wrapperStyle: {
      fontSize: 12,
      fontFamily: 'IBM Plex Sans, system-ui',
      color: palette.tickFill,
      paddingTop: 8,
      paddingBottom: 4,
    },
    formatter: (value: string) => formatLabel(value),
    iconType: 'circle' as const,
    iconSize: 8,
  };

  // ── EMPTY STATE ──
  if (chart_type === 'error' || !data.length) {
    return (
      <div className="flex items-center justify-center h-40 rounded-xl text-sm font-sans"
           style={{ background: palette.emptyBg, border: `1px solid ${palette.emptyBorder}`, color: palette.labelFill }}>
        No data to display.
      </div>
    );
  }

  // ── TABLE ──
  if (chart_type === 'table' || chart_type === 'choropleth') {
    return (
      <div className="overflow-x-auto rounded-xl" style={{ border: `1px solid var(--color-border)` }}>
        <table className="w-full text-sm" style={{ fontFamily: 'IBM Plex Sans, system-ui' }}>
          <thead>
            <tr style={{ background: palette.emptyBg }}>
              {columns.map((c) => (
                <th key={c} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider"
                    style={{ color: palette.labelFill, borderBottom: `1px solid var(--color-border)` }}>
                  {formatLabel(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.slice(0, 100).map((row, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${palette.gridStroke}` }}>
                {columns.map((c) => (
                  <td key={c} className="px-4 py-2.5" style={{ color: 'var(--color-text)', fontSize: 13 }}>
                    {formatValue(row[c])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {data.length > 100 && (
          <p className="px-4 py-2 text-xs" style={{ color: palette.labelFill }}>
            Showing 100 of {data.length.toLocaleString()} rows
          </p>
        )}
      </div>
    );
  }

  const h = 280;
  const margin = { top: 20, right: 28, left: 16, bottom: 8 };

  // ── LINE CHART ──
  if (chart_type === 'line' || chart_type === 'annotated_line' || chart_type === 'dual_line') {

    // Detect if two series have vastly different scales (needs dual Y axis)
    let useDualAxis = false;
    if (yKeys.length === 2) {
      const max0 = Math.max(...data.map(d => Math.abs(Number(d[yKeys[0]]) || 0)));
      const max1 = Math.max(...data.map(d => Math.abs(Number(d[yKeys[1]]) || 0)));
      if (max0 > 0 && max1 > 0) {
        const ratio = Math.max(max0, max1) / Math.min(max0, max1);
        useDualAxis = ratio > 10;
      }
    }

    if (useDualAxis) {
      return (
        <ResponsiveContainer width="100%" height={h}>
          <LineChart data={data} margin={{ ...margin, bottom: 36, right: 48 }}>
            <CartesianGrid {...grid} />
            <XAxis dataKey={xKey} tick={tick} tickLine={false} axisLine={{ stroke: palette.axisStroke }}
                   tickFormatter={formatAxisDate} interval={Math.max(0, Math.floor(data.length / 8))}>
              <Label value={xAxisTitle} position="insideBottom" offset={-8}
                     style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600 }} />
            </XAxis>
            <YAxis yAxisId="left" tick={tick} tickLine={false} axisLine={false}>
              <Label value={formatLabel(yKeys[0])} angle={-90} position="insideLeft" offset={4}
                     style={{ fill: palette.series[0], fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600, textAnchor: 'middle' }} />
            </YAxis>
            <YAxis yAxisId="right" orientation="right" tick={tick} tickLine={false} axisLine={false}>
              <Label value={formatLabel(yKeys[1])} angle={90} position="insideRight" offset={4}
                     style={{ fill: palette.series[1], fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600, textAnchor: 'middle' }} />
            </YAxis>
            <Tooltip content={<ThemedTooltip palette={palette} />} />
            <Legend {...legendStyle} />
            <Line yAxisId="left" type="monotone" dataKey={yKeys[0]} stroke={palette.series[0]} strokeWidth={2.5} dot={false}
                  activeDot={{ r: 5, fill: palette.series[0], stroke: palette.dotStroke, strokeWidth: 2 }}
                  isAnimationActive={animate} name={yKeys[0]} />
            <Line yAxisId="right" type="monotone" dataKey={yKeys[1]} stroke={palette.series[1]} strokeWidth={2.5} dot={false}
                  activeDot={{ r: 5, fill: palette.series[1], stroke: palette.dotStroke, strokeWidth: 2 }}
                  isAnimationActive={animate} name={yKeys[1]} />
          </LineChart>
        </ResponsiveContainer>
      );
    }

    return (
      <ResponsiveContainer width="100%" height={h}>
        <LineChart data={data} margin={{ ...margin, bottom: 36 }}>
          <defs>
            {yKeys.map((key, i) => (
              <linearGradient key={key} id={`lineGrad_${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={palette.series[i % palette.series.length]} stopOpacity={0.12} />
                <stop offset="95%" stopColor={palette.series[i % palette.series.length]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid {...grid} />
          <XAxis dataKey={xKey} tick={tick} tickLine={false} axisLine={{ stroke: palette.axisStroke }}
                 tickFormatter={formatAxisDate} interval={Math.max(0, Math.floor(data.length / 8))}>
            <Label value={xAxisTitle} position="insideBottom" offset={-8}
                   style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600 }} />
          </XAxis>
          <YAxis tick={tick} tickLine={false} axisLine={false}>
            <Label value={yAxisTitle} angle={-90} position="insideLeft" offset={4}
                   style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600, textAnchor: 'middle' }} />
          </YAxis>
          <Tooltip content={<ThemedTooltip palette={palette} />} />
          <Legend {...legendStyle} />
          {yKeys.map((key, i) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              stroke={palette.series[i % palette.series.length]}
              strokeWidth={2.5}
              dot={false}
              activeDot={{
                r: 6,
                fill: palette.series[i % palette.series.length],
                stroke: palette.dotStroke,
                strokeWidth: 2.5,
                style: { filter: `drop-shadow(0 0 6px ${palette.series[i % palette.series.length]}60)` },
              }}
              isAnimationActive={animate}
              name={key}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  // ── BAR CHART ──
  if (chart_type === 'bar') {
    const isMultiSeries = yKeys.length > 1;
    const displayData = data.slice(0, 20);
    const needsRotation = displayData.some(d => String(d[xKey] || '').length > 10) || displayData.length > 8;

    return (
      <ResponsiveContainer width="100%" height={needsRotation ? h + 40 : h}>
        <BarChart data={displayData} margin={{ ...margin, bottom: needsRotation ? 90 : 44 }}>
          <defs>
            <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.gradStart} stopOpacity={0.95} />
              <stop offset="100%" stopColor={palette.gradEnd} stopOpacity={0.7} />
            </linearGradient>
            {palette.series.map((color: string, i: number) => (
              <linearGradient key={`multiBar_${i}`} id={`multiBarGrad_${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.95} />
                <stop offset="100%" stopColor={color} stopOpacity={0.6} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid {...grid} vertical={false} />
          <XAxis
            dataKey={xKey}
            tick={{ ...tick, fontSize: 10 }}
            tickLine={false}
            axisLine={{ stroke: palette.axisStroke }}
            angle={needsRotation ? -45 : 0}
            textAnchor={needsRotation ? 'end' : 'middle'}
            interval={0}
            height={needsRotation ? 80 : 40}
            tickFormatter={(val: string) => {
              const formatted = formatAxisDate(val);
              return formatted !== val ? formatted : truncateLabel(val, needsRotation ? 22 : 14);
            }}
          >
            {!needsRotation && (
              <Label value={xAxisTitle} position="insideBottom" offset={-4}
                     style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600 }} />
            )}
          </XAxis>
          <YAxis tick={tick} tickLine={false} axisLine={false}>
            <Label value={yAxisTitle} angle={-90} position="insideLeft" offset={4}
                   style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600, textAnchor: 'middle' }} />
          </YAxis>
          <Tooltip content={<ThemedTooltip palette={palette} />} cursor={{ fill: palette.cursorFill }} />
          {isMultiSeries ? (
            <>
              <Legend {...legendStyle} />
              {yKeys.map((k, i) => (
                <Bar key={k} dataKey={k} fill={`url(#multiBarGrad_${i})`}
                     radius={[5, 5, 0, 0]} isAnimationActive={animate} name={k} />
              ))}
            </>
          ) : (
            <Bar dataKey={yKeys[0] ?? 'y'} radius={[6, 6, 0, 0]} isAnimationActive={animate}
                 name={yKeys[0] ?? 'y'} fill="url(#barGrad)">
              {displayData.map((_, i) => (
                <Cell key={i} fillOpacity={1 - (i * 0.025)} />
              ))}
            </Bar>
          )}
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // ── RANKED BAR (horizontal) ──
  if (chart_type === 'ranked_bar') {
    const yKey = yKeys[0] ?? 'y';
    return (
      <ResponsiveContainer width="100%" height={Math.max(h, data.length * 38)}>
        <BarChart data={data} layout="vertical" margin={{ ...margin, left: 160, bottom: 36 }}>
          <defs>
            <linearGradient id="rankedGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={palette.gradStart} stopOpacity={0.95} />
              <stop offset="100%" stopColor={palette.gradEnd} stopOpacity={0.6} />
            </linearGradient>
          </defs>
          <CartesianGrid {...grid} horizontal={false} />
          <XAxis type="number" tick={tick} tickLine={false} axisLine={false}>
            <Label value={formatLabel(yKey)} position="insideBottom" offset={-8}
                   style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600 }} />
          </XAxis>
          <YAxis type="category" dataKey={xKey}
                 tick={{ ...tick, fontFamily: 'IBM Plex Sans', fontSize: 11 }}
                 tickLine={false} axisLine={false} width={160}
                 tickFormatter={(val: string) => truncateLabel(val, 22)} />
          <Tooltip content={<ThemedTooltip palette={palette} />} cursor={{ fill: palette.cursorFill }} />
          <Bar dataKey={yKey} radius={[0, 6, 6, 0]} isAnimationActive={animate} name={yKey}>
            {data.map((_, i) => (
              <Cell key={i} fill={i < 3 ? palette.gradStart : palette.gradEnd} fillOpacity={Math.max(0.4, 1 - i * 0.05)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // ── GROUPED BAR ──
  if (chart_type === 'grouped_bar') {
    const needsRotation = data.some(d => String(d[xKey] || '').length > 10) || data.length > 8;

    return (
      <ResponsiveContainer width="100%" height={needsRotation ? h + 40 : h}>
        <BarChart data={data} margin={{ ...margin, bottom: needsRotation ? 90 : 44 }}>
          <defs>
            {palette.series.map((color: string, i: number) => (
              <linearGradient key={`grp_${i}`} id={`grpGrad_${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.95} />
                <stop offset="100%" stopColor={color} stopOpacity={0.6} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid {...grid} vertical={false} />
          <XAxis dataKey={xKey} tick={{ ...tick, fontSize: 10 }} tickLine={false}
                 axisLine={{ stroke: palette.axisStroke }}
                 angle={needsRotation ? -45 : 0}
                 textAnchor={needsRotation ? 'end' : 'middle'}
                 interval={0}
                 height={needsRotation ? 80 : 40}
                 tickFormatter={(val: string) => {
                   const formatted = formatAxisDate(val);
                   return formatted !== val ? formatted : truncateLabel(val, 20);
                 }}>
            {!needsRotation && (
              <Label value={xAxisTitle} position="insideBottom" offset={-4}
                     style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600 }} />
            )}
          </XAxis>
          <YAxis tick={tick} tickLine={false} axisLine={false}>
            <Label value={yAxisTitle} angle={-90} position="insideLeft" offset={4}
                   style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600, textAnchor: 'middle' }} />
          </YAxis>
          <Tooltip content={<ThemedTooltip palette={palette} />} cursor={{ fill: palette.cursorFill }} />
          <Legend {...legendStyle} />
          {yKeys.map((k, i) => (
            <Bar key={k} dataKey={k} fill={`url(#grpGrad_${i})`}
                 radius={[5, 5, 0, 0]} isAnimationActive={animate} name={k} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // ── STACKED AREA ──
  if (chart_type === 'stacked_area') {
    return (
      <ResponsiveContainer width="100%" height={h}>
        <AreaChart data={data} margin={{ ...margin, bottom: 36 }}>
          <defs>
            {yKeys.map((k, i) => (
              <linearGradient key={k} id={`areaGrad_${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={palette.series[i % palette.series.length]} stopOpacity={0.45} />
                <stop offset="95%" stopColor={palette.series[i % palette.series.length]} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid {...grid} />
          <XAxis dataKey={xKey} tick={tick} tickLine={false} axisLine={{ stroke: palette.axisStroke }} tickFormatter={formatAxisDate} interval={Math.max(0, Math.floor(data.length / 8))}>
            <Label value={xAxisTitle} position="insideBottom" offset={-8}
                   style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600 }} />
          </XAxis>
          <YAxis tick={tick} tickLine={false} axisLine={false}>
            <Label value={yAxisTitle} angle={-90} position="insideLeft" offset={4}
                   style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600, textAnchor: 'middle' }} />
          </YAxis>
          <Tooltip content={<ThemedTooltip palette={palette} />} />
          <Legend {...legendStyle} />
          {yKeys.map((k, i) => (
            <Area key={k} type="monotone" dataKey={k} stackId="1"
              stroke={palette.series[i % palette.series.length]} strokeWidth={2}
              fill={`url(#areaGrad_${i})`} isAnimationActive={animate} name={k}
              activeDot={{
                r: 5,
                fill: palette.series[i % palette.series.length],
                stroke: palette.dotStroke,
                strokeWidth: 2,
              }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  // ── MAP (inline choropleth-style) ──
  if (chart_type === 'map') {
    return <InlineMap data={data} xKey={xKey} yKeys={yKeys} palette={palette} />;
  }

  // ── SCATTER ──
  if (chart_type === 'scatter') {
    // Find the two numeric columns for x and y
    const numericKeys = columns.filter(c => {
      const sample = data.find(d => d[c] !== null && d[c] !== undefined);
      return sample && typeof sample[c] === 'number';
    });
    const scatterX = numericKeys[0] ?? yKeys[0] ?? 'x';
    const scatterY = numericKeys[1] ?? yKeys[1] ?? 'y';
    // Find label column (first non-numeric)
    const labelKey = columns.find(c => {
      const sample = data.find(d => d[c] !== null);
      return sample && typeof sample[c] === 'string';
    });

    return (
      <ResponsiveContainer width="100%" height={h}>
        <ScatterChart margin={{ ...margin, bottom: 40, left: 20 }}>
          <defs>
            <radialGradient id="scatterDot" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={palette.gradStart} stopOpacity={0.9} />
              <stop offset="100%" stopColor={palette.gradEnd} stopOpacity={0.4} />
            </radialGradient>
          </defs>
          <CartesianGrid {...grid} />
          <XAxis dataKey={scatterX} type="number" name={formatLabel(scatterX)}
                 tick={tick} tickLine={false} axisLine={{ stroke: palette.axisStroke }}>
            <Label value={formatLabel(scatterX)} position="insideBottom" offset={-8}
                   style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600 }} />
          </XAxis>
          <YAxis dataKey={scatterY} type="number" name={formatLabel(scatterY)}
                 tick={tick} tickLine={false} axisLine={false}>
            <Label value={formatLabel(scatterY)} angle={-90} position="insideLeft" offset={4}
                   style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600, textAnchor: 'middle' }} />
          </YAxis>
          <Tooltip
            content={({ active, payload }: any) => {
              if (!active || !payload?.length) return null;
              const d = payload[0]?.payload;
              return (
                <div style={{
                  background: palette.tooltipBg, border: `1px solid ${palette.tooltipBorder}`,
                  borderRadius: 12, padding: '14px 18px', boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
                }}>
                  {labelKey && d[labelKey] && (
                    <p style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: palette.tooltipTitle,
                               fontFamily: 'IBM Plex Sans', borderBottom: `1px solid ${palette.tooltipBorder}`, paddingBottom: 8 }}>
                      {d[labelKey]}
                    </p>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '3px 0' }}>
                    <span style={{ fontSize: 12, color: palette.tooltipLabel, fontFamily: 'IBM Plex Sans' }}>{formatLabel(scatterX)}</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: palette.tooltipValue, fontFamily: 'IBM Plex Mono' }}>{formatValue(d[scatterX])}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '3px 0' }}>
                    <span style={{ fontSize: 12, color: palette.tooltipLabel, fontFamily: 'IBM Plex Sans' }}>{formatLabel(scatterY)}</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: palette.tooltipValue, fontFamily: 'IBM Plex Mono' }}>{formatValue(d[scatterY])}</span>
                  </div>
                </div>
              );
            }}
            cursor={{ strokeDasharray: '3 3', stroke: palette.axisStroke }}
          />
          <Scatter data={data} isAnimationActive={animate}>
            {data.map((_, i) => (
              <Cell key={i} fill="url(#scatterDot)" r={6} />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

  // ── FALLBACK: generic line ──
  const yKey = yKeys[0] ?? 'y';
  return (
    <ResponsiveContainer width="100%" height={h}>
      <LineChart data={data} margin={{ ...margin, bottom: 36 }}>
        <defs>
          <linearGradient id="fallbackLineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={palette.gradStart} stopOpacity={0.12} />
            <stop offset="95%" stopColor={palette.gradStart} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid {...grid} />
        <XAxis dataKey={xKey} tick={tick} tickLine={false} axisLine={{ stroke: palette.axisStroke }} tickFormatter={formatAxisDate} interval={Math.max(0, Math.floor(data.length / 8))}>
          <Label value={xAxisTitle} position="insideBottom" offset={-8}
                 style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600 }} />
        </XAxis>
        <YAxis tick={tick} tickLine={false} axisLine={false}>
          <Label value={yAxisTitle} angle={-90} position="insideLeft" offset={4}
                 style={{ fill: palette.labelFill, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 600, textAnchor: 'middle' }} />
        </YAxis>
        <Tooltip content={<ThemedTooltip palette={palette} />} />
        <Line type="monotone" dataKey={yKey} stroke={palette.gradStart} strokeWidth={2.5} dot={false}
              activeDot={{
                r: 6,
                fill: palette.gradStart,
                stroke: palette.dotStroke,
                strokeWidth: 2.5,
                style: { filter: `drop-shadow(0 0 6px ${palette.gradStart}60)` },
              }}
              isAnimationActive={animate} name={yKey} />
      </LineChart>
    </ResponsiveContainer>
  );
}function InlineMap({ data, xKey, yKeys, palette }: {
  data: DataRow[];
  xKey: string;
  yKeys: string[];
  palette: any;
}) {
  const [mapData, setMapData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const hasCoords = data.some((d: any) => d.action_geo_lat && d.action_geo_long);

    if (hasCoords) {
      setMapData(data.filter((d: any) => d.action_geo_lat && d.action_geo_long));
      setLoading(false);
      return;
    }

    // No coordinates in data - fetch top locations directly from DB
    const sql = `SELECT action_geo_name, action_geo_lat, action_geo_long, COUNT(*) as num_events FROM events WHERE action_geo_lat IS NOT NULL AND action_geo_long IS NOT NULL AND action_geo_name IS NOT NULL AND action_geo_name NOT GLOB '[A-Z][A-Z][0-9]*' GROUP BY action_geo_name, action_geo_lat, action_geo_long ORDER BY num_events DESC LIMIT 30`;

    fetch('/api/sql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: sql }),
    })
      .then(r => r.json())
      .then(res => {
        console.log('InlineMap fetch result:', res);
        if (res.data?.length) {
          setMapData(res.data);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [data]);

  if (loading) {
    return <div className="flex items-center justify-center h-40" style={{ color: 'var(--color-muted)' }}>Loading map...</div>;
  }

  if (mapData.length === 0) {
    // Fallback to bar chart if no coordinates found
    const yKey = yKeys[0] ?? 'y';
    return (
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data.slice(0, 20)} margin={{ top: 16, right: 28, left: 16, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={palette.gridStroke} vertical={false} />
          <XAxis dataKey={xKey} tick={{ fill: palette.tickFill, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                 tickLine={false} angle={-45} textAnchor="end" interval={0} height={70}
                 tickFormatter={(val: string) => truncateLabel(val, 20)} />
          <YAxis tick={{ fill: palette.tickFill, fontSize: 11, fontFamily: 'IBM Plex Mono' }} tickLine={false} axisLine={false} />
          <Tooltip content={<ThemedTooltip palette={palette} />} />
          <Bar dataKey={yKey} radius={[6, 6, 0, 0]} fill={palette.gradStart} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  const maxCount = Math.max(...mapData.map((d: any) => Number(d.num_events || d[yKeys[0]] || 1)));
  const tileUrl = document.documentElement.getAttribute('data-theme') === 'light'
    ? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
    : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

  return (
    <div style={{ height: 340, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
      <MapContainer center={[15.5, 32.5]} zoom={5} style={{ height: '100%', width: '100%' }}>
        <TileLayer url={tileUrl} attribution='&copy; OpenStreetMap' />
        {mapData.map((d: any, i: number) => {
          const count = Number(d.num_events || d[yKeys[0]] || 1);
          const radius = Math.max(5, Math.min(28, (count / maxCount) * 28));
          return (
            <CircleMarker key={i} center={[d.action_geo_lat, d.action_geo_long]}
              radius={radius} fillColor={palette.gradStart} fillOpacity={0.6}
              stroke={true} color={palette.gradStart} weight={1}>
              <Popup>
                <div style={{ color: '#1a1a1a', fontFamily: 'IBM Plex Sans' }}>
                  <strong>{d.action_geo_name}</strong><br />
                  {formatValue(count)} events
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
