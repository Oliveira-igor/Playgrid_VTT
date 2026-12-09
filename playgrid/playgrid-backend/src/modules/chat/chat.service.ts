import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CampaignsService } from '../campaigns/campaigns.service';
import {
  ChatMessage,
  ChatMessageDocument,
} from './chat-message.schema';

export const CHAT_HISTORY_LIMIT = 100;
export const CHAT_MESSAGE_MAX_LENGTH = 2000;

@Injectable()
export class ChatService {
  constructor(
    @InjectModel(ChatMessage.name)
    private readonly chatMessageModel: Model<ChatMessage>,
    private readonly campaignsService: CampaignsService,
  ) {}

  async assertCampaignAccess(
    campaignId: string,
    userId: string,
  ): Promise<void> {
    await this.campaignsService.findOne(campaignId, userId);
  }

  async findHistory(
    campaignId: string,
    userId: string,
  ): Promise<ChatMessageDocument[]> {
    await this.assertCampaignAccess(campaignId, userId);
    const messages = await this.chatMessageModel
      .find({ campaignId })
      .sort({ createdAt: -1 })
      .limit(CHAT_HISTORY_LIMIT)
      .exec();
    return messages.reverse();
  }

  async createMessage(
    campaignId: string,
    userId: string,
    username: string,
    message: string,
    characterName?: string | null,
  ): Promise<ChatMessageDocument> {
    await this.assertCampaignAccess(campaignId, userId);
    const normalizedMessage = message.trim();
    if (
      !normalizedMessage ||
      normalizedMessage.length > CHAT_MESSAGE_MAX_LENGTH
    ) {
      throw new BadRequestException(
        `A mensagem deve ter entre 1 e ${CHAT_MESSAGE_MAX_LENGTH} caracteres`,
      );
    }

    return new this.chatMessageModel({
      campaignId,
      userId,
      username,
      ...(characterName ? { characterName } : {}),
      message: normalizedMessage,
    }).save();
  }
}
