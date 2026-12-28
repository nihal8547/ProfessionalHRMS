import { Link } from 'react-router-dom';
import { AuthLayout } from '@/components/layout/AuthLayout';

export default function NoAccess() {
  return (
    <AuthLayout
      headline="Nothing is broken"
      text="This page is only for some roles."
      title="You cannot open this page"
      description="Your role does not include it. If you need it for work, ask your HR manager to change your role."
    >
      <Link to="/" className="flex min-h-[3rem] items-center justify-center rounded-lg bg-primary font-medium text-primary-foreground hover:opacity-90">
        Back to home
      </Link>
    </AuthLayout>
  );
}
