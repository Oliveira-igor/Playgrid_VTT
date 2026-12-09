import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { User } from './user.entity';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  const save = jest.fn();
  const userModel = jest.fn().mockImplementation((user) => ({
    ...user,
    save,
  }));

  beforeEach(async () => {
    save.mockReset();
    save.mockResolvedValue({ username: 'player' });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken(User.name), useValue: userModel },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('hashes passwords before persisting users', async () => {
    await service.create({ username: 'player', password: 'secret' });

    const persistedUser =
      userModel.mock.calls[userModel.mock.calls.length - 1][0];
    expect(await bcrypt.compare('secret', persistedUser.password)).toBe(true);
    expect(persistedUser.password).not.toBe('secret');
    expect(save).toHaveBeenCalledTimes(1);
  });
});
