import { useCallback, useEffect, useRef, useState } from 'react';
import type { MapToken } from '../api';
import {
  createMapSocket,
  getTokenId,
  isDiceRolledPayload,
  isTokenDeletedPayload,
  isTokenEventPayload,
} from '../services/socket';
import type { MapSocket } from '../services/socket';
import type { DiceRolledPayload } from '../services/socket';

export type MapSocketStatus =
  | 'offline'
  | 'connecting'
  | 'joining'
  | 'connected'
  | 'disconnected'
  | 'error';

interface MapSocketHandlers {
  onTokenCreated: (token: MapToken) => void;
  onTokenMoved: (token: MapToken) => void;
  onTokenDeleted: (tokenId: string) => void;
  onDiceRolled: (roll: DiceRolledPayload) => void;
}

interface UseMapSocketOptions extends MapSocketHandlers {
  campaignId: string;
  mapId: string;
  token: string | null;
  enabled: boolean;
}

interface MapSocketState {
  status: MapSocketStatus;
  error: string | null;
}

export function useMapSocket({
  campaignId,
  mapId,
  token,
  enabled,
  onTokenCreated,
  onTokenMoved,
  onTokenDeleted,
  onDiceRolled,
}: UseMapSocketOptions): MapSocketState & {
  socket: MapSocket | null;
  rollDice: (sides: number) => boolean;
} {
  const handlersRef = useRef<MapSocketHandlers>({
    onTokenCreated,
    onTokenMoved,
    onTokenDeleted,
    onDiceRolled,
  });
  const socketRef = useRef<MapSocket | null>(null);
  const [state, setState] = useState<MapSocketState>({
    status: 'offline',
    error: null,
  });

  handlersRef.current = {
    onTokenCreated,
    onTokenMoved,
    onTokenDeleted,
    onDiceRolled,
  };

  useEffect(() => {
    if (!enabled || !token) {
      socketRef.current = null;
      setState({ status: 'offline', error: null });
      return;
    }

    const socket: MapSocket = createMapSocket(token);
    socketRef.current = socket;
    const room = { campaignId, mapId };

    function joinMap() {
      setState({ status: 'joining', error: null });
      socket.emit('joinMap', room);
    }

    function handleMapJoined(payload: { campaignId: string; mapId: string }) {
      if (payload.campaignId === campaignId && payload.mapId === mapId) {
        setState({ status: 'connected', error: null });
      }
    }

    function handleTokenCreated(payload: unknown) {
      if (isTokenEventPayload(payload, campaignId, mapId)) {
        handlersRef.current.onTokenCreated(payload.token);
      }
    }

    function handleTokenMoved(payload: unknown) {
      if (isTokenEventPayload(payload, campaignId, mapId)) {
        handlersRef.current.onTokenMoved(payload.token);
      }
    }

    function handleTokenDeleted(payload: unknown) {
      if (isTokenDeletedPayload(payload, campaignId, mapId)) {
        handlersRef.current.onTokenDeleted(payload.tokenId);
      }
    }

    function handleDiceRolled(payload: unknown) {
      if (!isDiceRolledPayload(payload, campaignId)) return;
      handlersRef.current.onDiceRolled(payload);
    }

    function handleSocketError(error: Error) {
      setState({ status: 'error', error: error.message });
    }

    function handleServerException(payload: unknown) {
      const message =
        typeof payload === 'string'
          ? payload
          : typeof payload === 'object' &&
              payload !== null &&
              'message' in payload &&
              typeof payload.message === 'string'
            ? payload.message
            : 'Não foi possível entrar na sala do mapa.';
      setState({ status: 'error', error: message });
    }

    function handleDisconnect() {
      setState({ status: 'disconnected', error: null });
    }

    setState({ status: 'connecting', error: null });
    socket.on('connect', joinMap);
    socket.on('mapJoined', handleMapJoined);
    socket.on('TokenCreated', handleTokenCreated);
    socket.on('TokenMoved', handleTokenMoved);
    socket.on('TokenDeleted', handleTokenDeleted);
    socket.on('diceRolled', handleDiceRolled);
    socket.on('connect_error', handleSocketError);
    socket.on('exception', handleServerException);
    socket.on('disconnect', handleDisconnect);
    socket.connect();

    return () => {
      socketRef.current = null;
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [campaignId, enabled, mapId, token]);

  const rollDice = useCallback(
    (sides: number): boolean => {
      const socket = socketRef.current;
      if (!socket?.connected) return false;

      socket.emit('rollDice', {
        campaignId,
        mapId,
        sides,
        count: 1,
        modifier: 0,
      });
      return true;
    },
    [campaignId, mapId],
  );

  return { ...state, socket: socketRef.current, rollDice };
}

export function upsertToken(
  current: MapToken[],
  changedToken: MapToken,
): MapToken[] {
  const changedId = getTokenId(changedToken);
  if (!changedId) return current;

  const index = current.findIndex((token) => getTokenId(token) === changedId);
  if (index === -1) return [...current, changedToken];

  const next = [...current];
  next[index] = changedToken;
  return next;
}
