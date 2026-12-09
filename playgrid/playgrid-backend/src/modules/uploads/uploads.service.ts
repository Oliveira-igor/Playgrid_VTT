import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getUploadsDirectory } from './uploads.config';

export type UploadCategory = 'maps' | 'tokens';

export interface UploadedImage {
  buffer: Buffer;
  mimetype: string;
}

export interface UploadResponse {
  url: string;
  filename: string;
}

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

@Injectable()
export class UploadsService {
  private readonly uploadsDirectory: string;
  private readonly publicApiUrl: string;

  constructor(configService: ConfigService) {
    this.uploadsDirectory = getUploadsDirectory(configService);
    this.publicApiUrl = (
      configService.get<string>('API_PUBLIC_URL') || 'http://localhost:3000'
    ).replace(/\/+$/, '');
    if (!configService.get<string>('API_PUBLIC_URL') && process.env.NODE_ENV === 'production') {
      throw new Error('API_PUBLIC_URL é obrigatório em produção');
    }
  }

  async saveImage(
    category: UploadCategory,
    file: UploadedImage | undefined,
  ): Promise<UploadResponse> {
    if (!file) {
      throw new BadRequestException('Selecione uma imagem para enviar');
    }

    const extension = MIME_EXTENSIONS[file.mimetype];
    if (!extension || detectImageMime(file.buffer) !== file.mimetype) {
      throw new BadRequestException(
        'O conteúdo do arquivo não corresponde a uma imagem PNG, JPG ou WEBP válida',
      );
    }

    const filename = `${randomUUID()}.${extension}`;
    const categoryDirectory = join(this.uploadsDirectory, category);
    await mkdir(categoryDirectory, { recursive: true });
    await writeFile(join(categoryDirectory, filename), file.buffer, {
      flag: 'wx',
    });

    return {
      url: `${this.publicApiUrl}/uploads/${category}/${filename}`,
      filename,
    };
  }
}

function detectImageMime(buffer: Buffer): string | null {
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    )
  ) {
    return 'image/png';
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}
