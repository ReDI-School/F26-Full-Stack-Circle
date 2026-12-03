'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components';

const OpenConversationCta = () => {
  const router = useRouter();

  return (
    <Button variant="ghost" stretch onClick={() => router.push('/inbox')}>
      💬 Open conversation
    </Button>
  );
};

export default OpenConversationCta;
