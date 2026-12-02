import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/config/api';
import type { User } from '@/context/AuthContext/AuthContext.types';
import InterestButton from './InterestButton';
import type { InterestItem, ThreadsResponse } from './interest-states';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockPush = vi.fn();
vi.mock('next/navigation', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../test/mocks/next-navigation')>();
  return {
    ...actual,
    useRouter: () => ({ push: mockPush }),
  };
});

vi.mock('next/link', () => ({
  __esModule: true,
  default: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props} />,
}));

vi.mock('next/image', () => ({
  __esModule: true,
  default: () => null,
}));

const mockUseAuth = vi.fn<() => { user: User | null; loading: boolean }>();
vi.mock('@/hooks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/hooks')>();
  return {
    ...actual,
    useAuth: () => mockUseAuth(),
  };
});

const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
};
vi.mock('@/hooks/useToast', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/hooks/useToast')>();
  return {
    ...actual,
    default: () => mockToast,
  };
});

const mockApiGet = vi.fn();
const mockApiPostWithStatus = vi.fn();
vi.mock('@/config/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/config/api')>();
  return {
    ...actual,
    api: {
      get: (...args: unknown[]) => mockApiGet(...args),
      postWithStatus: (...args: unknown[]) => mockApiPostWithStatus(...args),
    },
  };
});

// ---------------------------------------------------------------------------
// Fixtures & Helpers
// ---------------------------------------------------------------------------

const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 'buyer-1',
  name: 'Alice',
  email: 'alice@example.com',
  avatarUrl: null,
  isAdmin: false,
  shop: null,
  ...overrides,
});

const makeItem = (overrides: Partial<InterestItem> = {}): InterestItem => ({
  id: 'item-1',
  sold: false,
  shop: { owner: { id: 'seller-1' } },
  ...overrides,
});

const emptyThreads: ThreadsResponse = {
  threads: [],
  unreadCount: 0,
};

const matchingThreads = (itemId: string): ThreadsResponse => ({
  threads: [
    {
      id: 'thread-1',
      withName: 'Bob',
      item: { id: itemId, title: 'Vintage Lamp', priceCents: 2500, photoUrl: null },
      lastMessage: "Hi, I'm interested!",
      lastMessageAt: '2026-11-28T12:00:00.000Z',
      unread: false,
    },
  ],
  unreadCount: 0,
});

let container: HTMLDivElement;
let root: Root | null;

const renderComponent = async (item: InterestItem = makeItem()) => {
  await act(async () => {
    root?.render(<InterestButton item={item} />);
  });
};

const flushPromises = async () => {
  await act(async () => {
    await Promise.resolve();
  });
};

const clickButton = async () => {
  const button = container.querySelector('button');
  expect(button).not.toBeNull();
  await act(async () => {
    button!.click();
  });
};

const expectOnlyState = (active: 'sold' | 'own' | 'open' | 'interested') => {
  const text = container.textContent ?? '';
  const hasSold = text.includes('This item has been sold 🎈');
  const hasOwn = text.includes('This is your listing');
  const hasOpen = text.includes('💬 Open conversation');
  const hasInterested = text.includes("👋 I'm interested");

  expect(hasSold).toBe(active === 'sold');
  expect(hasOwn).toBe(active === 'own');
  expect(hasOpen).toBe(active === 'open');
  expect(hasInterested).toBe(active === 'interested');
};

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  mockPush.mockReset();
  mockToast.success.mockReset();
  mockToast.error.mockReset();
  mockApiGet.mockReset();
  mockApiPostWithStatus.mockReset();
  mockUseAuth.mockReset();

  mockUseAuth.mockReturnValue({ user: makeUser(), loading: false });
  mockApiGet.mockResolvedValue(emptyThreads);

  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => {
    root?.unmount();
  });
  root = null;
  container.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('InterestButton', () => {
  it('renders nothing while auth is loading and does not fetch threads', async () => {
    mockUseAuth.mockReturnValue({ user: null, loading: true });

    await renderComponent();

    expect(container.textContent).toBe('');
    expect(mockApiGet).not.toHaveBeenCalled();
  });

  it('renders state 1 (sold) exclusively when item is sold, even for owner with thread', async () => {
    mockUseAuth.mockReturnValue({ user: makeUser({ id: 'seller-1' }), loading: false });
    mockApiGet.mockResolvedValue(matchingThreads('item-1'));

    await renderComponent(makeItem({ sold: true }));
    await flushPromises();

    expectOnlyState('sold');
  });

  it('renders state 2 (own listing) exclusively with working /shop link when owner views', async () => {
    mockUseAuth.mockReturnValue({ user: makeUser({ id: 'seller-1' }), loading: false });
    mockApiGet.mockResolvedValue(matchingThreads('item-1'));

    await renderComponent(makeItem({ sold: false, shop: { owner: { id: 'seller-1' } } }));
    await flushPromises();

    expectOnlyState('own');
    expect(container.textContent).toContain('This is your listing — manage it in your shop.');
    const shopLink = container.querySelector('a[href="/shop"]');
    expect(shopLink).not.toBeNull();
  });

  it('renders state 4 (open conversation) exclusively and navigates to /inbox when thread exists on load', async () => {
    mockApiGet.mockResolvedValue(matchingThreads('item-1'));

    await renderComponent();
    await flushPromises();

    expect(mockApiGet).toHaveBeenCalledWith('/threads', {
      signal: expect.any(AbortSignal),
    });
    expectOnlyState('open');
    const button = container.querySelector('button');
    expect(button).not.toBeNull();
    expect(button?.textContent).toContain('💬 Open conversation');

    await clickButton();
    expect(mockPush).toHaveBeenCalledWith('/inbox');
  });

  it('renders state 3 (can express interest) exclusively for logged-in buyer with no thread', async () => {
    mockApiGet.mockResolvedValue(emptyThreads);

    await renderComponent();
    await flushPromises();

    expectOnlyState('interested');
    expect(container.textContent).toContain(
      'The seller gets notified and can reply in your inbox. Payment and pickup — you settle together.'
    );
  });

  it('renders state 3 for guests without fetching /threads and redirects to login on click', async () => {
    mockUseAuth.mockReturnValue({ user: null, loading: false });

    await renderComponent(makeItem({ id: 'item-42' }));

    expect(mockApiGet).not.toHaveBeenCalled();
    expectOnlyState('interested');

    await clickButton();

    expect(mockApiPostWithStatus).not.toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith(
      '/login?next=%2Fitems%2Fitem-42&notice=Log%20in%20to%20contact%20the%20seller'
    );
  });

  it('posts interest once on buyer click, shows success toast, and transitions to state 4 on 201', async () => {
    mockApiPostWithStatus.mockResolvedValue({
      status: 201,
      data: { thread: { id: 'thread-new' } },
    });

    await renderComponent(makeItem({ id: 'item-99' }));
    await flushPromises();

    await clickButton();
    await flushPromises();

    expect(mockApiPostWithStatus).toHaveBeenCalledTimes(1);
    expect(mockApiPostWithStatus).toHaveBeenCalledWith('/items/item-99/interest');
    expect(mockToast.success).toHaveBeenCalledWith('The seller has been notified 👋');
    expectOnlyState('open');
    expect(container.querySelector('button')?.textContent).toContain('💬 Open conversation');
  });

  it('transitions to state 4 without toast when POST returns 200 (thread already existed)', async () => {
    mockApiPostWithStatus.mockResolvedValue({
      status: 200,
      data: { thread: { id: 'thread-existing' } },
    });

    await renderComponent(makeItem({ id: 'item-99' }));
    await flushPromises();

    await clickButton();
    await flushPromises();

    expect(mockApiPostWithStatus).toHaveBeenCalledTimes(1);
    expect(mockToast.success).not.toHaveBeenCalled();
    expect(mockToast.error).not.toHaveBeenCalled();
    expectOnlyState('open');
  });

  it('disables button while request is in flight so double-click sends only one request', async () => {
    let resolvePost!: (value: unknown) => void;
    mockApiPostWithStatus.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePost = resolve;
        })
    );

    await renderComponent();
    await flushPromises();

    const button = container.querySelector('button')!;
    await act(async () => {
      button.click();
    });

    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');

    await act(async () => {
      button.click();
    });

    expect(mockApiPostWithStatus).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolvePost({ status: 201, data: { thread: { id: 'thread-1' } } });
    });
    await flushPromises();

    expectOnlyState('open');
  });

  it('transitions to state 1 (sold) and shows error toast on 409 response', async () => {
    mockApiPostWithStatus.mockRejectedValue(new ApiError(409, 'Item already sold'));

    await renderComponent();
    await flushPromises();

    await clickButton();
    await flushPromises();

    expectOnlyState('sold');
    expect(mockToast.error).toHaveBeenCalledWith('This item has just been sold 😔');
  });

  it('transitions to state 2 (own listing) on 400 response', async () => {
    mockApiPostWithStatus.mockRejectedValue(
      new ApiError(400, 'Cannot express interest in own item')
    );

    await renderComponent();
    await flushPromises();

    await clickButton();
    await flushPromises();

    expectOnlyState('own');
    expect(mockToast.error).not.toHaveBeenCalled();
    expect(container.querySelector('a[href="/shop"]')).not.toBeNull();
  });

  it('redirects to login with next and notice on 401 response', async () => {
    mockApiPostWithStatus.mockRejectedValue(new ApiError(401, 'Unauthorized'));

    await renderComponent(makeItem({ id: 'item-7' }));
    await flushPromises();

    await clickButton();
    await flushPromises();

    expect(mockPush).toHaveBeenCalledWith(
      '/login?next=%2Fitems%2Fitem-7&notice=Log%20in%20to%20contact%20the%20seller'
    );
  });

  it('shows generic error toast and re-enables button on unexpected error', async () => {
    mockApiPostWithStatus.mockRejectedValue(new ApiError(500, 'Internal server error'));

    await renderComponent();
    await flushPromises();

    await clickButton();
    await flushPromises();

    expect(mockToast.error).toHaveBeenCalledWith('Something went wrong. Please try again.');
    expectOnlyState('interested');
    const button = container.querySelector('button');
    expect(button?.disabled).toBe(false);
  });

  it('falls back to state 3 when /api/threads request fails', async () => {
    mockApiGet.mockRejectedValue(new Error('Network error'));

    await renderComponent();
    await flushPromises();

    expectOnlyState('interested');
  });
});
