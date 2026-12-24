'use client';

import type { ReactNode } from 'react';

interface MotionLayerProps {
  children: ReactNode;
  className?: string;
  scrollClassName?: string;
  tiltClassName?: string;
  idleClassName?: string;
  scrollAttr?: string;
  tiltAttr?: string;
  idleAttr?: string;
}

/**
 * Wrapper terpisah: .scroll > .tilt > .idle > konten.
 * Mencegah konflik transform antara parallax scroll, tilt kursor, dan gerak idle.
 */
export function MotionLayer({
  children,
  className = '',
  scrollClassName = '',
  tiltClassName = '',
  idleClassName = '',
  scrollAttr,
  tiltAttr,
  idleAttr,
}: MotionLayerProps) {
  return (
    <div
      className={`jp-motion-scroll ${scrollClassName}`.trim()}
      data-motion-scroll={scrollAttr}
    >
      <div
        className={`jp-motion-tilt ${tiltClassName}`.trim()}
        data-motion-tilt={tiltAttr}
      >
        <div
          className={`jp-motion-idle ${idleClassName} ${className}`.trim()}
          data-motion-idle={idleAttr}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
