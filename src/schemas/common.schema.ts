import { z } from 'zod';
import mongoose from 'mongoose';

import { roles } from '../config/roles';
import { tokenTypes } from '../config/tokens';

export const objectIdSchema = z.string().refine((val) => mongoose.isValidObjectId(val), {
  error: 'Must be a valid Mongo ID',
});

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be max 128 characters')
  .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Password must contain at least one letter and one number');

// Validates the 3-part base64url JWT structure
export const jwtTokenSchema = z.jwt({ alg: 'HS256' });

export const roleSchema = z.enum(roles);

export const tokenTypeSchema = z.enum(tokenTypes);
