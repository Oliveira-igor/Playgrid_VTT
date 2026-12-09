import type { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';

export function getUploadsDirectory(configService: ConfigService): string {
  const configuredDirectory = configService.get<string>('UPLOADS_DIR');
  if (!configuredDirectory && process.env.NODE_ENV === 'production') {
    throw new Error('UPLOADS_DIR deve apontar para o disco persistente em produção');
  }
  return resolve(
    configuredDirectory || join(process.cwd(), 'uploads'),
  );
}
