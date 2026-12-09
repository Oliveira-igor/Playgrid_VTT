import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CharactersModule } from './modules/characters/characters.module';
import { AuthModule } from './modules/auth/auth/auth.module';
import { UsersModule } from './modules/user/users.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { MapsModule } from './modules/maps/maps.module';
import { TokensModule } from './modules/tokens/tokens.module';
import { EventsModule } from './events/events.module';
import { DiceModule } from './modules/dice/dice.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { ChatModule } from './modules/chat/chat.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const mongoUri = configService.get<string>('MONGODB_URI');
        if (!mongoUri && process.env.NODE_ENV === 'production') {
          throw new Error('MONGODB_URI é obrigatório em produção');
        }

        return {
          uri: mongoUri ?? 'mongodb://127.0.0.1:27017/playgrid',
          connectionFactory: (connection) => {
            Logger.log('MongoDB conectado!', 'MongoDB');
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return
            return connection;
          },
        };
      },
    }),
    CharactersModule,
    CampaignsModule,
    MapsModule,
    TokensModule,
    EventsModule,
    DiceModule,
    UploadsModule,
    ChatModule,
    UsersModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
