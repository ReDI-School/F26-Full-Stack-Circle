'use client';

import type { ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import EmptyState from '@/components/EmptyState/EmptyState';
import ItemCard from '@/components/ItemCard/ItemCard';
import type { ItemCondition } from '@/components/ItemCard/ItemCard.types';
import { useApi } from '@/hooks';
import HomeRows, { type HomeRow } from './HomeRows';

type BrowseItem = {
  id: string;
  title: string;
  priceCents: number;
  oldPriceCents: number | null;
  condition: ItemCondition;
  sold: boolean;
  category: { slug: string; name: string };
  shop: { id: string; name: string };
  photos: { url: string }[];
};

type BrowseResponse = {
  items: BrowseItem[];
  total: number;
};

type ShopResponse = {
  shop: { id: string; name: string };
};

const ItemGrid = ({ items }: { items: BrowseItem[] }) => {
  const router = useRouter();

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-5">
      {items.map((item) => (
        <ItemCard
          key={item.id}
          title={item.title}
          priceCents={item.priceCents}
          oldPriceCents={item.oldPriceCents ?? undefined}
          condition={item.condition}
          category={item.category.name}
          seller={item.shop.name}
          imageUrl={item.photos[0]?.url}
          onClick={() => router.push(`/items/${encodeURIComponent(item.id)}`)}
        />
      ))}
    </div>
  );
};

const LoadingGrid = ({ label = 'Loading items' }: { label?: string }) => (
  <div role="status" aria-label={label}>
    <span className="sr-only">{label}…</span>
    <div aria-hidden="true" className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-5">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="h-72 animate-pulse rounded-card bg-border" />
      ))}
    </div>
  </div>
);

const categoryTitle = (category: string) =>
  category
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');

const itemsUrl = (query: string, category: string, shopId: string) => {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (category) params.set('category', category);
  if (shopId) params.set('shopId', shopId);
  params.set('take', '100');
  return `/items?${params.toString()}`;
};

const resultsTitle = (query: string, category: string, items: BrowseItem[], shopName = '') => {
  const displayCategory =
    items.find((item) => item.category.slug === category)?.category.name ??
    (category ? categoryTitle(category) : '');
  const titleParts = [displayCategory, query ? `"${query}"` : '', shopName].filter(Boolean);

  return query && !category && !shopName ? `Results for "${query}"` : titleParts.join(' · ');
};

const ResultsSection = ({
  items,
  loading,
  error,
  title,
  errorMessage,
}: {
  items: BrowseItem[];
  loading: boolean;
  error: Error | null;
  title: string;
  errorMessage: string;
}) => {
  const router = useRouter();

  if (loading) {
    return (
      <section aria-label="Browse results" className="mt-10">
        <LoadingGrid />
      </section>
    );
  }

  if (error) {
    return (
      <section aria-label="Browse results" className="mt-10">
        <p role="alert" className="text-danger-text">
          {errorMessage}
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="browse-results-heading" className="mt-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="browse-results-heading">{title}</h2>
          <p className="mt-1 text-[14px] text-muted">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            router.push('/');
          }}
          className="rounded-pill border-[1.5px] border-[#cfdee4] bg-white px-4 py-2 text-sm text-muted transition-colors hover:border-tertiary"
        >
          ✕ Clear filters
        </button>
      </div>
      {items.length ? (
        <ItemGrid items={items} />
      ) : (
        <EmptyState
          emoji="🕵️"
          title="Nothing here yet"
          description="Try another search or category."
        />
      )}
    </section>
  );
};

const ItemFilteredResults = ({ query, category }: { query: string; category: string }) => {
  const browse = useApi<BrowseResponse>(itemsUrl(query, category, ''));
  const items = (browse.data?.items ?? []).filter((item) => !item.sold);
  return (
    <ResultsSection
      items={items}
      loading={browse.loading}
      error={browse.error}
      title={resultsTitle(query, category, items)}
      errorMessage="We couldn't load these items. Please try again."
    />
  );
};

const ShopFilteredResults = ({
  query,
  category,
  shopId,
}: {
  query: string;
  category: string;
  shopId: string;
}) => {
  const browse = useApi<BrowseResponse>(itemsUrl(query, category, shopId));
  const shop = useApi<ShopResponse>(`/shops/${encodeURIComponent(shopId)}`);
  const items = (browse.data?.items ?? []).filter((item) => !item.sold);
  return (
    <ResultsSection
      items={items}
      loading={browse.loading || shop.loading}
      error={browse.error ?? shop.error}
      title={resultsTitle(query, category, items, shop.data?.shop.name)}
      errorMessage="We couldn't load this shop or its items. Please try again."
    />
  );
};

const FilteredResults = ({
  query,
  category,
  shopId,
}: {
  query: string;
  category: string;
  shopId: string;
}) =>
  shopId ? (
    <ShopFilteredResults query={query} category={category} shopId={shopId} />
  ) : (
    <ItemFilteredResults query={query} category={category} />
  );

interface BrowseResultsProps {
  initialRows?: HomeRow[];
  initialRowsError?: boolean;
  /** Shown instead of the default rows when no filter is active, so the page can stream them. */
  children?: ReactNode;
}

const BrowseResults = ({ initialRows, initialRowsError = false, children }: BrowseResultsProps) => {
  const searchParams = useSearchParams();
  const query = searchParams.get('q')?.trim() ?? '';
  const category = searchParams.get('category')?.trim() ?? '';
  const shopId = searchParams.get('shopId')?.trim() ?? '';

  return query || category || shopId ? (
    <FilteredResults query={query} category={category} shopId={shopId} />
  ) : (
    (children ?? <HomeRows initialRows={initialRows} initialError={initialRowsError} />)
  );
};

export default BrowseResults;
