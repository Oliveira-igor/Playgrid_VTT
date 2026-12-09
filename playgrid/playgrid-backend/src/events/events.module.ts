import { Module } from '@nestjs/common';
import { AuthModule } from '../modules/auth/auth/auth.module';
import { MapsModule } from '../modules/maps/maps.module';
import { EventsGateway } from './events.gateway';

@Module({
  imports: [AuthModule, MapsModule],
  providers: [EventsGateway],
  exports: [EventsGateway],
})
export class EventsModule {}
