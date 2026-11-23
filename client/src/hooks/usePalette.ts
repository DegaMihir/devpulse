import { useMemo } from 'react';
import { useTheme } from '../context/ThemeContext';

export interface ChartPalette {
  text: string;
  muted: string;
  grid: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  cursor: string;
  series: string[];
}

/** Concrete chart colors for the active theme (Recharts needs hex/rgb values). */
export function usePalette(): ChartPalette {
  const { theme } = useTheme();
  return useMemo(() => (theme === 'dark' ? darkPalette : lightPalette), [theme]);
}

const darkPalette: ChartPalette = {
  text: '#EDEDF2',
  muted: '#8E8EA0',
  grid: 'rgba(255,255,255,0.07)',
  tooltipBg: '#1A1A2C',
  tooltipBorder: 'rgba(255,255,255,0.12)',
  tooltipText: '#EDEDF2',
  cursor: 'rgba(255,255,255,0.12)',
  series: ['#8B5CF6', '#22D3EE', '#34D399', '#FBBF24', '#FB7185', '#A78BFA', '#38BDF8', '#F472B6'],
};

const lightPalette: ChartPalette = {
  text: '#18181B',
  muted: '#71717A',
  grid: 'rgba(17,16,24,0.08)',
  tooltipBg: '#FFFFFF',
  tooltipBorder: 'rgba(17,16,24,0.12)',
  tooltipText: '#18181B',
  cursor: 'rgba(17,16,24,0.12)',
  series: ['#7C3AED', '#0891B2', '#059669', '#D97706', '#E11D48', '#8B5CF6', '#0284C7', '#DB2777'],
};
