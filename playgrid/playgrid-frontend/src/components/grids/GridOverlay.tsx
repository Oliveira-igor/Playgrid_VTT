import type { CSSProperties } from 'react';
import './GridOverlay.scss';

interface GridOverlayProps {
  enabled: boolean;
  size: number;
  opacity: number;
}

type GridStyle = CSSProperties & {
  '--grid-cell-size': string;
  '--grid-opacity': number;
};

export default function GridOverlay({
  enabled,
  size,
  opacity,
}: GridOverlayProps) {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="grid-overlay"
      style={
        {
          '--grid-cell-size': `${size}px`,
          '--grid-opacity': opacity / 100,
        } as GridStyle
      }
    />
  );
}
