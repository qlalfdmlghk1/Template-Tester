/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-primary)',
        // DS 브랜드 색 — 선택·hover 바탕(soft), 그 위 글자(ink), 채운 버튼 hover
        brand: {
          soft: 'var(--brand-soft)',
          ink: 'var(--brand-ink)',
          hover: 'var(--brand-hover)',
        },
        // 화면 맨 위 큰 카드 — 넓은 면은 밝은 주황에 진한 글자를 얹는다 (주황에 흰 글자는 대비가 모자라다)
        hero: { DEFAULT: 'var(--color-hero)', soft: 'var(--color-hero-soft)', ink: 'var(--color-on-hero)' },
        secondary: 'var(--color-secondary)',
        success: 'var(--color-success)',
        error: 'var(--color-error)',
        warning: 'var(--color-warning)',
        background: 'var(--color-background)',
        surface: 'var(--color-surface)',
        text: 'var(--color-text)',
        textSecondary: 'var(--color-text-secondary)',
        border: 'var(--color-border)',
        blue: {
          50: 'var(--color-blue-50)',
          100: 'var(--color-blue-100)',
          200: 'var(--color-blue-200)',
          300: 'var(--color-blue-300)',
          400: 'var(--color-blue-400)',
          500: 'var(--color-blue-500)',
          600: 'var(--color-blue-600)',
          700: 'var(--color-blue-700)',
          800: 'var(--color-blue-800)',
          900: 'var(--color-blue-900)',
        },
        green: {
          50: 'var(--color-green-50)',
          100: 'var(--color-green-100)',
          200: 'var(--color-green-200)',
          300: 'var(--color-green-300)',
          400: 'var(--color-green-400)',
          500: 'var(--color-green-500)',
          600: 'var(--color-green-600)',
          700: 'var(--color-green-700)',
          800: 'var(--color-green-800)',
          900: 'var(--color-green-900)',
        },
        red: {
          50: 'var(--color-red-50)',
          100: 'var(--color-red-100)',
          200: 'var(--color-red-200)',
          300: 'var(--color-red-300)',
          400: 'var(--color-red-400)',
          500: 'var(--color-red-500)',
          600: 'var(--color-red-600)',
          700: 'var(--color-red-700)',
          800: 'var(--color-red-800)',
          900: 'var(--color-red-900)',
        },
        gray: {
          50: 'var(--color-gray-50)',
          100: 'var(--color-gray-100)',
          200: 'var(--color-gray-200)',
          300: 'var(--color-gray-300)',
          400: 'var(--color-gray-400)',
          500: 'var(--color-gray-500)',
          600: 'var(--color-gray-600)',
          700: 'var(--color-gray-700)',
          800: 'var(--color-gray-800)',
          900: 'var(--color-gray-900)',
        },
        purple: {
          50: 'var(--color-purple-50)',
          100: 'var(--color-purple-100)',
          200: 'var(--color-purple-200)',
          300: 'var(--color-purple-300)',
          400: 'var(--color-purple-400)',
          500: 'var(--color-purple-500)',
          600: 'var(--color-purple-600)',
          700: 'var(--color-purple-700)',
          800: 'var(--color-purple-800)',
          900: 'var(--color-purple-900)',
        },
        yellow: {
          50: 'var(--color-yellow-50)',
          100: 'var(--color-yellow-100)',
          200: 'var(--color-yellow-200)',
          300: 'var(--color-yellow-300)',
          400: 'var(--color-yellow-400)',
          500: 'var(--color-yellow-500)',
          600: 'var(--color-yellow-600)',
          700: 'var(--color-yellow-700)',
          800: 'var(--color-yellow-800)',
          900: 'var(--color-yellow-900)',
        },
        white: 'var(--color-white)',
      },
      spacing: {
        xs: '4px',
        sm: '8px',
        md: '16px',
        lg: '24px',
        xl: '32px',
        '2xl': '48px',
      },
      borderRadius: {
        sm: '6px',
        md: '10px',
        lg: '16px',
      },
      keyframes: {
        drop: { from: { opacity: '0', transform: 'translateY(-6px)' } },
        twinkle: { '0%, 100%': { opacity: '0.9' }, '50%': { opacity: '0.2' } },
        wave: { '0%, 100%': { transform: 'skewY(-5deg)' }, '50%': { transform: 'skewY(7deg) scaleX(0.92)' } },
        hop: { '0%, 100%': { transform: 'translateY(0)' }, '40%': { transform: 'translateY(-10px)' } },
      },
      animation: { drop: 'drop 0.16s ease-out', hop: 'hop 0.5s ease-out 2', twinkle: 'twinkle 3s ease-in-out infinite', wave: 'wave 1.6s ease-in-out infinite' },
      boxShadow: {
        card: '0 2px 0 rgba(154, 72, 20, 0.06), 0 6px 20px rgba(154, 72, 20, 0.05)',
        // 누를 수 있는 카드에 올렸을 때
        raised: '0 4px 0 rgba(154, 72, 20, 0.08), 0 12px 28px rgba(154, 72, 20, 0.12)',
      },
      // 겹침 순서를 토큰으로 고정한다. 임의 값(z-[1000])이 흩어져 있으면
      // 새 오버레이를 만들 때마다 서로 가리는 사고가 난다 —
      // 실제로 모달(z-50)이 sticky 네비게이션(z-[1000]) 아래로 깔려 상단이 잘렸다.
      zIndex: {
        dropdown: '100',
        navbar: '1000',
        // 모달은 네비게이션까지 덮어야 한다
        modal: '1100',
        // DS portal로 띄운 목록·달력 — 모달 안에서 열려도 모달 위에 온다
        portal: '1150',
        toast: '1200',
        tooltip: '1300',
      },
    },
  },
  plugins: [
    function ({ addUtilities }) {
      addUtilities({
        '.scrollbar-hide': {
          '-ms-overflow-style': 'none',
          'scrollbar-width': 'none',
          '&::-webkit-scrollbar': {
            display: 'none'
          }
        }
      })
    }
  ],
}
