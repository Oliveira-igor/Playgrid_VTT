import { useEffect, useState } from 'react';
import type { MapDetails, MapToken } from '../../api';
import { useBundledAssetUrl } from '../../hooks/useBundledAssetUrl';
import GridOverlay from '../grids/GridOverlay';
import Token from '../Token/Token';
import './BattleMap.scss';

interface BattleMapProps {
  map: MapDetails;
  tokens: MapToken[];
  gridEnabled: boolean;
  gridSize: number;
  gridOpacity: number;
  interactionLocked: boolean;
  canMoveToken: (token: MapToken) => boolean;
  selectedTokenId: string | null;
  onSelectToken: (tokenId: string | null) => void;
  onMoveToken: (token: MapToken, x: number, y: number) => void;
}

export default function BattleMap({
  map,
  tokens,
  gridEnabled,
  gridSize,
  gridOpacity,
  interactionLocked,
  canMoveToken,
  selectedTokenId,
  onSelectToken,
  onMoveToken,
}: BattleMapProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = useBundledAssetUrl(map.imageUrl, 'maps');

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  return (
    <div className="battle-map-stage">
      <div
        aria-label={`Mapa ${map.name}`}
        className="battle-map-surface"
        style={{ aspectRatio: `${map.width} / ${map.height}` }}
      >
        {imageFailed ? (
          <div className="battle-map-image-error" role="img" aria-label="Imagem do mapa indisponível">
            Imagem do mapa indisponível
          </div>
        ) : (
          <img
            alt={`Mapa ${map.name}`}
            className="battle-map-image"
            draggable={false}
            onError={() => setImageFailed(true)}
            src={imageUrl}
          />
        )}
        <GridOverlay
          enabled={gridEnabled}
          opacity={gridOpacity}
          size={gridSize}
        />
        {tokens.map((token) => (
          <Token
            gridSize={map.gridSize}
            interactionLocked={interactionLocked}
            canMove={canMoveToken(token)}
            key={token.id ?? token._id ?? `${token.name}-${token.x}-${token.y}`}
            mapHeight={map.height}
            mapWidth={map.width}
            onMove={(x, y) => onMoveToken(token, x, y)}
            onSelect={() => onSelectToken(token.id ?? token._id ?? null)}
            selected={selectedTokenId === (token.id ?? token._id)}
            token={token}
          />
        ))}
      </div>
    </div>
  );
}
