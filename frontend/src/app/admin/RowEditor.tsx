'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { TextField } from '@/components';
import { api } from '@/config/api';
import { formatPrice } from '@/lib/price';
import { useToast } from '@/hooks';
import type { AdminItem, HomeRow } from './page';
import Image from 'next/image';
import {
  rowEditorStyles,
  rowHeaderStyles,
  rowTitleStyles,
  slotCounterStyles,
  productsContainerStyles,
  productChipStyles,
  productImageStyles,
  productPlaceholderStyles,
  productTitleStyles,
  productPriceStyles,
  removeProductButtonStyles,
  searchContainerStyles,
  searchInputWrapperStyles,
  fullRowMessageStyles,
  searchMessageStyles,
  productSearchResultStyles,
  productSearchDetailsStyles,
  searchDropdownStyles,
  productSearchTitleStyles,
  productSearchCategoryStyles,
  productSearchPriceStyles,
  productSearchAddStyles,
  emptyStateStyles,
} from './RowEditor.styles';

interface RowEditorProps {
  row: HomeRow;
}

interface SearchResponse {
  items: AdminItem[];
  total: number;
}

interface SaveResponse {
  row: {
    key: string;
    title: string;
    items: AdminItem[];
  };
}

const MAX_ITEMS = 5;

const RowEditor = ({ row }: RowEditorProps) => {
  const [items, setItems] = useState<AdminItem[]>(row.items);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AdminItem[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const savingRef = useRef(false);
  const searchRequestRef = useRef(0);

  const toast = useToast();

  const isFull = items.length >= MAX_ITEMS;

  // Close the search dropdown when clicking outside or pressing Escape.
  useEffect(() => {
    if (!dropdownOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  // Search products after the user stops typing for 300ms.
  useEffect(() => {
    const searchTerm = query.trim();

    if (!dropdownOpen || !searchTerm || isFull) {
      // setResults([]);
      // setSearchLoading(false);
      return;
    }

    const requestId = ++searchRequestRef.current;
    const controller = new AbortController();

    const timeout = window.setTimeout(async () => {
      setSearchLoading(true);

      try {
        const response = await api.get<SearchResponse>(
          `/items?q=${encodeURIComponent(searchTerm)}`,
          { signal: controller.signal }
        );

        if (controller.signal.aborted || requestId !== searchRequestRef.current) {
          return;
        }

        const selectedIds = new Set(items.map((item) => item.id));

        setResults(
          (response?.items ?? []).filter((item) => !item.sold && !selectedIds.has(item.id))
        );
      } catch {
        if (!controller.signal.aborted) {
          toast.error('Could not search products.');
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted && requestId === searchRequestRef.current) {
          setSearchLoading(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query, items, isFull, dropdownOpen, toast]);

  // Replace the complete row contents on the server.
  const saveItems = useCallback(
    async (updatedItems: AdminItem[]) => {
      if (savingRef.current) return;

      const previousItems = items;

      savingRef.current = true;
      setSaving(true);
      setItems(updatedItems);

      try {
        const response = await api.put<SaveResponse>(`/home-rows/${row.key}`, {
          itemIds: updatedItems.map((item) => item.id),
        });
        const savedItems = response?.row?.items ?? updatedItems;
        setItems(savedItems);
        const removed = updatedItems.length - savedItems.length;
        toast.success(
          removed > 0 ? `${removed} items removed from homepage row.` : 'Homepage row updated.'
        );
      } catch (error) {
        setItems(previousItems);

        toast.error(error instanceof Error ? error.message : 'Could not save homepage row.');
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    },
    [items, row.key, toast]
  );

  const addItem = (item: AdminItem) => {
    if (
      savingRef.current ||
      items.length >= MAX_ITEMS ||
      items.some((selected) => selected.id === item.id)
    ) {
      return;
    }

    const updatedItems = [...items, item];

    setQuery('');
    setResults([]);
    setDropdownOpen(false);

    void saveItems(updatedItems);
  };

  const removeItem = (itemId: string) => {
    if (savingRef.current) return;

    const updatedItems = items.filter((item) => item.id !== itemId);
    void saveItems(updatedItems);
  };

  return (
    <section className={rowEditorStyles()}>
      {/* Row heading and slot counter */}
      <header className={rowHeaderStyles()}>
        <h2 className={rowTitleStyles()}>{row.title}</h2>

        <span className={slotCounterStyles()}>
          {items.length} of {MAX_ITEMS} slots filled
        </span>
      </header>

      {/* Selected products */}
      {items.length > 0 ? (
        <div className={productsContainerStyles()}>
          {items.map((item) => (
            <div key={item.id} className={productChipStyles()}>
              <div className={productImageStyles({ size: 'chip' })}>
                {item.photos?.[0]?.url ? (
                  <Image
                    src={item.photos[0].url}
                    alt={item.title}
                    width={30}
                    height={30}
                    className="size-full object-cover"
                  />
                ) : (
                  <div className={productPlaceholderStyles({ variant: 'blue' })} />
                )}
              </div>

              <span className={productTitleStyles()}>{item.title}</span>

              <span className={productPriceStyles()}>{formatPrice(item.priceCents)}</span>

              <button
                type="button"
                aria-label={`Remove ${item.title}`}
                title={`Remove ${item.title}`}
                disabled={saving}
                onClick={() => removeItem(item.id)}
                className={removeProductButtonStyles()}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className={emptyStateStyles()}>No items yet — search below to add some.</p>
      )}

      {/* Product search */}
      <div ref={rootRef} className={searchContainerStyles()}>
        {isFull ? (
          <p className={fullRowMessageStyles()}>Row is full</p>
        ) : (
          <>
            <div className={searchInputWrapperStyles()}>
              <TextField
                label="Search products to add"
                type="search"
                placeholder="Search products to add…"
                value={query}
                autoComplete="off"
                disabled={saving}
                onFocus={() => setDropdownOpen(true)}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setResults([]);
                  setDropdownOpen(true);
                }}
              />
            </div>

            {dropdownOpen && query.trim() && (
              <div className={searchDropdownStyles()}>
                {searchLoading && <p className={searchMessageStyles()}>Searching products…</p>}

                {!searchLoading && results.length === 0 && (
                  <p className={searchMessageStyles()}>No matching products found.</p>
                )}

                {!searchLoading &&
                  results.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={saving || items.length >= MAX_ITEMS}
                      onClick={() => addItem(item)}
                      className={productSearchResultStyles()}
                    >
                      <div className={productImageStyles({ size: 'dropdown' })}>
                        {item.photos?.[0]?.url ? (
                          <Image
                            src={item.photos[0].url}
                            alt={item.title}
                            width={30}
                            height={30}
                            className="size-full object-cover"
                          />
                        ) : (
                          <div className={productPlaceholderStyles({ variant: 'blue' })} />
                        )}
                      </div>

                      <span className={productSearchDetailsStyles()}>
                        <span className={productSearchTitleStyles()}>{item.title}</span>
                        <span className={productSearchCategoryStyles()}>
                          {item.category.name} · {item.shop.name}
                        </span>
                      </span>

                      <span className={productSearchPriceStyles()}>
                        {formatPrice(item.priceCents)}
                      </span>

                      <span className={productSearchAddStyles()}>+ add</span>
                    </button>
                  ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default RowEditor;
