import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';
import { ConnectOptions } from 'mongoose';

dotenv.config({
  path: path.join(__dirname, '../../.env'),
  quiet: true,
});

// 1. Environment variables schema
const envVarsSchema = z.object({
  NODE_ENV: z.enum(['production', 'development', 'test']),
  PORT: z.coerce.number().default(3000),

  MONGODB_URL: z.string().min(1, 'Mongo DB url is required'),

  JWT_SECRET: z.string().min(1, 'JWT secret key is required'),
  JWT_ACCESS_EXPIRATION_MINUTES: z.coerce.number().default(30),
  JWT_REFRESH_EXPIRATION_DAYS: z.coerce.number().default(30),
  JWT_RESET_PASSWORD_EXPIRATION_MINUTES: z.coerce.number().default(10),
  JWT_VERIFY_EMAIL_EXPIRATION_MINUTES: z.coerce.number().default(10),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USERNAME: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  // Used only in email links; a running frontend is not required to start the API.
  // Set this to the real frontend URL when email is enabled.
  FRONTEND_URL: z.url().default('http://localhost:8000'),
});

/*
 // you can derive types like this
 export type EnvVars = z.infer<typeof envVarsSchema>;
*/

/* two useful zod utilities:
 type Input = z.input<typeof envVarsSchema>;  //represents the data before validation.
 type Output = z.output<typeof envVarsSchema>; //represents the data after validation and transformations.
*/

// 2. Validate environment variables
const envVars = envVarsSchema.parse(process.env);

// 3. Build application configuration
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
    frontendUrl: envVars.FRONTEND_URL,
  },
};

export default config;
