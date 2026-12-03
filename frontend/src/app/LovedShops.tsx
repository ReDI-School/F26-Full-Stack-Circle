'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ShopCard } from '@/components/ShopCard';
import { api } from '@/config/api';

export type Shop = {
  id: string;
  name: string;
  owner: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
  itemCount: number;
};

interface LovedShopsProps {
  initialShops?: Shop[];
  initialError?: boolean;
}

const LovedShops = ({ initialShops = [], initialError = false }: LovedShopsProps) => {
  const [shops, setShops] = useState<Shop[]>(initialShops);
  const [error, setError] = useState<boolean>(initialError);
  const [loading, setLoading] = useState<boolean>(false);
  const controllerRef = useRef<AbortController | null>(null);
  const router = useRouter();

  useEffect(() => () => controllerRef.current?.abort(), []);

  const retry = async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);
    setError(false);

    try {
      const response = await api.get<{ shops: Shop[] }>('/shops?take=4', {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      setShops(response?.shops ?? []);
      setLoading(false);
    } catch {
      if (controller.signal.aborted) return;

      setShops([]);
      setError(true);
      setLoading(false);
    }
  };

  return (
    <section aria-labelledby="shops-heading" className="mt-9 mb-12">
      <div className="mb-5 flex flex-wrap items-baseline gap-3">
        <h2
          id="shops-heading"
          className="font-display text-[24px] font-black tracking-[-0.3px] text-ink"
        >
          shops we love 💛
        </h2>
        <p className="text-body text-muted">lovely humans selling lovely things</p>
      </div>

      <div aria-busy={loading}>
        {loading ? (
          <div role="status" aria-label="Loading shops">
            <span className="sr-only">Loading shops…</span>
            <div aria-hidden="true" className="grid grid-cols-2 gap-4 min-[800px]:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <div
                  key={index}
                  className="h-44 rounded-card bg-border motion-safe:animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="flex flex-wrap items-center gap-4">
            <p role="alert" className="text-danger-text">
              We couldn&apos;t load shops. Please try again.
            </p>
            <Button variant="ghost" size="sm" onClick={() => void retry()}>
              Try again
            </Button>
          </div>
        ) : !shops.length ? (
          <EmptyState
            emoji="🏪"
            title="No shops are open yet."
            description="Check back soon or start your own shop."
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 min-[800px]:grid-cols-4">
            {shops.map((shop) => (
              <ShopCard
                key={shop.id}
                name={shop.name}
                itemCount={shop.itemCount}
                avatarUrl={shop.owner.avatarUrl ?? undefined}
                onClick={() => router.push(`/shops/${shop.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default LovedShops;
