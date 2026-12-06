import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard } from '@nestjs/passport';
import * as bcrypt from 'bcrypt';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // 🔹 Rota de Login
  @Post('login')
  login(@Body() body: { username: string; password: string }) {
    // Aqui você valida o usuário no banco (AuthService)
    return this.authService.login(body);
  }

  // 🔹 Rota de Registro
  @Post('register')
  async register(@Body() body: { username: string; password: string }) {
    const hashedPassword = await bcrypt.hash(body.password, 10);
    // Aqui você salvaria no banco (UserRepository, Prisma, TypeORM etc.)
    return {
      message: 'Usuário registrado com sucesso!',
      username: body.username,
      password: hashedPassword,
    };
  }

  // 🔹 Rota Protegida
  @UseGuards(AuthGuard('jwt'))
  @Get('profile')
  getProfile(@Request() req: { user: unknown }) {
    return req.user; // vem do validate() da JwtStrategy
  }
}
