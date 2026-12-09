import { Suspense } from 'react';
import { Banner } from '@/components/Banner';
import { fetchServerApiSafe, type ServerApiResult } from '@/lib/serverApi';
import BrowseResults from './BrowseResults';
import HomeCategories, { type Category } from './HomeCategories';
import HomeRows, { HomeRowsSkeleton, type HomeRow } from './HomeRows';
import LovedShops, { type Shop } from './LovedShops';
import SellButton from './SellButton';

/**
 * Streams in on its own: while /home-rows is slow, the rest of the page is already
 * visible and the rows show their skeleton. The request starts in Home, in parallel
 * with the others, and is only awaited here.
 */
const HomeRowsSection = async ({
  rowsPromise,
}: {
  rowsPromise: Promise<ServerApiResult<{ rows: HomeRow[] }>>;
}) => {
  const rowsResult = await rowsPromise;

  return <HomeRows initialRows={rowsResult.data?.rows} initialError={rowsResult.error !== null} />;
};

interface HomeProps {
  searchParams: Promise<{
    q?: string | string[];
    category?: string | string[];
    shopId?: string | string[];
  }>;
}

const firstSearchParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0]?.trim() ?? '' : value?.trim() ?? '';

const Home = async ({ searchParams }: HomeProps) => {
  const params = await searchParams;
  const hasFilters = Boolean(
    firstSearchParam(params.q) ||
      firstSearchParam(params.category) ||
      firstSearchParam(params.shopId)
  );
  const rowsPromise = hasFilters
    ? null
    : fetchServerApiSafe<{ rows: HomeRow[] }>('/home-rows');

  const [categoriesResult, shopsResult] = await Promise.all([
    fetchServerApiSafe<{ categories: Category[] }>('/categories'),
    fetchServerApiSafe<{ shops: Shop[] }>('/shops?take=4'),
  ]);

  return (
    <div>
      <Banner
        variant="hero"
        title="someone's old, your new ♻"
        description="secondhand treasures from the community. no fees, no middleman — you and the seller sort it out directly."
      />

      <HomeCategories
        initialCategories={categoriesResult.data?.categories}
        initialError={categoriesResult.error !== null}
      />

      {/* A filter in the URL shows the results grid; otherwise the editorial rows. */}
      {hasFilters ? (
        <BrowseResults />
      ) : (
        <BrowseResults>
          {rowsPromise && (
            <Suspense
              fallback={
                <div className="mt-9">
                  <HomeRowsSkeleton />
                </div>
              }
            >
              <HomeRowsSection rowsPromise={rowsPromise} />
            </Suspense>
          )}
        </BrowseResults>
      )}

      <LovedShops
        initialShops={shopsResult.data?.shops}
        initialError={shopsResult.error !== null}
      />

      <Banner
        variant="cta"
        title="that drawer full of stuff you never use?"
        description="list it in under a minute. your shop is created the moment you register."
        action={<SellButton />}
      />
    </div>
  );
};

export default Home;
