export class CreateTokenDto {
  name?: string;
  imageUrl?: string;
  x!: number;
  y!: number;
  size?: number;
  rotation?: number;
  characterId?: string;
}
