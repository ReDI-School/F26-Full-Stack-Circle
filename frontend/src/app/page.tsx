import Link from 'next/link';
import { Banner } from '@/components/Banner';
import { buttonStyles } from '@/components/Button/Button.styles';
import HomeCategories from './HomeCategories';
import LovedShops from './LovedShops';

const Home = () => (
  <div>
    <Banner
      variant="hero"
      title="someone's old, your new ♻"
      description="secondhand treasures from the community. no fees, no middleman — you and the seller sort it out directly."
    />

    <HomeCategories />

    {/* Browse results (#50) and curated editorial rows (#49) slot */}

    <LovedShops />

    <Banner
      variant="cta"
      title="that drawer full of stuff you never use?"
      description="list it in under a minute. your shop is created the moment you register."
      action={
        <Link
          href="/items/new"
          className={`${buttonStyles({ variant: 'primary' })} inline-flex items-center justify-center`}
        >
          Sell something
        </Link>
      }
    />
  </div>
);

export default Home;
