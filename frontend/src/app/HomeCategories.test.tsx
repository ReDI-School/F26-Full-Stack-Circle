import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import HomeCategories from './HomeCategories';
import { ToastProvider } from '../components/ToastProvider';

let root: Root;
let container: HTMLDivElement;
let responses: ((response: Response) => void)[];
const categories = [
  { id: '123', slug: 'books', name: 'Books', emoji: '📚', tint: 1, itemCount: 3 },
];
const reply = async (index: number, response: Response) => {
  await act(async () => responses[index](response));
};
const click = async (label: string) => {
  const button = [...container.querySelectorAll('button')].find(
    (item) => item.textContent === label
  );
  expect(button).toBeDefined();
  await act(async () => button?.click());
};
const notification = () => document.body.querySelector(':scope > [role="status"]');

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  responses = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise<Response>((resolve) => responses.push(resolve)))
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

it('renders server-provided categories without fetching or showing a refresh button', async () => {
  await act(async () =>
    root.render(
      <ToastProvider>
        <HomeCategories initialCategories={categories} />
      </ToastProvider>
    )
  );
  expect(fetch).not.toHaveBeenCalled();
  expect(container.textContent).toContain('books');
  expect(container.textContent).not.toContain('Refresh categories');
  expect(container.textContent).not.toContain('3 items');
  expect(notification()).toBeNull();
});

it('keeps a retryable inline error and shows an error toast after a failed retry', async () => {
  await act(async () =>
    root.render(
      <ToastProvider>
        <HomeCategories initialError />
      </ToastProvider>
    )
  );
  expect(fetch).not.toHaveBeenCalled();
  expect(container.querySelector('[role="alert"]')?.textContent).toContain('Please try again');

  await click('Try again');
  await reply(0, Response.json({ error: 'Database unavailable' }, { status: 500 }));
  expect(notification()?.getAttribute('aria-live')).toBe('assertive');

  await click('Try again');
  await reply(1, Response.json({ categories }));
  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(container.textContent).toContain('books');
  expect(notification()?.textContent).toContain('Categories updated.');
});

it('shows an empty message when initialCategories is empty', async () => {
  await act(async () =>
    root.render(
      <ToastProvider>
        <HomeCategories initialCategories={[]} />
      </ToastProvider>
    )
  );
  expect(container.textContent).toContain('No categories are available yet.');
  expect(container.querySelector('[role="alert"]')).toBeNull();
});
