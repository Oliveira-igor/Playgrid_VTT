import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/auth/guards/jwt-auth.guard';
import {
  UploadedImage,
  UploadCategory,
  UploadsService,
} from './uploads.service';

const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

@UseGuards(JwtAuthGuard)
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('maps')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 15 * 1024 * 1024, files: 1 },
      fileFilter: (_request, file, callback) => {
        if (!IMAGE_TYPES.has(file.mimetype)) {
          callback(
            new BadRequestException('Mapas aceitam apenas PNG, JPG ou WEBP'),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  uploadMap(@UploadedFile() file: UploadedImage | undefined) {
    return this.uploadsService.saveImage('maps', file);
  }

  @Post('tokens')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
      fileFilter: (_request, file, callback) => {
        if (!IMAGE_TYPES.has(file.mimetype)) {
          callback(
            new BadRequestException('Tokens aceitam apenas PNG, JPG ou WEBP'),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  uploadToken(@UploadedFile() file: UploadedImage | undefined) {
    return this.uploadsService.saveImage('tokens', file);
  }
}
