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

  const [stateOverride, setStateOverride] = useState<InterestState | null>(null);
  const [threadsLoaded, setThreadsLoaded] = useState(false);
  const [submitInProgress, setSubmitInProgress] = useState(false);

  const userExists = user !== null;
  const userIsOwner = userExists && user.id === item.shop.owner.id;
  const needsThreadCheck = !authLoading && userExists && !item.sold && !userIsOwner;
  // Guests, owners, and sold items skip the /threads fetch (threadsLoaded stays false),
  // so !needsThreadCheck marks them ready as soon as auth finishes loading.
  const isReady = !authLoading && (!needsThreadCheck || threadsLoaded);

  const currentState = determineState({
    sold: item.sold || stateOverride === 'sold',
    isOwner: userIsOwner || stateOverride === 'own',
    hasThread: stateOverride === 'open',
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
        if (threadExists) setStateOverride('open');
      } catch {
        // Network or server error: no thread is known, so the buyer can still
        // express interest — the POST will surface any real problem.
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
      setStateOverride('open');
    } catch (error) {
      const status = error instanceof ApiError ? error.status : null;

      switch (status) {
        case 400:
          setStateOverride('own');
          break;
        case 409:
          setStateOverride('sold');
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

  if (!isReady) {
    return <div aria-hidden="true" className="h-12 animate-pulse rounded-[14px] bg-bg" />;
  }

  switch (currentState) {
    case 'sold':
      return <SoldNotice />;
    case 'own':
      return <OwnListingNote />;
    case 'open':
      return <OpenConversationCta />;
    case 'interested':
      return <InterestCta pending={submitInProgress} onExpress={handleInterest} />;
  }
}

export default InterestButton;
