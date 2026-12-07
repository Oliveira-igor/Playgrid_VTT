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

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body() credentials: { username: string; password: string }) {
    return this.authService.login(credentials);
  }

  @Post('register')
  register(@Body() credentials: { username: string; password: string }) {
    return this.authService.register(
      credentials.username,
      credentials.password,
    );
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('profile')
  getProfile(@Request() req: { user: unknown }) {
    return req.user;
  }
}
