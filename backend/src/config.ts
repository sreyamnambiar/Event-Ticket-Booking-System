import 'dotenv/config';

export interface Config {
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  adminEmail?: string;
  adminPassword?: string;
}

const DEV_SECRET = 'dev-only-secret-change-me';

/** Reads settings from the environment. Refuses to start in production with the dev secret. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const jwtSecret = env.JWT_SECRET ?? DEV_SECRET;
  const databaseUrl = env.DATABASE_URL?.trim();
  if (!databaseUrl) throw new Error('DATABASE_URL must be set');
  if (env.NODE_ENV === 'production' && jwtSecret === DEV_SECRET) {
    throw new Error('JWT_SECRET must be set when NODE_ENV=production');
  }
  return {
    port: Number(env.PORT ?? 4000),
    databaseUrl,
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '2h',
    adminEmail: env.ADMIN_EMAIL,
    adminPassword: env.ADMIN_PASSWORD,
  };
}
