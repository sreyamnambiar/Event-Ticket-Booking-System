import { loadConfig } from '../../src/config';

describe('loadConfig', () => {
  it('falls back to sensible development defaults', () => {
    const config = loadConfig({});
    expect(config.port).toBe(4000);
    expect(config.databasePath).toBe('./data/tickets.db');
  });

  it('reads values from the environment', () => {
    const config = loadConfig({ PORT: '8080', JWT_SECRET: 's3cret', DATABASE_PATH: '/tmp/x.db' });
    expect(config).toMatchObject({ port: 8080, jwtSecret: 's3cret', databasePath: '/tmp/x.db' });
  });

  it('refuses the development secret in production', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
  });
});
