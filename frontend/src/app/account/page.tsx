'use client';
import { RequireAuth } from '@/components';
import AccountForm from './AccountForm';
import DangerZone from './DangerZone';

const Account = () => {
  return (
    <RequireAuth notice="Please log in to view your account information.">
      <div className="py-10">
        <h1 className="mb-6">Account settings</h1>
        <div className="flex flex-col gap-5">
          <AccountForm />
          <DangerZone />
        </div>
      </div>
    </RequireAuth>
  );
};

export default Account;
