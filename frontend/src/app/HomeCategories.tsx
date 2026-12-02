'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '../components/Button';
import { CategoryTile } from '../components/CategoryTile';
import { EmptyState } from '../components/EmptyState';
import { api } from '../config/api';
import { useToast } from '../hooks';

export type Category = {
  id: string;
  name: string;
  emoji: string;
  tint: number;
  itemCount: number;
  slug: string;
};

interface HomeCategoriesProps {
  initialCategories?: Category[];
  initialError?: boolean;
}

const tints = ['primary', 'secondary', 'tertiary'] as const;

const HomeCategories = ({ initialCategories = [], initialError = false }: HomeCategoriesProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedCategory = searchParams.get('category');
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [error, setError] = useState<boolean>(initialError);
  const [loading, setLoading] = useState<boolean>(false);
  const toast = useToast();
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const changeCategory = (categorySlug: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (selectedCategory === categorySlug) {
      params.delete('category');
    } else {
      params.set('category', categorySlug);
    }
    router.push(`/?${params.toString()}`);
  };

  const retry = async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);
    setError(false);

    try {
      const response = await api.get<{ categories: Category[] }>('/categories', {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      setCategories(response?.categories ?? []);
      setLoading(false);
      toast.success('Categories updated.');
    } catch {
      if (controller.signal.aborted) return;

      setCategories([]);
      setError(true);
      setLoading(false);
      toast.error('Unable to refresh categories. Please try again.');
    }
  };

  return (
    <section aria-label="Categories" className="mt-8">
      <div aria-busy={loading}>
        {loading ? (
          <div role="status" aria-label="Loading categories">
            <span className="sr-only">Loading categories…</span>
            <div aria-hidden="true" className="flex flex-wrap gap-3">
              {Array.from({ length: 5 }, (_, index) => (
                <div
                  key={index}
                  className="h-14 w-40 rounded-pill bg-border motion-safe:animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="flex flex-wrap items-center gap-4">
            <p role="alert" className="text-danger-text">
              We couldn&apos;t load categories. Please try again.
            </p>
            <Button variant="ghost" size="sm" onClick={() => void retry()}>
              Try again
            </Button>
          </div>
        ) : !categories.length ? (
          <EmptyState
            emoji="📦"
            title="No categories are available yet."
            description="Please check back soon."
          />
        ) : (
          <ul className="flex flex-wrap gap-3" aria-label="Categories">
            {categories.map((category) => (
              <li key={category.slug} className="flex-shrink-0">
                <CategoryTile
                  name={category.name.toLowerCase()}
                  emoji={category.emoji}
                  tint={tints[category.tint] ?? 'primary'}
                  selected={selectedCategory === category.slug}
                  onClick={() => changeCategory(category.slug)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

export default HomeCategories;
