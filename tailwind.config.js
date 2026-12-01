/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './*.tsx',
    './components/**/*.tsx',
    './pages/**/*.tsx',
    './state/**/*.{ts,tsx}',
    './utils/**/*.ts',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', '"Segoe UI"', 'system-ui', 'Roboto', 'sans-serif'],
      },
      colors: {
        app: 'var(--background)',
        surface: 'var(--surface)',
        subtle: 'var(--surface-secondary)',
        muted: 'var(--surface-tertiary)',
        inset: 'var(--surface-inset)',
        canvas: 'var(--canvas)',
        line: 'var(--border-color)',
        'line-strong': 'var(--border-color-heavy)',
        ink: 'var(--text-color)',
        'ink-2': 'var(--text-color-secondary)',
        'ink-3': 'var(--text-color-light)',
        accent: 'var(--primary)',
        'accent-soft': 'var(--primary-soft)',
        'accent-soft-ink': 'var(--primary-soft-text)',
      },
      borderRadius: {
        DEFAULT: '8px',
        card: '14px',
      },
    },
  },
  plugins: [],
};
