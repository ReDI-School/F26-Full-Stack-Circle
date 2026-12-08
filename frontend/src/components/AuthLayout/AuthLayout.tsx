import Link from 'next/link';

import { Layout } from '../Layout';
import { Logo } from '../Logo';
import type { AuthLayoutProps } from './AuthLayout.types';

/**
 * The two-column shell shared by the login and register pages:
 * a dark brand column on the left, the form on the right.
 */
const AuthLayout = ({ title, description, children }: AuthLayoutProps) => (
  <Layout variant="bare">
    <div className="fixed inset-0 grid grid-cols-1 overflow-y-auto min-[800px]:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-tertiary p-16 text-white min-[800px]:flex">
        <Link href="/" aria-label="ReDiCycle home" className="[&>span>span]:!text-white">
          <Logo size={36} />
        </Link>

        <div>
          <h1 className="max-w-[520px] font-display text-[52px] font-black leading-[1.1] tracking-[-1px] text-white">
            {title}
          </h1>
          <p className="mt-5 max-w-[420px] text-[17px] text-[#bcd3db]">{description}</p>
        </div>

        <p className="font-mono text-[12px] text-[#8fb0bc]">Fullstack Circle · ReDi School</p>
      </aside>

      {children}
    </div>
  </Layout>
);

export default AuthLayout;
