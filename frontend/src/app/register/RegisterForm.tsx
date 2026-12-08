'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { ApiError } from '../../config/api';
import { Button, TextField } from '../../components';
import { useAuth, useToast } from '../../hooks';
import { sanitizeNextPath } from '../../lib/navigation';

type Field = 'name' | 'email' | 'password';
type FieldErrors = Partial<Record<Field, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Client-side checks: fast feedback only, the API validates again. */
const validate = (name: string, email: string, password: string): FieldErrors => {
  const errors: FieldErrors = {};
  if (!name) errors.name = 'Please enter your name.';
  if (!EMAIL_PATTERN.test(email)) errors.email = 'Please enter a valid email address.';
  if (password.length < 8) errors.password = 'Password must be at least 8 characters.';
  return errors;
};

/** The API sends either one message or a list of messages per field. */
const firstMessage = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const RegisterForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register } = useAuth();
  const toast = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<ReactNode>(null);
  const [submitting, setSubmitting] = useState(false);

  /** Clears the error of one field as soon as the user edits it. */
  const clearError = (field: Field) => {
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    const errors = validate(trimmedName, normalizedEmail, password);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);

    try {
      await register(trimmedName, normalizedEmail, password);
      toast.success('Welcome to ReDiCycle! Your shop is ready 🎉');

      // A brand new shop is the next place to go, unless ?next= says otherwise.
      const next = searchParams.get('next');
      router.push(next ? sanitizeNextPath(next) : '/shop');
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setFormError(
          <>
            That email already has an account —{' '}
            <Link className="font-bold underline" href="/login">
              log in
            </Link>{' '}
            instead?
          </>
        );
      } else if (error instanceof ApiError && error.status === 400) {
        const serverErrors: FieldErrors = {
          name: firstMessage(error.fields.name),
          email: firstMessage(error.fields.email),
          password: firstMessage(error.fields.password),
        };
        setFieldErrors(serverErrors);
        // A 400 that names none of our fields still needs a visible message.
        if (!serverErrors.name && !serverErrors.email && !serverErrors.password) {
          setFormError(error.message || 'Please check your details and try again.');
        }
      } else {
        setFormError('Unable to register. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="flex min-h-screen w-full items-center justify-center p-8 sm:p-16">
      <form
        className="flex w-full max-w-[380px] flex-col gap-[18px]"
        onSubmit={handleSubmit}
        noValidate
      >
        <h2 className="font-display text-[32px] font-black">Create your account</h2>

        <TextField
          label="Name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Ada Lovelace"
          value={name}
          error={fieldErrors.name}
          onChange={(event) => {
            setName(event.target.value);
            clearError('name');
          }}
        />

        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@redi-school.org"
          value={email}
          error={fieldErrors.email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearError('email');
          }}
        />

        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="min. 8 characters"
          value={password}
          error={fieldErrors.password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearError('password');
          }}
        />

        {formError ? (
          <p role="alert" aria-live="assertive" className="text-[13px] font-medium text-secondary">
            {formError}
          </p>
        ) : null}

        <Button type="submit" variant="primary" stretch disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>

        <p className="text-body">
          Already a member?{' '}
          <Link className="font-bold text-primary" href="/login">
            Log in
          </Link>
        </p>

        <Link className="text-body text-placeholder" href="/">
          ← keep browsing without an account
        </Link>
      </form>
    </section>
  );
};

export default RegisterForm;
