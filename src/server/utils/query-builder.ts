export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
  take: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResult<T, M = Record<string, any>> {
  data: T[];
  pagination: PaginationMeta;
  metrics?: M;
}

export function parsePaginationParams(query: any, defaultLimit = 10): PaginationParams {
  const page = Math.max(1, parseInt(query?.page as string, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(query?.limit as string, 10) || defaultLimit));
  const skip = (page - 1) * limit;
  const take = limit;

  return { page, limit, skip, take };
}

export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
