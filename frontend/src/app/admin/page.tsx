'use client';

import { Button, RequireAuth } from '@/components';
import { useApi } from '@/hooks';
import RowEditor from './RowEditor';

export interface AdminItem {
  id: string;
  title: string;
  priceCents: number;
  oldPriceCents: number | null;
  condition: string;
  sold: boolean;
  category: {
    slug: string;
    name: string;
  };
  shop: {
    id: string;
    name: string;
  };
  photos: {
    url: string;
  }[];
}

export interface HomeRow {
  key: string;
  title: string;
  items: AdminItem[];
}

interface HomeRowsResponse {
  rows: HomeRow[];
}

const Admin = () => {
  const { data, loading, error, refetch } = useApi<HomeRowsResponse>('/home-rows');

  return (
    <RequireAuth needAdminRights notice="You must be an administrator to access this page.">
      <main className="min-h-screen bg-bg px-4 py-8">
        <div className="mx-auto w-full max-w-[1020px]">
          <header className="mb-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="font-display text-3xl font-black text-ink">Admin · Homepage curation</h1>
            <p className="text-sm text-muted">pick which products appear in each homepage row</p>
          </header>

          {loading && (
            <div className="flex flex-col gap-5" aria-label="Loading homepage rows">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-52 animate-pulse rounded-[24px] border border-border bg-surface"
                />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="rounded-[24px] border border-border bg-surface p-6">
              <p className="mb-4 text-sm text-secondary">
                Could not load homepage rows. Please try again.
              </p>
              <Button type="button" onClick={refetch}>
                Try again
              </Button>
            </div>
          )}

          {!loading && !error && data && (
            <div className="flex flex-col gap-5">
              {data.rows.map((row) => (
                <RowEditor key={row.key} row={row} />
              ))}
            </div>
          )}
        </div>
      </main>
    </RequireAuth>
  );
};

export default Admin;
