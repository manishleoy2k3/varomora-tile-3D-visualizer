import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: 'var(--color-brand)',
          hover: 'var(--color-brand-hover)',
          soft: 'var(--color-brand-soft)'
        },
        surface: {
          DEFAULT: 'var(--color-surface)',
          muted: 'var(--color-surface-muted)',
          elevated: 'var(--color-surface-elevated)'
        },
        ink: {
          DEFAULT: 'var(--color-ink)',
          muted: 'var(--color-ink-muted)'
        },
        border: 'var(--color-border)'
      },
      fontFamily: {
        sans: ['var(--font-sans)']
      },
      borderRadius: {
        card: 'var(--radius-card)',
        pill: 'var(--radius-pill)'
      }
    }
  },
  plugins: []
} satisfies Config;
