import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type DiceRollDocument = HydratedDocument<DiceRoll>;

@Schema({ timestamps: true, toJSON: { virtuals: true, versionKey: false } })
export class DiceRoll {
  @Prop({ required: true, min: 1, max: 100 })
  count!: number;

  @Prop({ required: true, min: 2, max: 1000 })
  sides!: number;

  @Prop({ required: true })
  modifier!: number;

  @Prop({ type: [Number], required: true })
  rolls!: number[];

  @Prop({ required: true })
  total!: number;

  @Prop({ required: true, trim: true })
  notation!: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  user!: Types.ObjectId;
}

export const DiceRollSchema = SchemaFactory.createForClass(DiceRoll);
