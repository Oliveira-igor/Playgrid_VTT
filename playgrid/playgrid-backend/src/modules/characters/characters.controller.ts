import { Controller, Get, Post, Body } from '@nestjs/common';
import { CharactersService } from './characters.service';
import { Character } from './character.entity';

@Controller('characters')
export class CharactersController {
  constructor(private readonly charactersService: CharactersService) {}

  @Get()
  findAll(): Promise<Character[]> {
    return this.charactersService.findAll();
  }

  @Post()
  create(@Body() character: Partial<Character>): Promise<Character> {
    return this.charactersService.create(character);
  }
}
