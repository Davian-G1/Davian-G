import { useState } from 'react';
import { sanitizeExternalUrl } from '../utils/catalogLogic';

interface DavianLogoProps {
  logoUrl?: string;
  size?: number;
  className?: string;
  withWordmark?: boolean;
}

export function DavianLogo({ logoUrl, size = 44, className = '', withWordmark = false }: DavianLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeSrc = sanitizeExternalUrl(logoUrl);

  const emblem = (
    <img
      src={safeSrc && !imgFailed ? safeSrc : '/assets/davian-logo-mark-cyber.png'}
      alt="DAVIAN G logo"
      referrerPolicy="no-referrer"
      onError={() => {
        if (safeSrc) setImgFailed(true);
      }}
      style={{ width: size, height: size }}
      className="object-contain select-none shrink-0"
    />
  );

  if (!withWordmark) {
    return <span className={`inline-flex items-center justify-center ${className}`}>{emblem}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {emblem}
      <span className="font-display text-xl tracking-[0.14em] text-[#E2E5EB] whitespace-nowrap shrink-0">
        DAVIAN G
      </span>
    </span>
  );
}
