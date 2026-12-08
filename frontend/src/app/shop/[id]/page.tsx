'use client';

import { useParams } from 'next/navigation';
import { ShopContent } from '../page';

export default function PublicShopPage() {
  const params = useParams<{ id: string }>();

  return <ShopContent shopId={params.id} isOwn={false} />;
}
