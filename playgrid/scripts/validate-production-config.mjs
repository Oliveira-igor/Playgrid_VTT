import { accessSync, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { constants } from 'node:fs';

const options = parseArguments(process.argv.slice(2));
if (options.help) {
  console.log(
    'Usage: node scripts/validate-production-config.mjs [--scope all|backend|frontend] [--env path]',
  );
  process.exit(0);
}

const errors = [];
const env = {
  ...readEnvFile(options.env),
  ...process.env,
};
const checks = [];
const notices = [];

if (options.scope !== 'frontend') {
  validateMongoUri();
  validateJwtSecret();
  validateUploadsDirectory();
  validateHttpsOrigin('API_PUBLIC_URL');
  validateFrontendOrigin();
}

if (options.scope !== 'backend') {
  validateHttpsOrigin('VITE_API_URL');
  validateHttpsOrigin('VITE_SOCKET_URL');
  validateHttpsOrigin('FRONTEND_URL');
}

for (const check of checks) console.log(`OK  ${check}`);
for (const notice of notices) console.warn(`INFO ${notice}`);
for (const error of errors) console.error(`ERRO ${error}`);

if (errors.length) {
  console.error(
    `\nConfiguração de produção incompleta: ${errors.length} ajuste(s) necessário(s).`,
  );
  process.exitCode = 1;
} else {
  console.log('\nConfiguração válida para o escopo selecionado.');
}

function parseArguments(args) {
  const parsed = { scope: 'all', env: '', help: false };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--scope') {
      parsed.scope = args[index + 1] ?? '';
      index += 1;
    } else if (args[index] === '--env') {
      parsed.env = path.resolve(process.cwd(), args[index + 1] ?? '');
      index += 1;
    } else if (args[index] === '--help' || args[index] === '-h') {
      parsed.help = true;
    } else {
      throw new Error(`Opção desconhecida: ${args[index]}`);
    }
  }
  if (!['all', 'backend', 'frontend'].includes(parsed.scope)) {
    throw new Error('--scope aceita all, backend ou frontend.');
  }
  return parsed;
}

function readEnvFile(filePath) {
  if (!filePath) return {};
  if (!existsSync(filePath)) {
    errors.push(`Arquivo de ambiente não encontrado: ${filePath}`);
    return {};
  }

  const values = {};
  for (const line of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;

    let value = match[2];
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, '').trim();
    }
    values[match[1]] = value;
  }
  return values;
}

function validateMongoUri() {
  const value = env.MONGODB_URI?.trim();
  if (!value) {
    errors.push('MONGODB_URI ausente; configure a URI do banco Atlas.');
    return;
  }
  try {
    const parsed = new URL(value);
    if (
      !['mongodb:', 'mongodb+srv:'].includes(parsed.protocol) ||
      !parsed.hostname ||
      parsed.hostname.includes('<')
    ) {
      throw new Error();
    }
    checks.push('MONGODB_URI possui protocolo e host válidos.');
  } catch {
    errors.push('MONGODB_URI inválida; use mongodb:// ou mongodb+srv:// com host real.');
  }
}

function validateJwtSecret() {
  const value = env.JWT_SECRET?.trim();
  if (!value) {
    errors.push('JWT_SECRET ausente; gere um segredo exclusivo para produção.');
  } else if (
    value.length < 32 ||
    /replace|example|changeme|segredo-super-seguro/i.test(value)
  ) {
    errors.push('JWT_SECRET precisa ser exclusivo e conter ao menos 32 caracteres.');
  } else {
    checks.push('JWT_SECRET está presente e atende ao tamanho mínimo.');
  }
}

function validateUploadsDirectory() {
  const value = env.UPLOADS_DIR?.trim();
  if (!value) {
    errors.push('UPLOADS_DIR ausente; aponte para o disco persistente do backend.');
    return;
  }
  const absolute =
    path.isAbsolute(value) ||
    path.posix.isAbsolute(value) ||
    path.win32.isAbsolute(value);
  if (!absolute) {
    errors.push('UPLOADS_DIR deve ser um caminho absoluto.');
    return;
  }

  const nativeAbsolute =
    process.platform === 'win32'
      ? path.win32.isAbsolute(value)
      : path.posix.isAbsolute(value);
  if (nativeAbsolute) {
    let existingParent = path.resolve(value);
    while (!existsSync(existingParent)) {
      const parent = path.dirname(existingParent);
      if (parent === existingParent) break;
      existingParent = parent;
    }
    try {
      if (!statSync(existingParent).isDirectory()) {
        errors.push('UPLOADS_DIR e seus diretórios pais precisam ser diretórios.');
        return;
      }
      accessSync(existingParent, constants.W_OK);
    } catch {
      errors.push(
        'UPLOADS_DIR não é gravável; verifique o disco persistente e suas permissões.',
      );
      return;
    }
  } else {
    notices.push(
      'UPLOADS_DIR usa o formato do host de produção; a permissão do mount será confirmada pelo backend nesse host.',
    );
  }
  checks.push('UPLOADS_DIR possui um caminho absoluto.');
}

function validateHttpsOrigin(key) {
  const value = env[key]?.trim();
  if (!value) {
    errors.push(`${key} ausente; configure a origem HTTPS correspondente.`);
    return;
  }
  try {
    const parsed = new URL(value);
    if (
      parsed.protocol !== 'https:' ||
      parsed.origin !== value.replace(/\/$/, '') ||
      parsed.hostname.includes('<')
    ) {
      throw new Error();
    }
    checks.push(`${key} é uma origem HTTPS válida.`);
  } catch {
    errors.push(`${key} deve ser uma origem HTTPS válida, sem caminho ou placeholder.`);
  }
}

function validateFrontendOrigin() {
  const frontends = (env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (!frontends.length) {
    errors.push('CORS_ORIGINS ausente; inclua os domínios Firebase do frontend.');
    return;
  }

  const normalizedOrigins = [];
  for (const origin of frontends) {
    try {
      const parsed = new URL(origin);
      if (
        parsed.protocol !== 'https:' ||
        parsed.origin !== origin.replace(/\/$/, '') ||
        parsed.hostname.includes('<')
      ) {
        throw new Error();
      }
      normalizedOrigins.push(parsed.origin);
    } catch {
      errors.push(`Origem inválida em CORS_ORIGINS: ${origin || '(vazia)'}.`);
    }
  }

  const frontendUrl = env.FRONTEND_URL?.trim();
  if (!frontendUrl) {
    errors.push('FRONTEND_URL ausente; configure a URL pública principal do Firebase.');
  } else {
    try {
      const parsed = new URL(frontendUrl);
      if (
        parsed.protocol !== 'https:' ||
        parsed.origin !== frontendUrl.replace(/\/$/, '') ||
        !normalizedOrigins.includes(parsed.origin)
      ) {
        throw new Error();
      }
      checks.push('FRONTEND_URL é HTTPS e está permitido em CORS_ORIGINS.');
    } catch {
      errors.push('FRONTEND_URL deve ser HTTPS e também estar listado em CORS_ORIGINS.');
    }
  }
}
