import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { CampaignsService } from '../campaigns/campaigns.service';
import { Role } from '../campaigns/role.enum';
import { Token } from '../tokens/schemas/token.schema';
import { CampaignCharacter } from './campaign-character.schema';
import { Character } from './character.schema';
import { CharactersService } from './characters.service';

class CharacterModelStub {
  static find = jest.fn();
  static findOne = jest.fn();
  static findById = jest.fn();
  static findOneAndUpdate = jest.fn();
  static findOneAndDelete = jest.fn();
  static saveDocument = jest.fn();

  constructor(readonly data: Record<string, unknown>) {}

  save() {
    return CharacterModelStub.saveDocument(this.data);
  }
}

describe('CharactersService', () => {
  const campaignId = '64b64c2f531e88a4a8f3c001';
  const characterId = '64b64c2f531e88a4a8f3c002';
  const ownerId = '64b64c2f531e88a4a8f3c003';
  let service: CharactersService;
  let campaignCharacterModel: {
    find: jest.Mock;
    findOne: jest.Mock;
    findOneAndUpdate: jest.Mock;
    deleteMany: jest.Mock;
  };
  let tokenModel: { updateMany: jest.Mock };
  let campaignsService: { getRole: jest.Mock };

  beforeEach(async () => {
    CharacterModelStub.find.mockReset();
    CharacterModelStub.findOne.mockReset();
    CharacterModelStub.findById.mockReset();
    CharacterModelStub.findOneAndUpdate.mockReset();
    CharacterModelStub.findOneAndDelete.mockReset();
    CharacterModelStub.saveDocument.mockReset();
    campaignCharacterModel = {
      find: jest.fn(),
      findOne: jest.fn(),
      findOneAndUpdate: jest.fn(),
      deleteMany: jest.fn(),
    };
    tokenModel = { updateMany: jest.fn() };
    campaignsService = { getRole: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CharactersService,
        {
          provide: getModelToken(Character.name),
          useValue: CharacterModelStub,
        },
        {
          provide: getModelToken(CampaignCharacter.name),
          useValue: campaignCharacterModel,
        },
        { provide: getModelToken(Token.name), useValue: tokenModel },
        { provide: CampaignsService, useValue: campaignsService },
      ],
    }).compile();

    service = module.get<CharactersService>(CharactersService);
  });

  it('creates a character owned by the authenticated user', async () => {
    CharacterModelStub.saveDocument.mockResolvedValue({
      name: 'Lyra',
      class: 'Bard',
      ownerId,
    });

    await service.create(ownerId, {
      name: ' Lyra ',
      class: ' Bard ',
      level: 2,
    });

    expect(CharacterModelStub.saveDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Lyra',
        class: 'Bard',
        level: 2,
        ownerId,
      }),
    );
  });

  it('updates only the requested owner character and editable fields', async () => {
    const updated = { _id: characterId, ownerId, hp: 7 };
    CharacterModelStub.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(updated),
    });

    await expect(
      service.update(characterId, ownerId, { hp: 7 }),
    ).resolves.toBe(updated);

    expect(CharacterModelStub.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: characterId, ownerId },
      { $set: { hp: 7 } },
      { new: true, runValidators: true },
    );
  });

  it('does not expose another user character to edits', async () => {
    CharacterModelStub.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(
      service.update(characterId, ownerId, { hp: 1 }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(CharacterModelStub.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: characterId, ownerId },
      expect.any(Object),
      expect.any(Object),
    );
  });

  it('deletes the owner character and clears campaign assignments and token links', async () => {
    const character = { _id: characterId };
    CharacterModelStub.findOneAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue(character),
    });
    campaignCharacterModel.deleteMany.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ deletedCount: 1 }),
    });
    tokenModel.updateMany.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
    });

    await service.remove(characterId, ownerId);

    expect(campaignCharacterModel.deleteMany).toHaveBeenCalledWith({
      characterId,
    });
    expect(tokenModel.updateMany).toHaveBeenCalledWith(
      { characterId },
      { $unset: { characterId: 1 } },
    );
  });

  it('requires a campaign player and character ownership to assign a character', async () => {
    campaignsService.getRole.mockResolvedValue(Role.PLAYER);
    CharacterModelStub.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(
      service.assignToCampaign(campaignId, ownerId, characterId),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(campaignCharacterModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('does not allow a GM to assign a player character', async () => {
    campaignsService.getRole.mockResolvedValue(Role.GM);

    await expect(
      service.assignToCampaign(campaignId, ownerId, characterId),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(CharacterModelStub.findOne).not.toHaveBeenCalled();
  });

  it('assigns an owned character to its campaign player', async () => {
    const character = { _id: { toString: () => characterId }, name: 'Lyra' };
    campaignsService.getRole.mockResolvedValue(Role.PLAYER);
    CharacterModelStub.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(character),
    });
    campaignCharacterModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue({}),
    });

    await expect(
      service.assignToCampaign(campaignId, ownerId, characterId),
    ).resolves.toEqual({ playerId: ownerId, character });
    expect(campaignCharacterModel.findOneAndUpdate).toHaveBeenCalledWith(
      { campaignId, playerId: ownerId },
      { $set: { characterId: character._id } },
      { upsert: true, new: true, runValidators: true },
    );
  });
});
