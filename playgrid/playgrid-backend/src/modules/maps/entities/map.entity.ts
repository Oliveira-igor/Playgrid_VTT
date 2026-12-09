import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type MapDocument = HydratedDocument<Map>;

@Schema({ timestamps: true, toJSON: { virtuals: true, versionKey: false } })
export class Map {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true })
  imageUrl!: string;

  @Prop({ required: true, min: 1 })
  width!: number;

  @Prop({ required: true, min: 1 })
  height!: number;

  @Prop({ required: true, min: 1 })
  gridSize!: number;

  @Prop({ type: String, default: null })
  description!: string | null;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Campaign',
    required: true,
    index: true,
  })
  campaign!: Types.ObjectId;
}

export const MapSchema = SchemaFactory.createForClass(Map);
