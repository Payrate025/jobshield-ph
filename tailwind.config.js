/** @type {import('tailwindcss').Config} */
// "Product" theme (UI concept 3): deep navy hero, one strong blue, Inter Tight + IBM Plex Mono (bundled, no outside font server).
// Token names navy/teal are kept so existing classes still work; their values carry the new look.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#0A1222', 900: '#0B1324', 800: '#1F2A3D', 700: '#475467' },
        teal: { 700: '#2563EB', 600: '#1D4ED8', 500: '#3B82F6', 100: '#DBEAFE', 50: '#EEF3FE' },
        ink: { line: '#263250', muted: '#A3AEC2', faint: '#7B879D' },
        paper: '#FFFFFF',
        ok: { 700: '#1E6B3A', 100: '#E6F4EA' },
        warn: { 700: '#8A3505', 600: '#B54708', 50: '#FFF8EB' },
        danger: { 800: '#7A1A12', 700: '#B42318', 50: '#FDECEA' },
      },
      fontFamily: {
        sans: ['"Inter Tight"', 'system-ui', 'Segoe UI', 'Arial', 'sans-serif'],
        display: ['"Inter Tight"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
