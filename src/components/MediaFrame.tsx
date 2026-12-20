import { useState } from 'react';
import { ImageIcon } from 'lucide-react';

interface MediaFrameProps {
  src?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackLabel?: string;
}

export function MediaFrame({
  src,
  alt,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  fallbackLabel,
}: MediaFrameProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#231d10] via-[#171512] to-[#0f0e0d] dark:from-[#231d10] dark:via-[#171512] dark:to-[#0f0e0d] text-[#d5aa36] p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="w-7 h-7 opacity-60 mb-1.5" />
        <span className="text-xs font-medium opacity-80 text-center">{fallbackLabel || alt}</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#161410] ${className}`}>
      <img
        src={src}
        alt={alt}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
}
