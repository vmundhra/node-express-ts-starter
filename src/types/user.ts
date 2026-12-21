import type { Role } from '../config/roles';

/** Public user representation across service, middleware, and API boundaries (never exposes password). */
export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
  isEmailVerified: boolean;
}

/** Input for creating a new user (registration or admin creation). */
export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role?: Role;
}

/** Input for updating an existing user. */
export interface UpdateUserInput {
  name?: string;
  email?: string;
  password?: string;
  isEmailVerified?: boolean;
}

/** Allowed filter fields when querying users. */
export interface UserFilter {
  name?: string;
  role?: Role;
}
