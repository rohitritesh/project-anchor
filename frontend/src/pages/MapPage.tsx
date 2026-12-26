import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { api } from '../services/api';
import { useTheme } from '../theme';

interface MapEvent {
  name: string;
  lat: number;
  lng: number;
  count: number;
}

export default function MapPage() {
  const { theme } = useTheme();
  const [events, setEvents] = useState<MapEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const tileUrl = theme === 'light'
    ? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
    : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

  const markerColor = theme === 'high-contrast' ? '#FF5A67' : '#E84855';

  useEffect(() => {
    api.sql(
      "SELECT action_geo_name, action_geo_lat, action_geo_long, COUNT(*) as count FROM events WHERE action_geo_lat IS NOT NULL AND action_geo_long IS NOT NULL AND action_geo_name IS NOT NULL GROUP BY action_geo_name, action_geo_lat, action_geo_long ORDER BY count DESC LIMIT 200"
    ).then(res => {
      const data = res.data || [];
      const mapped = data
        .filter((r: any) => r.action_geo_lat && r.action_geo_long && r.action_geo_name)
        .filter((r: any) => !(/^[A-Z]{2}\d*$/.test(r.action_geo_name)))
        .map((r: any) => ({
          name: r.action_geo_name,
          lat: r.action_geo_lat,
          lng: r.action_geo_long,
          count: r.count || 1,
        }));
      setEvents(mapped);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full gap-3">
        <span className="font-mono text-sm" style={{ color: 'var(--color-muted)' }}>Loading map data…</span>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-6">
        <svg width="64" height="64" viewBox="0 0 64 64" fill="none" opacity={0.25}>
          <path d="M32 8 C22 8 14 16 14 26 C14 40 32 56 32 56 C32 56 50 40 50 26 C50 16 42 8 32 8Z" stroke="currentColor" strokeWidth="2" />
          <circle cx="32" cy="26" r="6" stroke="currentColor" strokeWidth="2" />
          <line x1="8" y1="44" x2="20" y2="38" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 3" />
          <line x1="44" y1="38" x2="56" y2="44" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 3" />
        </svg>
        <div>
          <p className="font-sans text-sm font-medium mb-1" style={{ color: 'var(--color-text)', opacity: 0.6 }}>No location data available</p>
          <p className="font-sans text-xs" style={{ color: 'var(--color-muted)' }}>Ingest GDELT data with coordinates to see events on the map.</p>
        </div>
      </div>
    );
  }

  const maxCount = Math.max(...events.map(e => e.count));

  return (
    <div className="h-full">
      <MapContainer
        center={[15.5, 32.5]}
        zoom={5}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer url={tileUrl} attribution='&copy; OpenStreetMap contributors' />
        {events.map((event, i) => {
          const radius = Math.max(4, Math.min(25, (event.count / maxCount) * 25));
          return (
            <CircleMarker
              key={i}
              center={[event.lat, event.lng]}
              radius={radius}
              fillColor={markerColor}
              fillOpacity={0.6}
              stroke={true}
              color={markerColor}
              weight={1}
            >
              <Popup>
                <div style={{ color: '#1a1a1a', fontFamily: 'IBM Plex Sans' }}>
                  <strong>{event.name}</strong><br />
                  {event.count} events
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
