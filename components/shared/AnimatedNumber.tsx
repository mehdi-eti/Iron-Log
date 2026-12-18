'use client';

import React, { useEffect, useRef, useState } from 'react';
import { formatNumber } from '@/lib/jalali';
import type { NumberLocale } from '@/types/ironlog';

interface AnimatedNumberProps {
  value: number;
  locale: NumberLocale;
  decimals?: number;
  suffix?: string;
  className?: string;
}

export function AnimatedNumber({
  value,
  locale,
  decimals = 0,
  suffix = '',
  className = '',
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    const start = currentRef.current;
    const end = value;
    if (Math.abs(end - start) < 0.01) {
      currentRef.current = end;
      return;
    }
    const duration = 420;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const nextVal = start + (end - start) * eased;
      currentRef.current = nextVal;
      setDisplay(nextVal);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = end;
        setDisplay(end);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  const rounded = decimals > 0 ? Number(display.toFixed(decimals)) : Math.round(display);

  return (
    <span className={`tabular-nums ${className}`}>
      {formatNumber(rounded, locale, decimals)}
      {suffix ? ` ${suffix}` : ''}
    </span>
  );
}
