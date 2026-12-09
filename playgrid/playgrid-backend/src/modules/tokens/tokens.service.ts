import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EventsGateway } from '../../events/events.gateway';
import { MapsService } from '../maps/maps.service';
import { CharactersService } from '../characters/characters.service';
import { CampaignsService } from '../campaigns/campaigns.service';
import { Role } from '../campaigns/role.enum';
import { CreateTokenDto } from './dto/create-token.dto';
import { UpdateTokenDto } from './dto/update-token.dto';
import { Token, TokenDocument } from './schemas/token.schema';

@Injectable()
export class TokensService {
  constructor(
    @InjectModel(Token.name)
    private readonly tokenModel: Model<Token>,
    private readonly mapsService: MapsService,
    private readonly eventsGateway: EventsGateway,
    private readonly charactersService: CharactersService,
    private readonly campaignsService: CampaignsService,
  ) {}

  async findAll(
    campaignId: string,
    mapId: string,
    ownerId: string,
  ): Promise<TokenDocument[]> {
    await this.mapsService.findOne(mapId, campaignId, ownerId);
    return this.tokenModel.find({ map: mapId }).exec();
  }

  async findOne(
    id: string,
    campaignId: string,
    mapId: string,
    ownerId: string,
  ): Promise<TokenDocument> {
    await this.mapsService.findOne(mapId, campaignId, ownerId);
    const token = await this.tokenModel
      .findOne({ _id: id, map: mapId })
      .exec();
    if (!token) {
      throw new NotFoundException('Token não encontrado');
    }

    return token;
  }

  async create(
    campaignId: string,
    mapId: string,
    ownerId: string,
    data: CreateTokenDto,
  ): Promise<TokenDocument> {
    await this.mapsService.findOne(mapId, campaignId, ownerId);
    const character = data.characterId
      ? await this.charactersService.findAssignedCharacter(
          campaignId,
          data.characterId,
        )
      : null;
    const name = data.name?.trim() || character?.name;
    const imageUrl = character?.tokenImageUrl || data.imageUrl;
    if (!name || !imageUrl) {
      throw new BadRequestException(
        'Informe nome e imagem do token ou selecione um personagem com token',
      );
    }

    const token = await new this.tokenModel({
      ...data,
      name,
      imageUrl,
      characterId: character?._id,
      map: mapId,
    }).save();
    this.eventsGateway.emitTokenCreated(campaignId, mapId, token);
    return token;
  }

  async update(
    id: string,
    campaignId: string,
    mapId: string,
    ownerId: string,
    changes: UpdateTokenDto,
  ): Promise<TokenDocument> {
    await this.mapsService.findOne(mapId, campaignId, ownerId);
    const role = await this.campaignsService.getRole(campaignId, ownerId);
    const existingToken = await this.tokenModel
      .findOne({ _id: id, map: mapId })
      .exec();
    if (!existingToken) {
      throw new NotFoundException('Token não encontrado');
    }

    if (role === Role.PLAYER) {
      const fields = Object.keys(changes);
      if (fields.some((field) => field !== 'x' && field !== 'y')) {
        throw new ForbiddenException('Jogadores podem apenas mover seu token');
      }
      if (
        !existingToken.characterId ||
        !(await this.charactersService.isAssignedToPlayer(
          campaignId,
          existingToken.characterId.toString(),
          ownerId,
        ))
      ) {
        throw new ForbiddenException('Você só pode mover o token do seu personagem');
      }
    }

    const token = await this.tokenModel
      .findOneAndUpdate(
        { _id: id, map: mapId },
        { $set: changes },
        { new: true, runValidators: true },
      )
      .exec();
    if (!token) {
      throw new NotFoundException('Token não encontrado');
    }

    if (changes.x !== undefined || changes.y !== undefined) {
      this.eventsGateway.emitTokenMoved(campaignId, mapId, token);
    }

    return token;
  }

  async remove(
    id: string,
    campaignId: string,
    mapId: string,
    ownerId: string,
  ): Promise<void> {
    await this.mapsService.findOne(mapId, campaignId, ownerId);
    const token = await this.tokenModel
      .findOneAndDelete({ _id: id, map: mapId })
      .exec();
    if (!token) {
      throw new NotFoundException('Token não encontrado');
    }

    this.eventsGateway.emitTokenDeleted(campaignId, mapId, id);
  }
}
