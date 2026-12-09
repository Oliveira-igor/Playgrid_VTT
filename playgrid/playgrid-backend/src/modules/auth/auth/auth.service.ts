import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../../user/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async validateUser(
    username: string,
    password: string,
  ): Promise<{ id: string; username: string } | null> {
    const user = await this.usersService.findByUsername(username);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return null;
    }

    return { id: user._id.toString(), username: user.username };
  }

  async login(credentials: { username: string; password: string }) {
    const validUser = await this.validateUser(
      credentials.username,
      credentials.password,
    );
    if (!validUser) {
      throw new UnauthorizedException('Usuário ou senha inválidos');
    }

    const payload = { username: validUser.username, sub: validUser.id };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async register(username: string, password: string) {
    const existingUser = await this.usersService.findByUsername(username);
    if (existingUser) {
      throw new ConflictException('Nome de usuário já está em uso');
    }

    try {
      await this.usersService.create({
        username,
        password,
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException('Nome de usuário já está em uso');
      }

      throw error;
    }

    return { message: 'Usuário registrado com sucesso!', username };
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}
