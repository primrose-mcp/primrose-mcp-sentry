/**
 * Pagination Utilities
 *
 * Helpers for handling pagination for the Sentry API.
 */

import type { PaginatedResponse, PaginationParams } from '../types/entities.js';

/**
 * Default pagination settings
 */
export const PAGINATION_DEFAULTS = {
  limit: 20,
  maxLimit: 100,
} as const;

/**
 * Normalize pagination parameters
 */
export function normalizePaginationParams(
  params?: PaginationParams,
  maxLimit = PAGINATION_DEFAULTS.maxLimit
): Required<Pick<PaginationParams, 'limit'>> & Pick<PaginationParams, 'cursor'> {
  return {
    limit: Math.min(params?.limit || PAGINATION_DEFAULTS.limit, maxLimit),
    cursor: params?.cursor,
  };
}

/**
 * Create an empty paginated response
 */
export function emptyPaginatedResponse<T>(): PaginatedResponse<T> {
  return {
    items: [],
    count: 0,
    hasMore: false,
  };
}

/**
 * Create a paginated response from an array
 */
export function createPaginatedResponse<T>(
  items: T[],
  options: {
    hasMore?: boolean;
    nextCursor?: string;
  } = {}
): PaginatedResponse<T> {
  return {
    items,
    count: items.length,
    hasMore: options.hasMore ?? false,
    nextCursor: options.nextCursor,
  };
}

/**
 * Parse cursor from URL or string
 */
export function parseCursor(cursor?: string): {
  after?: string;
} {
  if (!cursor) return {};
  return { after: cursor };
}

/**
 * Encode cursor for response
 */
export function encodeCursor(data: { after?: string }): string {
  if (data.after) {
    return data.after;
  }
  return '';
}
