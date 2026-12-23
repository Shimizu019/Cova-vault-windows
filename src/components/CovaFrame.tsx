import type { ReactNode } from 'react';

interface CovaFrameProps {
  children: ReactNode;
  className?: string;
  error?: boolean;
}

/**
 * Flat, slightly lighter dark-gray panel with a subtle border used to wrap
 * authentication panels. No corner brackets or targeting-reticle decorations.
 * Pass `error` for a red-tinted border.
 */
export function CovaFrame({ children, className = '', error = false }: CovaFrameProps) {
  const border = error ? 'border-cova-red/50' : 'border-cova-border/25';
  return (
    <div className={`cova-frame relative ${className}`}>
      <div className={`border ${border} bg-cova-surface/30 px-5 py-6 sm:px-7 sm:py-7 backdrop-blur-md`}>
        {children}
      </div>
    </div>
  );
}
