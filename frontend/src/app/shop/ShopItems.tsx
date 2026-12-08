'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, ConfirmDialog, EmptyState, ItemCard } from '@/components';
import { api, ApiError } from '@/config/api';
import { useToast } from '@/hooks';
import type { ShopItem } from '@/app/types/shop.types.';
import ItemActions, { type ItemUpdate } from './ItemActions';

interface ShopItemsProps {
  items: ShopItem[];
  seller: string;
  isOwn: boolean;
}
const cardShell = [
  'flex flex-col overflow-hidden rounded-card border border-border bg-surface',
  'transition-[box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:shadow-card',
  '[&>button]:rounded-none [&>button]:border-0',
  '[&>button]:hover:translate-y-0 [&>button]:hover:shadow-none',
].join(' ');

export default function ShopItems({ items, seller, isOwn }: ShopItemsProps) {
  const router = useRouter();
  const toast = useToast();

  const [shopItems, setShopItems] = useState(items);

  const [discountItemId, setDiscountItemId] = useState<string | null>(null);
  const [itemToRemove, setItemToRemove] = useState<ShopItem | null>(null);
  const [removing, setRemoving] = useState(false);

  const setDiscountOpen = (itemId: string, open: boolean) =>
    setDiscountItemId((current) => (open ? itemId : current === itemId ? null : current));

  const applyUpdate = (itemId: string, update: ItemUpdate) =>
    setShopItems((list) =>
      list.map((item) => (item.id === itemId ? { ...item, ...update } : item))
    );

  const confirmRemove = async () => {
    if (!itemToRemove || removing) return;

    setRemoving(true);
    try {
      await api.del(`/items/${itemToRemove.id}`);
      setShopItems((list) => list.filter((item) => item.id !== itemToRemove.id));
      toast.success('Listing removed.');
      setItemToRemove(null);
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'
      );
    } finally {
      setRemoving(false);
    }
  };

  if (shopItems.length === 0) {
    return (
      <EmptyState
        variant="boxed"
        emoji="🧦"
        title={isOwn ? 'Your shop is empty' : 'No items listed yet'}
        description={
          isOwn
            ? 'That drawer full of stuff you never use? List it!'
            : 'This seller has not listed any items yet.'
        }
        action={
          isOwn ? (
            <Button type="button" onClick={() => router.push('/items/new')}>
              + Add your first item
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-5">
        {shopItems.map((item) => {
          const card = (
            <ItemCard
              key={item.id}
              title={item.title}
              priceCents={item.priceCents}
              oldPriceCents={item.oldPriceCents ?? undefined}
              condition={item.condition}
              category={item.category.name}
              seller={seller}
              imageUrl={item.photos[0]?.url}
              sold={item.sold}
              size="md"
              onClick={() => router.push(`/items/${item.id}`)}
            />
          );

          if (!isOwn) return card;
          return (
            <div key={item.id} className={cardShell}>
              {card}
              <div className="px-4 pb-4">
                <ItemActions
                  item={item}
                  discountOpen={discountItemId === item.id}
                  onDiscountOpenChange={(open) => setDiscountOpen(item.id, open)}
                  onUpdated={(update) => applyUpdate(item.id, update)}
                  onRemoveRequest={setItemToRemove}
                />
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={itemToRemove !== null}
        title={`Remove "${itemToRemove?.title ?? ''}"?`}
        description="Are you sure? The listing will be gone for good — no turning back."
        cancelLabel="Keep it"
        confirmLabel={removing ? 'Removing…' : 'Remove it'}
        onCancel={() => {
          if (!removing) setItemToRemove(null);
        }}
        onConfirm={() => void confirmRemove()}
      />
    </>
  );
}
