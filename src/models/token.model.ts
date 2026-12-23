import mongoose, { Schema, type HydratedDocumentFromSchema, type InferSchemaType } from 'mongoose';

import { persistedTokenTypes } from '../config/tokens';

const tokenSchema = Schema.create(
  {
    token: { type: String, required: true, index: true },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: persistedTokenTypes,
      required: true,
    },
    expires: { type: Date, required: true },
    blacklisted: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  },
);

/**
 * Raw persisted attributes inferred from tokenSchema.
 */
export type TokenRawAttrs = InferSchemaType<typeof tokenSchema>;

/**
 * Mongoose document type used internally inside models and services.
 * Never expose this to controllers or API responses — map to TokenDto instead.
 */
export type TokenDocument = HydratedDocumentFromSchema<typeof tokenSchema>;

const Token = mongoose.model('Token', tokenSchema);

export default Token;
