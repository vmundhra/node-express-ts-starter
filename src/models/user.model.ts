import mongoose, { type HydratedDocument, Model, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

import { toJSON, paginate, type PaginatedResult } from './plugins'; // Imported from plugin file
import { roles } from '../config/roles';

// =========================================================================
// 1. TYPE ARCHITECTURE
// =========================================================================

/**
 * Raw data attributes needed to build a new User.
 */
export interface UserRawAttrs {
  name: string;
  email: string;
  password: string;
  role?: (typeof roles)[number];
  isEmailVerified?: boolean;
}

/**
 * Instance/Document methods available on hydrated instances.
 */
interface UserMethods {
  isPasswordMatch(password: string): Promise<boolean>;
}

/**
 * The document type used inside the application.
 * Merges raw attributes, Mongoose fields, and custom instance methods.
 */
export type UserDocument = HydratedDocument<
  UserRawAttrs & {
    role: (typeof roles)[number];
    isEmailVerified: boolean;
    createdAt: Date;
    updatedAt: Date;
  },
  UserMethods
>;

/**
 * The clean shape sent over the wire to API clients.
 * Matches  toJSON test logic exactly: strips password, __v, createdAt, and updatedAt.
 * Replaces _id with string id.
 */
export interface UserJSON {
  id: string;
  name: string;
  email: string;
  role: (typeof roles)[number];
  isEmailVerified: boolean;
}

/**
 * Static methods accessible directly via `User.<method>()`.
 * Safely inherits the dynamic generic shape from paginate plugin.
 */
interface UserModel extends Model<UserRawAttrs, unknown, UserMethods, UserDocument> {
  isEmailTaken(email: string, excludeUserId?: mongoose.Types.ObjectId): Promise<boolean>;
  paginate(
    filter: mongoose.QueryFilter<UserRawAttrs>,
    options: {
      page?: number;
      limit?: number;
      sortBy?: string;
      populate?: string;
    },
  ): Promise<PaginatedResult<UserDocument>>;
}

// =========================================================================
// 2. SCHEMA & MODEL IMPLEMENTATION
// =========================================================================

const userSchema = new Schema<UserRawAttrs, UserModel, UserMethods>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      validate: {
        validator: (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        message: 'Invalid email',
      },
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      validate: {
        validator: (value: string): boolean => /\d/.test(value) && /[a-zA-Z]/.test(value),
        message: 'Password must contain at least one letter and one number',
      },
      private: true, // Listened to by toJSON plugin
    },
    role: { type: String, enum: roles, default: 'user' },
    isEmailVerified: { type: Boolean, default: false },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt to the DB
  },
);

// Apply plugins
userSchema.plugin(toJSON);
userSchema.plugin(paginate);

// Statics
userSchema.static('isEmailTaken', async function (email: string, excludeUserId?: mongoose.Types.ObjectId): Promise<boolean> {
  const filter: Record<string, unknown> = { email };
  if (excludeUserId) {
    filter._id = { $ne: excludeUserId };
  }
  return (await this.findOne(filter)) !== null;
});

// Methods
userSchema.method('isPasswordMatch', async function (password: string): Promise<boolean> {
  return bcrypt.compare(password, this.password);
});

// Hooks
userSchema.pre('save', async function () {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 8);
  }
});

const User = mongoose.model<UserRawAttrs, UserModel>('User', userSchema);

export default User;
