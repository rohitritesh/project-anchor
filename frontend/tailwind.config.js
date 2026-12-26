/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        anchor: {
          bg:       'var(--color-bg)',
          surface:  'var(--color-surface)',
          elevated: 'var(--color-elevated)',
          border:   'var(--color-border)',
          text:     'var(--color-text)',
          muted:    'var(--color-muted)',
          coral:    'var(--color-coral)',
          ember:    'var(--color-ember)',
          teal:     'var(--color-teal)',
          amber:    'var(--color-amber)',
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
