import type { Page } from '../types';
import { useTheme } from '../theme';

interface Props {
  isOpen: boolean;
  activePage: Page;
  onNavigate: (page: Page) => void;
}

const NAV_ITEMS: { label: string; icon: string; page: Page }[] = [
  { label: 'Query',     icon: '◎', page: 'query' },
  { label: 'Overview',  icon: '▦', page: 'stats' },
  { label: 'Dashboard', icon: '⬒', page: 'dashboard' },
  { label: 'Map',       icon: '◉', page: 'map' },
  { label: 'Network',   icon: '⬡', page: 'network' },
  { label: 'Settings',  icon: '◈', page: 'settings' },
];

export default function Sidebar({ isOpen, activePage, onNavigate }: Props) {
  const { theme } = useTheme();
  const logoSrc = theme === 'high-contrast' ? '/assets/logo_white.png' : '/assets/logo.png';

  return (
    <aside
      className="flex flex-col h-full transition-all duration-300 shrink-0"
      style={{
        width: isOpen ? 240 : 60,
        background: `linear-gradient(180deg, var(--sidebar-top) 0%, var(--sidebar-bottom) 100%)`,
        borderRight: '1px solid var(--color-border)',
      }}
    >
      <div
        className="flex items-center gap-3 px-3 py-4"
        style={{ minHeight: 68, borderBottom: '1px solid var(--color-border)' }}
      >
        <img
          src={logoSrc}
          alt="Anchor"
          className="shrink-0"
          style={{ height: 36, width: 36, objectFit: 'contain' }}
        />
        {isOpen && (
          <div className="flex flex-col leading-tight overflow-hidden">
            <span className="font-sans font-bold text-sm whitespace-nowrap" style={{ color: 'var(--color-text)' }}>
              Project <span className="text-gradient-coral">Anchor</span>
            </span>
            <span className="font-mono text-xs whitespace-nowrap" style={{ color: 'var(--color-muted)' }}>Conflict Intelligence</span>
          </div>
        )}
      </div>

      <nav className="flex flex-col gap-1 mt-3 px-2">
        {NAV_ITEMS.map((item) => {
          const active = activePage === item.page; 
          return (
            <button
              key={item.page}
              onClick={() => onNavigate(item.page)}
              title={!isOpen ? item.label : undefined}
              className="flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-sans transition-colors duration-150"
              style={{
                color: active ? 'var(--color-text)' : 'var(--color-muted)',
                background: active ? 'var(--color-elevated)' : 'transparent',
              }}
            >
              <span className="text-base shrink-0" style={{ width: 20, textAlign: 'center', color: active ? 'var(--color-coral)' : undefined }}>
                {item.icon}
              </span>
              {isOpen && <span className="whitespace-nowrap">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto px-3 py-4" style={{ borderTop: '1px solid var(--color-border)' }}>
        {isOpen ? (
          <div className="flex flex-col gap-0.5">
            <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>Sudan Conflict · GDELT</span>
            <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>2023 – present</span>
          </div>
        ) : (
          <div className="w-2 h-2 rounded-full opacity-60 mx-auto" style={{ background: 'var(--color-coral)' }} />
        )}
      </div>
    </aside>
  );
}
