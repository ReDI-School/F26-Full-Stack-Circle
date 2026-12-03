const HomeLoading = () => (
  <div aria-label="Loading homepage" aria-busy="true">
    <div
      aria-hidden="true"
      className="mx-[calc(50%-50vw)] h-48 bg-primary/35 motion-safe:animate-pulse"
    />

    <div aria-hidden="true" className="mt-8 flex flex-wrap gap-3">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="h-14 w-40 rounded-pill bg-border motion-safe:animate-pulse" />
      ))}
    </div>

    <div aria-hidden="true" className="mt-9 mb-12">
      <div className="mb-5 h-7 w-56 rounded bg-border motion-safe:animate-pulse" />
      <div className="grid grid-cols-2 gap-4 min-[800px]:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-44 rounded-card bg-border motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  </div>
);

export default HomeLoading;
