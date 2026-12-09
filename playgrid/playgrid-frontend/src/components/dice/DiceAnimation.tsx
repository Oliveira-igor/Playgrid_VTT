import type { CSSProperties } from 'react';
import type { DiceRollResult } from '../../services/socket';
import { diceAssets } from './diceAssets';

const animationDuration = 2100;

interface DiceAnimationProps {
  roll: DiceRollResult;
  elapsedMs: number;
  isAnimating: boolean;
}

type AnimationStyle = CSSProperties & {
  '--animation-delay': string;
};

export default function DiceAnimation({
  roll,
  elapsedMs,
  isAnimating,
}: DiceAnimationProps) {
  const dieImage = diceAssets[roll.sides];
  const style: AnimationStyle = {
    '--animation-delay': `-${Math.min(elapsedMs, animationDuration)}ms`,
  };

  return (
    <div
      aria-label={`Rolagem ${roll.notation}: resultado ${roll.total}`}
      className={`dice-animation${isAnimating ? ' is-rolling' : ' is-settled'}`}
      style={style}
      role="status"
    >
      <div className="dice-animation-heading">
        <span>{roll.notation}</span>
        <strong>{isAnimating ? 'ROLANDO...' : 'RESULTADO'}</strong>
      </div>
      <div className="dice-animation-die">
        {dieImage && <img alt="" draggable={false} src={dieImage} />}
      </div>
      <div className="dice-animation-result">{roll.total}</div>
      {roll.count > 1 && (
        <p className="dice-animation-breakdown">
          {roll.rolls.join(' + ')}
          {roll.modifier ? ` ${roll.modifier > 0 ? '+' : '−'} ${Math.abs(roll.modifier)}` : ''}
        </p>
      )}
    </div>
  );
}
