import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EventsModule } from '../../events/events.module';
import { AuthModule } from '../auth/auth/auth.module';
import { MapsModule } from '../maps/maps.module';
import { CharactersModule } from '../characters/characters.module';
import { DiceController } from './dice.controller';
import { DiceGateway } from './dice.gateway';
import { DiceService } from './dice.service';
import { DiceRoll, DiceRollSchema } from './schemas/dice-roll.schema';

@Module({
  imports: [
    AuthModule,
    EventsModule,
    MapsModule,
    CharactersModule,
    MongooseModule.forFeature([
      { name: DiceRoll.name, schema: DiceRollSchema },
    ]),
  ],
  controllers: [DiceController],
  providers: [DiceGateway, DiceService],
  exports: [DiceService],
})
export class DiceModule {}
