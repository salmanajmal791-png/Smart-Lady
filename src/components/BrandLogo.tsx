export function BrandLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="30"
          height="30"
          rx="15"
          stroke={inverted ? '#E9C6C9' : '#181615'}
          strokeWidth="1.25"
        />
        <path
          d="M8.5 21.5C11.5 21.5 14.5 18 17 12.5L19.2 9.5C21 13.5 23.2 17.5 25.5 19C26.1 19.4 26.2 20.4 25.5 20.9C24.2 21.8 22 22 19 22H9.5C8.7 22 8.1 21.5 8.5 21.5Z"
          stroke={inverted ? '#FAF7F4' : '#181615'}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <circle cx="19.2" cy="9.5" r="1.3" fill="#C97B84" />
      </svg>
      <span
        className={`font-display text-2xl font-semibold tracking-[0.12em] ${
          inverted ? 'text-[#FAF7F4]' : 'text-[#181615]'
        }`}
      >
        SMART LADY
      </span>
    </span>
  );
}
