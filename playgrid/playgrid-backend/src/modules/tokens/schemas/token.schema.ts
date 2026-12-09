import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type TokenDocument = HydratedDocument<Token>;

@Schema({ timestamps: true, toJSON: { virtuals: true, versionKey: false } })
export class Token {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true })
  imageUrl!: string;

  @Prop({ required: true, min: 0 })
  x!: number;

  @Prop({ required: true, min: 0 })
  y!: number;

  @Prop({ default: 1, min: 0.1 })
  size!: number;

  @Prop({ default: 0, min: 0, max: 359 })
  rotation!: number;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Map',
    required: true,
    index: true,
  })
  map!: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Character',
    default: null,
    index: true,
  })
  characterId?: Types.ObjectId | null;
}

export const TokenSchema = SchemaFactory.createForClass(Token);
