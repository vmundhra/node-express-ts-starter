import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';
import type { ConnectOptions } from 'mongoose';

dotenv.config({
  path: path.join(__dirname, '../../.env'),
  quiet: true,
});

const developmentCorsOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

const isHttpOrigin = (origin: string): boolean => {
  try {
    const url = new URL(origin);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.origin === origin;
  } catch {
    return false;
  }
};

export const envVarsSchema = z
  .object({
    NODE_ENV: z.enum(['production', 'development', 'test']),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    MONGODB_URL: z.string().min(1, 'Mongo DB url is required'),
    JWT_SECRET: z.string().trim().min(1, 'JWT secret key is required'),
    JWT_ACCESS_EXPIRATION_MINUTES: z.coerce.number().int().positive().default(30),
    JWT_REFRESH_EXPIRATION_DAYS: z.coerce.number().int().positive().default(30),
    JWT_RESET_PASSWORD_EXPIRATION_MINUTES: z.coerce.number().int().positive().default(10),
    JWT_VERIFY_EMAIL_EXPIRATION_MINUTES: z.coerce.number().int().positive().default(10),
    SMTP_HOST: z.string().trim().optional(),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
    SMTP_USERNAME: z.string().trim().optional(),
    SMTP_PASSWORD: z.string().trim().optional(),
    EMAIL_FROM: z.string().trim().optional(),
    FRONTEND_URL: z.url().optional(),
    CORS_ORIGINS: z
      .string()
      .optional()
      .transform(
        (value) =>
          value
            ?.split(',')
            .map((origin) => origin.trim())
            .filter(Boolean) ?? [],
      ),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') {
      return;
    }

    if (env.JWT_SECRET.length < 32) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_SECRET'],
        message: 'JWT secret must be at least 32 characters in production',
      });
    }

    if (env.CORS_ORIGINS.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['CORS_ORIGINS'],
        message: 'CORS_ORIGINS must contain at least one allowed origin in production',
      });
    }

    env.CORS_ORIGINS.forEach((origin) => {
      if (origin === '*' || !isHttpOrigin(origin)) {
        ctx.addIssue({
          code: 'custom',
          path: ['CORS_ORIGINS'],
          message: 'Production CORS origins must be explicit HTTP or HTTPS origins; wildcard is not allowed',
        });
      }
    });

    if (!env.FRONTEND_URL?.startsWith('https://')) {
      ctx.addIssue({
        code: 'custom',
        path: ['FRONTEND_URL'],
        message: 'A secure HTTPS FRONTEND_URL is required in production',
      });
    }

    const smtpFields = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USERNAME', 'SMTP_PASSWORD', 'EMAIL_FROM'] as const;
    smtpFields.forEach((field) => {
      if (!env[field]) {
        ctx.addIssue({
          code: 'custom',
          path: [field],
          message: `${field} is required in production`,
        });
      }
    });

    if (env.EMAIL_FROM && !z.email().safeParse(env.EMAIL_FROM).success) {
      ctx.addIssue({
        code: 'custom',
        path: ['EMAIL_FROM'],
        message: 'EMAIL_FROM must be a valid email address in production',
      });
    }
  });

const envVars = envVarsSchema.parse(process.env);

const config = {
  env: envVars.NODE_ENV,
  port: envVars.PORT,

  mongoose: {
    url: envVars.MONGODB_URL,
    options: {} satisfies ConnectOptions,
  },

  jwt: {
    secret: envVars.JWT_SECRET,
    accessExpirationMinutes: envVars.JWT_ACCESS_EXPIRATION_MINUTES,
    refreshExpirationDays: envVars.JWT_REFRESH_EXPIRATION_DAYS,
    resetPasswordExpirationMinutes: envVars.JWT_RESET_PASSWORD_EXPIRATION_MINUTES,
    verifyEmailExpirationMinutes: envVars.JWT_VERIFY_EMAIL_EXPIRATION_MINUTES,
  },

  email: {
    smtp: {
      host: envVars.SMTP_HOST,
      port: envVars.SMTP_PORT,
      auth: {
        user: envVars.SMTP_USERNAME,
        pass: envVars.SMTP_PASSWORD,
      },
    },
    from: envVars.EMAIL_FROM,
    frontendUrl: envVars.FRONTEND_URL ?? 'http://localhost:3000',
  },

  cors: {
    allowedOrigins:
      envVars.CORS_ORIGINS.length > 0
        ? envVars.CORS_ORIGINS
        : envVars.NODE_ENV === 'production'
          ? []
          : developmentCorsOrigins,
  },
};

export default config;
