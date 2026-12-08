'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ShopData, ShopResponse } from '@/app/types/shop.types.';

import { api, ApiError } from '@/config/api';
import useAuth from '@/hooks/useAuth';
import { Avatar, Button, EmptyState } from '@/components';
import { RequireAuth } from '@/components/RequireAuth';
import ShopItems from './ShopItems';

interface ShopContentProps {
  shopId?: string;
  isOwn: boolean;
}

// Existing /shop route: show the logged-in user's shop.
export default function MyShopPage() {
  return (
    <RequireAuth>
      <ShopContent isOwn />
    </RequireAuth>
  );
}

// Shared shop page content. The UI remains in this existing file.
export function ShopContent({ shopId: requestedShopId, isOwn }: ShopContentProps) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [shop, setShop] = useState<ShopData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const targetShopId = isOwn ? user?.shop?.id : requestedShopId;

  // Fetch shop data. Abort any previous request before starting another.
  const fetchShop = useCallback(async () => {
    if (!targetShopId) return;

    abortControllerRef.current?.abort();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      setLoading(true);
      setError(null);

      const response = await api.get<ShopResponse>(`/shops/${targetShopId}`, {
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      // If this is the logged-in user's own shop, redirect to /shop
      if (response?.shop) {
        if (!isOwn && response.shop.owner.id === user?.id) {
          router.replace('/shop');
        } else {
          setShop(response.shop);
        }
      } else {
        setShop(null);
        setError('Unable to load this shop.');
      }
    } catch (err) {
      if (controller.signal.aborted) return;

      console.error('Unable to load shop:', err);

      setError(err instanceof ApiError ? err.message : 'Unable to load this shop.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        abortControllerRef.current = null;
      }
    }
  }, [targetShopId]);

  useEffect(() => {
    if ((isOwn && authLoading) || !targetShopId) return;

    queueMicrotask(() => {
      void fetchShop();
    });

    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, [authLoading, targetShopId, fetchShop, isOwn]);

  // Authentication or shop data is still loading.
  if ((isOwn && authLoading) || (targetShopId && loading)) {
    return <div className="py-16 text-center text-muted">Loading shop...</div>;
  }

  if (!targetShopId) {
    return (
      <div
        className="mx-auto flex w-full max-w-[1076px] flex-col items-center
          gap-6 px-8 min-[800px]:flex-row"
      >
        <EmptyState
          variant="boxed"
          emoji="🛍️"
          title="You don't have a shop yet"
          description="Set up your shop to start listing items."
        />
      </div>
    );
  }

  // The shop could not be loaded.
  if (error || !shop) {
    return (
      <div className="py-16 text-center">
        <p className="font-semibold text-ink">{error ?? 'Unable to load your shop.'}</p>

        <Button type="button" className="mt-4" onClick={() => void fetchShop()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div>
      {/* Full-width shop banner */}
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

      {/* Shop products */}
      <div className="mx-auto w-full max-w-[1076px] px-8 py-8">
        <ShopItems key={shop.id} items={shop.items} seller={shop.owner.name} isOwn={isOwn} />
      </div>
    </div>
  );
}
