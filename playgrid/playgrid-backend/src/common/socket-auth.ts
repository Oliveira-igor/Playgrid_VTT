import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';
import { JwtPayload } from '../modules/auth/auth/jwt-payload.interface';

export type AuthenticatedSocket = Socket & {
  data: {
    user?: JwtPayload;
  };
};

export function authenticateSocket(
  client: AuthenticatedSocket,
  jwtService: JwtService,
): JwtPayload | null {
  const token = getClientToken(client);
  if (!token) return null;

  let payload: unknown;
  try {
    payload = jwtService.verify<Record<string, unknown>>(token);
  } catch (error) {
    if (isJwtVerificationError(error)) return null;
    throw error;
  }

  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('sub' in payload) ||
    typeof payload.sub !== 'string' ||
    !('username' in payload) ||
    typeof payload.username !== 'string'
  ) {
    return null;
  }

  const user = { sub: payload.sub, username: payload.username };
  client.data.user = user;
  return user;
}

function getClientToken(client: Socket): string | null {
  const authToken = client.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.length > 0) {
    return authToken;
  }

  const authorization = client.handshake.headers.authorization;
  if (typeof authorization !== 'string') {
    return null;
  }

  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match?.[1] ?? null;
}

function isJwtVerificationError(error: unknown): boolean {
  return (
    error instanceof Error &&
    ['JsonWebTokenError', 'NotBeforeError', 'TokenExpiredError'].includes(
      error.name,
    )
  );
}
