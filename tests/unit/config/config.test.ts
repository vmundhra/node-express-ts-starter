import { envVarsSchema } from '../../../src/config/config';

const validProductionEnv = (): Record<string, string> => ({
  NODE_ENV: 'production',
  MONGODB_URL: 'mongodb://127.0.0.1:27017/node-starter',
  JWT_SECRET: 'a-production-secret-with-at-least-32-characters',
  CORS_ORIGINS: 'https://app.example.test',
  FRONTEND_URL: 'https://app.example.test',
  SMTP_HOST: 'smtp.example.test',
  SMTP_PORT: '587',
  SMTP_USERNAME: 'smtp-user',
  SMTP_PASSWORD: 'smtp-password',
  EMAIL_FROM: 'support@example.test',
});

describe('environment configuration validation', () => {
  test('accepts complete production settings and normalizes CORS origins', () => {
    const result = envVarsSchema.safeParse(validProductionEnv());

    expect(result.success).toBe(true);
    expect(result.success ? result.data.CORS_ORIGINS : undefined).toEqual(['https://app.example.test']);
    expect(result.success ? result.data.SMTP_PORT : undefined).toBe(587);
  });

  test('rejects wildcard CORS and missing production email settings', () => {
    const env = validProductionEnv();
    env.CORS_ORIGINS = '*';
    env.FRONTEND_URL = '';
    env.SMTP_PASSWORD = '';

    const result = envVarsSchema.safeParse(env);

    expect(result.success).toBe(false);
    const invalidFields = result.success ? [] : result.error.issues.map((issue) => issue.path[0]);
    expect(invalidFields).toContain('CORS_ORIGINS');
    expect(invalidFields).toContain('FRONTEND_URL');
    expect(invalidFields).toContain('SMTP_PASSWORD');
  });

  test('rejects whitespace-only JWT and SMTP fields plus invalid sender email', () => {
    const env = {
      ...validProductionEnv(),
      JWT_SECRET: ' ',
      SMTP_HOST: ' ',
      SMTP_USERNAME: ' ',
      SMTP_PASSWORD: ' ',
      EMAIL_FROM: 'invalid',
    };

    const result = envVarsSchema.safeParse(env);

    expect(result.success).toBe(false);
    const invalidFields = result.success ? [] : result.error.issues.map((issue) => issue.path[0]);
    expect(invalidFields).toContain('JWT_SECRET');
    expect(invalidFields).toContain('SMTP_HOST');
    expect(invalidFields).toContain('SMTP_USERNAME');
    expect(invalidFields).toContain('SMTP_PASSWORD');
    expect(invalidFields).toContain('EMAIL_FROM');
  });

  test('allows development defaults but rejects non-positive token durations', () => {
    const development = envVarsSchema.safeParse({
      NODE_ENV: 'development',
      MONGODB_URL: 'mongodb://127.0.0.1:27017/node-starter',
      JWT_SECRET: 'local-development-secret',
    });
    const invalidDuration = envVarsSchema.safeParse({
      NODE_ENV: 'development',
      MONGODB_URL: 'mongodb://127.0.0.1:27017/node-starter',
      JWT_SECRET: 'local-development-secret',
      JWT_ACCESS_EXPIRATION_MINUTES: '-1',
    });

    expect(development.success).toBe(true);
    expect(invalidDuration.success).toBe(false);
  });
});
