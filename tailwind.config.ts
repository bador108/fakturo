import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        brand: {
          DEFAULT: '#0c0c0e',
          dark:    '#1f1f23',
          soft:    '#f0f0ef',
        },
        // Jednotné tokeny veřejného webu, hodnoty v globals.css (--fk-*) a src/lib/design/tokens.ts
        fk: {
          'canvas': 'rgb(var(--fk-canvas) / <alpha-value>)',
          'surface': 'rgb(var(--fk-surface) / <alpha-value>)',
          'sunken': 'rgb(var(--fk-sunken) / <alpha-value>)',
          'line': 'rgb(var(--fk-line) / <alpha-value>)',
          'line-strong': 'rgb(var(--fk-line-strong) / <alpha-value>)',
          'ink': 'rgb(var(--fk-ink) / <alpha-value>)',
          'ink-2': 'rgb(var(--fk-ink-2) / <alpha-value>)',
          'body': 'rgb(var(--fk-body) / <alpha-value>)',
          'muted': 'rgb(var(--fk-muted) / <alpha-value>)',
          'subtle': 'rgb(var(--fk-subtle) / <alpha-value>)',
          'accent': 'rgb(var(--fk-accent) / <alpha-value>)',
          'accent-strong': 'rgb(var(--fk-accent-strong) / <alpha-value>)',
          'accent-soft': 'rgb(var(--fk-accent-soft) / <alpha-value>)',
          'accent-tint': 'rgb(var(--fk-accent-tint) / <alpha-value>)',
        },
        ink:    '#0c0c0e',
        paper:  '#fafafa',
      },
      borderRadius: {
        'fk-card': 'var(--fk-radius-card)',
        'fk-control': 'var(--fk-radius-control)',
      },
      boxShadow: {
        'fk-card': 'var(--fk-shadow-card)',
        'fk-raised': 'var(--fk-shadow-raised)',
      },
      // Šířka obsahu stránek v appce: na širokém monitoru využije prostor vedle sidebaru,
      // ale na 4K se řádky neroztáhnou do nečitelné délky.
      maxWidth: {
        page: '1440px',
      },
    },
  },
  plugins: [],
};
export default config;
