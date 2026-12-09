import { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { PassportModule } from '@nestjs/passport';
import * as request from 'supertest';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';

describe('AuthController', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  const authService = {
    login: jest.fn(),
    register: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        PassportModule,
        JwtModule.register({ secret: 'segredo-super-seguro' }),
      ],
      controllers: [AuthController],
      providers: [
        JwtStrategy,
        { provide: AuthService, useValue: authService },
      ],
    }).compile();

    app = module.createNestApplication();
    await app.init();
    jwtService = module.get<JwtService>(JwtService);
  });

  afterEach(async () => {
    await app.close();
  });

  it('registers through POST /auth/register', async () => {
    authService.register.mockResolvedValue({
      message: 'Usuário registrado com sucesso!',
      username: 'player',
    });

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ username: 'player', password: 'secret' })
      .expect(201)
      .expect({
        message: 'Usuário registrado com sucesso!',
        username: 'player',
      });

    expect(authService.register).toHaveBeenCalledWith('player', 'secret');
  });

  it('logs in through POST /auth/login', async () => {
    authService.login.mockResolvedValue({ access_token: 'signed-token' });

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'player', password: 'secret' })
      .expect(201)
      .expect({ access_token: 'signed-token' });

    expect(authService.login).toHaveBeenCalledWith({
      username: 'player',
      password: 'secret',
    });
  });

  it('rejects unauthenticated requests to GET /auth/profile', async () => {
    await request(app.getHttpServer()).get('/auth/profile').expect(401);
  });

  it('returns the authenticated user from GET /auth/profile', async () => {
    const userId = '64b64c2f531e88a4a8f3c001';
    const token = jwtService.sign({ sub: userId, username: 'player' });

    await request(app.getHttpServer())
      .get('/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect({ userId, username: 'player' });
  });
});
