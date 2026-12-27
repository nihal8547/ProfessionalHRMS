import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Send } from 'lucide-react';
import api from '@/lib/api';
import { Button, CheckRow, Field, LoadingState, Note, PageHeader, Section, inputClass } from '@/components/ui';

interface EmailSettingsForm {
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  fromEmail: string;
  fromName: string;
}

export default function EmailSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<EmailSettingsForm>();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await api.get('/settings/email');
      reset(data.data);
    } catch (error: any) {
      setMessage({ type: 'error', text: 'The email settings did not load.' });
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: EmailSettingsForm) => {
    setSaving(true);
    setMessage(null);
    try {
      const response = await api.put('/settings/email', data);
      setMessage({ type: 'success', text: 'Email settings saved.' });
      reset(response.data.data); // Reset with safe password
    } catch (error: any) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Not saved. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmail) {
      setMessage({ type: 'error', text: 'Write an email address first.' });
      return;
    }
    
    setTesting(true);
    setMessage(null);
    try {
      await api.post('/settings/email/test', { to: testEmail });
      setMessage({ type: 'success', text: 'Test sent. Look in that inbox.' });
    } catch (error: any) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'The test did not go out. Check the server details.' });
    } finally {
      setTesting(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <form id="email-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <PageHeader title="Email settings" description="Alerts and payslips go out from this address." actions={<Button type="submit" isLoading={saving}>Save changes</Button>} />
        {message && <Note tone={message.type === 'success' ? 'ok' : 'bad'}>{message.text}</Note>}
        <Section title="Mail server" description="Your IT person or email provider has these.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Server (SMTP host)" error={errors.smtpHost?.message}><input placeholder="smtp.office365.com" className={inputClass} {...register('smtpHost', { required: 'Write the server name' })} /></Field>
            <Field label="Port" error={errors.smtpPort?.message}><input type="number" placeholder="587" className={inputClass} {...register('smtpPort', { required: 'Write the port' })} /></Field>
            <Field label="Username" error={errors.smtpUser?.message}><input placeholder="alerts@yourcompany.com" className={inputClass} {...register('smtpUser', { required: 'Write the username' })} /></Field>
            <Field label="Password" error={errors.smtpPass?.message}><input type="password" autoComplete="new-password" placeholder="Leave empty to keep the current one" className={inputClass} {...register('smtpPass')} /></Field>
          </div>
          <CheckRow label="Use a secure connection (SSL/TLS)" {...register('smtpSecure')} />
        </Section>
        <Section title="Sender" description="What people see in their inbox.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="From address" error={errors.fromEmail?.message}><input placeholder="alerts@yourcompany.com" className={inputClass} {...register('fromEmail', { required: 'Write the address' })} /></Field>
            <Field label="From name" error={errors.fromName?.message}><input placeholder="Alfa HRMS" className={inputClass} {...register('fromName', { required: 'Write the name' })} /></Field>
          </div>
        </Section>
      </form>
      <Section title="Try it" description="Send yourself a test before you rely on it.">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Send a test to" className="flex-[1_1_240px]"><input type="email" className={inputClass} value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="you@yourcompany.com" /></Field>
          <Button variant="outline" onClick={handleTestEmail} disabled={!testEmail} isLoading={testing}><Send className="mr-2 h-4 w-4" />Send test</Button>
        </div>
      </Section>
    </div>
  );
}
