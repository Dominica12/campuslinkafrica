import { useEffect, useState, useRef } from 'react';
import { toUserMessage } from '@/lib/errors';
import { Wallet, Download, TrendingUp, LogOut, ChevronRight, Shield, Edit2, Save, X, Camera, Sun, Moon, Monitor, Palette } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira, nigerianSchools } from '@/lib/data';
import { useAuth } from '@/contexts/AuthContext';
import { useAdmin } from '@/contexts/AdminContext';
import { useTheme, type Theme } from '@/contexts/ThemeContext';
import { useToast } from '@/hooks/use-toast';

const Profile = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { isAdminAuthenticated: isAdmin } = useAdmin();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState({ name: '', email: '', phone: '', school: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [stats, setStats] = useState({ wallet: 0, earnings: 0, downloads: 0 });

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name, email: user.email, phone: user.phone, school: user.school || '' });
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: sales }, { data: withdrawals }] = await Promise.all([
        supabase.from('purchases').select('price, status, past_questions!inner(user_id, downloads)').eq('past_questions.user_id', user.id).in('status', ['completed', 'approved']),
        supabase.from('withdrawals').select('amount, status').eq('user_id', user.id).eq('status', 'approved'),
      ]);
      const earned = (sales ?? []).reduce((s, p) => s + Math.round(Number(p.price) * 0.8), 0);
      const withdrawn = (withdrawals ?? []).reduce((s, w) => s + Number(w.amount), 0);
      const { data: pq } = await supabase.from('past_questions').select('downloads').eq('user_id', user.id);
      const downloads = (pq ?? []).reduce((s, p) => s + Number(p.downloads ?? 0), 0);
      setStats({ wallet: earned - withdrawn, earnings: earned, downloads });
    })();
  }, [user]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!profile.name.trim()) errs.name = 'Name is required';
    if (!profile.phone.trim()) errs.phone = 'Phone is required';
    if (!profile.school) errs.school = 'School is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setProfileImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!validate() || !user) return;
    const { error } = await supabase.from('profiles').update({
      name: profile.name.trim(),
      phone: profile.phone.trim(),
      school: profile.school,
    }).eq('id', user.id);
    if (error) { toast({ title: 'Update failed', description: toUserMessage(error), variant: 'destructive' }); return; }
    setEditing(false);
    setErrors({});
    toast({ title: 'Profile updated' });
  };

  const inputClass = 'w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring';

  const statTiles = [
    { icon: Wallet, label: 'Wallet', value: formatNaira(stats.wallet), color: 'text-primary' },
    { icon: TrendingUp, label: 'Earnings', value: formatNaira(stats.earnings), color: 'text-success' },
    { icon: Download, label: 'Downloads', value: String(stats.downloads), color: 'text-secondary' },
  ];

  const menuItems = [
    { label: 'My Listings', path: '/my-listings' },
    { label: 'My Uploads', path: '/my-uploads' },
    { label: 'My Purchases', path: '/my-purchases' },
    { label: 'Transactions', path: '/transactions' },
    { label: 'Request Withdrawal', path: '/withdrawal' },
    { label: 'Contact Support', path: '/support' },
    { label: 'About CampusLink', path: '/about' },
  ];

  return (
    <div className="min-h-screen pb-20">
      <div className="relative overflow-hidden gradient-primary px-4 pb-10 pt-12">
        <div className="absolute inset-0 bg-gradient-glow opacity-40" />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              {profileImage ? (
                <img src={profileImage} alt="Profile" className="h-14 w-14 rounded-full object-cover border-2 border-primary-foreground/30" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-foreground/20 text-lg font-bold text-primary-foreground border-2 border-primary-foreground/30">
                  {profile.name.charAt(0).toUpperCase() || '?'}
                </div>
              )}
              <button type="button" onClick={() => fileInputRef.current?.click()} className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-secondary-foreground shadow-md">
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
            </div>
            <div>
              <h1 className="text-base font-bold text-primary-foreground">{profile.name || 'Loading…'}</h1>
              <p className="text-xs text-primary-foreground/70">{profile.school || '—'}</p>
            </div>
          </div>
          {!editing && (
            <button onClick={() => setEditing(true)} className="flex items-center gap-1 rounded-full bg-primary-foreground/20 px-3 py-1.5 text-xs font-medium text-primary-foreground">
              <Edit2 className="h-3.5 w-3.5" /> Edit
            </button>
          )}
        </div>
      </div>

      <div className="px-4 -mt-4">
        <div className="grid grid-cols-3 gap-3">
          {statTiles.map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="rounded-xl bg-card p-3 text-center shadow-sm border border-border">
              <Icon className={`mx-auto mb-1 h-5 w-5 ${color}`} />
              <p className="text-xs font-bold text-card-foreground">{value}</p>
              <p className="text-[10px] text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {editing && (
        <div className="mt-6 px-4">
          <div className="rounded-xl border border-border bg-card p-4 space-y-4">
            <h2 className="text-sm font-semibold text-card-foreground">Edit Profile</h2>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Full Name</label>
              <input type="text" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className={inputClass} />
              {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name}</p>}
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Email</label>
              <input type="email" value={profile.email} disabled className={inputClass + ' opacity-60'} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Phone Number</label>
              <input type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className={inputClass} />
              {errors.phone && <p className="mt-1 text-xs text-destructive">{errors.phone}</p>}
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">School/University</label>
              <select value={profile.school} onChange={(e) => setProfile({ ...profile, school: e.target.value })} className={inputClass}>
                <option value="">Select school</option>
                {nigerianSchools.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              {errors.school && <p className="mt-1 text-xs text-destructive">{errors.school}</p>}
            </div>
            <div className="flex gap-3">
              <button onClick={handleSave} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground">
                <Save className="h-4 w-4" /> Save
              </button>
              <button onClick={() => { setEditing(false); setErrors({}); }} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-border py-3 text-sm font-medium text-muted-foreground">
                <X className="h-4 w-4" /> Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 px-4">
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {menuItems.map((item, i) => (
            <button key={item.path} onClick={() => navigate(item.path)} className={`flex w-full items-center justify-between px-4 py-3.5 text-sm font-medium text-card-foreground transition-colors hover:bg-muted ${i < menuItems.length - 1 ? 'border-b border-border' : ''}`}>
              {item.label}
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          ))}
        </div>
      </div>

      {/* Appearance */}
      <div className="mt-6 px-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <div className="mb-3 flex items-center gap-2">
            <Palette className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-card-foreground">Appearance</h2>
          </div>
          <p className="mb-4 text-xs text-muted-foreground">Choose how CampusLink looks on your device. Your choice is saved for next time.</p>
          <div className="grid grid-cols-3 gap-2">
            {([
              { value: 'light', label: 'Light', Icon: Sun },
              { value: 'dark', label: 'Dark', Icon: Moon },
              { value: 'system', label: 'System', Icon: Monitor },
            ] as { value: Theme; label: string; Icon: typeof Sun }[]).map(({ value, label, Icon }) => {
              const active = theme === value;
              return (
                <button
                  key={value}
                  onClick={() => setTheme(value)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-all ${
                    active
                      ? 'border-primary bg-primary/10 text-primary shadow-soft'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${active ? 'text-primary' : ''}`} />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {isAdmin && (
        <div className="mt-4 px-4">
          <button onClick={() => navigate('/admin')} className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-3.5 text-sm font-medium text-card-foreground">
            <span className="flex items-center gap-2"><Shield className="h-4 w-4 text-primary" />Admin Dashboard</span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
      )}

      <div className="mt-4 px-4">
        <button onClick={() => { logout(); navigate('/auth', { replace: true }); }} className="flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/20 py-3 text-sm font-medium text-destructive">
          <LogOut className="h-4 w-4" /> Log Out
        </button>
      </div>
    </div>
  );
};

export default Profile;
