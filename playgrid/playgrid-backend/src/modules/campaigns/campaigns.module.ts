import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../user/users.module';
import { Campaign, CampaignSchema } from './campaign.entity';
import { CampaignsController } from './campaigns.controller';
import { CampaignsService } from './campaigns.service';
import { Map, MapSchema } from '../maps/entities/map.entity';
import { Token, TokenSchema } from '../tokens/schemas/token.schema';
import { CampaignMember, CampaignMemberSchema } from './campaign-member.schema';
import { RolesGuard } from './roles.guard';
import { ChatMessage, ChatMessageSchema } from '../chat/chat-message.schema';
import {
  CampaignCharacter,
  CampaignCharacterSchema,
} from '../characters/campaign-character.schema';
import { Character, CharacterSchema } from '../characters/character.schema';
import {
  CampaignInvite,
  CampaignInviteSchema,
} from './campaign-invite.schema';
import {
  CampaignInvitesController,
  InviteAcceptanceController,
} from './campaign-invites.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Campaign.name, schema: CampaignSchema },
      { name: Map.name, schema: MapSchema },
      { name: Token.name, schema: TokenSchema },
      { name: CampaignMember.name, schema: CampaignMemberSchema },
      { name: ChatMessage.name, schema: ChatMessageSchema },
      { name: CampaignCharacter.name, schema: CampaignCharacterSchema },
      { name: Character.name, schema: CharacterSchema },
      { name: CampaignInvite.name, schema: CampaignInviteSchema },
    ]),
    UsersModule,
  ],
  controllers: [
    CampaignsController,
    CampaignInvitesController,
    InviteAcceptanceController,
  ],
  providers: [CampaignsService, RolesGuard],
  exports: [CampaignsService, RolesGuard],
})
export class CampaignsModule {}
