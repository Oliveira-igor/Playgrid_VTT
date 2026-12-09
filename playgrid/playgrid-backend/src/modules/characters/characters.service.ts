import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CampaignsService } from '../campaigns/campaigns.service';
import { Role } from '../campaigns/role.enum';
import { Token } from '../tokens/schemas/token.schema';
import { CampaignCharacter } from './campaign-character.schema';
import { Character, CharacterDocument } from './character.schema';
import { CreateCharacterDto } from './dto/create-character.dto';
import { UpdateCharacterDto } from './dto/update-character.dto';

const editableFields = [
  'name',
  'race',
  'class',
  'level',
  'hp',
  'maxHp',
  'ac',
  'strength',
  'dexterity',
  'constitution',
  'intelligence',
  'wisdom',
  'charisma',
  'notes',
  'tokenImageUrl',
] as const;

const numericRanges: Record<string, [number, number]> = {
  level: [1, 20],
  hp: [0, 100000],
  maxHp: [1, 100000],
  ac: [0, 100],
  strength: [1, 30],
  dexterity: [1, 30],
  constitution: [1, 30],
  intelligence: [1, 30],
  wisdom: [1, 30],
  charisma: [1, 30],
};

export interface CampaignCharacterView {
  playerId: string;
  playerUsername?: string;
  character: CharacterDocument;
}

@Injectable()
export class CharactersService {
  constructor(
    @InjectModel(Character.name)
    private readonly characterModel: Model<Character>,
    @InjectModel(CampaignCharacter.name)
    private readonly campaignCharacterModel: Model<CampaignCharacter>,
    @InjectModel(Token.name)
    private readonly tokenModel: Model<Token>,
    private readonly campaignsService: CampaignsService,
  ) {}

  findAll(ownerId: string): Promise<CharacterDocument[]> {
    return this.characterModel.find({ ownerId }).sort({ updatedAt: -1 }).exec();
  }

  async findOne(id: string, ownerId: string): Promise<CharacterDocument> {
    const character = await this.characterModel
      .findOne({ _id: id, ownerId })
      .exec();
    if (!character) {
      throw new NotFoundException('Personagem não encontrado');
    }
    return character;
  }

  async create(
    ownerId: string,
    data: CreateCharacterDto,
  ): Promise<CharacterDocument> {
    const values = validateCharacterInput(data, true);
    return new this.characterModel({ ...values, ownerId }).save();
  }

  async update(
    id: string,
    ownerId: string,
    changes: UpdateCharacterDto,
  ): Promise<CharacterDocument> {
    const values = validateCharacterInput(changes, false);
    if (!Object.keys(values).length) {
      throw new BadRequestException('Informe ao menos um campo para atualizar');
    }

    const character = await this.characterModel
      .findOneAndUpdate(
        { _id: id, ownerId },
        { $set: values },
        { new: true, runValidators: true },
      )
      .exec();
    if (!character) {
      throw new NotFoundException('Personagem não encontrado');
    }
    return character;
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const character = await this.characterModel
      .findOneAndDelete({ _id: id, ownerId })
      .exec();
    if (!character) {
      throw new NotFoundException('Personagem não encontrado');
    }

    await this.campaignCharacterModel
      .deleteMany({ characterId: character._id })
      .exec();
    await this.tokenModel
      .updateMany(
        { characterId: character._id },
        { $unset: { characterId: 1 } },
      )
      .exec();
  }

  async listCampaignCharacters(
    campaignId: string,
    requesterId: string,
  ): Promise<CampaignCharacterView[]> {
    const role = await this.campaignsService.getRole(campaignId, requesterId);
    const members =
      role === Role.GM
        ? await this.campaignsService.listMembers(campaignId, requesterId)
        : [];
    const memberNames = new Map(
      members.map((member) => [member.userId, member.username]),
    );
    const filter =
      role === Role.GM
        ? { campaignId }
        : { campaignId, playerId: requesterId };
    const assignments = await this.campaignCharacterModel
      .find(filter)
      .sort({ createdAt: 1 })
      .exec();

    const characters = await Promise.all(
      assignments.map(async (assignment) => {
        const character = await this.characterModel
          .findById(assignment.characterId)
          .exec();
        return character
          ? {
              playerId: assignment.playerId.toString(),
              ...(memberNames.has(assignment.playerId.toString())
                ? { playerUsername: memberNames.get(assignment.playerId.toString()) }
                : {}),
              character,
            }
          : null;
      }),
    );
    return characters.filter(
      (entry): entry is CampaignCharacterView => entry !== null,
    );
  }

  async assignToCampaign(
    campaignId: string,
    requesterId: string,
    characterId: string,
  ): Promise<CampaignCharacterView> {
    if (!/^[\da-f]{24}$/i.test(characterId)) {
      throw new BadRequestException('ID de personagem inválido');
    }

    const role = await this.campaignsService.getRole(campaignId, requesterId);
    if (role !== Role.PLAYER) {
      throw new ForbiddenException('Somente jogadores podem escolher personagem');
    }

    const character = await this.characterModel
      .findOne({ _id: characterId, ownerId: requesterId })
      .exec();
    if (!character) {
      throw new NotFoundException('Personagem não encontrado');
    }

    try {
      await this.campaignCharacterModel
        .findOneAndUpdate(
          { campaignId, playerId: requesterId },
          { $set: { characterId: character._id } },
          { upsert: true, new: true, runValidators: true },
        )
        .exec();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException(
          'Este personagem já foi escolhido por outro jogador da campanha',
        );
      }
      throw error;
    }

    return { playerId: requesterId, character };
  }

  async getSelectedCharacterName(
    campaignId: string,
    playerId: string,
  ): Promise<string | null> {
    const assignment = await this.campaignCharacterModel
      .findOne({ campaignId, playerId })
      .exec();
    if (!assignment) return null;

    const character = await this.characterModel
      .findById(assignment.characterId)
      .select('name')
      .exec();
    return character?.name ?? null;
  }

  async findAssignedCharacter(
    campaignId: string,
    characterId: string,
  ): Promise<CharacterDocument> {
    const assignment = await this.campaignCharacterModel
      .findOne({ campaignId, characterId })
      .exec();
    if (!assignment) {
      throw new NotFoundException(
        'O personagem não está associado a esta campanha',
      );
    }

    const character = await this.characterModel
      .findById(assignment.characterId)
      .exec();
    if (!character) {
      throw new NotFoundException('Personagem não encontrado');
    }
    return character;
  }

  async isAssignedToPlayer(
    campaignId: string,
    characterId: string,
    playerId: string,
  ): Promise<boolean> {
    const assignment = await this.campaignCharacterModel
      .findOne({ campaignId, characterId, playerId })
      .select('_id')
      .exec();
    return Boolean(assignment);
  }
}

function validateCharacterInput(
  input: unknown,
  isCreate: boolean,
): Partial<Character> {
  if (!isRecord(input)) {
    throw new BadRequestException('Dados do personagem inválidos');
  }

  const unknownFields = Object.keys(input).filter(
    (field) => !(editableFields as readonly string[]).includes(field),
  );
  if (unknownFields.length) {
    throw new BadRequestException(
      `Campos não permitidos: ${unknownFields.join(', ')}`,
    );
  }

  const values: Record<string, unknown> = {};
  for (const field of editableFields) {
    const value = input[field];
    if (value === undefined) continue;

    if (field in numericRanges) {
      const [minimum, maximum] = numericRanges[field];
      if (
        typeof value !== 'number' ||
        !Number.isInteger(value) ||
        value < minimum ||
        value > maximum
      ) {
        throw new BadRequestException(
          `${field} deve ser um número inteiro entre ${minimum} e ${maximum}`,
        );
      }
    } else {
      const maxLength =
        field === 'notes' ? 5000 : field === 'tokenImageUrl' ? 2048 : 80;
      if (
        typeof value !== 'string' ||
        value.length > maxLength ||
        (['name', 'class'].includes(field) && !value.trim())
      ) {
        throw new BadRequestException(`Valor inválido para ${field}`);
      }
      values[field] = field === 'name' || field === 'class' ? value.trim() : value;
      continue;
    }
    values[field] = value;
  }

  if (isCreate && (!values.name || !values.class)) {
    throw new BadRequestException('Nome e classe são obrigatórios');
  }
  return values as Partial<Character>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}
