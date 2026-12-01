import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/config/api';

const mockHeaders = vi.fn();
vi.mock('next/headers', () => ({
  headers: () => mockHeaders(),
}));

import { fetchServerApi, fetchServerApiSafe } from './serverApi';

describe('fetchServerApi', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.unstubAllGlobals();
    mockHeaders.mockReset();
    mockHeaders.mockResolvedValue(new Headers());
    process.env = { ...originalEnv };
    delete process.env.API_INTERNAL_URL;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
  });

  it('uses API_INTERNAL_URL and apiUrl normalization when configured', async () => {
    process.env.API_INTERNAL_URL = 'http://backend:4000/';
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);

    const data = await fetchServerApi<{ ok: boolean }>('/categories');

    expect(data).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith('http://backend:4000/api/categories', {
      cache: 'no-store',
    });
  });

  it('uses localhost:4000 outside production', async () => {
    vi.stubEnv('NODE_ENV', 'test');
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ shops: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchServerApi('/shops?take=4');

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:4000/api/shops?take=4', {
      cache: 'no-store',
    });
  });

  it('resolves the first forwarded host and protocol in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    mockHeaders.mockResolvedValue(
      new Headers({
        'x-forwarded-host': 'redicycle.vercel.app, internal-proxy',
        'x-forwarded-proto': 'https, http',
      })
    );
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ categories: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchServerApi('categories');

    expect(fetchMock).toHaveBeenCalledWith('https://redicycle.vercel.app/api/categories', {
      cache: 'no-store',
    });
  });

  it('throws ApiError from config/api when the response is not ok', async () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ error: 'Service unavailable' }, { status: 503 }))
    );

    await expect(fetchServerApi('/shops?take=4')).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ApiError && err.status === 503 && err.message === 'Service unavailable'
    );
  });

  it('returns null on 204 No Content', async () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));

    await expect(fetchServerApi('/health')).resolves.toBeNull();
  });

  it('throws in production when no host header is present', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    await expect(fetchServerApi('/categories')).rejects.toThrow(
      'Unable to determine the application origin.'
    );
  });

  it('fetchServerApiSafe returns { data, error } without throwing', async () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ categories: [{ id: '1' }] }))
        .mockResolvedValueOnce(Response.json({ error: 'Boom' }, { status: 500 }))
    );

    await expect(fetchServerApiSafe('/categories')).resolves.toEqual({
      data: { categories: [{ id: '1' }] },
      error: null,
    });
    const failed = await fetchServerApiSafe('/shops?take=4');
    expect(failed.data).toBeNull();
    expect(failed.error).toBeInstanceOf(ApiError);
  });
});
