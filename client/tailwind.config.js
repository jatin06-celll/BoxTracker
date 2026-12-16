/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8F9FB',
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#111827',
          secondary: '#4B5563',
          muted: '#6B7280'
        },
        border: {
          DEFAULT: '#E5E7EB',
          subtle: '#EAECEF'
        },
        accent: {
          DEFAULT: '#4263EB',
          hover: '#364FC7',
          soft: '#EDF2FF'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif']
      }
    }
  },
  plugins: []
};
