'use client';

import { useState, type FormEvent, type MouseEvent } from 'react';
import { Button, TextField } from '@/components';
import { api, ApiError } from '@/config/api';
import { useToast } from '@/hooks';
import { formatPrice, parsePriceToCents } from '@/lib/price';
import type { ShopItem } from '@/app/types/shop.types.';

export type ItemUpdate = Pick<ShopItem, 'priceCents' | 'oldPriceCents' | 'sold'>;

interface ItemResponse {
  item: ItemUpdate;
}

interface ItemActionsProps {
  item: ShopItem;

  discountOpen: boolean;
  onDiscountOpenChange: (open: boolean) => void;
  onUpdated: (update: ItemUpdate) => void;
  onRemoveRequest: (item: ShopItem) => void;
}

const pill =
  'cursor-pointer rounded-pill px-3.5 py-1.5 font-display text-[12px] font-extrabold ' +
  'disabled:cursor-not-allowed disabled:opacity-60 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tertiary';

const buttonClass = {
  discount: `${pill} border-[1.5px] border-primary bg-surface text-primary-700 hover:bg-primary-100`,
  neutral: `${pill} border-[1.5px] border-border-input bg-surface text-tertiary hover:bg-bg`,
  remove: `${pill} bg-secondary-100 text-danger-text hover:bg-secondary-100-hover`,
  apply: `${pill} bg-primary text-white hover:bg-primary-hover`,
  cancel: 'cursor-pointer px-1.5 text-base text-muted hover:text-ink',
};

const priceFieldClass =
  'w-[90px] [&_label]:sr-only [&_input]:border-primary [&_input]:px-3 [&_input]:py-1.5';

const stop = (event: MouseEvent) => event.stopPropagation();

const errorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';

const toUpdate = ({ priceCents, oldPriceCents, sold }: ItemUpdate): ItemUpdate => ({
  priceCents,
  oldPriceCents,
  sold,
});

export default function ItemActions({
  item,
  discountOpen,
  onDiscountOpenChange,
  onUpdated,
  onRemoveRequest,
}: ItemActionsProps) {
  const toast = useToast();
  const [price, setPrice] = useState('');
  const [pending, setPending] = useState(false);

  const openDiscount = (event: MouseEvent) => {
    event.stopPropagation();
    setPrice('');
    onDiscountOpenChange(true);
  };

  const closeDiscount = (event: MouseEvent) => {
    event.stopPropagation();
    onDiscountOpenChange(false);
  };

  const applyDiscount = async (event: FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (pending) return;

    const parsed = parsePriceToCents(price);
    if (!parsed.ok) {
      toast.error(parsed.error);
      return;
    }

    if (parsed.cents >= item.priceCents) {
      toast.error(`New price must be lower than ${formatPrice(item.priceCents)}`);
      return;
    }

    setPending(true);
    try {
      const response = await api.patch<ItemResponse>(`/items/${item.id}`, {
        priceCents: parsed.cents,
      });
      if (response) onUpdated(toUpdate(response.item));
      toast.success(
        parsed.cents === 0
          ? `"${item.title}" is now free to a good home 💛`
          : `Price dropped to ${formatPrice(parsed.cents)} 🔥`
      );
      onDiscountOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  };

  const setSold = async (event: MouseEvent, sold: boolean) => {
    event.stopPropagation();
    if (pending) return;

    setPending(true);
    try {
      const response = await api.patch<ItemResponse>(`/items/${item.id}/sold`, { sold });
      if (response) onUpdated(toUpdate(response.item));
      toast.success(
        sold ? `"${item.title}" marked as sold 🎈` : `"${item.title}" is back in your shop.`
      );
      onDiscountOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  };

  const requestRemove = (event: MouseEvent) => {
    event.stopPropagation();
    onRemoveRequest(item);
  };

  return (
    <div className="flex flex-col gap-2.5">
      {discountOpen && !item.sold && (
        <form className="flex items-center gap-2" onSubmit={applyDiscount}>
          <div className={priceFieldClass}>
            <TextField
              label={`New price for ${item.title}`}
              inputMode="decimal"
              placeholder="€"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              onClick={stop}
              disabled={pending}
              autoFocus
            />
          </div>

          <Button type="submit" className={buttonClass.apply} disabled={pending} onClick={stop}>
            Apply
          </Button>

          <Button
            type="button"
            className={buttonClass.cancel}
            aria-label="Cancel discount"
            onClick={closeDiscount}
          >
            ✕
          </Button>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {item.sold ? (
          <Button
            type="button"
            className={buttonClass.neutral}
            disabled={pending}
            onClick={(event) => void setSold(event, false)}
          >
            Relist
          </Button>
        ) : (
          <>
            <Button
              type="button"
              className={buttonClass.discount}
              disabled={pending}
              onClick={openDiscount}
            >
              % Discount
            </Button>
            <Button
              type="button"
              className={buttonClass.neutral}
              disabled={pending}
              onClick={(event) => void setSold(event, true)}
            >
              Mark as sold
            </Button>
          </>
        )}

        <Button
          type="button"
          className={`${buttonClass.remove} ml-auto`}
          disabled={pending}
          onClick={requestRemove}
        >
          Remove
        </Button>
      </div>
    </div>
  );
}
