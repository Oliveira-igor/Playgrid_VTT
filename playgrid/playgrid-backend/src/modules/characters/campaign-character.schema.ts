import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type CampaignCharacterDocument = HydratedDocument<CampaignCharacter>;

@Schema({ timestamps: true, versionKey: false })
export class CampaignCharacter {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Campaign',
    required: true,
    index: true,
  })
  campaignId!: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Character',
    required: true,
    index: true,
  })
  characterId!: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  playerId!: Types.ObjectId;
}

export const CampaignCharacterSchema =
  SchemaFactory.createForClass(CampaignCharacter);

CampaignCharacterSchema.index(
  { campaignId: 1, playerId: 1 },
  { unique: true },
);
CampaignCharacterSchema.index(
  { campaignId: 1, characterId: 1 },
  { unique: true },
);
