import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type CampaignInviteDocument = HydratedDocument<CampaignInvite>;

@Schema({ timestamps: true, versionKey: false })
export class CampaignInvite {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Campaign',
    required: true,
    unique: true,
  })
  campaignId!: Types.ObjectId;

  @Prop({ required: true, unique: true, select: false })
  codeHash!: string;

  @Prop({ required: true, default: true, index: true })
  active!: boolean;
}

export const CampaignInviteSchema =
  SchemaFactory.createForClass(CampaignInvite);
