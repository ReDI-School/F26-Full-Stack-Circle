'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { EmptyState, ItemCard } from '@/components';
import type { ItemCondition } from '@/components/ItemCard/ItemCard.types';
import { useApi } from '@/hooks';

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

type HomeRowsResponse = {
  rows: { key: string; title: string; items: BrowseItem[] }[];
};

const ItemGrid = ({ items }: { items: BrowseItem[] }) => (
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
      />
    ))}
  </div>
);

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

const FilteredResults = ({
  query,
  category,
  shopId,
}: {
  query: string;
  category: string;
  shopId: string;
}) => {
  const router = useRouter();
  const itemsParams = new URLSearchParams();
  if (query) itemsParams.set('q', query);
  if (category) itemsParams.set('category', category);
  if (shopId) itemsParams.set('shopId', shopId);
  itemsParams.set('take', '100');

  const browse = useApi<BrowseResponse>(`/items?${itemsParams.toString()}`);
  if (browse.loading) {
    return (
      <section aria-label="Browse results" className="mt-10">
        <LoadingGrid />
      </section>
    );
  }

  if (browse.error) {
    return (
      <section aria-label="Browse results" className="mt-10">
        <p role="alert" className="text-danger-text">
          We couldn&apos;t load these items. Please try again.
        </p>
      </section>
    );
  }

  const items = (browse.data?.items ?? []).filter((item) => !item.sold);
  const shopName = items.find((item) => item.shop.id === shopId)?.shop.name;
  const displayCategory =
    items.find((item) => item.category.slug === category)?.category.name ??
    (category ? categoryTitle(category) : '');
  const titleParts = [
    displayCategory,
    query ? `"${query}"` : '',
    shopId ? (shopName ?? 'Shop') : '',
  ].filter(Boolean);
  const title = query && !category && !shopId ? `Results for "${query}"` : titleParts.join(' · ');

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
          onClick={() => router.push('/')}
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

const EditorialRows = () => {
  const editorial = useApi<HomeRowsResponse>('/home-rows');
  if (editorial.loading) {
    return (
      <section aria-label="Featured items" className="mt-10">
        <LoadingGrid label="Loading featured items" />
      </section>
    );
  }

  if (editorial.error) {
    return (
      <section aria-label="Featured items" className="mt-10">
        <p role="alert" className="text-danger-text">
          We couldn&apos;t load featured items. Please try again.
        </p>
      </section>
    );
  }

  const rows = editorial.data?.rows ?? [];
  return (
    <div className="mt-10 space-y-10">
      {rows.map((row) => {
        const items = row.items.filter((item) => !item.sold);
        if (!items.length) return null;
        return (
          <section key={row.key} aria-labelledby={`home-row-${row.key}`}>
            <h2 id={`home-row-${row.key}`} className="mb-5">
              {row.title}
            </h2>
            <ItemGrid items={items} />
          </section>
        );
      })}
    </div>
  );
};

const BrowseResults = () => {
  const searchParams = useSearchParams();
  const query = searchParams.get('q')?.trim() ?? '';
  const category = searchParams.get('category')?.trim() ?? '';
  const shopId = searchParams.get('shopId')?.trim() ?? '';

  return query || category || shopId ? (
    <FilteredResults query={query} category={category} shopId={shopId} />
  ) : (
    <EditorialRows />
  );
};

export default BrowseResults;
