import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../api';
import {
  isDiceRolledPayload,
  type MapSocket,
} from '../services/socket';

export type ChatEntry =
  | {
      type: 'message';
      id: string;
      username: string;
      characterName?: string;
      userId: string;
      message: string;
      createdAt: string;
    }
  | {
      type: 'roll';
      id: string;
      username: string;
      characterName?: string;
      notation: string;
      total: number;
      createdAt: string;
    };

interface UseChatSocketOptions {
  campaignId: string;
  socket: MapSocket | null;
  onEntry: (entry: ChatEntry) => void;
}

interface ChatSocketState {
  connected: boolean;
  joined: boolean;
  error: string | null;
}

export function toChatEntry(message: ChatMessage): ChatEntry {
  return {
    type: 'message',
    id: message.id ?? message._id ?? `${message.createdAt}-${message.userId}`,
    username: message.username,
    characterName: message.characterName,
    userId: message.userId,
    message: message.message,
    createdAt: message.createdAt,
  };
}

export function useChatSocket({
  campaignId,
  socket,
  onEntry,
}: UseChatSocketOptions) {
  const onEntryRef = useRef(onEntry);
  const seenRollsRef = useRef(new Set<string>());
  const [state, setState] = useState<ChatSocketState>({
    connected: false,
    joined: false,
    error: null,
  });
  onEntryRef.current = onEntry;

  useEffect(() => {
    if (!socket || !campaignId) {
      setState({ connected: false, joined: false, error: null });
      return;
    }
    const activeSocket = socket;

    let joined = false;
    setState({
      connected: activeSocket.connected,
      joined: false,
      error: null,
    });

    function joinChat() {
      joined = false;
      setState({ connected: true, joined: false, error: null });
      activeSocket.emit('joinChat', { campaignId });
    }

    function handleChatJoined(payload: unknown) {
      if (
        isRecord(payload) &&
        payload.campaignId === campaignId
      ) {
        joined = true;
        setState({ connected: true, joined: true, error: null });
      }
    }

    function handleMessage(payload: unknown) {
      if (!isChatMessage(payload, campaignId)) return;
      onEntryRef.current(toChatEntry(payload));
    }

    function handleDiceRolled(payload: unknown) {
      if (!isDiceRolledPayload(payload, campaignId)) return;
      const key =
        payload.roll.id ??
        payload.roll._id ??
        `${payload.startedAt}-${payload.roll.notation}-${payload.roll.total}`;
      if (seenRollsRef.current.has(key)) return;
      seenRollsRef.current.add(key);
      if (seenRollsRef.current.size > 100) {
        const oldest = seenRollsRef.current.values().next().value;
        if (oldest) seenRollsRef.current.delete(oldest);
      }

      onEntryRef.current({
        type: 'roll',
        id: `roll-${key}`,
        username: payload.username,
        characterName: payload.characterName,
        notation: payload.roll.notation,
        total: payload.roll.total,
        createdAt: new Date(payload.startedAt).toISOString(),
      });
    }

    function handleDisconnect() {
      joined = false;
      setState({ connected: false, joined: false, error: null });
    }

    function handleError(payload: unknown) {
      const message =
        typeof payload === 'string'
          ? payload
          : isRecord(payload) && typeof payload.message === 'string'
            ? payload.message
            : 'Não foi possível participar do chat.';
      setState({ connected: activeSocket.connected, joined: false, error: message });
    }

    activeSocket.on('connect', joinChat);
    activeSocket.on('chatJoined', handleChatJoined);
    activeSocket.on('messageReceived', handleMessage);
    activeSocket.on('diceRolled', handleDiceRolled);
    activeSocket.on('disconnect', handleDisconnect);
    activeSocket.on('exception', handleError);
    if (activeSocket.connected) joinChat();

    return () => {
      if (activeSocket.connected && joined) {
        activeSocket.emit('leaveChat', { campaignId });
      }
      activeSocket.off('connect', joinChat);
      activeSocket.off('chatJoined', handleChatJoined);
      activeSocket.off('messageReceived', handleMessage);
      activeSocket.off('diceRolled', handleDiceRolled);
      activeSocket.off('disconnect', handleDisconnect);
      activeSocket.off('exception', handleError);
    };
  }, [campaignId, socket]);

  const sendMessage = useCallback(
    (message: string): boolean => {
      if (!socket?.connected || !state.joined || !message.trim()) return false;
      socket.emit('sendMessage', { campaignId, message });
      return true;
    },
    [campaignId, socket, state.joined],
  );

  return { ...state, sendMessage };
}

function isChatMessage(
  value: unknown,
  campaignId: string,
): value is ChatMessage {
  return (
    isRecord(value) &&
    value.campaignId === campaignId &&
    typeof value.username === 'string' &&
    typeof value.userId === 'string' &&
    typeof value.message === 'string' &&
    typeof value.createdAt === 'string' &&
    (typeof value.id === 'string' || typeof value._id === 'string')
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
