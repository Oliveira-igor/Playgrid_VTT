import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CampaignsModule } from '../campaigns/campaigns.module';
import { Token, TokenSchema } from '../tokens/schemas/token.schema';
import {
  CampaignCharacter,
  CampaignCharacterSchema,
} from './campaign-character.schema';
import { Character, CharacterSchema } from './character.schema';
import { CharactersService } from './characters.service';
import { CharactersController } from './characters.controller';

@Module({
  imports: [
    CampaignsModule,
    MongooseModule.forFeature([
      { name: Character.name, schema: CharacterSchema },
      { name: CampaignCharacter.name, schema: CampaignCharacterSchema },
      { name: Token.name, schema: TokenSchema },
    ]),
  ],
  controllers: [CharactersController],
  providers: [CharactersService],
  exports: [CharactersService],
})
export class CharactersModule {}
