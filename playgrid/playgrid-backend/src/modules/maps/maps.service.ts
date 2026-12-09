import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CampaignsService } from '../campaigns/campaigns.service';
import { Token } from '../tokens/schemas/token.schema';
import { CreateMapDto } from './dto/create-map.dto';
import { UpdateMapDto } from './dto/update-map.dto';
import { Map, MapDocument } from './entities/map.entity';

@Injectable()
export class MapsService {
  constructor(
    @InjectModel(Map.name)
    private readonly mapModel: Model<Map>,
    @InjectModel(Token.name)
    private readonly tokenModel: Model<Token>,
    private readonly campaignsService: CampaignsService,
  ) {}

  async findAll(campaignId: string, ownerId: string): Promise<MapDocument[]> {
    await this.campaignsService.findOne(campaignId, ownerId);
    return this.mapModel.find({ campaign: campaignId }).exec();
  }

  async findOne(
    id: string,
    campaignId: string,
    ownerId: string,
  ): Promise<MapDocument> {
    await this.campaignsService.findOne(campaignId, ownerId);
    const map = await this.mapModel
      .findOne({ _id: id, campaign: campaignId })
      .exec();
    if (!map) {
      throw new NotFoundException('Mapa não encontrado');
    }

    return map;
  }

  async create(
    campaignId: string,
    ownerId: string,
    data: CreateMapDto,
  ): Promise<MapDocument> {
    await this.campaignsService.findOne(campaignId, ownerId);
    return new this.mapModel({
      ...data,
      description: data.description ?? null,
      campaign: campaignId,
    }).save();
  }

  async update(
    id: string,
    campaignId: string,
    ownerId: string,
    changes: UpdateMapDto,
  ): Promise<MapDocument> {
    await this.campaignsService.findOne(campaignId, ownerId);
    const map = await this.mapModel
      .findOneAndUpdate(
        { _id: id, campaign: campaignId },
        { $set: changes },
        { new: true, runValidators: true },
      )
      .exec();
    if (!map) {
      throw new NotFoundException('Mapa não encontrado');
    }

    return map;
  }

  async remove(
    id: string,
    campaignId: string,
    ownerId: string,
  ): Promise<void> {
    await this.campaignsService.findOne(campaignId, ownerId);
    const map = await this.mapModel
      .findOneAndDelete({ _id: id, campaign: campaignId })
      .exec();
    if (!map) {
      throw new NotFoundException('Mapa não encontrado');
    }

    await this.tokenModel.deleteMany({ map: map._id }).exec();
  }
}
