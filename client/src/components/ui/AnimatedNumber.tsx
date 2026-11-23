import { useCountUp } from '../../utils/countup';

interface AnimatedNumberProps {
  value: number;
  formatter?: (value: number) => string;
  duration?: number;
  className?: string;
}

/** Renders a number with a count-up entrance animation. */
export function AnimatedNumber({ value, formatter, duration = 900, className }: AnimatedNumberProps) {
  const animated = useCountUp(value, duration);
  const format = formatter ?? ((v: number) => v.toLocaleString());
  return <span className={className}>{format(Math.round(animated))}</span>;
}
