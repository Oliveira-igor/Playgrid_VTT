import { useEffect, useState } from 'react';
import type { DiceRolledPayload } from '../../services/socket';
import DiceAnimation from './DiceAnimation';
import { diceAssets } from './diceAssets';
import './DiceAnimation.scss';
import './DiceOverlay.scss';

const availableDice = [4, 6, 8, 10, 12, 20] as const;
const animationDuration = 2100;

interface DiceOverlayProps {
  event: DiceRolledPayload | null;
  connected: boolean;
  onRoll: (sides: number) => boolean;
}

export default function DiceOverlay({
  event,
  connected,
  onRoll,
}: DiceOverlayProps) {
  const [activeEvent, setActiveEvent] = useState<DiceRolledPayload | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isAwaitingRoll, setIsAwaitingRoll] = useState(false);
  const [rollError, setRollError] = useState('');
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!event) return;

    setIsAwaitingRoll(false);
    setActiveEvent(event);
    setRollError('');
    const elapsed = Math.max(0, Date.now() - event.startedAt);
    setElapsedMs(elapsed);
    setIsAnimating(elapsed < animationDuration);

    const finishTimer = window.setTimeout(
      () => setIsAnimating(false),
      Math.max(0, animationDuration - elapsed),
    );
    const dismissTimer = window.setTimeout(
      () => setActiveEvent(null),
      Math.max(0, animationDuration + 4000 - elapsed),
    );

    return () => {
      window.clearTimeout(finishTimer);
      window.clearTimeout(dismissTimer);
    };
  }, [event]);

  useEffect(() => {
    if (!isAwaitingRoll) return;

    const timeout = window.setTimeout(() => {
      setIsAwaitingRoll(false);
      setRollError('A rolagem não recebeu resposta. Verifique a conexão.');
    }, 8000);
    return () => window.clearTimeout(timeout);
  }, [isAwaitingRoll]);

  function handleRoll(sides: number) {
    if (!connected) {
      setRollError('Conecte-se à mesa para rolar os dados.');
      return;
    }

    if (!onRoll(sides)) {
      setRollError('A conexão com a mesa foi interrompida. Tente novamente.');
      return;
    }

    setRollError('');
    setIsAwaitingRoll(true);
  }

  return (
    <>
      {activeEvent && (
        <div
          aria-live="polite"
          className={`dice-roll-shield${isAnimating ? ' is-animating' : ' is-settled'}`}
        >
          <DiceAnimation
            elapsedMs={elapsedMs}
            isAnimating={isAnimating}
            key={
              activeEvent.roll.id ??
              activeEvent.roll._id ??
              `${activeEvent.startedAt}-${activeEvent.roll.total}-${activeEvent.roll.notation}`
            }
            roll={activeEvent.roll}
          />
        </div>
      )}

      <div className="dice-toolbar" aria-label="Rolar dados">
        <span className="dice-toolbar-label">ROLAR</span>
        <div className="dice-toolbar-buttons">
          {availableDice.map((sides) => (
            <button
              aria-label={`Rolar D${sides}`}
              className="dice-toolbar-button"
              disabled={!connected || isAnimating || isAwaitingRoll}
              key={sides}
              onClick={() => handleRoll(sides)}
              title={`Rolar D${sides}`}
              type="button"
            >
              <img alt="" draggable={false} src={diceAssets[sides]} />
              <span>D{sides}</span>
            </button>
          ))}
        </div>
        {rollError && (
          <span className="dice-toolbar-error" role="alert">
            {rollError}
          </span>
        )}
      </div>
    </>
  );
}
