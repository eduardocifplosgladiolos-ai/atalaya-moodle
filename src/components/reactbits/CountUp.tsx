import { useEffect, useState } from 'react';

interface CountUpProps {
  to: number;
  durationMs?: number;
  decimals?: number;
  suffix?: string;
}

export function CountUp({ to, durationMs = 600, decimals = 0, suffix = '' }: CountUpProps) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frameId: number;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(to * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [to, durationMs]);

  return (
    <span className="font-mono-num">
      {decimals > 0 ? value.toFixed(decimals) : Math.round(value)}
      {suffix}
    </span>
  );
}
