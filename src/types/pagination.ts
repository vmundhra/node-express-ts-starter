export interface PaginationOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  populate?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  limit: number;
  totalPages: number;
  totalItems: number;
}
