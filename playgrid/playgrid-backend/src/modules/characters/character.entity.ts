import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity()
export class Character {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column()
  class!: string;

  @Column()
  level!: number;
}
