import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle } from 'lucide-react';
import { nigerianSchools } from '@/lib/data';
import { useAuth } from '@/contexts/AuthContext';
import campuslinkLogo from '@/assets/campuslink-logo.png';
import Seo from '@/components/Seo';
import { authReason, intendedDestination } from '@/lib/authNavigation';

const Auth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, signup, isAuthenticated } = useAuth();
  const redirectTo = intendedDestination(location.state, location.search);
  useEffect(() => {
    if (isAuthenticated) navigate(redirectTo, { replace: true });
  }, [isAuthenticated, navigate, redirectTo]);
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [form, setForm] = useState({ name: '', email: '', phone: '', school: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [forgotSent, setForgotSent] = useState(false);
  const [loginError, setLoginError] = useState('');

  const validatePhone = (phone: string) => /^(\+?234|0)[789]\d{9}$/.test(phone.replace(/\s/g, ''));

  const validate = () => {
    const errs: Record<string, string> = {};
    if (mode === 'forgot') {
      if (!form.email.trim()) errs.email = 'Email is required';
      else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Invalid email address';
      setErrors(errs);
      return Object.keys(errs).length === 0;
    }

    // Login allows email or phone
    if (mode === 'login') {
      if (!form.email.trim()) errs.email = 'Email or phone number is required';
    } else {
      if (!form.email.trim()) errs.email = 'Email is required';
      else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Invalid email address';
    }

    if (!form.password) errs.password = 'Password is required';
    else if (form.password.length < 6) errs.password = 'Password must be at least 6 characters';

    if (mode === 'signup') {
      if (!form.name.trim()) errs.name = 'Full name is required';
      if (!form.phone.trim()) errs.phone = 'Phone number is required';
      else if (!validatePhone(form.phone)) errs.phone = 'Enter a valid Nigerian phone number';
      if (!form.school) errs.school = 'School is required';
      if (!form.confirmPassword) errs.confirmPassword = 'Confirm your password';
      else if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!validate()) return;
    if (mode === 'forgot') {
      setForgotSent(true);
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const result = await signup({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          school: form.school,
          password: form.password,
          returnTo: redirectTo,
        });
        if (!result.ok) { setLoginError(result.error || 'Signup failed'); return; }
        navigate(redirectTo, { replace: true });
        return;
      }
      const result = await login(form.email, form.password);
      if (!result.ok) { setLoginError(result.error || 'Login failed'); return; }
      navigate(redirectTo, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = 'w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring';

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Seo title="Log In or Create an Account" description="Access your CampusLink student account or create a free account." path="/auth" robots="noindex,nofollow" />
      <div className="bg-primary px-6 pb-10 pt-10">
        <div className="flex items-center gap-3 mb-4">
          <img src={campuslinkLogo} alt="CampusLink" className="h-10 w-auto brightness-0 invert" />
        </div>
        <p className="text-sm text-primary-foreground/80">
          {mode === 'login' ? 'Welcome back!' : mode === 'signup' ? 'Join thousands of Nigerian students' : 'Reset your password'}
        </p>
      </div>

      <div className="flex-1 px-6 pt-6 -mt-4 rounded-t-2xl bg-background">
        {mode !== 'forgot' && (
          <div className="mb-5 rounded-xl border border-primary/20 bg-primary/5 p-4" role="status">
            <h1 className="text-sm font-semibold text-foreground">Your browsing is saved</h1>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{authReason(location.state)} After logging in, you’ll return to what you wanted to do.</p>
          </div>
        )}
        {mode !== 'forgot' && (
          <div className="mb-6 flex gap-1 rounded-lg bg-muted p-1">
            {(['login', 'signup'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => { setMode(tab); setErrors({}); setLoginError(''); }}
                className={`flex-1 rounded-md py-2.5 text-sm font-medium transition-colors ${
                  mode === tab ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
                }`}
              >
                {tab === 'login' ? 'Log In' : 'Sign Up'}
              </button>
            ))}
          </div>
        )}

        {mode === 'forgot' && !forgotSent && (
          <div className="mb-6">
            <button onClick={() => { setMode('login'); setForgotSent(false); }} className="text-sm text-primary font-medium">
              ← Back to Login
            </button>
          </div>
        )}

        {/* Forgot password success */}
        {mode === 'forgot' && forgotSent ? (
          <div className="flex flex-col items-center py-12 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <CheckCircle className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">Check Your Email</h2>
            <p className="mt-2 text-sm text-muted-foreground max-w-xs">
              If an account exists with <span className="font-medium text-foreground">{form.email}</span>, we've sent a password reset link. Please check your inbox and spam folder.
            </p>
            <button
              onClick={() => { setMode('login'); setForgotSent(false); setErrors({}); }}
              className="mt-8 w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground"
            >
              Back to Login
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pb-8">
            {loginError && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {loginError}
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <input type="text" placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
                {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name}</p>}
              </div>
            )}

            <div>
              <input
                type={mode === 'login' ? 'text' : 'email'}
                placeholder={mode === 'login' ? 'Email or Phone Number' : 'Email address'}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
              />
              {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email}</p>}
            </div>

            {mode === 'signup' && (
              <>
                <div>
                  <input type="tel" placeholder="Phone number (e.g. 08012345678)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
                  {errors.phone && <p className="mt-1 text-xs text-destructive">{errors.phone}</p>}
                </div>
                <div>
                  <select value={form.school} onChange={(e) => setForm({ ...form, school: e.target.value })} className={inputClass}>
                    <option value="">Select your school</option>
                    {nigerianSchools.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {errors.school && <p className="mt-1 text-xs text-destructive">{errors.school}</p>}
                </div>
              </>
            )}

            {mode !== 'forgot' && (
              <>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className={inputClass}
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  {errors.password && <p className="mt-1 text-xs text-destructive">{errors.password}</p>}
                </div>

                {mode === 'signup' && (
                  <div className="relative">
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      placeholder="Confirm Password"
                      value={form.confirmPassword}
                      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                      className={inputClass}
                    />
                    <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    {errors.confirmPassword && <p className="mt-1 text-xs text-destructive">{errors.confirmPassword}</p>}
                  </div>
                )}
              </>
            )}

            <button type="submit" className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.98]">
              {mode === 'login' ? 'Log In' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
            </button>

            {mode === 'login' && (
              <button type="button" onClick={() => { setMode('forgot'); setErrors({}); setForgotSent(false); }} className="w-full text-center text-sm text-primary font-medium">
                Forgot Password?
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
};

export default Auth;
