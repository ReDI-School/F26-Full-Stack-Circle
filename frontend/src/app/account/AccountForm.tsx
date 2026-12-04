'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button, ImageSlot, TextField } from '@/components';
import { api, ApiError } from '@/config/api';
import type { User } from '@/context/AuthContext/AuthContext.types';
import { useAuth, useToast } from '@/hooks';

type FieldName = 'name' | 'email' | 'shopName' | 'avatarUrl';
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_NAMES: FieldName[] = ['name', 'email', 'shopName', 'avatarUrl'];

const AccountForm = () => {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const router = useRouter();

  // RequireAuth only renders this page once the user is loaded, so these start filled in.
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [shopName, setShopName] = useState(user?.shop?.name ?? '');
  // No file storage in v1: the picture is an image URL, previewed live by ImageSlot.
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const hasShop = Boolean(user?.shop);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;

    setFieldErrors({});
    setFormError(null);
    submittingRef.current = true;
    setSubmitting(true);

    try {
      // The API rejects unknown keys, so send exactly the account fields.
      const data = await api.patch<{ user: User }>('/me', {
        name: name.trim(),
        email: email.trim(),
        ...(hasShop ? { shopName: shopName.trim() } : {}),
        avatarUrl: avatarUrl.trim() || null,
      });

      if (data?.user) {
        // Show what the server stored (trimmed, lower-cased email).
        setName(data.user.name);
        setEmail(data.user.email);
        setShopName(data.user.shop?.name ?? '');
        setAvatarUrl(data.user.avatarUrl ?? '');

        // The PATCH already returns the updated user: put it in the auth context so the
        // navbar avatar and shop name change right away. No /auth/me round trip, so a
        // failing second request can't log someone out after a save that worked.
        setUser(data.user);
      }

      toast.success('Saved.');
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // Someone else owns that email: say so under the field, not as a toast.
        setFieldErrors({ email: error.message });
      } else if (error instanceof ApiError) {
        const serverErrors: FieldErrors = {};
        for (const field of FIELD_NAMES) {
          const message = error.fields[field];
          if (message) serverErrors[field] = [message].flat().join(' ');
        }
        setFieldErrors(serverErrors);
        if (Object.keys(serverErrors).length === 0) setFormError(error.message);
      } else {
        setFormError('Unable to save your changes. Please try again.');
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="grid grid-cols-1 items-start gap-7 rounded-[24px] border border-border bg-surface p-8 min-[800px]:grid-cols-[220px_1fr]"
    >
      <div className="flex flex-col items-center gap-2 text-center">
        <ImageSlot
          shape="circle"
          value={avatarUrl.trim() || undefined}
          onChange={() => setAvatarUrl('')}
          alt="Your profile picture"
          placeholder="Your photo"
          className="size-[140px]"
        />
        <p className="mt-2 text-sm font-bold text-ink">Profile picture</p>
        <p className="text-caption text-muted">
          Drop an image on the circle — it shows on your shop.
        </p>
        <div className="mt-2 w-full text-left">
          <TextField
            label="Picture URL"
            type="url"
            inputMode="url"
            placeholder="https://…"
            value={avatarUrl}
            onChange={(event) => setAvatarUrl(event.target.value)}
            error={fieldErrors.avatarUrl}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-4 gap-y-5 min-[800px]:grid-cols-2">
        <TextField
          label="Name"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={fieldErrors.name}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors.email}
        />
        {hasShop && (
          <TextField
            label="Shop name"
            value={shopName}
            onChange={(event) => setShopName(event.target.value)}
            error={fieldErrors.shopName}
          />
        )}

        {formError && (
          <p role="alert" className="col-span-full text-danger-text">
            {formError}
          </p>
        )}

        <div className="col-span-full flex flex-wrap gap-3">
          <Button type="submit" variant="secondary" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save changes'}
          </Button>
          <Button type="button" variant="ghost" onClick={() => router.push('/shop')}>
            Back to shop
          </Button>
        </div>
      </div>
    </form>
  );
};

export default AccountForm;
