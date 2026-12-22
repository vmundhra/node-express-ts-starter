import type { PersistedTokenType } from '../config/tokens';

/** Single signed token with its expiration timestamp (sent to clients). */
export interface AuthToken {
  token: string;
  expires: Date;
}

/** Access + refresh token pair returned by register, login, and refresh flows. */
export interface AuthTokens {
  access: AuthToken;
  refresh: AuthToken;
}

/** Persisted token record returned by tokenService (never exposes Mongoose TokenDocument). */
export interface TokenDto {
  id: string;
  token: string;
  userId: string;
  type: PersistedTokenType;
  expires: Date;
  blacklisted: boolean;
}
