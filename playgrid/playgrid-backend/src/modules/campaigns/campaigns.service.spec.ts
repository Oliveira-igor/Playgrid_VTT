import { NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Campaign } from './campaign.entity';
import { CampaignsService } from './campaigns.service';
import { UsersService } from '../user/users.service';
import { Map } from '../maps/entities/map.entity';
import { Token } from '../tokens/schemas/token.schema';
import { CampaignMember } from './campaign-member.schema';
import { Role } from './role.enum';
import { ChatMessage } from '../chat/chat-message.schema';
import { CampaignCharacter } from '../characters/campaign-character.schema';
import { Character } from '../characters/character.schema';
import { CampaignInvite } from './campaign-invite.schema';

describe('CampaignsService', () => {
  let service: CampaignsService;
  const ownerId = '64b64c2f531e88a4a8f3c001';
  const campaignId = '64b64c2f531e88a4a8f3c002';
  let campaignModel: {
    find: jest.Mock;
    findOne: jest.Mock;
    findById: jest.Mock;
    create: jest.Mock;
    deleteOne: jest.Mock;
    findOneAndUpdate: jest.Mock;
    findOneAndDelete: jest.Mock;
  };
  let mapModel: {
    find: jest.Mock;
    countDocuments: jest.Mock;
    deleteMany: jest.Mock;
  };
  let tokenModel: { deleteMany: jest.Mock };
  let campaignMemberModel: {
    find: jest.Mock;
    findOne: jest.Mock;
    create: jest.Mock;
    countDocuments: jest.Mock;
    deleteMany: jest.Mock;
  };
  let chatMessageModel: { deleteMany: jest.Mock };
  let campaignCharacterModel: {
    findOne: jest.Mock;
    deleteMany: jest.Mock;
  };
  let characterModel: { findById: jest.Mock };
  let campaignInviteModel: {
    findOne: jest.Mock;
    findOneAndUpdate: jest.Mock;
    updateOne: jest.Mock;
  };
  let usersService: {
    findById: jest.Mock;
  };

  beforeEach(async () => {
    campaignModel = {
      find: jest.fn(),
      findOne: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      deleteOne: jest.fn(),
      findOneAndUpdate: jest.fn(),
      findOneAndDelete: jest.fn(),
    };
    mapModel = {
      find: jest.fn(),
      countDocuments: jest.fn(),
      deleteMany: jest.fn(),
    };
    tokenModel = { deleteMany: jest.fn() };
    campaignMemberModel = {
      find: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      countDocuments: jest.fn(),
      deleteMany: jest.fn(),
    };
    chatMessageModel = { deleteMany: jest.fn() };
    campaignCharacterModel = { findOne: jest.fn(), deleteMany: jest.fn() };
    characterModel = { findById: jest.fn() };
    campaignInviteModel = {
      findOne: jest.fn(),
      findOneAndUpdate: jest.fn(),
      updateOne: jest.fn(),
    };
    usersService = {
      findById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignsService,
        {
          provide: getModelToken(Campaign.name),
          useValue: campaignModel,
        },
        { provide: getModelToken(Map.name), useValue: mapModel },
        { provide: getModelToken(Token.name), useValue: tokenModel },
        {
          provide: getModelToken(CampaignMember.name),
          useValue: campaignMemberModel,
        },
        { provide: getModelToken(ChatMessage.name), useValue: chatMessageModel },
        {
          provide: getModelToken(CampaignCharacter.name),
          useValue: campaignCharacterModel,
        },
        { provide: getModelToken(Character.name), useValue: characterModel },
        {
          provide: getModelToken(CampaignInvite.name),
          useValue: campaignInviteModel,
        },
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();

    service = module.get<CampaignsService>(CampaignsService);
  });

  it('lists campaigns owned by or shared with the requesting user', async () => {
    const exec = jest.fn().mockResolvedValue([]);
    campaignModel.find.mockReturnValue({ exec });
    campaignMemberModel.find.mockReturnValue({
      select: jest.fn().mockReturnValue({ exec }),
    });

    await service.findAll(ownerId);

    expect(campaignModel.find).toHaveBeenCalledWith({ owner: ownerId });
    expect(campaignMemberModel.find).toHaveBeenCalledWith({ userId: ownerId });
  });

  it('includes campaigns shared through membership records', async () => {
    const sharedCampaignId = '64b64c2f531e88a4a8f3c009';
    const membershipExec = jest
      .fn()
      .mockResolvedValue([{ campaignId: sharedCampaignId }]);
    campaignMemberModel.find.mockReturnValue({
      select: jest.fn().mockReturnValue({ exec: membershipExec }),
    });
    campaignModel.find.mockReturnValue({
      exec: jest.fn().mockResolvedValue([]),
    });

    await service.findAll(ownerId);

    expect(campaignModel.find).toHaveBeenCalledWith({
      $or: [{ owner: ownerId }, { _id: { $in: [sharedCampaignId] } }],
    });
  });

  it('returns not found when a campaign is neither owned nor shared', async () => {
    campaignModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(service.findOne(campaignId, ownerId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(campaignModel.findOne).toHaveBeenCalledWith({ _id: campaignId });
  });

  it('recognizes campaign owners as GMs without a membership record', async () => {
    campaignModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ owner: { toString: () => ownerId } }),
    });

    await expect(service.getRole(campaignId, ownerId)).resolves.toBe(Role.GM);
    expect(campaignMemberModel.findOne).not.toHaveBeenCalled();
  });

  it('creates a GM campaign membership for the campaign owner', async () => {
    const owner = { _id: { toString: () => ownerId } };
    const campaign = {
      _id: { toString: () => campaignId },
      name: 'New campaign',
      owner: owner._id,
    };
    usersService.findById.mockResolvedValue(owner);
    campaignModel.create.mockResolvedValue(campaign);
    campaignMemberModel.create.mockResolvedValue({});

    await expect(
      service.create({ name: 'New campaign', description: null }, ownerId),
    ).resolves.toBe(campaign);
    expect(campaignMemberModel.create).toHaveBeenCalledWith({
      campaignId: campaign._id,
      userId: owner._id,
      role: Role.GM,
    });
  });

  it('creates a high-entropy invite after verifying GM role', async () => {
    campaignModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({
        owner: { toString: () => ownerId },
      }),
    });
    campaignInviteModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue({}),
    });

    const result = await service.createInvite(campaignId, ownerId);

    expect(result.code).toMatch(/^[\da-f]{64}$/);
    expect(campaignInviteModel.findOneAndUpdate).toHaveBeenCalledWith(
      { campaignId },
      {
        $set: {
          codeHash: createHash('sha256').update(result.code).digest('hex'),
          active: true,
        },
      },
      { upsert: true, new: true, runValidators: true },
    );
  });

  it('accepts a valid invite by creating a PLAYER campaign membership', async () => {
    const code = 'a'.repeat(64);
    const campaign = {
      _id: { toString: () => campaignId },
      name: 'Shared campaign',
      owner: { toString: () => '64b64c2f531e88a4a8f3c009' },
    };
    campaignInviteModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ campaignId }),
    });
    campaignModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(campaign),
    });
    campaignMemberModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    campaignMemberModel.create.mockResolvedValue({});

    await expect(service.acceptInvite(code, ownerId)).resolves.toEqual({
      campaignId,
      campaignName: 'Shared campaign',
      role: Role.PLAYER,
    });
    expect(campaignInviteModel.findOne).toHaveBeenCalledWith({
      codeHash: createHash('sha256').update(code).digest('hex'),
      active: true,
    });
    expect(campaignMemberModel.create).toHaveBeenCalledWith({
      campaignId: campaign._id,
      userId: ownerId,
      role: Role.PLAYER,
    });
  });

  it('allows a campaign member to view a campaign', async () => {
    campaignModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({
        owner: { toString: () => '64b64c2f531e88a4a8f3c009' },
      }),
    });
    campaignMemberModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ role: Role.PLAYER }),
    });
    await expect(service.findOne(campaignId, ownerId)).resolves.toBeDefined();
    expect(campaignMemberModel.findOne).toHaveBeenCalledWith({
      campaignId,
      userId: ownerId,
    });
  });

  it('deletes maps when their campaign is removed', async () => {
    const deletedCampaign = { _id: campaignId };
    campaignModel.findOneAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue(deletedCampaign),
    });
    const maps = [{ _id: '64b64c2f531e88a4a8f3c003' }];
    mapModel.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(maps),
      }),
    });
    tokenModel.deleteMany.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ deletedCount: 2 }),
    });
    campaignMemberModel.deleteMany.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ deletedCount: 1 }),
    });
    chatMessageModel.deleteMany.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ deletedCount: 3 }),
    });
    campaignCharacterModel.deleteMany.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ deletedCount: 1 }),
    });
    mapModel.deleteMany.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ deletedCount: 2 }),
    });

    await service.remove(campaignId, ownerId);

    expect(mapModel.deleteMany).toHaveBeenCalledWith({
      campaign: campaignId,
    });
    expect(tokenModel.deleteMany).toHaveBeenCalledWith({
      map: { $in: maps.map((map) => map._id) },
    });
    expect(campaignMemberModel.deleteMany).toHaveBeenCalledWith({
      campaignId: deletedCampaign._id,
    });
    expect(chatMessageModel.deleteMany).toHaveBeenCalledWith({
      campaignId: deletedCampaign._id,
    });
    expect(campaignCharacterModel.deleteMany).toHaveBeenCalledWith({
      campaignId: deletedCampaign._id,
    });
  });
});
