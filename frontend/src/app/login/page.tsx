import { Suspense } from 'react';

import { AuthLayout } from '../../components';
import LoginForm from './LoginForm';

const LoginPage = () => (
  <AuthLayout
    title="Give your stuff a second life."
    description="Buy and sell secondhand treasures with people near you. No fees, no middleman — you settle payment directly with the seller."
  >
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  </AuthLayout>
);

export default LoginPage;
