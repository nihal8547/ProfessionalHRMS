import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import api from '@/lib/api';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button, Field, Note, PasswordInput, inputClass, textAction } from '@/components/ui';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const token = searchParams.get('token') || '';
  const emailParam = searchParams.get('email') || '';

  const [email, setEmail] = useState(emailParam);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email) {
      setError('Type your email address.');
      return;
    }

    if (!token) {
      setError('This link is not complete. Ask for a new one on the sign-in page.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Use at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('The two passwords are not the same.');
      return;
    }

    try {
      setIsLoading(true);
      await api.post('/auth/reset-password', {
        email: email.trim(),
        token,
        newPassword
      });

      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'The password was not changed. The link may be too old. Ask for a new one.');
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <AuthLayout headline="All done" text="Use the new password on your phone and computer." title="Your password is changed" description="We take you to the sign-in page in a moment.">
        <Button size="lg" className="w-full" onClick={() => navigate('/login')}>Sign in now</Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      headline="Almost there"
      text="After this you sign in with the new password on every device."
      title="Choose a new password"
      description={emailParam ? `For ${emailParam}` : undefined}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <div role="alert"><Note tone="bad">{error}</Note></div>}
        {!emailParam && (
          <Field label="Work email">
            <input type="email" required className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.qa" />
          </Field>
        )}
        <Field label="New password" hint="At least 6 characters">
          <PasswordInput required minLength={6} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        </Field>
        <Field label="Type it again">
          <PasswordInput required minLength={6} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
        </Field>
        <Button type="submit" size="lg" className="w-full" isLoading={isLoading}>Save new password</Button>
        <div className="text-center"><Link to="/login" className={textAction}>Back to sign in</Link></div>
      </form>
    </AuthLayout>
  );
}
