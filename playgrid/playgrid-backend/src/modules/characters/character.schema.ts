import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type CharacterDocument = HydratedDocument<Character>;

@Schema({ timestamps: true, toJSON: { virtuals: true, versionKey: false } })
export class Character {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  ownerId!: Types.ObjectId;

  @Prop({ default: '', trim: true, maxlength: 80 })
  race!: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  class!: string;

  @Prop({ required: true, min: 1, max: 20, default: 1 })
  level!: number;

  @Prop({ min: 0, default: 10 })
  hp!: number;

  @Prop({ min: 1, default: 10 })
  maxHp!: number;

  @Prop({ min: 0, max: 100, default: 10 })
  ac!: number;

  @Prop({ min: 1, max: 30, default: 10 })
  strength!: number;

  @Prop({ min: 1, max: 30, default: 10 })
  dexterity!: number;

  @Prop({ min: 1, max: 30, default: 10 })
  constitution!: number;

  @Prop({ min: 1, max: 30, default: 10 })
  intelligence!: number;

  @Prop({ min: 1, max: 30, default: 10 })
  wisdom!: number;

  @Prop({ min: 1, max: 30, default: 10 })
  charisma!: number;

  @Prop({ default: '', maxlength: 5000 })
  notes!: string;

  @Prop({ default: '', trim: true, maxlength: 2048 })
  tokenImageUrl!: string;
}

export const CharacterSchema = SchemaFactory.createForClass(Character);
