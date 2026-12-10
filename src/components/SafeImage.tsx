import { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F4ECE8] via-[#FAF7F4] to-[#EBD8D4] text-[#6B5E5B] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="mb-2 opacity-70"
          aria-hidden="true"
        >
          <path
            d="M6 25C10 25 14 21 17 15L20 11C22.5 15.5 26 20.5 30 22.5C30.8 22.9 31 24 30.2 24.6C28.8 25.6 26.5 26 23 26H7.5C6.4 26 5.5 25.4 6 25Z"
            stroke="#8C6B67"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-xs font-medium tracking-wide text-[#6B5E5B]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
