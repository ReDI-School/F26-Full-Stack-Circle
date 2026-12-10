import { act, type AnchorHTMLAttributes } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import ToastProvider from '../components/ToastProvider/ToastProvider';
import BrowseResults from './BrowseResults';

const navigationState = vi.hoisted(() => ({
  push: vi.fn(),
  searchParams: 'shopId=shop-3',
}));
vi.mock('next/navigation', async (importOriginal) => {
  const navigation = await importOriginal<typeof import('../test/mocks/next-navigation')>();
  return {
    ...navigation,
    useRouter: () => ({ push: navigationState.push }),
    useSearchParams: () => new URLSearchParams(navigationState.searchParams),
  };
});
vi.mock('next/image', () => ({
  default: () => null,
}));
vi.mock('next/link', () => ({
  __esModule: true,
  default: (props: AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props} />,
}));

type PendingRequest = {
  path: string;
  resolve: (response: Response) => void;
};

let pending: PendingRequest[];
let container: HTMLDivElement;
let root: Root;

const respond = async (path: string, body: unknown) => {
  const request = pending.find((entry) => entry.path === path);
  expect(request, `request to ${path}`).toBeDefined();
  await act(async () => request!.resolve(Response.json(body)));
};

beforeEach(() => {
  pending = [];
  navigationState.push.mockReset();
  navigationState.searchParams = 'shopId=shop-3';
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal(
    'fetch',
    vi.fn(
      (url: string) =>
        new Promise<Response>((resolve) => {
          const parsed = new URL(url, location.origin);
          pending.push({ path: `${parsed.pathname}${parsed.search}`, resolve });
        })
    )
  );
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

it('keeps the shop title when the filtered shop has no matching items', async () => {
  await act(async () => root.render(<BrowseResults />));

  await respond('/api/items?shopId=shop-3&take=100', { items: [], total: 0 });
  await respond('/api/shops/shop-3', {
    shop: { id: 'shop-3', name: "Lena's shop" },
  });

  expect(
    container.querySelector('[aria-labelledby="browse-results-heading"] h2')?.textContent
  ).toBe("Lena's shop");
  expect(container.textContent).toContain('0 items');
  expect(container.textContent).toContain('Nothing here yet');
});

it('navigates to the item detail page when a result card is clicked', async () => {
  navigationState.searchParams = 'q=denim';
  await act(async () => root.render(<BrowseResults />));

  await respond('/api/items?q=denim&take=100', {
    items: [
      {
        id: 'item-1',
        title: 'Denim jacket',
        priceCents: 2500,
        oldPriceCents: null,
        condition: 'GOOD',
        sold: false,
        category: { slug: 'clothing', name: 'Clothing' },
        shop: { id: 'shop-1', name: "Lena's shop" },
        photos: [],
      },
    ],
    total: 1,
  });

  const card = [...container.querySelectorAll('button')].find((button) =>
    button.textContent?.includes('Denim jacket')
  );
  expect(card).toBeDefined();
  await act(async () => card?.click());

  expect(navigationState.push).toHaveBeenLastCalledWith('/items/item-1');
});

it('shows the curated homepage rows when no filters are active', async () => {
  navigationState.searchParams = '';

  await act(async () =>
    root.render(
      <ToastProvider>
        <BrowseResults
          initialRows={[
            {
              key: 'fresh',
              title: 'fresh finds ✨',
              items: [
                {
                  id: 'item-1',
                  title: 'Denim jacket',
                  priceCents: 2500,
                  oldPriceCents: null,
                  condition: 'GOOD',
                  shop: { id: 'shop-1', name: "Lena's shop" },
                  photos: [],
                },
              ],
            },
          ]}
        />
      </ToastProvider>
    )
  );

  expect(container.textContent).toContain('fresh finds ✨');
  expect(container.textContent).toContain('just listed by the community');
  expect(container.querySelector('[aria-labelledby="browse-results-heading"]')).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});

it('shows the rows passed by the page when no filters are active', async () => {
  navigationState.searchParams = '';
  await act(async () =>
    root.render(
      <BrowseResults>
        <p>streamed rows</p>
      </BrowseResults>
    )
  );

  expect(container.textContent).toContain('streamed rows');
  expect(fetch).not.toHaveBeenCalled();
});

it('shows curated rows only after clearing a category filter', async () => {
  navigationState.searchParams = 'category=sports';
  await act(async () =>
    root.render(
      <BrowseResults>
        <p>fresh finds curated rows</p>
      </BrowseResults>
    )
  );

  await respond('/api/items?category=sports&take=100', { items: [], total: 0 });

  expect(container.textContent).not.toContain('fresh finds curated rows');
  expect(container.textContent).toContain('Sports');
  expect(container.textContent).toContain('Nothing here yet');

  const clearButton = [...container.querySelectorAll('button')].find((button) =>
    button.textContent?.includes('Clear filters')
  );
  expect(clearButton).toBeDefined();
  await act(async () => clearButton?.click());
  expect(navigationState.push).toHaveBeenLastCalledWith('/');

  navigationState.searchParams = '';
  await act(async () =>
    root.render(
      <BrowseResults>
        <p>fresh finds curated rows</p>
      </BrowseResults>
    )
  );

  expect(container.textContent).toContain('fresh finds curated rows');
  expect(container.querySelector('[aria-labelledby="browse-results-heading"]')).toBeNull();
});
