import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Mail, Shield, Save, Send, Loader2 } from 'lucide-react';
import api from '@/lib/api';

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

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<EmailSettingsForm>();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await api.get('/settings/email');
      reset(data.data);
    } catch (error: any) {
      setMessage({ type: 'error', text: 'Failed to load email settings.' });
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: EmailSettingsForm) => {
    setSaving(true);
    setMessage(null);
    try {
      const response = await api.put('/settings/email', data);
      setMessage({ type: 'success', text: 'Email settings saved successfully.' });
      reset(response.data.data); // Reset with safe password
    } catch (error: any) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmail) {
      setMessage({ type: 'error', text: 'Please enter a test email address.' });
      return;
    }
    
    setTesting(true);
    setMessage(null);
    try {
      await api.post('/settings/email/test', { to: testEmail });
      setMessage({ type: 'success', text: 'Test email sent successfully! Please check your inbox.' });
    } catch (error: any) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to send test email.' });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return <div className="p-8 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6 max-w-5xl p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Email & SMTP Settings</h1>
        <p className="text-muted-foreground mt-1">Configure your SMTP server to send automated email alerts and notifications.</p>
      </div>

      {message && (
        <div className={`p-4 mb-6 rounded-md text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 border border-border rounded-xl bg-card">
          <div className="col-span-2 flex items-center space-x-2 pb-2 border-b border-border">
            <Mail className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold">SMTP Configuration</h2>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">SMTP Host</label>
            <input 
              {...register('smtpHost', { required: 'SMTP Host is required' })}
              className="w-full p-2 border border-border rounded-md bg-background focus:ring-2 focus:ring-primary outline-none"
              placeholder="smtp.gmail.com or smtp.office365.com"
            />
            {errors.smtpHost && <p className="text-xs text-red-500">{errors.smtpHost.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">SMTP Port</label>
            <input 
              type="number"
              {...register('smtpPort', { required: 'Port is required' })}
              className="w-full p-2 border border-border rounded-md bg-background focus:ring-2 focus:ring-primary outline-none"
              placeholder="587 or 465"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">SMTP Username</label>
            <input 
              {...register('smtpUser', { required: 'Username is required' })}
              className="w-full p-2 border border-border rounded-md bg-background focus:ring-2 focus:ring-primary outline-none"
              placeholder="alerts@yourcompany.com"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">SMTP Password / App Password</label>
            <input 
              type="password"
              {...register('smtpPass')}
              className="w-full p-2 border border-border rounded-md bg-background focus:ring-2 focus:ring-primary outline-none"
              placeholder="Leave blank to keep unchanged"
            />
          </div>

          <div className="col-span-2 flex items-center space-x-2">
            <input 
              type="checkbox"
              id="smtpSecure"
              {...register('smtpSecure')}
              className="w-4 h-4 text-primary rounded border-border"
            />
            <label htmlFor="smtpSecure" className="text-sm font-medium flex items-center">
              <Shield className="w-4 h-4 mr-1 text-green-600" />
              Use Secure Connection (SSL/TLS)
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 border border-border rounded-xl bg-card">
          <div className="col-span-2 pb-2 border-b border-border">
            <h2 className="text-lg font-semibold">Sender Identity</h2>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">From Email Address</label>
            <input 
              {...register('fromEmail', { required: 'From Email is required' })}
              className="w-full p-2 border border-border rounded-md bg-background focus:ring-2 focus:ring-primary outline-none"
              placeholder="alerts@yourcompany.com"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">From Name</label>
            <input 
              {...register('fromName', { required: 'From Name is required' })}
              className="w-full p-2 border border-border rounded-md bg-background focus:ring-2 focus:ring-primary outline-none"
              placeholder="HRMS Alert System"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button 
            type="submit" 
            disabled={saving}
            className="flex items-center px-6 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 disabled:opacity-70 transition-colors"
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Save className="w-5 h-5 mr-2" />}
            Save Configuration
          </button>
        </div>
      </form>

      {/* Test Email Section */}
      <div className="mt-12 p-6 border border-border rounded-xl bg-muted/20">
        <h2 className="text-lg font-semibold mb-2">Test Configuration</h2>
        <p className="text-sm text-muted-foreground mb-4">Send a test email to verify your SMTP settings are working correctly.</p>
        
        <div className="flex items-center space-x-3 max-w-md">
          <input 
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="Enter test email address"
            className="flex-1 p-2.5 border border-border rounded-md bg-background focus:ring-2 focus:ring-primary outline-none text-sm"
          />
          <button 
            onClick={handleTestEmail}
            disabled={testing || !testEmail}
            className="flex items-center px-4 py-2.5 bg-secondary text-secondary-foreground font-medium rounded-lg hover:bg-secondary/80 disabled:opacity-70 transition-colors"
          >
            {testing ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
            Send Test
          </button>
        </div>
      </div>
    </div>
  );
}
