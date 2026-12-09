import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EventsModule } from '../../events/events.module';
import { MapsModule } from '../maps/maps.module';
import { CampaignsModule } from '../campaigns/campaigns.module';
import { CharactersModule } from '../characters/characters.module';
import { RolesGuard } from '../campaigns/roles.guard';
import { Token, TokenSchema } from './schemas/token.schema';
import { TokensController } from './tokens.controller';
import { TokensService } from './tokens.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Token.name, schema: TokenSchema }]),
    EventsModule,
    MapsModule,
    CampaignsModule,
    CharactersModule,
  ],
  controllers: [TokensController],
  providers: [TokensService, RolesGuard],
  exports: [TokensService],
})
export class TokensModule {}
