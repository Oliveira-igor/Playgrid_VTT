import { Controller, Get, Param, Request, UseGuards } from '@nestjs/common';
import { ParseObjectIdPipe } from '../../common/parse-object-id.pipe';
import { JwtAuthGuard } from '../auth/auth/guards/jwt-auth.guard';
import { ChatMessageDocument } from './chat-message.schema';
import { ChatService } from './chat.service';

interface AuthenticatedRequest {
  user: {
    userId: string;
    username: string;
  };
}

@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get(':campaignId/history')
  getHistory(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<ChatMessageDocument[]> {
    return this.chatService.findHistory(campaignId, req.user.userId);
  }
}
