'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';

const SellButton = () => {
  const router = useRouter();
  return (
    <Button variant="primary" onClick={() => router.push('/items/new')}>
      Sell something
    </Button>
  );
};

export default SellButton;
