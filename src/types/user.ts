import type { Role } from '../config/roles';

/** Public user representation across service, middleware, and API boundaries (never exposes password). */
export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
  isEmailVerified: boolean;
}
