/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'var(--line)',
        input: 'var(--line-strong)',
        background: 'var(--bg)',
        foreground: 'var(--text)',
        primary: { DEFAULT: 'var(--purple)', foreground: '#ffffff' },
        secondary: { DEFAULT: 'var(--panel-soft)', foreground: 'var(--text-soft)' },
        muted: { DEFAULT: 'var(--panel-soft)', foreground: 'var(--muted)' },
        accent: { DEFAULT: 'var(--purple-soft)', foreground: 'var(--purple)' },
        destructive: { DEFAULT: 'var(--red-soft)', foreground: 'var(--red)' },
        card: { DEFAULT: 'var(--panel)', foreground: 'var(--text)' },
      },
      borderRadius: {
        xl: '0.75rem',
        '2xl': '1rem',
        '3xl': '1.25rem',
      },
      boxShadow: {
        soft: '0 12px 40px rgba(0, 0, 0, .16)',
      },
    },
  },
  plugins: [],
};
