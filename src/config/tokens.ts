export const tokenTypes = {
  ACCESS: 'access',
  REFRESH: 'refresh',
  RESET_PASSWORD: 'resetPassword',
  VERIFY_EMAIL: 'verifyEmail',
} as const;

export type TokenType = (typeof tokenTypes)[keyof typeof tokenTypes];

export const persistedTokenTypes = [tokenTypes.REFRESH, tokenTypes.RESET_PASSWORD, tokenTypes.VERIFY_EMAIL] as const;

export type PersistedTokenType = (typeof persistedTokenTypes)[number];
