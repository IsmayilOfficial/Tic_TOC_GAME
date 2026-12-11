import React from 'react';
import { AvatarId } from '../types/game';

export const GameLogo: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    fill="none"
    aria-hidden="true"
  >
    <rect
      x="2"
      y="2"
      width="32"
      height="32"
      rx="9"
      fill="var(--bg-control)"
      stroke="var(--border-strong)"
      strokeWidth="1.5"
    />
    <path
      d="M14 7V29M22 7V29M7 14H29M7 22H29"
      stroke="var(--border-subtle)"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M8.5 8.5L12 12M12 8.5L8.5 12"
      stroke="var(--accent-primary)"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <circle
      cx="25.5"
      cy="25.5"
      r="2.2"
      stroke="var(--accent-secondary)"
      strokeWidth="2.1"
    />
    <path
      d="M16 16L20 20M20 16L16 20"
      stroke="var(--accent-primary)"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
  </svg>
);

export const AvatarIcon: React.FC<{
  avatar: AvatarId;
  color?: string;
  size?: number;
}> = ({ avatar, color = 'currentColor', size = 20 }) => {
  switch (avatar) {
    case 'bolt':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M13 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13 2Z"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'shield':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3L4.5 6.2V11.8C4.5 16.5 7.7 20.5 12 21.8C16.3 20.5 19.5 16.5 19.5 11.8V6.2L12 3Z"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'crown':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M3.5 18H20.5L19 7.5L14.5 12L12 5.5L9.5 12L5 7.5L3.5 18Z"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'orbit':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="3" stroke={color} strokeWidth="2" />
          <ellipse
            cx="12"
            cy="12"
            rx="9"
            ry="4"
            transform="rotate(-30 12 12)"
            stroke={color}
            strokeWidth="1.8"
          />
        </svg>
      );
    case 'cpu':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="6.5"
            y="6.5"
            width="11"
            height="11"
            rx="2.5"
            stroke={color}
            strokeWidth="2"
          />
          <path
            d="M9.5 3V6.5M14.5 3V6.5M9.5 17.5V21M14.5 17.5V21M3 9.5H6.5M3 14.5H6.5M17.5 9.5H21M17.5 14.5H21"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};
