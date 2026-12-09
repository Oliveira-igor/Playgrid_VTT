import { getProductionConfigErrors } from './production-config';

describe('production configuration', () => {
  const validEnvironment: NodeJS.ProcessEnv = {
    NODE_ENV: 'production',
    MONGODB_URI: 'mongodb+srv://playgrid:secret@cluster.mongodb.net/playgrid',
    JWT_SECRET: 'a-production-secret-with-at-least-32-characters',
    UPLOADS_DIR: process.cwd(),
    API_PUBLIC_URL: 'https://api.playgrid.example',
    CORS_ORIGINS:
      'https://playgrid.example,https://playgrid.firebaseapp.com',
  };

  it('accepts valid production settings', () => {
    expect(getProductionConfigErrors(validEnvironment)).toEqual([]);
  });

  it('reports all missing and unsafe settings with actionable names', () => {
    const errors = getProductionConfigErrors({ NODE_ENV: 'production' });

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('MONGODB_URI'),
        expect.stringContaining('JWT_SECRET'),
        expect.stringContaining('UPLOADS_DIR'),
        expect.stringContaining('API_PUBLIC_URL'),
        expect.stringContaining('CORS_ORIGINS'),
      ]),
    );
    expect(errors).toHaveLength(5);
  });

  it('does not impose production requirements on local development', () => {
    expect(getProductionConfigErrors({ NODE_ENV: 'development' })).toEqual([]);
  });
});
