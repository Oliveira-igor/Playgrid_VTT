import {
  createHash,
  randomBytes,
} from 'node:crypto';
import {
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UsersService } from '../user/users.service';
import { Campaign, CampaignDocument } from './campaign.entity';
import { Map } from '../maps/entities/map.entity';
import { Token } from '../tokens/schemas/token.schema';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import {
  CampaignMember,
  CampaignMemberDocument,
} from './campaign-member.schema';
import { Role } from './role.enum';
import { ChatMessage } from '../chat/chat-message.schema';
import { CampaignCharacter } from '../characters/campaign-character.schema';
import { Character } from '../characters/character.schema';
import { CampaignInvite } from './campaign-invite.schema';

export interface CampaignMemberResponse {
  id: string;
  userId: string;
  username: string;
  role: Role;
}

export interface CampaignDashboardSummary {
  id: string;
  _id: string;
  owner: string;
  name: string;
  description: string | null;
  role: Role;
  playerCount: number;
  mapCount: number;
  characterName: string | null;
  tokenImageUrl: string | null;
  hasActiveInvite: boolean;
}

@Injectable()
export class CampaignsService {
  constructor(
    @InjectModel(Campaign.name)
    private readonly campaignModel: Model<Campaign>,
    @InjectModel(Map.name)
    private readonly mapModel: Model<Map>,
    @InjectModel(Token.name)
    private readonly tokenModel: Model<Token>,
    @InjectModel(CampaignMember.name)
    private readonly campaignMemberModel: Model<CampaignMember>,
    @InjectModel(ChatMessage.name)
    private readonly chatMessageModel: Model<ChatMessage>,
    @InjectModel(CampaignCharacter.name)
    private readonly campaignCharacterModel: Model<CampaignCharacter>,
    @InjectModel(Character.name)
    private readonly characterModel: Model<Character>,
    @InjectModel(CampaignInvite.name)
    private readonly campaignInviteModel: Model<CampaignInvite>,
    private readonly usersService: UsersService,
  ) {}

  async findAll(userId: string): Promise<CampaignDocument[]> {
    const memberships = await this.campaignMemberModel
      .find({ userId })
      .select('campaignId')
      .exec();
    const campaignIds = memberships.map((member) => member.campaignId);
    const filter = campaignIds.length
      ? { $or: [{ owner: userId }, { _id: { $in: campaignIds } }] }
      : { owner: userId };

    return this.campaignModel.find(filter).exec();
  }

  async getDashboard(
    userId: string,
  ): Promise<CampaignDashboardSummary[]> {
    const campaigns = await this.findAll(userId);
    return Promise.all(
      campaigns.map(async (campaign) => {
        const campaignId = campaign._id.toString();
        const isOwner = campaign.owner.toString() === userId;
        const [membership, playerCount, mapCount, invite, assignment] =
          await Promise.all([
            isOwner
              ? Promise.resolve(null)
              : this.campaignMemberModel
                  .findOne({ campaignId, userId })
                  .exec(),
            this.campaignMemberModel
              .countDocuments({ campaignId, role: Role.PLAYER })
              .exec(),
            this.mapModel.countDocuments({ campaign: campaign._id }).exec(),
            isOwner
              ? this.campaignInviteModel
                  .findOne({ campaignId, active: true })
                  .select('_id')
                  .exec()
              : Promise.resolve(null),
            isOwner
              ? Promise.resolve(null)
              : this.campaignCharacterModel
                  .findOne({ campaignId, playerId: userId })
                  .exec(),
          ]);
        const role = isOwner ? Role.GM : membership?.role ?? Role.PLAYER;
        const character = assignment
          ? await this.characterModel
              .findById(assignment.characterId)
              .select('name tokenImageUrl')
              .exec()
          : null;

        return {
          id: campaignId,
          _id: campaignId,
          owner: campaign.owner.toString(),
          name: campaign.name,
          description: campaign.description,
          role,
          playerCount,
          mapCount,
          characterName: character?.name ?? null,
          tokenImageUrl: character?.tokenImageUrl ?? null,
          hasActiveInvite: Boolean(invite),
        };
      }),
    );
  }

  async findOne(id: string, userId: string): Promise<CampaignDocument> {
    const campaign = await this.campaignModel
      .findOne({ _id: id })
      .exec();
    if (
      !campaign ||
      (campaign.owner.toString() !== userId &&
        !(await this.campaignMemberModel
          .findOne({ campaignId: id, userId })
          .exec()))
    ) {
      throw new NotFoundException('Campanha não encontrada');
    }

    return campaign;
  }

  async getRole(campaignId: string, userId: string): Promise<Role> {
    const campaign = await this.campaignModel
      .findOne({ _id: campaignId })
      .exec();
    if (!campaign) {
      throw new NotFoundException('Campanha não encontrada');
    }
    if (campaign.owner.toString() === userId) {
      return Role.GM;
    }

    const membership = await this.campaignMemberModel
      .findOne({ campaignId, userId })
      .exec();
    if (!membership) {
      throw new NotFoundException('Campanha não encontrada');
    }

    return membership.role;
  }

  async listMembers(
    campaignId: string,
    requesterId: string,
  ): Promise<CampaignMemberResponse[]> {
    await this.assertGameMaster(campaignId, requesterId);
    const members = await this.campaignMemberModel
      .find({ campaignId })
      .exec();

    return Promise.all(
      members.map(async (member) => {
        const user = await this.usersService.findById(member.userId.toString());
        if (!user) {
          throw new NotFoundException('Usuário de campanha não encontrado');
        }

        return toMemberResponse(member, user.username);
      }),
    );
  }

  async addMember(
    campaignId: string,
    requesterId: string,
    username: string,
  ): Promise<CampaignMemberResponse> {
    await this.assertGameMaster(campaignId, requesterId);
    if (typeof username !== 'string') {
      throw new BadRequestException('Informe o nome de usuário do jogador');
    }
    const normalizedUsername = username.trim();
    if (!normalizedUsername) {
      throw new BadRequestException('Informe o nome de usuário do jogador');
    }

    const user = await this.usersService.findByUsername(normalizedUsername);
    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    const campaign = await this.campaignModel
      .findOne({ _id: campaignId })
      .exec();
    if (!campaign) {
      throw new NotFoundException('Campanha não encontrada');
    }
    if (campaign.owner.toString() === user._id.toString()) {
      throw new ConflictException('O proprietário já é GM desta campanha');
    }

    const existing = await this.campaignMemberModel
      .findOne({ campaignId, userId: user._id })
      .exec();
    if (existing) {
      throw new ConflictException('Este jogador já participa da campanha');
    }

    let member: CampaignMemberDocument;
    try {
      member = await new this.campaignMemberModel({
        campaignId,
        userId: user._id,
        role: Role.PLAYER,
      }).save();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException('Este jogador já participa da campanha');
      }
      throw error;
    }
    return toMemberResponse(member, user.username);
  }

  async create(
    campaign: CreateCampaignDto,
    ownerId: string,
  ): Promise<CampaignDocument> {
    const owner = await this.usersService.findById(ownerId);
    if (!owner) {
      throw new NotFoundException('Usuário não encontrado');
    }

    const createdCampaign = await this.campaignModel.create({
      name: campaign.name,
      description: campaign.description ?? null,
      owner: owner._id,
    });
    try {
      await this.campaignMemberModel.create({
        campaignId: createdCampaign._id,
        userId: owner._id,
        role: Role.GM,
      });
    } catch (error) {
      await this.campaignModel.deleteOne({ _id: createdCampaign._id }).exec();
      throw error;
    }
    return createdCampaign;
  }

  async getInviteStatus(
    campaignId: string,
    requesterId: string,
  ): Promise<{ active: boolean }> {
    await this.assertGameMaster(campaignId, requesterId);
    const invite = await this.campaignInviteModel
      .findOne({ campaignId, active: true })
      .select('_id')
      .exec();
    return { active: Boolean(invite) };
  }

  async createInvite(
    campaignId: string,
    requesterId: string,
  ): Promise<{ code: string }> {
    await this.assertGameMaster(campaignId, requesterId);
    const code = randomBytes(32).toString('hex');
    await this.campaignInviteModel
      .findOneAndUpdate(
        { campaignId },
        { $set: { codeHash: hashInviteCode(code), active: true } },
        { upsert: true, new: true, runValidators: true },
      )
      .exec();
    return { code };
  }

  async revokeInvite(campaignId: string, requesterId: string): Promise<void> {
    await this.assertGameMaster(campaignId, requesterId);
    await this.campaignInviteModel
      .updateOne({ campaignId, active: true }, { $set: { active: false } })
      .exec();
  }

  async previewInvite(
    code: string,
  ): Promise<{ campaignId: string; campaignName: string }> {
    const invite = await this.findActiveInvite(code);
    const campaign = await this.campaignModel.findById(invite.campaignId).exec();
    if (!campaign) {
      throw new NotFoundException('Convite inválido ou revogado');
    }
    return {
      campaignId: campaign._id.toString(),
      campaignName: campaign.name,
    };
  }

  async acceptInvite(
    code: string,
    userId: string,
  ): Promise<{ campaignId: string; campaignName: string; role: Role.PLAYER }> {
    const invite = await this.findActiveInvite(code);
    const campaign = await this.campaignModel.findById(invite.campaignId).exec();
    if (!campaign) {
      throw new NotFoundException('Convite inválido ou revogado');
    }
    if (campaign.owner.toString() === userId) {
      throw new ConflictException('Você já é GM desta campanha');
    }

    const existing = await this.campaignMemberModel
      .findOne({ campaignId: campaign._id, userId })
      .exec();
    if (existing) {
      if (existing.role !== Role.PLAYER) {
        throw new ConflictException('Este convite não pode alterar seu papel');
      }
      return {
        campaignId: campaign._id.toString(),
        campaignName: campaign.name,
        role: Role.PLAYER,
      };
    }

    try {
      await this.campaignMemberModel.create({
        campaignId: campaign._id,
        userId,
        role: Role.PLAYER,
      });
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      const membership = await this.campaignMemberModel
        .findOne({ campaignId: campaign._id, userId })
        .exec();
      if (membership?.role === Role.PLAYER) {
        return {
          campaignId: campaign._id.toString(),
          campaignName: campaign.name,
          role: Role.PLAYER,
        };
      }
      throw new ConflictException('Não foi possível aceitar este convite');
    }

    return {
      campaignId: campaign._id.toString(),
      campaignName: campaign.name,
      role: Role.PLAYER,
    };
  }

  private async findActiveInvite(code: string): Promise<CampaignInvite> {
    if (!/^[\da-f]{64}$/i.test(code)) {
      throw new NotFoundException('Convite inválido ou revogado');
    }
    const invite = await this.campaignInviteModel
      .findOne({ codeHash: hashInviteCode(code), active: true })
      .exec();
    if (!invite) {
      throw new NotFoundException('Convite inválido ou revogado');
    }
    return invite;
  }

  async update(
    id: string,
    changes: UpdateCampaignDto,
    ownerId: string,
  ): Promise<CampaignDocument> {
    const campaign = await this.campaignModel
      .findOneAndUpdate(
        { _id: id, owner: ownerId },
        { $set: changes },
        { new: true, runValidators: true },
      )
      .exec();
    if (!campaign) {
      throw new NotFoundException('Campanha não encontrada');
    }

    return campaign;
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const campaign = await this.campaignModel
      .findOneAndDelete({ _id: id, owner: ownerId })
      .exec();
    if (!campaign) {
      throw new NotFoundException('Campanha não encontrada');
    }

    const maps = await this.mapModel
      .find({ campaign: campaign._id })
      .select('_id')
      .exec();
    await this.tokenModel
      .deleteMany({ map: { $in: maps.map((map) => map._id) } })
      .exec();
    await this.mapModel.deleteMany({ campaign: campaign._id }).exec();
    await this.campaignMemberModel
      .deleteMany({ campaignId: campaign._id })
      .exec();
    await this.chatMessageModel
      .deleteMany({ campaignId: campaign._id })
      .exec();
    await this.campaignCharacterModel
      .deleteMany({ campaignId: campaign._id })
      .exec();
  }

  private async assertGameMaster(
    campaignId: string,
    userId: string,
  ): Promise<void> {
    const role = await this.getRole(campaignId, userId);
    if (role !== Role.GM) {
      throw new ForbiddenException('Somente o GM pode gerenciar jogadores');
    }
  }
}

function toMemberResponse(
  member: CampaignMemberDocument,
  username: string,
): CampaignMemberResponse {
  return {
    id: member._id.toString(),
    userId: member.userId.toString(),
    username,
    role: member.role,
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

function hashInviteCode(code: string): string {
  return createHash('sha256').update(code).digest('hex');
}
