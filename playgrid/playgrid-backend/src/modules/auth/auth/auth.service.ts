import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  // 🔹 Simulação de banco de dados em memória
  private users = [
    {
      id: 1,
      username: 'igor',
      password: '123', // senha já criptografada
    },
  ];

  // 🔹 Valida usuário e senha
  async validateUser(username: string, password: string): Promise<any> {
    const user = this.users.find((u) => u.username === username);
    if (user && (await bcrypt.compare(password, user.password))) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { password, ...result } = user;
      return result;
    }
    return null;
  }

  // 🔹 Login: gera token JWT
  async login(user: { username: string; password: string }) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const validUser = await this.validateUser(user.username, user.password);
    if (!validUser) {
      return { message: 'Usuário ou senha inválidos' };
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
    const payload = { username: validUser.username, sub: validUser.id };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  // 🔹 Registro: adiciona novo usuário
  async register(username: string, password: string) {
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: this.users.length + 1,
      username,
      password: hashedPassword,
    };
    this.users.push(newUser);
    return { message: 'Usuário registrado com sucesso!', username };
  }
}
