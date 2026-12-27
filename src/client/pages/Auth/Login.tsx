import { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { SupportContacts } from '@/components/saas/SupportContacts';
import { Button, Dialog, Field, Note, PasswordInput, inputClass, textAction } from '@/components/ui';

const loginSchema = z.object({
  email: z.string().email('Type your full email address'),
  password: z.string().min(6, 'Your password has at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Forgot Password modal state
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [directResetUrl, setDirectResetUrl] = useState<string | null>(null);

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      setForgotError('Type your email address');
      return;
    }
    try {
      setIsSendingReset(true);
      setForgotError(null);
      setForgotSuccess(null);
      setDirectResetUrl(null);

      const res = await api.post('/auth/forgot-password', {
        email: forgotEmail.trim()
      });

      setForgotSuccess(res.data.message || 'Your reset link is ready.');
      if (res.data.data?.resetUrl) {
        setDirectResetUrl(res.data.data.resetUrl);
      }
    } catch (err: any) {
      setForgotError(err.response?.data?.message || err.message || 'We could not send the link. Please try again.');
    } finally {
      setIsSendingReset(false);
    }
  };

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  // If user is already authenticated, redirect them away from the login page
  if (user) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (data: LoginFormValues) => {
    try {
      setIsSubmitting(true);
      setAuthError(null);
      
      const res = await api.post('/auth/login', {
        email: data.email.toLowerCase().trim(),
        password: data.password
      });
      
      // Store token and user data in context
      login(res.data.accessToken, res.data.user);
      
      // Redirect to dashboard
      navigate('/', { replace: true });
    } catch (err: any) {
      const message = err.response?.data?.message || (err.request ? 'No connection. Check your internet and try again.' : 'The email or password is wrong.');
      setAuthError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openForgot = () => {
    setIsForgotModalOpen(true);
    setForgotError(null);
    setForgotSuccess(null);
    setDirectResetUrl(null);
  };

  return (
    <AuthLayout headline="People, time and pay in one place" text="Made for companies in Qatar, from QID reminders to the WPS bank file." title="Sign in">
      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
        {authError && <div role="alert"><Note tone="bad">{authError}</Note></div>}
        <Field label="Work email" error={errors.email?.message}>
          <input type="email" autoComplete="username" autoCapitalize="none" placeholder="name@company.qa" className={inputClass} {...register('email')} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <PasswordInput autoComplete="current-password" {...register('password')} />
        </Field>
        <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>Sign in</Button>
        <div className="text-center">
          <button type="button" className={textAction} onClick={openForgot}>I forgot my password</button>
        </div>
      </form>
      <p className="mt-6 border-t border-border pt-5 text-sm text-muted-foreground">
        New company? <Link to="/register" className={textAction}>Start a free trial</Link>
      </p>

      <Dialog
        open={isForgotModalOpen}
        onClose={() => setIsForgotModalOpen(false)}
        title={forgotSuccess ? 'Your link is ready' : 'Forgot your password?'}
        description={forgotSuccess ? undefined : 'Type your work email and we send you a link to choose a new one.'}
        footer={
          forgotSuccess ? (
            <>
              <Button variant={directResetUrl ? 'ghost' : 'primary'} onClick={() => setIsForgotModalOpen(false)}>Back to sign in</Button>
              {directResetUrl && (
                <Button
                  onClick={() => {
                    setIsForgotModalOpen(false);
                    navigate(`/reset-password${new URL(directResetUrl).search}`);
                  }}
                >
                  Choose a new password
                </Button>
              )}
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setIsForgotModalOpen(false)}>Cancel</Button>
              <Button type="submit" form="forgot-password" isLoading={isSendingReset}>Send the link</Button>
            </>
          )
        }
      >
        {forgotSuccess ? (
          <Note tone="ok">{forgotSuccess}</Note>
        ) : (
          <form id="forgot-password" onSubmit={handleForgotSubmit} className="space-y-5">
            {forgotError && <Note tone="bad">{forgotError}</Note>}
            <Field label="Work email">
              <input type="email" required autoFocus className={inputClass} value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} placeholder="name@company.qa" />
            </Field>
            <div>
              <p className="mb-2 text-sm font-medium">No email? Ask us for help</p>
              <SupportContacts message="I need help with my Alfa HRMS password" />
            </div>
          </form>
        )}
      </Dialog>
    </AuthLayout>
  );
}
