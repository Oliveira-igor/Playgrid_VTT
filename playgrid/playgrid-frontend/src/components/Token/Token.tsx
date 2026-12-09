import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { MapToken } from '../../api';
import { useBundledAssetUrl } from '../../hooks/useBundledAssetUrl';
import './Token.scss';

interface TokenProps {
  token: MapToken;
  mapWidth: number;
  mapHeight: number;
  gridSize: number;
  selected: boolean;
  interactionLocked: boolean;
  canMove: boolean;
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
}

type TokenStyle = CSSProperties & {
  '--token-size': string;
  '--token-rotation': string;
};

export default function Token({
  token,
  mapWidth,
  mapHeight,
  gridSize,
  selected,
  interactionLocked,
  canMove,
  onSelect,
  onMove,
}: TokenProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
  const dragPositionRef = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    surface: HTMLElement;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const imageUrl = useBundledAssetUrl(token.imageUrl, 'tokens');

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  const position = dragPosition ?? token;
  const style: TokenStyle = {
    left: `${(position.x / mapWidth) * 100}%`,
    top: `${(position.y / mapHeight) * 100}%`,
    '--token-size': `${((token.size * gridSize) / mapWidth) * 100}%`,
    '--token-rotation': `${token.rotation}deg`,
  };

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!canMove || interactionLocked || event.button !== 0) return;
    const surface = event.currentTarget.parentElement;
    if (!surface) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      surface,
      offsetX: event.clientX - bounds.left,
      offsetY: event.clientY - bounds.top,
    };
    dragPositionRef.current = { x: token.x, y: token.y };
    setDragPosition(dragPositionRef.current);
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const bounds = drag.surface.getBoundingClientRect();
    const nextPosition = {
      x: clamp(
        ((event.clientX - bounds.left - drag.offsetX) / bounds.width) * mapWidth,
        0,
        mapWidth,
      ),
      y: clamp(
        ((event.clientY - bounds.top - drag.offsetY) / bounds.height) * mapHeight,
        0,
        mapHeight,
      ),
    };
    dragPositionRef.current = nextPosition;
    setDragPosition(nextPosition);
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    const nextPosition = dragPositionRef.current;
    dragPositionRef.current = null;
    setDragPosition(null);
    if (
      nextPosition &&
      (Math.round(nextPosition.x) !== token.x ||
        Math.round(nextPosition.y) !== token.y)
    ) {
      onMove(Math.round(nextPosition.x), Math.round(nextPosition.y));
    }
  }

  function handlePointerCancel(event: ReactPointerEvent<HTMLButtonElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    dragPositionRef.current = null;
    setDragPosition(null);
  }

  return (
    <button
      aria-pressed={selected}
      className={`battle-token${selected ? ' is-selected' : ''}${canMove ? ' is-draggable' : ''}`}
      disabled={interactionLocked}
      onClick={onSelect}
      onPointerCancel={handlePointerCancel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      type="button"
      style={style}
      title={token.name}
    >
      {imageFailed ? (
        <span className="battle-token-fallback">
          {token.name.slice(0, 1).toUpperCase()}
        </span>
      ) : (
        <img
          alt=""
          draggable={false}
          onError={() => setImageFailed(true)}
          src={imageUrl}
        />
      )}
      <span className="battle-token-tooltip">{token.name}</span>
    </button>
  );
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}
