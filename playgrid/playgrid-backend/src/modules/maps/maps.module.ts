import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CampaignsModule } from '../campaigns/campaigns.module';
import { RolesGuard } from '../campaigns/roles.guard';
import { MapsController } from './maps.controller';
import { MapsService } from './maps.service';
import { Map, MapSchema } from './entities/map.entity';
import { Token, TokenSchema } from '../tokens/schemas/token.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Map.name, schema: MapSchema },
      { name: Token.name, schema: TokenSchema },
    ]),
    CampaignsModule,
  ],
  controllers: [MapsController],
  providers: [MapsService, RolesGuard],
  exports: [MapsService],
})
export class MapsModule {}
