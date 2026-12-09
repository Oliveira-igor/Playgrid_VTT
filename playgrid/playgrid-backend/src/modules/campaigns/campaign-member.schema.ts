import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { Role } from './role.enum';

export type CampaignMemberDocument = HydratedDocument<CampaignMember>;

@Schema({ timestamps: true, toJSON: { virtuals: true, versionKey: false } })
export class CampaignMember {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Campaign',
    required: true,
    index: true,
  })
  campaignId!: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  userId!: Types.ObjectId;

  @Prop({ type: String, enum: Role, required: true, default: Role.PLAYER })
  role!: Role;
}

export const CampaignMemberSchema =
  SchemaFactory.createForClass(CampaignMember);

CampaignMemberSchema.index({ campaignId: 1, userId: 1 }, { unique: true });
