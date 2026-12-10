'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, notFound } from 'next/navigation';

import type { ShopData, ShopResponse } from '@/app/types/shop.types.';
import { api, ApiError } from '@/config/api';
import useAuth from '@/hooks/useAuth';
import { Avatar, Button, EmptyState } from '@/components';
import ShopItems from './ShopItems';

interface ShopViewProps {
  shopId?: string;
  isOwn: boolean;
}

export default function ShopView({ shopId: requestedShopId, isOwn }: ShopViewProps) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [shop, setShop] = useState<ShopData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  const targetShopId = isOwn ? user?.shop?.id : requestedShopId;

  useEffect(() => {
    if (authLoading || !targetShopId) return;

    // Abort previous request
    abortControllerRef.current?.abort();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const fetchShop = async () => {
      let redirecting = false;
      try {
        setLoading(true);
        setError(null);

        const response = await api.get<ShopResponse>(`/shops/${targetShopId}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (response?.shop) {
          // If the requested shop belongs to the logged-in user,
          // redirect to their own shop page.
          if (!isOwn && response.shop.owner.id === user?.id) {
            redirecting = true;
            router.replace('/shop');
            return;
          }

          setShop(response.shop);
        } else {
          setShop(null);
          setError('Unable to load this shop.');
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setShop(null);
        if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
          setError('NOT_FOUND');
        } else {
          setError(
            err instanceof ApiError ? err.message : 'Unable to load this shop. Please try again.'
          );
        }
      } finally {
        // Keep the loading state while redirecting to /shop.
        if (!controller.signal.aborted && !redirecting) {
          setLoading(false);
          abortControllerRef.current = null;
        }
      }
    };

    void fetchShop();

    return () => {
      controller.abort();
      abortControllerRef.current = null;
    };
  }, [authLoading, targetShopId, isOwn, user?.id, router, retryCount]);

  if (targetShopId && loading) {
    return <div className="py-16 text-center text-muted">Loading shop...</div>;
  }

  if (!targetShopId && isOwn) {
    return (
      <div className="mx-auto flex w-full max-w-[1076px] flex-col items-center gap-6 px-8 min-[800px]:flex-row">
        <EmptyState
          variant="boxed"
          emoji="🛍️"
          title="You don't have a shop yet"
          description="Set up your shop to start listing items."
        />
      </div>
    );
  }

  if (error === 'NOT_FOUND') {
    notFound();
  }

  if (error && !shop) {
    return (
      <div className="py-16 text-center">
        <p className="font-semibold text-ink">{error}</p>

        <Button type="button" className="mt-4" onClick={() => setRetryCount((count) => count + 1)}>
          Try again
        </Button>
      </div>
    );
  }

  if (!shop) {
    return <div className="py-16 text-center text-muted">Loading shop...</div>;
  }

  return (
    <div>
      <section className="relative left-1/2 w-screen -translate-x-1/2 bg-primary py-8 text-white">
        <div className="mx-auto flex w-full max-w-[1076px] flex-col items-center gap-5 px-8 min-[800px]:flex-row">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center">
            <Avatar name={shop.owner.name} src={shop.owner.avatarUrl ?? undefined} size="lg" />
          </div>

          <div className="min-w-0 flex-1 text-center min-[800px]:text-left">
            <h1 className="font-display text-[28px] font-black leading-tight">{shop.name}</h1>

            {shop.subline && <p className="mt-1 text-sm text-[#eaf6fa]">{shop.subline}</p>}

            <p className="mt-2 font-bold">{shop.items.length} items listed</p>
          </div>

          {isOwn && (
            <Button type="button" variant="outlineLight" onClick={() => router.push('/account')}>
              Edit account
            </Button>
          )}
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1076px] px-8 py-8">
        <ShopItems key={shop.id} items={shop.items} seller={shop.owner.name} isOwn={isOwn} />
      </div>
    </div>
  );
}
