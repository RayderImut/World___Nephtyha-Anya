import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cinzel"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        divine: {
          sky: '#FFF4EB',
          blush: '#FAD6C8',
          gold: '#D4AF37',
          goldBright: '#F6D365',
          ankh: '#3FE0D0',
          ink: '#2C1E16',
          muted: '#8C6D46',
        },
        twilight: {
          obsidian: '#05040A',
          void: '#0E0A1A',
          aura: '#7B2CBF',
          gold: '#9E7B3B',
          cyan: '#00F0FF',
          rose: '#FF2A85',
          ink: '#F4F0FA',
          muted: '#9E93B8',
        },
      },
      letterSpacing: {
        monument: '0.24em',
        editorial: '0.16em',
      },
    },
  },
  plugins: [],
}

export default config
