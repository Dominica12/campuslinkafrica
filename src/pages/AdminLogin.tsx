import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAdmin } from '@/contexts/AdminContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Shield, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import campuslinkLogo from '@/assets/campuslink-logo.png';
import Seo from '@/components/Seo';

const AdminLogin = () => {
  const navigate = useNavigate();
  const { adminLogin, adminRegister, isAdminAuthenticated } = useAdmin();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  if (isAdminAuthenticated) return <Navigate to="/admin" replace />;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('All fields are required'); return; }
    setSubmitting(true);
    const result = await adminLogin(email, password);
    setSubmitting(false);
    if (result.ok) navigate(result.isSuper ? '/admin' : '/admin/listings', { replace: true });
    else setError(result.error || 'Invalid admin credentials');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !email.trim() || !password || !confirm) { setError('All fields are required'); return; }
    if (username.trim().length < 3) { setError('Username must be at least 3 characters'); return; }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setError('Enter a valid email address'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    if (password !== confirm) { setError('Passwords do not match'); return; }
    setSubmitting(true);
    const result = await adminRegister(username, email, password);
    setSubmitting(false);
    if (result.ok) setRegistered(true);
    else setError(result.error || 'Registration failed');
  };

  const switchMode = (m: 'login' | 'register') => { setMode(m); setError(''); setRegistered(false); };
  const adminSeo = <Seo title="Administrator Login" description="Private CampusLink administrator access." path="/admin/login" robots="noindex,nofollow" />;

  const pwField = (value: string, set: (v: string) => void, label: string) => (
    <div>
      <label className="mb-1 block text-xs font-medium text-foreground">{label}</label>
      <div className="relative">
        <Input aria-label={label} type={showPw ? 'text' : 'password'} value={value} onChange={e => set(e.target.value)} placeholder="••••••••" />
        <button type="button" aria-label={showPw ? 'Hide password' : 'Show password'} onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
          {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      {adminSeo}
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-3">
          <img src={campuslinkLogo} alt="CampusLink" className="h-12 w-auto" />
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <h1 className="text-xl font-bold text-foreground">{mode === 'login' ? 'Admin Login' : 'Create Admin Account'}</h1>
          </div>
        </div>

        <div className="grid grid-cols-2 rounded-lg bg-muted p-1" role="tablist">
          <button role="tab" aria-selected={mode === 'login'} onClick={() => switchMode('login')} className={`rounded-md py-1.5 text-sm font-medium ${mode === 'login' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}>Login</button>
          <button role="tab" aria-selected={mode === 'register'} onClick={() => switchMode('register')} className={`rounded-md py-1.5 text-sm font-medium ${mode === 'register' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}>Create Admin Account</button>
        </div>

        {error && <div className="rounded-lg bg-destructive/10 px-4 py-2 text-sm text-destructive">{error}</div>}

        {mode === 'register' && registered ? (
          <div className="space-y-3 rounded-xl border border-border bg-card p-5 text-sm">
            <div className="flex items-center gap-2 text-primary"><CheckCircle2 className="h-5 w-5" /><h2 className="font-bold">Registration Submitted Successfully</h2></div>
            <p>Your Admin account registration has been received successfully.</p>
            <p>Your account is currently awaiting approval from the CampusLink Super Admin.</p>
            <p>You will be able to log in and access the Admin Dashboard once your account has been approved.</p>
            <p>Thank you for your patience.</p>
            <span className="inline-block rounded-full bg-secondary/30 px-3 py-1 text-xs font-semibold text-foreground">Pending Approval</span>
          </div>
        ) : mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">Email</label>
              <Input aria-label="Email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Admin email" />
            </div>
            {pwField(password, setPassword, 'Password')}
            <Button type="submit" className="w-full" disabled={submitting}>Sign In</Button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">Username</label>
              <Input aria-label="Username" value={username} maxLength={60} onChange={e => setUsername(e.target.value)} placeholder="Your name" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">Email Address</label>
              <Input aria-label="Email Address" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            {pwField(password, setPassword, 'Password')}
            {pwField(confirm, setConfirm, 'Confirm Password')}
            <Button type="submit" className="w-full" disabled={submitting}>Create Admin Account</Button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AdminLogin;
