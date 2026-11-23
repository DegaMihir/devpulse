import { useEffect, useState } from 'react';
import { healthColor } from '../../utils/health';
import { useCountUp } from '../../utils/countup';

interface HealthGaugeProps {
  score: number;
  size?: number;
  label?: string;
}

/** Animated circular gauge for the health score. */
export function HealthGauge({ score, size = 200, label }: HealthGaugeProps) {
  const [progress, setProgress] = useState(0);
  const animatedScore = useCountUp(score, 1300);
  const color = healthColor(score);

  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress / 100);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setProgress(score));
    return () => cancelAnimationFrame(raf);
  }, [score]);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 1.3s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-5xl font-bold text-ink tabular-nums">
          {Math.round(animatedScore)}
        </span>
        <span className="text-xs font-semibold uppercase tracking-widest" style={{ color }}>
          {label ?? 'Health'}
        </span>
      </div>
    </div>
  );
}
