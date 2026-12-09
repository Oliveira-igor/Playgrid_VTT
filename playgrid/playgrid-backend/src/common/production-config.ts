import { accessSync, constants, existsSync, statSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';

export function getProductionConfigErrors(
  env: NodeJS.ProcessEnv,
): string[] {
  if (env.NODE_ENV !== 'production') return [];

  const errors: string[] = [];
  const mongoUri = env.MONGODB_URI?.trim();
  if (!mongoUri) {
    errors.push('MONGODB_URI não foi configurada.');
  } else if (!isMongoUri(mongoUri)) {
    errors.push('MONGODB_URI deve ser uma URI mongodb:// ou mongodb+srv:// válida.');
  }

  const jwtSecret = env.JWT_SECRET?.trim();
  if (!jwtSecret) {
    errors.push('JWT_SECRET não foi configurado.');
  } else if (
    jwtSecret.length < 32 ||
    /replace|example|changeme|segredo-super-seguro/i.test(jwtSecret)
  ) {
    errors.push('JWT_SECRET deve ser exclusivo e ter pelo menos 32 caracteres.');
  }

  const uploadsDirectory = env.UPLOADS_DIR?.trim();
  if (!uploadsDirectory) {
    errors.push('UPLOADS_DIR deve apontar para o armazenamento persistente.');
  } else if (!isAbsolute(uploadsDirectory)) {
    errors.push('UPLOADS_DIR deve ser um caminho absoluto em produção.');
  } else if (!isWritableDirectoryOrParent(uploadsDirectory)) {
    errors.push(
      'UPLOADS_DIR não é gravável; verifique o mount do disco persistente e suas permissões.',
    );
  }

  if (!isHttpsOrigin(env.API_PUBLIC_URL)) {
    errors.push('API_PUBLIC_URL deve ser uma origem HTTPS válida.');
  }

  const origins = (env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (!origins.length) {
    errors.push('CORS_ORIGINS deve incluir o domínio do frontend.');
  } else if (origins.some((origin) => !isHttpsOrigin(origin))) {
    errors.push('Cada origem em CORS_ORIGINS deve ser uma origem HTTPS válida.');
  }

  return errors;
}

export function assertProductionEnvironment(
  env: NodeJS.ProcessEnv = process.env,
): void {
  const errors = getProductionConfigErrors(env);
  if (errors.length) {
    throw new Error(
      `Configuração de produção inválida:\n${errors.map((error) => `- ${error}`).join('\n')}`,
    );
  }
}

function isWritableDirectoryOrParent(directory: string): boolean {
  let candidate = resolve(directory);
  while (!existsSync(candidate)) {
    const parent = dirname(candidate);
    if (parent === candidate) return false;
    candidate = parent;
  }
  try {
    if (!statSync(candidate).isDirectory()) return false;
    accessSync(candidate, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function isMongoUri(value: string): boolean {
  if (!/^mongodb(?:\+srv)?:\/\//i.test(value)) return false;
  try {
    const parsed = new URL(value);
    return Boolean(parsed.hostname) && !parsed.hostname.includes('<');
  } catch {
    return false;
  }
}

function isHttpsOrigin(value: string | undefined): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === 'https:' &&
      parsed.origin === value.replace(/\/$/, '') &&
      !parsed.hostname.includes('<')
    );
  } catch {
    return false;
  }
}
