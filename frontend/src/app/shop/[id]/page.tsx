'use client';

import { useParams } from 'next/navigation';
import ShopView from '../ShopView';

export default function PublicShopPage() {
  const params = useParams<{ id: string }>();

  return <ShopView shopId={params.id} isOwn={false} />;
}
