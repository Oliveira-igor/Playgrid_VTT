import { NotFoundException } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WsException,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { EventsGateway } from '../../events/events.gateway';
import { MapsService } from '../maps/maps.service';
import { CharactersService } from '../characters/characters.service';
import { RollDiceDto } from './dto/roll-dice.dto';
import { DiceService } from './dice.service';
import {
  authenticateSocket,
  AuthenticatedSocket,
} from '../../common/socket-auth';

interface MapDiceRollDto extends RollDiceDto {
  campaignId: string;
  mapId: string;
}

@WebSocketGateway({ cors: { origin: '*' } })
export class DiceGateway {
  constructor(
    private readonly jwtService: JwtService,
    private readonly diceService: DiceService,
    private readonly mapsService: MapsService,
    private readonly eventsGateway: EventsGateway,
    private readonly charactersService: CharactersService,
  ) {}

  handleConnection(client: AuthenticatedSocket): void {
    if (!authenticateSocket(client, this.jwtService)) {
      client.disconnect(true);
    }
  }

  @SubscribeMessage('rollDice')
  async rollDice(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() input: MapDiceRollDto,
  ) {
    const user = client.data.user;
    if (!user || !isMapDiceRoll(input)) {
      throw new WsException('Autenticação e IDs válidos são obrigatórios');
    }

    try {
      await this.mapsService.findOne(input.mapId, input.campaignId, user.sub);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new WsException('Mapa não encontrado ou acesso negado');
      }
      throw error;
    }

    const characterName = await this.charactersService.getSelectedCharacterName(
      input.campaignId,
      user.sub,
    );
    const roll = await this.diceService.roll(user.sub, input);
    this.eventsGateway.emitDiceRolled(
      input.campaignId,
      input.mapId,
      roll,
      Date.now(),
      user.username,
      characterName,
    );

    return { event: 'rollDice', data: `Resultado: ${roll.total}` };
  }
}

function isMapDiceRoll(value: unknown): value is MapDiceRollDto {
  if (typeof value !== 'object' || value === null) return false;

  const request = value as Partial<MapDiceRollDto>;
  return (
    typeof request.campaignId === 'string' &&
    /^[\da-f]{24}$/i.test(request.campaignId) &&
    typeof request.mapId === 'string' &&
    /^[\da-f]{24}$/i.test(request.mapId)
  );
}
