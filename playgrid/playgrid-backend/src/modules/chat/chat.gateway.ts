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
import { chatRoom } from '../../common/socket-rooms';
import { CharactersService } from '../characters/characters.service';
import {
  authenticateSocket,
  AuthenticatedSocket,
} from '../../common/socket-auth';
import { CHAT_MESSAGE_MAX_LENGTH, ChatService } from './chat.service';

interface ChatRoomRequest {
  campaignId: string;
}

interface ChatMessageRequest extends ChatRoomRequest {
  message: string;
}

@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  private server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly chatService: ChatService,
    private readonly charactersService: CharactersService,
  ) {}

  handleConnection(client: AuthenticatedSocket): void {
    if (!authenticateSocket(client, this.jwtService)) {
      this.logger.warn('Chat socket disconnected: JWT required or invalid');
      client.disconnect(true);
    }
  }

  @SubscribeMessage('joinChat')
  async joinChat(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: ChatRoomRequest,
  ) {
    const user = client.data.user;
    if (!user || !isChatRoomRequest(data)) {
      throw new WsException(
        'Autenticação e ID de campanha válidos são obrigatórios',
      );
    }

    try {
      await this.chatService.assertCampaignAccess(data.campaignId, user.sub);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new WsException('Campanha não encontrada ou acesso negado');
      }
      throw error;
    }

    await client.join(chatRoom(data.campaignId));
    return {
      event: 'chatJoined',
      data: { campaignId: data.campaignId },
    };
  }

  @SubscribeMessage('leaveChat')
  async leaveChat(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: ChatRoomRequest,
  ) {
    if (!client.data.user || !isChatRoomRequest(data)) {
      throw new WsException(
        'Autenticação e ID de campanha válidos são obrigatórios',
      );
    }

    await client.leave(chatRoom(data.campaignId));
    return {
      event: 'chatLeft',
      data: { campaignId: data.campaignId },
    };
  }

  @SubscribeMessage('sendMessage')
  async sendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: ChatMessageRequest,
  ): Promise<void> {
    const user = client.data.user;
    if (
      !user ||
      !isChatMessageRequest(data) ||
      !client.rooms.has(chatRoom(data.campaignId))
    ) {
      throw new WsException(
        'Entre na sala da campanha antes de enviar mensagens',
      );
    }
    if (
      data.message.trim().length === 0 ||
      data.message.trim().length > CHAT_MESSAGE_MAX_LENGTH
    ) {
      throw new WsException(
        `A mensagem deve ter entre 1 e ${CHAT_MESSAGE_MAX_LENGTH} caracteres`,
      );
    }

    try {
      const characterName =
        await this.charactersService.getSelectedCharacterName(
          data.campaignId,
          user.sub,
        );
      const message = await this.chatService.createMessage(
        data.campaignId,
        user.sub,
        user.username,
        data.message,
        characterName,
      );
      this.server
        .to(chatRoom(data.campaignId))
        .emit('messageReceived', message.toJSON());
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new WsException('Campanha não encontrada ou acesso negado');
      }
      throw error;
    }
  }
}

function isChatRoomRequest(value: unknown): value is ChatRoomRequest {
  return (
    isRecord(value) &&
    typeof value.campaignId === 'string' &&
    /^[\da-f]{24}$/i.test(value.campaignId)
  );
}

function isChatMessageRequest(value: unknown): value is ChatMessageRequest {
  return (
    isRecord(value) &&
    typeof value.campaignId === 'string' &&
    /^[\da-f]{24}$/i.test(value.campaignId) &&
    typeof value.message === 'string' &&
    value.message.length <= CHAT_MESSAGE_MAX_LENGTH
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
