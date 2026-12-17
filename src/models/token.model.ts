import mongoose, { type HydratedDocument, Model, Schema } from 'mongoose';

import { toJSON } from './plugins';
import { tokenTypes, type TokenType } from '../config/tokens';

// =========================================================================
// 1. TYPE ARCHITECTURE
// =========================================================================

/**
 * Raw data attributes needed to build a new Token.
 */
export interface TokenRawAttrs {
  token: string;
  user: mongoose.Types.ObjectId;
  type: TokenType;
  expires: Date;
  blacklisted?: boolean;
}

/**
 * The document type used inside the application.
 * Merges raw attributes with Mongoose fields and timestamps.
 */
export type TokenDocument = HydratedDocument<
  TokenRawAttrs & {
    blacklisted: boolean;
    createdAt: Date;
    updatedAt: Date;
  }
>;

/**
 * The clean shape sent over the wire to API clients.
 * Matches the toJSON plugin transform: removes timestamps and replaces _id with id.
 */
export interface TokenJSON {
  id: string;
  token: string;
  user: string;
  type: TokenType;
  expires: Date;
  blacklisted: boolean;
}

type TokenModel = Model<TokenRawAttrs, unknown, unknown, unknown, TokenDocument>;

// =========================================================================
// 2. SCHEMA & MODEL IMPLEMENTATION
// =========================================================================

const tokenSchema = new Schema<TokenRawAttrs, TokenModel>(
  {
    token: { type: String, required: true, index: true },
    user: {
      type: mongoose.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [tokenTypes.REFRESH, tokenTypes.RESET_PASSWORD, tokenTypes.VERIFY_EMAIL],
      required: true,
    },
    expires: { type: Date, required: true },
    blacklisted: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  },
);

tokenSchema.plugin(toJSON);

const Token = mongoose.model<TokenRawAttrs, TokenModel>('Token', tokenSchema);

export default Token;
