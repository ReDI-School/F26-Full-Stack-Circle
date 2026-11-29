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

  const [interestState, setInterestState] = useState<InterestState | null>(null);
  const [threadsLoaded, setThreadsLoaded] = useState(false);
  const [submitInProgress, setSubmitInProgress] = useState(false);

  const userExists = user !== null;
  const userIsOwner = userExists && user.id === item.shop.owner.id;
  const needsThreadCheck = !authLoading && userExists && !item.sold && !userIsOwner;
  const isReady = !authLoading && (!needsThreadCheck || threadsLoaded);

  const currentState = determineState({
    sold: item.sold || interestState === 'sold',
    isOwner: userIsOwner || interestState === 'own',
    hasThread: interestState === 'open',
  });

  useEffect(() => {
    if (!needsThreadCheck) return;

    const controller = new AbortController();

    const checkExistingThread = async () => {
      try {
        const response = await api.get<ThreadsResponse>('/threads', {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        const threadExists = response?.threads.some((t) => t.item?.id === item.id) ?? false;
        if (threadExists) setInterestState('open');
      } finally {
        if (!controller.signal.aborted) setThreadsLoaded(true);
      }
    };

    checkExistingThread();

    return () => controller.abort();
  }, [needsThreadCheck, item.id]);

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

    if (submitInProgress) return;
    setSubmitInProgress(true);

    try {
      const { status } = await api.postWithStatus(`/items/${item.id}/interest`);
      if (status === 201) {
        toast.success('The seller has been notified 👋');
      }
      setInterestState('open');
    } catch (error) {
      const status = error instanceof ApiError ? error.status : null;

      switch (status) {
        case 400:
          setInterestState('own');
          break;
        case 409:
          setInterestState('sold');
          toast.error('This item has just been sold 😔');
          break;
        case 401:
          redirectToLogin();
          break;
        default:
          toast.error('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitInProgress(false);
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
      return <InterestCta pending={submitInProgress} submitHandler={handleInterest} />;
  }
}

export default InterestButton;
