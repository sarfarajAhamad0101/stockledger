/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef1f8',
          100: '#d7ddec',
          400: '#3a4a76',
          600: '#1f2c4f',
          700: '#182240',
          800: '#131b33',
          900: '#0e1426',
        },
        teal: {
          50: '#e9faf6',
          100: '#c8f2e8',
          400: '#22b8a0',
          500: '#0f9d8c',
          600: '#0c7f71',
        },
        clay: {
          400: '#f0a94e',
          500: '#e69024',
        },
        danger: {
          400: '#f0685f',
          500: '#e5484d',
        },
      },
      fontFamily: {
        display: ['"Manrope"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(14,20,38,0.06), 0 1px 12px rgba(14,20,38,0.04)',
      },
    },
  },
  plugins: [],
}

