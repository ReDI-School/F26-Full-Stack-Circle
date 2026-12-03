'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '../components/Button';
import { ItemCard } from '../components/ItemCard';
import type { ItemCondition } from '../components/ItemCard/ItemCard.types';
import { api } from '../config/api';
import { useToast } from '../hooks';

/** One item in GET /api/home-rows, in the order the admin chose. */
type HomeRowItem = {
  id: string;
  title: string;
  priceCents: number;
  oldPriceCents: number | null;
  condition: ItemCondition;
  shop: { id: string; name: string };
  photos: { url: string }[];
};

export type HomeRow = {
  key: string;
  title: string;
  items: HomeRowItem[];
};

/**
 * The copy around each row is presentation, so it lives here, keyed by the
 * row's key. The API only decides which items appear.
 *
 * rowCopy only covers the four keys defined in the prototype spec (#49).
 * A row with an unknown key renders with just its title: no subline or link.
 */
const rowCopy: Record<string, { subline: string; linkLabel: string; href?: string }> = {
  fresh: { subline: 'just listed by the community', linkLabel: 'see everything', href: '/' },
  // There is no price filter in the backend yet, so this link shows the
  // prototype's toast instead of going anywhere.
  cheap: { subline: 'broke, but make it fashion', linkLabel: 'more bargains' },
  deals: { subline: 'prices dropped by the sellers', linkLabel: 'see all deals', href: '/' },
  tech: {
    subline: 'pre-loved gadgets that still go beep',
    linkLabel: 'all electronics',
    href: '/?category=electronics',
  },
};

const linkClassName = 'ml-auto shrink-0 text-caption font-bold text-title hover:underline';

/** "see everything →" on desktop, "see all →" below 800px, like the prototype. */
const LinkLabel = ({ label }: { label: string }) => (
  <>
    <span className="max-[800px]:hidden">{label} →</span>
    <span className="hidden max-[800px]:inline">see all →</span>
  </>
);

const grid = 'grid grid-cols-5 gap-4 max-[800px]:grid-cols-2';

export const HomeRowsSkeleton = () => (
  <div role="status" aria-label="Loading homepage rows">
    <span className="sr-only">Loading homepage rows…</span>
    <div aria-hidden="true" className="flex flex-col gap-9">
      {Array.from({ length: 2 }, (_, row) => (
        <div key={row}>
          <div className="mb-4 h-7 w-56 rounded-pill bg-border motion-safe:animate-pulse" />
          <div className={grid}>
            {Array.from({ length: 5 }, (_, card) => (
              <div
                key={card}
                className="h-[250px] rounded-card bg-border motion-safe:animate-pulse"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

/** Returns the same set when the id is already in it, so React skips the re-render. */
const withId = (ids: ReadonlySet<string>, id: string) => (ids.has(id) ? ids : new Set(ids).add(id));

interface HomeRowsProps {
  initialRows?: HomeRow[];
  initialError?: boolean;
}

/** Rendered on the server with initialRows; only "Try again" fetches from the browser. */
const HomeRows = ({ initialRows = [], initialError = false }: HomeRowsProps) => {
  const [allRows, setAllRows] = useState<HomeRow[]>(initialRows);
  const [error, setError] = useState<boolean>(initialError);
  const [loading, setLoading] = useState<boolean>(false);
  const controllerRef = useRef<AbortController | null>(null);
  // Items whose photo failed to load: they show the card's placeholder instead.
  const [brokenIds, setBrokenIds] = useState<ReadonlySet<string>>(new Set());
  const router = useRouter();
  const toast = useToast();

  useEffect(() => () => controllerRef.current?.abort(), []);

  // A photo that fails between the server HTML arriving and hydration finishing fires
  // its error event before React is listening, so each card also checks, as it mounts,
  // whether its image has already failed.
  const flagIfPhotoBroken = (li: HTMLLIElement | null) => {
    const id = li?.dataset.itemId;
    const img = li?.querySelector('img');
    if (id && img?.complete && img.naturalWidth === 0) {
      setBrokenIds((ids) => withId(ids, id));
    }
  };

  const retry = async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);
    setError(false);

    try {
      const response = await api.get<{ rows: HomeRow[] }>('/home-rows', {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      setAllRows(response?.rows ?? []);
      setLoading(false);
    } catch {
      if (controller.signal.aborted) return;

      setAllRows([]);
      setError(true);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mt-9">
        <HomeRowsSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="mt-9 flex flex-wrap items-center gap-4">
        <p className="text-danger-text">We couldn&apos;t load the homepage rows.</p>
        <Button variant="ghost" size="sm" onClick={() => void retry()}>
          Try again
        </Button>
      </div>
    );
  }

  // The API leaves sold items out, so a row can end up empty: hide it
  // rather than showing a heading over nothing.
  const rows = allRows.filter((row) => row.items.length > 0);

  if (rows.length === 0) return null;

  return (
    <div className="mt-9 flex flex-col gap-9">
      {rows.map((row) => {
        const copy = rowCopy[row.key];
        const headingId = `home-row-${row.key}`;

        return (
          <section key={row.key} aria-labelledby={headingId}>
            <div className="mb-4 flex items-baseline gap-3">
              <h2
                id={headingId}
                className="font-display text-[24px] font-black tracking-[-0.3px] text-ink"
              >
                {row.title}
              </h2>
              {copy && <p className="text-muted max-[800px]:hidden">{copy.subline}</p>}
              {copy?.href && (
                <Link href={copy.href} className={linkClassName}>
                  <LinkLabel label={copy.linkLabel} />
                </Link>
              )}
              {copy && !copy.href && (
                <button
                  type="button"
                  className={`${linkClassName} cursor-pointer`}
                  onClick={() => toast.success("Filter by price is on the students' backlog 😉")}
                >
                  <LinkLabel label={copy.linkLabel} />
                </button>
              )}
            </div>

            {/* Fixed five columns on purpose (#49 + prototype): a short row keeps
                normal-sized cards, left-aligned, instead of stretching them. */}
            <ul className={grid}>
              {row.items.map((item) => (
                <li
                  key={item.id}
                  ref={flagIfPhotoBroken}
                  data-item-id={item.id}
                  className="min-w-0"
                  // error doesn't bubble, so listen in the capture phase.
                  onErrorCapture={() => setBrokenIds((ids) => withId(ids, item.id))}
                >
                  <ItemCard
                    size="sm"
                    title={item.title}
                    priceCents={item.priceCents}
                    oldPriceCents={item.oldPriceCents ?? undefined}
                    condition={item.condition}
                    seller={item.shop.name}
                    imageUrl={brokenIds.has(item.id) ? undefined : item.photos[0]?.url}
                    onClick={() => router.push(`/items/${item.id}`)}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
};

export default HomeRows;
