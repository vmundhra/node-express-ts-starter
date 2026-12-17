/**
 * Generic service-layer error types. These are HTTP-agnostic: services throw
 * ServiceError and the HTTP layer (errorConverter) maps each type to a status code.
 */

export const errorTypes = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  BAD_REQUEST: 'BAD_REQUEST',
  CONFLICT: 'CONFLICT',
  INTERNAL: 'INTERNAL',
} as const;

export type ErrorType = (typeof errorTypes)[keyof typeof errorTypes];
