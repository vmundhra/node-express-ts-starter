import { z } from 'zod';
import mongoose from 'mongoose';

// const mongoIdRegex = /^[0-9a-fA-F]{24}$/;
// export const objectId = z.string().regex(mongoIdRegex, 'must be a valid mongo id');

export const objectId = z.string().refine((val) => mongoose.isValidObjectId(val), {
  error: 'Must be a valid Mongo ID',
});

export const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be max 128 characters')
  .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Password must contain at least one letter and one number');
