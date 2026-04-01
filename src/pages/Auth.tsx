import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { nigerianSchools } from '@/lib/mock-data';

const Auth = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [form, setForm] = useState({ name: '', email: '', phone: '', school: '', gender: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (mode === 'forgot') {
      if (!form.email.trim()) errs.email = 'Email is required';
      setErrors(errs);
      return Object.keys(errs).length === 0;
    }
    if (!form.email.trim()) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Invalid email address';
    if (!form.password) errs.password = 'Password is required';
    else if (form.password.length < 6) errs.password = 'Password must be at least 6 characters';
    if (mode === 'signup') {
      if (!form.name.trim()) errs.name = 'Full name is required';
      if (!form.phone.trim()) errs.phone = 'Phone number is required';
      if (!form.school) errs.school = 'School is required';
      if (!form.confirmPassword) errs.confirmPassword = 'Confirm your password';
      else if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (mode === 'forgot') {
      // Simulate password reset
      alert('If an account exists with this email, a password reset link has been sent.');
      setMode('login');
      return;
    }
    navigate('/');
  };

  const inputClass = 'w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring';

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="bg-primary px-6 pb-10 pt-16">
        <h1 className="text-2xl font-bold text-primary-foreground">CampusLink</h1>
        <p className="mt-1 text-sm text-primary-foreground/80">
          {mode === 'login' ? 'Welcome back!' : mode === 'signup' ? 'Join thousands of Nigerian students' : 'Reset your password'}
        </p>
      </div>

      <div className="flex-1 px-6 pt-6 -mt-4 rounded-t-2xl bg-background">
        {mode !== 'forgot' && (
          <div className="mb-6 flex gap-1 rounded-lg bg-muted p-1">
            {(['login', 'signup'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => { setMode(tab); setErrors({}); }}
                className={`flex-1 rounded-md py-2.5 text-sm font-medium transition-colors ${
                  mode === tab ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
                }`}
              >
                {tab === 'login' ? 'Log In' : 'Sign Up'}
              </button>
            ))}
          </div>
        )}

        {mode === 'forgot' && (
          <div className="mb-6">
            <button onClick={() => setMode('login')} className="text-sm text-primary font-medium">
              ← Back to Login
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <input type="text" placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
              {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name}</p>}
            </div>
          )}

          <div>
            <input type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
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
            <button type="button" onClick={() => { setMode('forgot'); setErrors({}); }} className="w-full text-center text-sm text-primary font-medium">
              Forgot Password?
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

export default Auth;
