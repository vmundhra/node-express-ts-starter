import mongoose, { type HydratedDocument, Model, Schema } from 'mongoose';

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
 * Mongoose document type used internally inside models and services.
 * Never expose this to controllers or API responses — map to TokenDto instead.
 */
export type TokenDocument = HydratedDocument<
  TokenRawAttrs & {
    blacklisted: boolean;
    createdAt: Date;
    updatedAt: Date;
  }
>;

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

const Token = mongoose.model<TokenRawAttrs, TokenModel>('Token', tokenSchema);

export default Token;
