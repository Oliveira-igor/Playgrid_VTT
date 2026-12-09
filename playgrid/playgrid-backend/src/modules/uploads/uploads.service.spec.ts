import { BadRequestException } from '@nestjs/common';
jest.mock('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

import { ConfigService } from '@nestjs/config';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { UploadsService } from './uploads.service';

describe('UploadsService', () => {
  let directory: string;
  let service: UploadsService;

  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), 'playgrid-uploads-'));
    const config = {
      get: (key: string) =>
        key === 'UPLOADS_DIR'
          ? directory
          : key === 'API_PUBLIC_URL'
            ? 'https://api.playgrid.example/'
            : undefined,
    };
    service = new UploadsService(config as ConfigService);
  });

  afterAll(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it('stores verified images and returns a public URL and safe filename', async () => {
    const buffer = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
    ]);

    const result = await service.saveImage('maps', {
      buffer,
      mimetype: 'image/png',
    });

    expect(result.url).toBe(
      `https://api.playgrid.example/uploads/maps/${result.filename}`,
    );
    expect(result.filename).toMatch(/^[\da-f-]+\.png$/i);
    await expect(
      readFile(join(directory, 'maps', result.filename)),
    ).resolves.toEqual(buffer);
  });

  it('rejects file contents that do not match the declared image type', async () => {
    await expect(
      service.saveImage('tokens', {
        buffer: Buffer.from('not an image'),
        mimetype: 'image/png',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects missing files', async () => {
    await expect(
      service.saveImage('tokens', undefined),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
