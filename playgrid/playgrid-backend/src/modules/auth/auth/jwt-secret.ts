const LOCAL_JWT_SECRET = 'segredo-super-seguro';

export function getJwtSecret(secret: string | undefined): string {
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET é obrigatório em produção');
  }
  return LOCAL_JWT_SECRET;
}
