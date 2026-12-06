import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Character } from './character.entity';

@Injectable()
export class CharactersService {
  constructor(
    @InjectRepository(Character)
    private charactersRepository: Repository<Character>,
  ) {}

  async findAll(): Promise<Character[]> {
    return await this.charactersRepository.find();
  }

  async create(character: Partial<Character>): Promise<Character> {
    const newChar = this.charactersRepository.create(character);
    return await this.charactersRepository.save(newChar);
  }
}
