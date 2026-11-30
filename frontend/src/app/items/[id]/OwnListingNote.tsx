import Link from 'next/link';

const OwnListingNote = () => (
  <div className="rounded-[14px] bg-primary-100 p-3.5 text-center text-[14px] font-bold text-primary-700">
    This is your listing —{' '}
    <Link href="/shop" className="underline hover:no-underline">
      manage it in your shop.
    </Link>
  </div>
);

export default OwnListingNote;
