import mongoose, { Schema, type HydratedDocumentFromSchema, type InferSchemaType } from 'mongoose';
import bcrypt from 'bcryptjs';

import { roles } from '../config/roles';

const userSchema = Schema.create(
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
    },
    role: { type: String, enum: roles, default: 'user' },
    isEmailVerified: { type: Boolean, default: false },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt to the DB
    methods: {
      async isPasswordMatch(password: string): Promise<boolean> {
        return bcrypt.compare(password, this.password);
      },
    },
    statics: {
      async isEmailTaken(email: string, excludeUserId?: string | mongoose.Types.ObjectId): Promise<boolean> {
        const filter: Record<string, unknown> = { email };
        if (excludeUserId) {
          filter._id = { $ne: excludeUserId };
        }
        return (await this.findOne(filter)) !== null;
      },
    },
  },
);

// Hooks
userSchema.pre('save', async function () {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 8);
  }
});

/**
 * Raw persisted attributes inferred from userSchema.
 */
export type UserRawAttrs = InferSchemaType<typeof userSchema>;

/**
 * Mongoose document type used internally inside models and services.
 * Never expose this to controllers or API responses — map to UserDto instead.
 */
export type UserDocument = HydratedDocumentFromSchema<typeof userSchema>;

const User = mongoose.model('User', userSchema);

export default User;
