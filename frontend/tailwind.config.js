/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    borderRadius: {
      none: '0px',
      sm: 'var(--radius-sm)',
      md: 'var(--radius-md)',
      DEFAULT: 'var(--radius-sm)',
      full: '9999px',
    },
    extend: {
      colors: {
        forest: {
          900: 'var(--color-forest-900)',
          700: 'var(--color-forest-700)',
          50: 'var(--color-forest-50)',
        },
        water: {
          700: 'var(--color-water-700)',
          600: 'var(--color-water-600)',
          50: 'var(--color-water-50)',
        },
        geothermal: {
          700: 'var(--color-geothermal-700)',
          600: 'var(--color-geothermal-600)',
          50: 'var(--color-geothermal-50)',
        },
        canvas: 'var(--color-community-canvas)',
        surface: 'var(--color-community-surface)',
        muted: 'var(--color-community-muted)',
        line: 'var(--color-community-border)',
        ink: 'var(--color-community-text)',
        'ink-muted': 'var(--color-community-text-muted)',
      },
      fontFamily: {
        display: 'var(--font-display)',
        body: 'var(--font-body)',
        mono: 'var(--font-mono)',
      },
      height: {
        header: 'var(--layout-header-height)',
      },
      width: {
        sidebar: 'var(--layout-sidebar-width)',
        rail: 'var(--layout-sidebar-collapsed-width)',
        'map-panel': 'var(--layout-map-panel-width)',
      },
      screens: {
        md: '768px',
        xl: '1280px',
      },
    },
  },
  plugins: [],
};