import { z } from 'zod';

export const paginationOptionsSchema = z.object({
  page: z.number().int().positive().exactOptional(),
  limit: z.number().int().positive().exactOptional(),
  sortBy: z.string().exactOptional(),
  populate: z.string().exactOptional(),
});

export const paginationQuerySchema = paginationOptionsSchema.extend({
  limit: z.coerce.number().int().positive().exactOptional(),
  page: z.coerce.number().int().positive().exactOptional(),
});

export type PaginationOptions = z.infer<typeof paginationOptionsSchema>;

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  limit: number;
  totalPages: number;
  totalItems: number;
}
