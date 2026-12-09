import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  ApiError,
  deleteToken,
  getCampaign,
  getCampaignCharacters,
  getMap,
  getMapTokens,
  getProfile,
  updateToken,
} from '../../api';
import type { MapDetails, MapToken } from '../../api';
import BattleMap from '../../components/BattleMap/BattleMap';
import ChatPanel from '../../components/chat/ChatPanel';
import DiceOverlay from '../../components/dice/DiceOverlay';
import UploadTokenModal from '../../components/uploads/UploadTokenModal';
import { getTokenId } from '../../services/socket';
import type { DiceRolledPayload } from '../../services/socket';
import { upsertToken, useMapSocket } from '../../hooks/useMapSocket';
import './MapView.scss';

const TOKEN_KEY = 'playgrid_access_token';

export default function MapViewPage() {
  const { campaignId = '', mapId = '' } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem(TOKEN_KEY);
  const [map, setMap] = useState<MapDetails | null>(null);
  const [tokens, setTokens] = useState<MapToken[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [gridEnabled, setGridEnabled] = useState(false);
  const [gridOpacity, setGridOpacity] = useState(45);
  const [gridSize, setGridSize] = useState(50);
  const [diceRoll, setDiceRoll] = useState<DiceRolledPayload | null>(null);
  const [isGM, setIsGM] = useState(false);
  const [myCharacterId, setMyCharacterId] = useState('');
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!token || !campaignId || !mapId) return;

    let active = true;
    setIsLoading(true);
    setError(null);
    setMap(null);
    setTokens([]);
    setSelectedTokenId(null);

    Promise.all([
      getMap(token, campaignId, mapId),
      getMapTokens(token, campaignId, mapId),
      getCampaign(token, campaignId),
      getProfile(token),
      getCampaignCharacters(token, campaignId),
    ])
      .then(([mapDetails, mapTokens, campaign, profile, campaignCharacters]) => {
        if (!active) return;
        setMap(mapDetails);
        setTokens(mapTokens);
        setIsGM(campaign.owner === profile.userId);
        const myCharacter = campaignCharacters.find(
          (entry) => entry.playerId === profile.userId,
        )?.character;
        setMyCharacterId(myCharacter?.id ?? myCharacter?._id ?? '');
        setGridSize(mapDetails.gridSize);
      })
      .catch((requestError: unknown) => {
        if (!active) return;

        if (requestError instanceof ApiError && requestError.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          navigate('/', { replace: true });
          return;
        }

        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Não foi possível carregar o mapa.',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [campaignId, mapId, navigate, reloadKey, token]);

  const handleTokenCreated = useCallback((createdToken: MapToken) => {
    setTokens((current) => upsertToken(current, createdToken));
  }, []);

  const handleTokenMoved = useCallback((movedToken: MapToken) => {
    setTokens((current) => upsertToken(current, movedToken));
  }, []);

  const handleTokenDeleted = useCallback((deletedId: string) => {
    setTokens((current) =>
      current.filter((currentToken) => getTokenId(currentToken) !== deletedId),
    );
  }, []);

  const handleDiceRolled = useCallback((roll: DiceRolledPayload) => {
    setDiceRoll(roll);
  }, []);

  const handleMoveToken = useCallback(
    async (tokenToMove: MapToken, x: number, y: number) => {
      const tokenId = getTokenId(tokenToMove);
      const canMove =
        isGM ||
        Boolean(myCharacterId && tokenToMove.characterId === myCharacterId);
      if (!token || !tokenId || !canMove) return;
      setActionError('');
      try {
        const movedToken = await updateToken(token, campaignId, mapId, tokenId, {
          x,
          y,
        });
        setTokens((current) => upsertToken(current, movedToken));
      } catch (requestError) {
        setActionError(
          requestError instanceof Error
            ? requestError.message
            : 'Não foi possível mover o token.',
        );
      }
    },
    [campaignId, isGM, mapId, myCharacterId, token],
  );

  async function handleDeleteSelectedToken() {
    if (!token || !selectedTokenId || !isGM) return;
    setActionError('');
    try {
      await deleteToken(token, campaignId, mapId, selectedTokenId);
      setTokens((current) =>
        current.filter(
          (currentToken) => getTokenId(currentToken) !== selectedTokenId,
        ),
      );
      setSelectedTokenId(null);
    } catch (requestError) {
      setActionError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível excluir o token.',
      );
    }
  }

  const socketState = useMapSocket({
    campaignId,
    mapId,
    token,
    enabled: Boolean(map && !isLoading && !error),
    onTokenCreated: handleTokenCreated,
    onTokenMoved: handleTokenMoved,
    onTokenDeleted: handleTokenDeleted,
    onDiceRolled: handleDiceRolled,
  });

  if (!token) return <Navigate replace to="/" />;

  return (
    <main className="map-view-page">
      <header className="map-view-header">
        <Link aria-label="Voltar para campanhas" className="map-back-link" to="/dashboard">
          <span aria-hidden="true">←</span>
          <span>Campanhas</span>
        </Link>

        <div className="map-view-brand">
          <img alt="" src="/playgrid-logo.png" />
          <span>PLAYGRID</span>
        </div>

        <div
          className={`map-socket-status is-${socketState.status}`}
          title={socketState.error ?? 'Estado da conexão em tempo real'}
          role="status"
        >
          <span className="map-socket-indicator" />
          <span>
            {socketState.status === 'connected'
              ? 'AO VIVO'
              : socketState.status === 'joining'
                ? 'ENTRANDO NA MESA'
                : socketState.status === 'connecting'
                  ? 'CONECTANDO'
                  : socketState.status === 'error'
                    ? 'SEM TEMPO REAL'
                    : 'DESCONECTADO'}
          </span>
        </div>
      </header>

      {isLoading ? (
        <section className="map-view-state" role="status">
          <span className="loading-orb" />
          <p>Carregando mapa e tokens...</p>
        </section>
      ) : error || !map ? (
        <section className="map-view-state map-view-error" role="alert">
          <span className="map-error-icon">!</span>
          <h1>Não foi possível abrir o mapa</h1>
          <p>{error ?? 'Mapa não encontrado.'}</p>
          <button
            className="map-retry-button"
            onClick={() => setReloadKey((current) => current + 1)}
            type="button"
          >
            Tentar novamente
          </button>
        </section>
      ) : (
        <>
          <section className="map-details-bar" aria-label="Informações do mapa">
            <div className="map-details-heading">
              <span className="map-details-eyebrow">MESA DE AVENTURA</span>
              <h1>{map.name}</h1>
              {map.description && <p>{map.description}</p>}
            </div>
            <div className="map-dimensions" aria-label="Dimensões do mapa">
              <span>
                <strong>{map.width}</strong> px
              </span>
              <span className="map-dimension-separator">×</span>
              <span>
                <strong>{map.height}</strong> px
              </span>
              <span className="map-grid-size">GRADE {map.gridSize}px</span>
            </div>
            <div className="map-grid-controls" aria-label="Controles da grade">
              <label className="map-grid-toggle">
                <input
                  checked={gridEnabled}
                  onChange={(event) => setGridEnabled(event.target.checked)}
                  type="checkbox"
                />
                <span>Sobrepor grade</span>
              </label>
              <label className="map-grid-slider">
                <span>Opacidade {gridOpacity}%</span>
                <input
                  aria-label="Opacidade da grade"
                  disabled={!gridEnabled}
                  max={100}
                  min={0}
                  onChange={(event) => setGridOpacity(Number(event.target.value))}
                  type="range"
                  value={gridOpacity}
                />
              </label>
              <label className="map-grid-slider">
                <span>Tamanho {gridSize}px</span>
                <input
                  aria-label="Tamanho da grade"
                  disabled={!gridEnabled}
                  max={128}
                  min={16}
                  onChange={(event) => setGridSize(Number(event.target.value))}
                  step={1}
                  type="range"
                  value={gridSize}
                />
              </label>
            </div>
          </section>

          <div className="map-workspace">
            <section className="map-canvas-area" aria-label="Canvas de batalha">
              <BattleMap
                canMoveToken={(mapToken) =>
                  isGM ||
                  Boolean(
                    myCharacterId &&
                      mapToken.characterId === myCharacterId,
                  )
                }
                gridEnabled={gridEnabled}
                gridOpacity={gridOpacity}
                gridSize={gridSize}
                interactionLocked={false}
                map={map}
                onMoveToken={handleMoveToken}
                onSelectToken={setSelectedTokenId}
                selectedTokenId={selectedTokenId}
                tokens={tokens}
              />
              {isGM && (
                <div className="map-token-actions">
                  <button
                    className="map-token-action-primary"
                    onClick={() => setIsUploadOpen(true)}
                    type="button"
                  >
                    + Token
                  </button>
                  <button
                    disabled={!selectedTokenId}
                    onClick={handleDeleteSelectedToken}
                    type="button"
                  >
                    Excluir selecionado
                  </button>
                </div>
              )}
              {actionError && (
                <p className="map-action-error" role="alert">{actionError}</p>
              )}
              <DiceOverlay
                connected={socketState.status === 'connected'}
                event={diceRoll}
                onRoll={socketState.rollDice}
              />
              <div className="map-token-count">
                {tokens.length} {tokens.length === 1 ? 'TOKEN' : 'TOKENS'}
              </div>
            </section>
            <ChatPanel
              campaignId={campaignId}
              socket={socketState.socket}
              token={token}
            />
          </div>
        </>
      )}
      {isUploadOpen && map && token && (
        <UploadTokenModal
          campaignId={campaignId}
          mapHeight={map.height}
          mapId={mapId}
          mapWidth={map.width}
          onClose={() => setIsUploadOpen(false)}
          onCreated={(createdToken) => {
            setTokens((current) => upsertToken(current, createdToken));
            setIsUploadOpen(false);
          }}
          token={token}
        />
      )}
    </main>
  );
}
