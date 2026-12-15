/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: 'rgb(var(--rgb-void) / <alpha-value>)',
        ground: 'rgb(var(--rgb-ground) / <alpha-value>)',
        surface: {
          1: 'rgb(var(--rgb-surface-1) / <alpha-value>)',
          2: 'rgb(var(--rgb-surface-2) / <alpha-value>)',
        },
        inset: 'rgb(var(--rgb-inset) / <alpha-value>)',
        hairline: 'rgb(var(--rgb-hairline) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
