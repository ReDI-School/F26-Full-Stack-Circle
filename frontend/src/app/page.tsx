import { Banner } from '@/components/Banner';
import { fetchServerApiSafe } from '@/lib/serverApi';
import BrowseResults from './BrowseResults';
import HomeCategories, { type Category } from './HomeCategories';
import type { HomeRow } from './HomeRows';
import LovedShops, { type Shop } from './LovedShops';
import SellButton from './SellButton';

const Home = async () => {
  const [categoriesResult, shopsResult, rowsResult] = await Promise.all([
    fetchServerApiSafe<{ categories: Category[] }>('/categories'),
    fetchServerApiSafe<{ shops: Shop[] }>('/shops?take=4'),
    fetchServerApiSafe<{ rows: HomeRow[] }>('/home-rows'),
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

      <BrowseResults
        initialRows={rowsResult.data?.rows}
        initialRowsError={rowsResult.error !== null}
      />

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
