import { loadConfig } from '../../src/config';

describe('loadConfig', () => {
  it('requires a PostgreSQL connection URL', () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL/);
  });

  it('reads values from the environment', () => {
    const config = loadConfig({
      PORT: '8080',
      JWT_SECRET: 's3cret',
      DATABASE_URL: 'postgres://localhost:5432/doorlist',
    });
    expect(config).toMatchObject({
      port: 8080,
      jwtSecret: 's3cret',
      databaseUrl: 'postgres://localhost:5432/doorlist',
    });
  });

  it('refuses the development secret in production', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', DATABASE_URL: 'postgres://localhost/doorlist' })).toThrow(
      /JWT_SECRET/,
    );
  });
});
