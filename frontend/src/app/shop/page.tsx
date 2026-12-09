'use client';

import { RequireAuth } from '@/components/RequireAuth';
import ShopView from './ShopView';

export default function MyShopPage() {
  return (
    <RequireAuth>
      <ShopView isOwn={true} />
    </RequireAuth>
  );
}
