import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { EventsGateway } from '../../events/events.gateway';
import { MapsService } from '../maps/maps.service';
import { CharactersService } from '../characters/characters.service';
import { CampaignsService } from '../campaigns/campaigns.service';
import { Role } from '../campaigns/role.enum';
import { Token } from './schemas/token.schema';
import { TokensService } from './tokens.service';

class TokenModelStub {
  static find = jest.fn();
  static findOne = jest.fn();
  static findOneAndUpdate = jest.fn();
  static findOneAndDelete = jest.fn();
  static saveDocument = jest.fn();

  constructor(readonly data: Record<string, unknown>) {}

  save() {
    return TokenModelStub.saveDocument(this.data);
  }
}

describe('TokensService', () => {
  let service: TokensService;
  const campaignId = '64b64c2f531e88a4a8f3c001';
  const mapId = '64b64c2f531e88a4a8f3c002';
  const tokenId = '64b64c2f531e88a4a8f3c003';
  const ownerId = '64b64c2f531e88a4a8f3c004';
  let tokenModel: typeof TokenModelStub;
  let mapsService: { findOne: jest.Mock };
  let charactersService: {
    findAssignedCharacter: jest.Mock;
    isAssignedToPlayer: jest.Mock;
  };
  let campaignsService: { getRole: jest.Mock };
  let eventsGateway: {
    emitTokenCreated: jest.Mock;
    emitTokenMoved: jest.Mock;
    emitTokenDeleted: jest.Mock;
  };

  beforeEach(async () => {
    tokenModel = TokenModelStub;
    tokenModel.find.mockReset();
    tokenModel.findOne.mockReset();
    tokenModel.findOneAndUpdate.mockReset();
    tokenModel.findOneAndDelete.mockReset();
    tokenModel.saveDocument.mockReset();
    mapsService = { findOne: jest.fn().mockResolvedValue({}) };
    charactersService = {
      findAssignedCharacter: jest.fn(),
      isAssignedToPlayer: jest.fn(),
    };
    campaignsService = {
      getRole: jest.fn().mockResolvedValue(Role.GM),
    };
    eventsGateway = {
      emitTokenCreated: jest.fn(),
      emitTokenMoved: jest.fn(),
      emitTokenDeleted: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TokensService,
        { provide: getModelToken(Token.name), useValue: tokenModel },
        { provide: MapsService, useValue: mapsService },
        { provide: EventsGateway, useValue: eventsGateway },
        { provide: CharactersService, useValue: charactersService },
        { provide: CampaignsService, useValue: campaignsService },
      ],
    }).compile();

    service = module.get<TokensService>(TokensService);
  });

  it('emits TokenCreated after saving a token', async () => {
    const savedToken = { id: tokenId };
    tokenModel.saveDocument.mockResolvedValue(savedToken);

    await service.create(campaignId, mapId, ownerId, {
      name: 'Hero',
      imageUrl: '/hero.png',
      x: 1,
      y: 2,
    });

    expect(eventsGateway.emitTokenCreated).toHaveBeenCalledWith(
      campaignId,
      mapId,
      savedToken,
    );
  });

  it('creates a campaign token from an assigned character sheet', async () => {
    const character = {
      _id: '64b64c2f531e88a4a8f3c005',
      name: 'Lyra',
      tokenImageUrl: '/uploads/lyra.png',
    };
    const savedToken = { id: tokenId };
    charactersService.findAssignedCharacter.mockResolvedValue(character);
    tokenModel.saveDocument.mockResolvedValue(savedToken);

    await service.create(campaignId, mapId, ownerId, {
      x: 10,
      y: 20,
      characterId: character._id,
    });

    expect(charactersService.findAssignedCharacter).toHaveBeenCalledWith(
      campaignId,
      character._id,
    );
    expect(tokenModel.saveDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        name: character.name,
        imageUrl: character.tokenImageUrl,
        characterId: character._id,
        map: mapId,
      }),
    );
  });

  it('lets a player move their own campaign character token', async () => {
    const characterId = '64b64c2f531e88a4a8f3c006';
    const updatedToken = { id: tokenId, x: 5, y: 6, characterId };
    campaignsService.getRole.mockResolvedValue(Role.PLAYER);
    tokenModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ characterId }),
    });
    charactersService.isAssignedToPlayer.mockResolvedValue(true);
    tokenModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(updatedToken),
    });

    await service.update(tokenId, campaignId, mapId, ownerId, { x: 5, y: 6 });

    expect(charactersService.isAssignedToPlayer).toHaveBeenCalledWith(
      campaignId,
      characterId,
      ownerId,
    );
    expect(eventsGateway.emitTokenMoved).toHaveBeenCalledWith(
      campaignId,
      mapId,
      updatedToken,
    );
  });

  it('rejects a player moving another character token', async () => {
    const characterId = '64b64c2f531e88a4a8f3c006';
    campaignsService.getRole.mockResolvedValue(Role.PLAYER);
    tokenModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ characterId }),
    });
    charactersService.isAssignedToPlayer.mockResolvedValue(false);

    await expect(
      service.update(tokenId, campaignId, mapId, ownerId, { x: 5, y: 6 }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(tokenModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('emits TokenMoved after updating token coordinates', async () => {
    const updatedToken = { id: tokenId, x: 5, y: 6 };
    tokenModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ id: tokenId }),
    });
    tokenModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(updatedToken),
    });
    await service.update(tokenId, campaignId, mapId, ownerId, {
      x: 5,
      y: 6,
    });

    expect(eventsGateway.emitTokenMoved).toHaveBeenCalledWith(
      campaignId,
      mapId,
      updatedToken,
    );
  });

  it('emits TokenDeleted after deleting a token', async () => {
    tokenModel.findOneAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ id: tokenId }),
    });

    await service.remove(tokenId, campaignId, mapId, ownerId);

    expect(eventsGateway.emitTokenDeleted).toHaveBeenCalledWith(
      campaignId,
      mapId,
      tokenId,
    );
  });

  it('lists tokens only after verifying ownership of the map', async () => {
    tokenModel.find.mockReturnValue({
      exec: jest.fn().mockResolvedValue([]),
    });

    await service.findAll(campaignId, mapId, ownerId);

    expect(mapsService.findOne).toHaveBeenCalledWith(
      mapId,
      campaignId,
      ownerId,
    );
    expect(tokenModel.find).toHaveBeenCalledWith({ map: mapId });
  });

  it('does not return a token belonging to another map', async () => {
    tokenModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(
      service.findOne(tokenId, campaignId, mapId, ownerId),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(tokenModel.findOne).toHaveBeenCalledWith({
      _id: tokenId,
      map: mapId,
    });
  });
});
