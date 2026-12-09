import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User } from '../../user/user.entity';
import { UsersService } from '../../user/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  const userId = '64b64c2f531e88a4a8f3c001';
  type AuthUser = {
    _id: Types.ObjectId;
    username: string;
    password: string;
  };
  let usersService: {
    create: jest.Mock<Promise<unknown>, [Partial<User>]>;
    findByUsername: jest.Mock<Promise<AuthUser | null>, [string]>;
  };
  let jwtService: {
    sign: jest.Mock<string, [object]>;
  };

  beforeEach(async () => {
    usersService = {
      create: jest.fn(),
      findByUsername: jest.fn(),
    };
    jwtService = {
      sign: jest.fn().mockReturnValue('signed-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: jwtService },
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('delegates password hashing to the user persistence service', async () => {
    usersService.findByUsername.mockResolvedValue(null);
    usersService.create.mockImplementation(async (user) => ({
      username: user.username,
      password: user.password,
    }));

    const result = await service.register('player', 'secret');
    const createdUser = usersService.create.mock.calls[0][0];

    expect(createdUser).toEqual({ username: 'player', password: 'secret' });
    expect(result).toEqual({
      message: 'Usuário registrado com sucesso!',
      username: 'player',
    });
    expect(result).not.toHaveProperty('password');
  });

  it('rejects duplicate usernames', async () => {
    usersService.findByUsername.mockResolvedValue({
      _id: new Types.ObjectId(userId),
      username: 'player',
      password: 'hashed-password',
    });

    await expect(service.register('player', 'secret')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(usersService.create).not.toHaveBeenCalled();
  });

  it('rejects duplicate usernames reported by MongoDB', async () => {
    usersService.findByUsername.mockResolvedValue(null);
    usersService.create.mockRejectedValue({ code: 11000 });

    await expect(service.register('player', 'secret')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('returns a JWT for a valid user', async () => {
    usersService.findByUsername.mockResolvedValue({
      _id: new Types.ObjectId(userId),
      username: 'player',
      password: await bcrypt.hash('secret', 4),
    });

    await expect(
      service.login({ username: 'player', password: 'secret' }),
    ).resolves.toEqual({ access_token: 'signed-token' });
    expect(jwtService.sign).toHaveBeenCalledWith({
      username: 'player',
      sub: userId,
    });
  });

  it('rejects invalid credentials', async () => {
    usersService.findByUsername.mockResolvedValue(null);

    await expect(
      service.login({ username: 'player', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
