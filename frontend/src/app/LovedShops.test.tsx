import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import LovedShops from './LovedShops';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

let root: Root;
let container: HTMLDivElement;
let responses: ((response: Response) => void)[];
const shops = [
  {
    id: 'shop-1',
    name: "Lena's shop",
    owner: { id: 'user-1', name: 'Lena K.', avatarUrl: null },
    itemCount: 4,
  },
  {
    id: 'shop-2',
    name: "Omar's shop",
    owner: { id: 'user-2', name: 'Omar M.', avatarUrl: 'https://example.com/omar.jpg' },
    itemCount: 3,
  },
];

const reply = async (index: number, response: Response) => {
  await act(async () => responses[index](response));
};

const click = async (label: string) => {
  const button = [...container.querySelectorAll('button')].find((item) =>
    item.textContent?.includes(label)
  );
  expect(button, label).toBeDefined();
  await act(async () => button?.click());
};

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  push.mockReset();
  responses = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise<Response>((resolve) => responses.push(resolve)))
  );
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(<LovedShops />));
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

it('shows a skeleton, loads shops, and navigates to /shops/[id] on click', async () => {
  expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  await reply(0, Response.json({ shops }));

  expect(container.textContent).toContain("Lena's shop");
  expect(container.textContent).toContain('4 items');
  expect(container.textContent).toContain("Omar's shop");
  expect(container.querySelector('img')?.getAttribute('src')).toBe('https://example.com/omar.jpg');

  await click("Lena's shop");
  expect(push).toHaveBeenLastCalledWith('/shops/shop-1');
});

it('shows an inline error with retry when loading shops fails', async () => {
  await reply(0, Response.json({ error: 'Database unavailable' }, { status: 500 }));
  expect(container.querySelector('[role="alert"]')?.textContent).toContain('Please try again');

  await click('Try again');
  await reply(1, Response.json({ shops }));
  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(container.textContent).toContain("Lena's shop");
});

it('shows an empty message when there are no shops', async () => {
  await reply(0, Response.json({ shops: [] }));
  expect(container.textContent).toContain('No shops are open yet.');
  expect(container.querySelector('[role="alert"]')).toBeNull();
});
