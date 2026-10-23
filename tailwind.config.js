/** @type {import('tailwindcss').Config} */
// "Easy Check" theme: high-contrast ink + one strong blue, large legible type (Atkinson Hyperlegible).
// The token names navy/teal are kept so existing classes still work; their values now carry the new look.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#0B1220', 900: '#111827', 800: '#1F2937', 700: '#374151' },
        teal: { 700: '#0B4F99', 600: '#083A70', 500: '#2B6CB0', 100: '#DCE8F7', 50: '#E8F0FA' },
        paper: '#FFFFFF',
        ok: { 700: '#1E6B3A', 100: '#E6F4EA' },
        warn: { 700: '#8A3505', 600: '#B54708', 50: '#FFF8EB' },
        danger: { 800: '#7A1A12', 700: '#B42318', 50: '#FDECEA' },
      },
      fontFamily: {
        sans: ['"Atkinson Hyperlegible"', 'Verdana', 'system-ui', 'Segoe UI', 'Arial', 'sans-serif'],
        display: ['"Atkinson Hyperlegible"', 'Verdana', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
