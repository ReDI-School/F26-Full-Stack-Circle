'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/config/api';
import { useAuth } from '@/hooks';
import useToast from '@/hooks/useToast';
import { determineState } from './interest-states';
import type { InterestItem, InterestState, ThreadsResponse } from './interest-states';
import SoldNotice from './SoldNotice';
import OwnListingNote from './OwnListingNote';
import InterestCta from './InterestCta';
import OpenConversationCta from './OpenConversationCta';

const LOGIN_NOTICE = 'Log in to contact the seller';

interface InterestButtonProps {
  item: InterestItem;
}

function InterestButton({ item }: InterestButtonProps) {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const router = useRouter();

  const [overrideState, setOverrideState] = useState<InterestState | null>(null);
  const [checkedKey, setCheckedKey] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isKnownOwner = user !== null && user.id === item.shop.owner.id;
  const needsThreadCheck = !authLoading && user !== null && !item.sold && !isKnownOwner;
  const threadCheckKey = user ? `${user.id}:${item.id}` : null;
  const isThreadCheckDone = !needsThreadCheck || checkedKey === threadCheckKey;
  const isReady = !authLoading && isThreadCheckDone;

  const currentState = determineState({
    sold: item.sold || overrideState === 'sold',
    isOwner: isKnownOwner || overrideState === 'own',
    hasThread: overrideState === 'open',
  });

  useEffect(() => {
    if (!needsThreadCheck || !threadCheckKey) return;

    const controller = new AbortController();

    const checkExistingThread = async () => {
      try {
        const response = await api.get<ThreadsResponse>('/threads', {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        const threadExists = response?.threads.some((t) => t.item?.id === item.id) ?? false;
        if (threadExists) setOverrideState('open');
      } catch {
        // Ignore fetch/abort errors; buyer can still tap interest (backend returns 200 if thread exists).
      } finally {
        if (!controller.signal.aborted) setCheckedKey(threadCheckKey);
      }
    };

    void checkExistingThread();

    return () => controller.abort();
  }, [needsThreadCheck, threadCheckKey, item.id]);

  const redirectToLogin = () => {
    const nextUrl = encodeURIComponent(`/items/${item.id}`);
    const notice = encodeURIComponent(LOGIN_NOTICE);
    router.push(`/login?next=${nextUrl}&notice=${notice}`);
  };

  const handleInterest = async () => {
    if (!user) {
      redirectToLogin();
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const { status } = await api.postWithStatus(`/items/${item.id}/interest`);
      if (status === 201) {
        toast.success('The seller has been notified 👋');
      }
      setOverrideState('open');
    } catch (error) {
      const status = error instanceof ApiError ? error.status : null;

      switch (status) {
        case 400:
          setOverrideState('own');
          break;
        case 409:
          setOverrideState('sold');
          toast.error('This item has just been sold 😔');
          break;
        case 401:
          redirectToLogin();
          break;
        default:
          toast.error('Something went wrong. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isReady) return null;

  switch (currentState) {
    case 'sold':
      return <SoldNotice />;
    case 'own':
      return <OwnListingNote />;
    case 'open':
      return <OpenConversationCta />;
    case 'interested':
      return <InterestCta pending={isSubmitting} onExpress={handleInterest} />;
  }
}

export default InterestButton;
