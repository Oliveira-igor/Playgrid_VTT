import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  const authService = {
    login: jest.fn(),
    register: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates login to AuthService', async () => {
    const credentials = { username: 'player', password: 'pass' };

    await controller.login(credentials);

    expect(authService.login).toHaveBeenCalledWith(credentials);
  });

  it('delegates registration to AuthService', async () => {
    const credentials = { username: 'player', password: 'pass' };

    await controller.register(credentials);

    expect(authService.register).toHaveBeenCalledWith(
      credentials.username,
      credentials.password,
    );
  });

  it('returns the authenticated user for the profile route', () => {
    const user = { userId: 1, username: 'player' };

    expect(controller.getProfile({ user })).toBe(user);
  });
});
