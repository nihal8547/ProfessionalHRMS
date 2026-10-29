import { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { ShieldCheck, Lock, Mail, Loader2, LogIn, ArrowRight, Eye, EyeOff, Phone, Building2, MessageCircle, CheckCircle2, X } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
      setForgotError('Please enter your email address');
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

      setForgotSuccess(res.data.message || 'Password reset instructions have been generated.');
      if (res.data.data?.resetUrl) {
        setDirectResetUrl(res.data.data.resetUrl);
      }
    } catch (err: any) {
      setForgotError(err.response?.data?.message || err.message || 'Failed to process password reset request.');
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
      const message = err.response?.data?.message || (err.request ? 'Network error. Please check your connection and try again.' : 'Invalid email or password');
      setAuthError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex w-full">
      <style>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>

      {/* LEFT PANEL - Branding & Visuals (Hidden on small screens) */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden bg-slate-950 items-center justify-center border-r border-slate-800">
        {/* Animated Background Blobs */}
        <div className="absolute top-0 -left-4 w-72 h-72 bg-primary rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute top-0 -right-4 w-72 h-72 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>

        <div className="relative z-10 flex flex-col items-center justify-center p-12 text-center max-w-2xl mx-auto">
          <div className="mb-10 inline-flex p-5 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 shadow-2xl ring-1 ring-white/5">
             <ShieldCheck className="h-16 w-16 text-primary drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]" />
          </div>
          
          <h1 className="text-5xl font-extrabold tracking-tight mb-6 text-transparent bg-clip-text bg-gradient-to-br from-white via-white/90 to-white/50">
            Alfa HRMS Platform
          </h1>
          
          <p className="text-lg text-slate-400 max-w-md mx-auto leading-relaxed mb-12">
            The next generation of enterprise resource management. Streamline compliance, automate payroll, and empower your workforce.
          </p>

          <div className="grid grid-cols-2 gap-4 w-full max-w-md">
            {[
              'Qatar Labor Compliance', 
              'Automated SIF Payroll', 
              'Intelligent Scheduling', 
              'Real-time Analytics'
            ].map((feature, i) => (
              <div 
                key={i} 
                className="flex items-center justify-center px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-800 backdrop-blur-sm text-sm font-medium text-slate-300 hover:bg-slate-800/50 hover:border-slate-700 transition-all duration-300 cursor-default"
              >
                {feature}
              </div>
            ))}
          </div>

          {/* Qatar Onboarding Support */}
          <div className="mt-12 pt-6 border-t border-slate-800/80 w-full max-w-md flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-3">
            <span className="font-medium text-slate-300">New Company Registration?</span>
            <div className="flex items-center gap-3">
              <a 
                href="https://wa.me/97430954643?text=Hi%2C%20I%20would%20like%20to%20register%20my%20company%20for%20Alfa%20HRMS" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="hover:text-emerald-400 transition-colors flex items-center gap-1.5"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-500" /> +974 30954643
              </a>
              <span className="text-slate-600">•</span>
              <a 
                href="mailto:info@webbea.qa?subject=New%20Company%20Registration%20-%20Alfa%20HRMS" 
                className="hover:text-blue-400 transition-colors flex items-center gap-1.5"
              >
                <Mail className="h-3.5 w-3.5 text-primary" /> info@webbea.qa
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-8 lg:p-12 relative overflow-hidden bg-background">
        
        {/* Mobile Background Elements (Visible only on mobile) */}
        <div className="lg:hidden absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
          <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-primary/10 blur-[100px]"></div>
          <div className="absolute top-[60%] -right-[10%] w-[40%] h-[60%] rounded-full bg-blue-600/10 blur-[100px]"></div>
        </div>

        <div className="w-full max-w-md relative z-10">
          
          {/* Mobile Logo */}
          <div className="lg:hidden flex justify-center mb-6 sm:mb-8">
            <div className="h-14 w-14 sm:h-16 sm:w-16 bg-gradient-to-tr from-primary to-blue-500 rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20">
              <ShieldCheck className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
            </div>
          </div>
          
          <div className="mb-6 sm:mb-10 text-center lg:text-left">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight mb-2">
              Welcome back
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Please enter your credentials to access your account.
            </p>
          </div>

          <div className="bg-card/50 backdrop-blur-xl p-5 sm:p-8 rounded-2xl sm:rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] border border-border/50">
            <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
              
              {authError && (
                <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-4 flex items-start animate-in fade-in slide-in-from-top-2">
                  <div className="text-sm text-destructive font-medium">
                    {authError}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground tracking-wide">
                  Email Address
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
                    <Mail className="h-5 w-5" />
                  </div>
                  <input
                    type="email"
                    {...register('email')}
                    className="block w-full pl-11 pr-4 py-3.5 text-base sm:text-sm border border-border rounded-xl leading-5 bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                    placeholder="admin@alfaholding.qa"
                  />
                </div>
                {errors.email && (
                  <p className="text-sm text-destructive font-medium animate-in fade-in">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground tracking-wide flex justify-between">
                  <span>Password</span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotModalOpen(true);
                      setForgotError(null);
                      setForgotSuccess(null);
                      setDirectResetUrl(null);
                    }}
                    className="text-primary hover:text-primary/80 transition-colors font-medium cursor-pointer"
                  >
                    Forgot?
                  </button>
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
                    <Lock className="h-5 w-5" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    {...register('password')}
                    className="block w-full pl-11 pr-11 py-3.5 text-base sm:text-sm border border-border rounded-xl leading-5 bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-muted-foreground hover:text-primary transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-sm text-destructive font-medium animate-in fade-in">{errors.password.message}</p>
                )}
              </div>

              <div className="flex items-center">
                <input
                  id="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-primary focus:ring-primary border-border rounded bg-background accent-primary"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-muted-foreground cursor-pointer">
                  Remember me for 30 days
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex justify-center items-center py-3.5 px-4 rounded-xl shadow-lg shadow-primary/25 text-sm font-bold text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-4 focus:ring-primary/20 transition-all duration-300 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 disabled:pointer-events-none group"
              >
                {isSubmitting ? (
                  <Loader2 className="animate-spin h-5 w-5" />
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="ml-2 h-4 w-4 opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Just Text - Register Company Link */}
          <p className="mt-5 text-center text-xs text-muted-foreground">
            New Company Setup?{' '}
            <Link
              to="/register"
              className="text-primary font-semibold hover:underline inline-flex items-center gap-0.5"
            >
              Register Company
              <ArrowRight className="h-3 w-3" />
            </Link>
          </p>

          <div className="mt-6 text-center">
            <p className="text-xs text-muted-foreground flex items-center justify-center space-x-1">
              <ShieldCheck className="h-3.5 w-3.5 text-primary/70" />
              <span>Protected by Enterprise Grade Security • State of Qatar</span>
            </p>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {isForgotModalOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setIsForgotModalOpen(false)}
        >
          <div 
            className="bg-card border border-border rounded-2xl max-w-md w-full overflow-hidden shadow-2xl p-6 animate-in zoom-in-95 duration-200 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsForgotModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-foreground">Reset Password</h3>
                <p className="text-xs text-muted-foreground">Receive reset instructions for your corporate account</p>
              </div>
            </div>

            {forgotSuccess ? (
              <div className="space-y-4 py-2">
                <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Instructions Ready</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">{forgotSuccess}</p>
                </div>

                {directResetUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotModalOpen(false);
                      const url = new URL(directResetUrl);
                      navigate(`/reset-password${url.search}`);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Proceed to Set New Password</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(false)}
                  className="w-full py-2 px-4 rounded-xl border border-border text-xs font-semibold hover:bg-muted transition-colors cursor-pointer"
                >
                  Done & Back to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                {forgotError && (
                  <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-xl font-medium">
                    {forgotError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Corporate Email Address</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
                      <Mail className="h-4 w-4" />
                    </div>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="e.g. employee@company.qa"
                      required
                      autoFocus
                      className="w-full pl-9 pr-3.5 py-2.5 min-h-[44px] text-sm border border-input rounded-xl bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Enter the email associated with your Alfa HRMS profile.
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsForgotModalOpen(false)}
                    className="px-4 py-2 min-h-[40px] text-xs font-semibold border rounded-xl hover:bg-muted transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingReset}
                    className="px-5 py-2 min-h-[40px] text-xs font-semibold bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                  >
                    {isSendingReset ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <span>Send Reset Link</span>
                    )}
                  </button>
                </div>

                <div className="pt-3 border-t border-border/50 text-center">
                  <p className="text-[11px] text-muted-foreground mb-1.5">
                    Need immediate assistance from your HR desk?
                  </p>
                  <div className="flex items-center justify-center gap-3 text-xs">
                    <a
                      href="https://wa.me/97430954643?text=Hi%2C%20I%20need%20help%20resetting%20my%20Alfa%20HRMS%20password"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 text-[11px] font-medium"
                    >
                      <Phone className="h-3 w-3" /> WhatsApp Support
                    </a>
                    <span className="opacity-40">•</span>
                    <a
                      href="mailto:info@webbea.qa?subject=Password%20Reset%20Assistance%20-%20Alfa%20HRMS"
                      className="text-primary hover:underline flex items-center gap-1 text-[11px] font-medium"
                    >
                      <Mail className="h-3 w-3" /> Email Support
                    </a>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
