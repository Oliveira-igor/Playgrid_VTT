import { CreateCharacterDto } from './create-character.dto';

export class UpdateCharacterDto implements Partial<CreateCharacterDto> {
  name?: string;
  race?: string;
  class?: string;
  level?: number;
  hp?: number;
  maxHp?: number;
  ac?: number;
  strength?: number;
  dexterity?: number;
  constitution?: number;
  intelligence?: number;
  wisdom?: number;
  charisma?: number;
  notes?: string;
  tokenImageUrl?: string;
}
