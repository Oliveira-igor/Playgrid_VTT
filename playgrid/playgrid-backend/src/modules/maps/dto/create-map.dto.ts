export class CreateMapDto {
  name!: string;
  imageUrl!: string;
  width!: number;
  height!: number;
  gridSize!: number;
  description?: string | null;
}
