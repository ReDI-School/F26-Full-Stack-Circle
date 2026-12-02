import { headers } from 'next/headers';
import { apiUrl } from '@/config';
import { parseApiResponse } from '@/config/api';

export type ServerApiResult<T> = { data: T | null; error: null } | { data: null; error: Error };

const firstHeaderValue = (value: string | null): string | null =>
  value?.split(',')[0]?.trim() || null;

const resolveServerOrigin = (requestHeaders: Headers): string => {
  if (process.env.API_INTERNAL_URL) {
    return process.env.API_INTERNAL_URL.replace(/\/$/, '');
  }
  if (process.env.NODE_ENV !== 'production') {
    return 'http://localhost:4000';
  }

  const host =
    firstHeaderValue(requestHeaders.get('x-forwarded-host')) ??
    firstHeaderValue(requestHeaders.get('host'));
  const protocol = firstHeaderValue(requestHeaders.get('x-forwarded-proto')) ?? 'https';
  if (!host) {
    throw new Error('Unable to determine the application origin.');
  }

  return `${protocol}://${host}`;
};

/**
 * Fetches JSON from the backend API inside Server Components.
 * Reading `headers()` opts the caller into request-time rendering without `force-dynamic`.
 */
export const fetchServerApi = async <T>(path: string): Promise<T | null> => {
  const requestHeaders = await headers();
  const origin = resolveServerOrigin(requestHeaders);

  const response = await fetch(`${origin}${apiUrl(path)}`, {
    cache: 'no-store',
  });

  return parseApiResponse<T>(response);
};

/** Non-throwing wrapper for parallel Server Component requests with independent fallbacks. */
export const fetchServerApiSafe = async <T>(path: string): Promise<ServerApiResult<T>> => {
  try {
    const data = await fetchServerApi<T>(path);
    return { data, error: null };
  } catch (reason: unknown) {
    return {
      data: null,
      error: reason instanceof Error ? reason : new Error('Unable to load data.'),
    };
  }
};
