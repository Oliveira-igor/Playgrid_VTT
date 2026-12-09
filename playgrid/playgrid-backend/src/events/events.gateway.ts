import { Logger, NotFoundException } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server } from 'socket.io';
import { authenticateSocket, AuthenticatedSocket } from '../common/socket-auth';
import { MapsService } from '../modules/maps/maps.service';
import { DiceRollDocument } from '../modules/dice/schemas/dice-roll.schema';
import { TokenDocument } from '../modules/tokens/schemas/token.schema';
import { campaignRoom, mapRoom } from '../common/socket-rooms';

interface MapRoomRequest {
  campaignId: string;
  mapId: string;
}

@WebSocketGateway({ cors: { origin: '*' } })
export class EventsGateway {
  private readonly logger = new Logger(EventsGateway.name);

  @WebSocketServer()
  private server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly mapsService: MapsService,
  ) {}

  handleConnection(client: AuthenticatedSocket): void {
    if (!authenticateSocket(client, this.jwtService)) {
      this.logger.warn(
        'Socket.IO client disconnected: JWT required or invalid',
      );
      client.disconnect(true);
    }
  }

  @SubscribeMessage('joinMap')
  async joinMap(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: MapRoomRequest,
  ) {
    const user = client.data.user;
    if (!user || !isMapRoomRequest(data)) {
      throw new WsException('Autenticação e IDs válidos são obrigatórios');
    }

    try {
      await this.mapsService.findOne(data.mapId, data.campaignId, user.sub);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new WsException('Mapa não encontrado ou acesso negado');
      }
      throw error;
    }

    await client.join([mapRoom(data.mapId), campaignRoom(data.campaignId)]);
    return {
      event: 'mapJoined',
      data: { campaignId: data.campaignId, mapId: data.mapId },
    };
  }

  @SubscribeMessage('leaveMap')
  async leaveMap(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: MapRoomRequest,
  ) {
    if (!client.data.user || !isMapRoomRequest(data)) {
      throw new WsException('Autenticação e IDs válidos são obrigatórios');
    }

    await client.leave(mapRoom(data.mapId));
    await client.leave(campaignRoom(data.campaignId));
    return {
      event: 'mapLeft',
      data: { campaignId: data.campaignId, mapId: data.mapId },
    };
  }

  emitTokenCreated(
    campaignId: string,
    mapId: string,
    token: TokenDocument,
  ): void {
    this.server
      .to(mapRoom(mapId))
      .emit('TokenCreated', { campaignId, mapId, token: token.toJSON() });
  }

  emitTokenMoved(
    campaignId: string,
    mapId: string,
    token: TokenDocument,
  ): void {
    this.server
      .to(mapRoom(mapId))
      .emit('TokenMoved', { campaignId, mapId, token: token.toJSON() });
  }

  emitTokenDeleted(campaignId: string, mapId: string, tokenId: string): void {
    this.server
      .to(mapRoom(mapId))
      .emit('TokenDeleted', { campaignId, mapId, tokenId });
  }

  emitDiceRolled(
    campaignId: string,
    mapId: string,
    roll: DiceRollDocument,
    startedAt: number,
    username: string,
    characterName?: string | null,
  ): void {
    this.server.to(campaignRoom(campaignId)).emit('diceRolled', {
      campaignId,
      mapId,
      username,
      characterName: characterName ?? undefined,
      roll: roll.toJSON(),
      startedAt,
    });
  }
}

function isMapRoomRequest(value: unknown): value is MapRoomRequest {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const request = value as Partial<MapRoomRequest>;
  return (
    typeof request.campaignId === 'string' &&
    /^[\da-f]{24}$/i.test(request.campaignId) &&
    typeof request.mapId === 'string' &&
    /^[\da-f]{24}$/i.test(request.mapId)
  );
}
