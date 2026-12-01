// Stub for next/navigation used in browser (Chromium) tests via the
// resolve.alias in vitest.config.ts.  Individual test files may still call
// vi.mock('next/navigation', factory) to override specific hooks; when they do,
// Vitest merges the factory result with this module's exports, so every named
// export listed here remains available even if the factory only returns a
// subset.  Plain function exports (no vi.fn at module level) avoid a circular
// dependency with vitest's own internals.

export function useRouter() {
  return {
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    back: () => {},
    forward: () => {},
    refresh: () => {},
  };
}

export function useSearchParams() {
  return new URLSearchParams();
}

export function usePathname(): string {
  return '/';
}

export function useParams(): Record<string, string> {
  return {};
}

export function redirect(_url: string): never {
  throw new Error('redirect() called in test');
}

export function notFound(): never {
  throw new Error('notFound() called in test');
}
