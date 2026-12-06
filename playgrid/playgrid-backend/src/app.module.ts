import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CharactersModule } from './modules/characters/characters.module';
import { AuthModule } from './modules/auth/auth/auth.module';
import { UsersModule } from './modules/user/users.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'playgrid',
      password: 'secret',
      database: 'playgriddb',
      autoLoadEntities: true,
      synchronize: true,
    }),
    CharactersModule,
    UsersModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
