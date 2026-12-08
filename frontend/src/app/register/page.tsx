import { Suspense } from 'react';

import { AuthLayout } from '../../components';
import RegisterForm from './RegisterForm';

const RegisterPage = () => (
  <AuthLayout
    title="Join ReDiCycle."
    description="Register and your personal shop is created automatically — list your first item in under a minute."
  >
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  </AuthLayout>
);

export default RegisterPage;
