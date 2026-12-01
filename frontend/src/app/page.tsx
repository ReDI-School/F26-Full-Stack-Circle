import Link from 'next/link';
import { Button } from '@/components/Button';
import { Banner } from '@/components/Banner';
import { buttonStyles } from '@/components/Button/Button.styles';
import { fetchServerApiSafe } from '@/lib/serverApi';
import HomeCategories, { type Category } from './HomeCategories';
import LovedShops, { type Shop } from './LovedShops';

const Home = async () => {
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

      {/* Browse results (#50) and curated editorial rows (#49) slot */}

      <LovedShops
        initialShops={shopsResult.data?.shops}
        initialError={shopsResult.error !== null}
      />

      <Banner
        variant="cta"
        title="that drawer full of stuff you never use?"
        description="list it in under a minute. your shop is created the moment you register."
        action={
          <Link href="/items/new">
            <Button
              className={`${buttonStyles({ variant: 'primary' })} inline-flex items-center justify-center`}
            >
              Sell something
            </Button>
          </Link>
        }
      />
    </div>
  );
};

export default Home;
