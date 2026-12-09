'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, ConfirmDialog } from '@/components';
import { api } from '@/config/api';
import { useAuth, useToast } from '@/hooks';

const DangerZone = () => {
  const { user, logout } = useAuth();
  const toast = useToast();
  const router = useRouter();

  const [checking, setChecking] = useState(false);
  const [itemCount, setItemCount] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);
  const deletedRef = useRef(false);

  // The account is gone on the server once DELETE succeeds, but the auth context still
  // holds the user. Clearing it while /account is on screen would make RequireAuth
  // bounce to the login page, so it happens only when this page unmounts, which is
  // after the navigation to / has landed. logout() needs no session, so no 401.
  useEffect(
    () => () => {
      if (deletedRef.current) void logout();
    },
    [logout]
  );

  const openDialog = async () => {
    if (checking) return;

    const shopId = user?.shop?.id;
    if (!shopId) {
      setItemCount(0);
      return;
    }

    setChecking(true);
    try {
      // The real number, read right now, so the message is true when they confirm.
      const data = await api.get<{ shop: { items: unknown[] } }>(`/shops/${shopId}`);
      setItemCount(data?.shop.items.length ?? 0);
    } catch {
      toast.error("We couldn't check your listings. Please try again.");
    } finally {
      setChecking(false);
    }
  };

  const confirmDelete = async () => {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);

    try {
      await api.del('/me');
      deletedRef.current = true;
      toast.success('Your account has been deleted.');
      router.push('/');
    } catch {
      deletingRef.current = false;
      setDeleting(false);
      setItemCount(null);
      toast.error("We couldn't delete your account. Please try again.");
    }
  };

  const description =
    itemCount === null || !user?.shop
      ? "Your account will be gone. This can't be undone."
      : `Your shop and ${itemCount === 1 ? 'its 1 listed item' : `all ${itemCount} listed items`} will be gone. This can't be undone.`;

  return (
    <section
      aria-labelledby="danger-zone-title"
      className="flex flex-wrap items-center gap-4 rounded-[24px] border-[1.5px] border-[#fbd0bd] bg-surface px-8 py-7"
    >
      <div>
        <h2
          id="danger-zone-title"
          className="font-display text-[17px] font-extrabold text-danger-text"
        >
          Danger zone
        </h2>
        <p className="text-muted">Deleting your account removes your shop and all listings.</p>
      </div>

      {/* Button spreads its props after its own className, so the margin goes on a wrapper. */}
      <div className="ml-auto">
        <Button
          type="button"
          variant="danger"
          disabled={checking}
          onClick={() => void openDialog()}
        >
          Delete account
        </Button>
      </div>

      <ConfirmDialog
        open={itemCount !== null}
        title="Delete your account?"
        description={description}
        cancelLabel="Keep it"
        confirmLabel={deleting ? 'Deleting…' : 'Delete'}
        // Escape, a click outside and "Keep it" all land here: once the request is on
        // its way they must not close the dialog, because the delete can't be cancelled.
        onCancel={() => {
          if (!deleting) setItemCount(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  );
};

export default DangerZone;
