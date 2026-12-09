import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import type { MapToken } from '../api';

export interface MapRoomPayload {
  campaignId: string;
  mapId: string;
}

export interface TokenEventPayload extends MapRoomPayload {
  token: MapToken;
}

export interface TokenDeletedPayload extends MapRoomPayload {
  tokenId: string;
}

export interface DiceRollResult {
  id?: string;
  _id?: string;
  count: number;
  sides: number;
  modifier: number;
  rolls: number[];
  total: number;
  notation: string;
}

export interface DiceRolledPayload extends MapRoomPayload {
  username: string;
  characterName?: string;
  roll: DiceRollResult;
  startedAt: number;
}

export type MapSocket = Socket;

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:3000';

export function createMapSocket(token: string): MapSocket {
  return io(SOCKET_URL, {
    auth: { token },
    autoConnect: false,
  });
}

export function isTokenEventPayload(
  value: unknown,
  campaignId: string,
  mapId: string,
): value is TokenEventPayload {
  if (!isRecord(value) || value.campaignId !== campaignId || value.mapId !== mapId) {
    return false;
  }

  const token = value.token;
  return (
    isRecord(token) &&
    (typeof token.id === 'string' || typeof token._id === 'string') &&
    typeof token.name === 'string' &&
    typeof token.imageUrl === 'string' &&
    typeof token.x === 'number' &&
    Number.isFinite(token.x) &&
    typeof token.y === 'number' &&
    Number.isFinite(token.y) &&
    typeof token.size === 'number' &&
    Number.isFinite(token.size) &&
    typeof token.rotation === 'number' &&
    Number.isFinite(token.rotation)
  );
}

export function isTokenDeletedPayload(
  value: unknown,
  campaignId: string,
  mapId: string,
): value is TokenDeletedPayload {
  return (
    isRecord(value) &&
    value.campaignId === campaignId &&
    value.mapId === mapId &&
    typeof value.tokenId === 'string'
  );
}

export function isDiceRolledPayload(
  value: unknown,
  campaignId: string,
): value is DiceRolledPayload {
  if (
    !isRecord(value) ||
    value.campaignId !== campaignId ||
    typeof value.mapId !== 'string' ||
    typeof value.username !== 'string' ||
    (value.characterName !== undefined &&
      typeof value.characterName !== 'string') ||
    typeof value.startedAt !== 'number' ||
    !Number.isFinite(value.startedAt) ||
    !isRecord(value.roll)
  ) {
    return false;
  }

  const roll = value.roll;
  return (
    typeof roll.sides === 'number' &&
    Number.isInteger(roll.sides) &&
    typeof roll.count === 'number' &&
    Number.isInteger(roll.count) &&
    typeof roll.modifier === 'number' &&
    Number.isInteger(roll.modifier) &&
    typeof roll.total === 'number' &&
    Number.isFinite(roll.total) &&
    typeof roll.notation === 'string' &&
    Array.isArray(roll.rolls) &&
    roll.rolls.every(
      (result) => typeof result === 'number' && Number.isInteger(result),
    )
  );
}

export function getTokenId(token: MapToken): string | undefined {
  return token.id ?? token._id;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
