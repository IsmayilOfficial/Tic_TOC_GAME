import React from 'react';
import { AvatarId, PlayerSymbol } from '../types/game';
import { AvatarIcon } from './GameLogo';
import { SymbolIcon } from './SymbolIcon';

interface PlayerCardProps {
  name: string;
  subtitle: string;
  symbol: PlayerSymbol;
  symbolColor: string;
  avatar: AvatarId;
  score: number;
  isActiveTurn: boolean;
  isWinner: boolean;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  name,
  subtitle,
  symbol,
  symbolColor,
  avatar,
  score,
  isActiveTurn,
  isWinner,
}) => {
  return (
    <section
      className={`glass-panel player-card ${
        isActiveTurn || isWinner ? 'is-active-turn' : ''
      }`}
      aria-label={`${name} card`}
    >
      <div className="player-card-header">
        <div className="player-identity">
          <div className="avatar-badge">
            <AvatarIcon avatar={avatar} color={symbolColor} size={22} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="player-name">{name}</div>
            <div className="player-sub">
              {isWinner
                ? 'Winner'
                : isActiveTurn
                ? 'Active turn'
                : subtitle}
            </div>
          </div>
        </div>
        <SymbolIcon symbol={symbol} color={symbolColor} size={28} glow={false} />
      </div>

      <div className="player-score-row">
        <span className="score-caption">Session wins</span>
        <span key={score} className="score-number score-pop">
          {score}
        </span>
      </div>
    </section>
  );
};
