import React from 'react';
import { PlayerSymbol } from '../types/game';

interface SymbolIconProps {
  symbol: PlayerSymbol;
  color: string;
  size?: number;
  ghost?: boolean;
  glow?: boolean;
}

export const SymbolIcon: React.FC<SymbolIconProps> = ({
  symbol,
  color,
  size = 56,
  ghost = false,
  glow = true,
}) => {
  const filterStyle =
    glow && !ghost ? `drop-shadow(0 0 10px ${color}66)` : undefined;

  if (symbol === 'O') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        className={`symbol-svg ${ghost ? 'cell-ghost' : ''}`}
        style={{ filter: filterStyle }}
        aria-hidden="true"
      >
        <circle
          cx="50"
          cy="50"
          r="34"
          stroke={color}
          strokeWidth="10.5"
          strokeLinecap="round"
          className={ghost ? undefined : 'symbol-stroke-o'}
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={`symbol-svg ${ghost ? 'cell-ghost' : ''}`}
      style={{ filter: filterStyle }}
      aria-hidden="true"
    >
      <line
        x1="22"
        y1="22"
        x2="78"
        y2="78"
        stroke={color}
        strokeWidth="10.5"
        strokeLinecap="round"
        className={ghost ? undefined : 'symbol-stroke-x-1'}
      />
      <line
        x1="78"
        y1="22"
        x2="22"
        y2="78"
        stroke={color}
        strokeWidth="10.5"
        strokeLinecap="round"
        className={ghost ? undefined : 'symbol-stroke-x-2'}
      />
    </svg>
  );
};
