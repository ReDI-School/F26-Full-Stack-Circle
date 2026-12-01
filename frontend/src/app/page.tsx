import { Suspense } from 'react';
import BrowseResults from './BrowseResults';
import HomeCategories from './HomeCategories';

const Home = () => (
  <div className="py-10">
    <header>
      <h1>ReDiCycle</h1>
      <p className="mt-2 text-body">someone&apos;s old, your new</p>
    </header>
    <HomeCategories />
    <Suspense
      fallback={
        <div role="status" aria-label="Loading items" className="mt-10">
          <span className="sr-only">Loading items…</span>
          <div
            aria-hidden="true"
            className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-5"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-72 animate-pulse rounded-card bg-border" />
            ))}
          </div>
        </div>
      }
    >
      <BrowseResults />
    </Suspense>
  </div>
);

export default Home;
