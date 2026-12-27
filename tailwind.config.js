/** @type {import('tailwindcss').Config} */

// One small palette for the whole app. The standard Tailwind colour names point at
// these ramps, so every page stays inside the same four families.
const neutral = { 50: '#F4F8F7', 100: '#E6ECEB', 200: '#D8E2E0', 300: '#B9CAC7', 400: '#7E9795', 500: '#56706E', 600: '#4C6362', 700: '#3B5150', 800: '#1E3F40', 900: '#12302F', 950: '#0A2123' };
const teal = { 50: '#EEF6F5', 100: '#DAECEA', 200: '#BCDAD7', 300: '#8DBDBA', 400: '#5FA8A4', 500: '#2B8A87', 600: '#146467', 700: '#0E5558', 800: '#0B4448', 900: '#0B3B3F', 950: '#072A2D' };
const plum = { 50: '#FCF2F5', 100: '#F8E2E9', 200: '#EFC5D2', 300: '#E3A3B7', 400: '#D9839E', 500: '#B83A63', 600: '#96173F', 700: '#7F1235', 800: '#6D1233', 900: '#4F0D25', 950: '#2F0816' };
const ochre = { 50: '#FEF8E7', 100: '#FBEBC2', 200: '#F5DB97', 300: '#EBC35F', 400: '#D9A62E', 500: '#B98614', 600: '#8A5E00', 700: '#6B4700', 800: '#573A00', 900: '#3F2A00', 950: '#261900' };
const FONT = ['"Readex Pro"', '"Segoe UI"', 'Tahoma', 'sans-serif'];

module.exports = {
  darkMode: ["class"],
  content: [
    './index.html',
    './src/client/**/*.{ts,tsx,js,jsx}'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: FONT,
        mono: FONT,
      },
      fontSize: {
        xs: ['0.8125rem', '1.45'],
        sm: ['0.9375rem', '1.5'],
        base: ['1rem', '1.5'],
        lg: ['1.125rem', '1.4'],
        xl: ['1.2rem', '1.3'],
        '2xl': ['1.4rem', '1.25'],
        '3xl': ['1.65rem', '1.2'],
        '4xl': ['1.9rem', '1.2'],
      },
      fontWeight: {
        semibold: '500',
        bold: '500',
        extrabold: '600',
        black: '600',
      },
      boxShadow: {
        sm: 'none',
        DEFAULT: 'none',
        md: 'none',
        lg: '0 8px 24px rgba(11, 59, 63, 0.14)',
        xl: '0 12px 32px rgba(11, 59, 63, 0.18)',
        '2xl': '0 16px 48px rgba(11, 59, 63, 0.24)',
      },
      colors: {
        slate: neutral, gray: neutral, zinc: neutral, neutral, stone: neutral,
        teal, emerald: teal, green: teal, cyan: teal, sky: teal, blue: teal, indigo: teal, violet: teal, purple: teal,
        plum, rose: plum, red: plum, pink: plum, fuchsia: plum,
        ochre, amber: ochre, yellow: ochre, orange: ochre,
        cream: '#F2E3BE',
        canvas: "hsl(var(--app-canvas))",
        surface: "hsl(var(--app-surface))",
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-bg))",
          tile: "hsl(var(--sidebar-tile))",
          line: "hsl(var(--sidebar-line))",
          text: "#DCEBE9",
          muted: "#B5D0CD",
        },
        soft: {
          DEFAULT: "hsl(var(--soft))",
          foreground: "hsl(var(--soft-foreground))",
        },
        wait: {
          DEFAULT: "hsl(var(--wait))",
          foreground: "hsl(var(--wait-foreground))",
        },
        bad: {
          DEFAULT: "hsl(var(--bad))",
          foreground: "hsl(var(--bad-foreground))",
        },
        bar: "hsl(var(--bar))",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '6px',
        md: '8px',
        lg: '10px',
        xl: '12px',
        '2xl': '16px',
        '3xl': '20px',
      },
    }
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}
