'use client';

import Image from 'next/image';
import { useState } from 'react';

interface PartImageProps {
  src?: string | null;
  fallback?: string | null;
  alt: string;
  sizes: string;
  blurData?: string | null;
  priority?: boolean;
  className?: string;
}

export default function PartImage({ src, fallback, alt, sizes, blurData, priority, className }: PartImageProps) {
  const [failed, setFailed] = useState<string[]>([]);
  const url = [src, fallback].find((value) => value && !failed.includes(value));

  if (!url) {
    return (
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#22262a] text-xs text-neutral-300">
        <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12m9-5-9 5-9-5m4.5-2.5 9 5" />
        </svg>
        {alt && <span>Nema slike</span>}
      </span>
    );
  }

  return (
    <Image
      src={url}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      placeholder={blurData ? 'blur' : 'empty'}
      blurDataURL={blurData || undefined}
      onError={() => setFailed((urls) => [...urls, url])}
      className={`object-contain ${className ?? ''}`}
    />
  );
}
