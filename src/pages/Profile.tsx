import { useState, useRef } from 'react';
import { Wallet, Download, TrendingUp, LogOut, ChevronRight, Shield, Edit2, Save, X, Camera, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { mockUser, formatNaira, nigerianSchools } from '@/lib/mock-data';
import { useAuth } from '@/contexts/AuthContext';

const ADMIN_EMAIL = 'admin@campuslink.ng';

const Profile = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;
  const [editing, setEditing] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState({
    name: mockUser.name,
    email: mockUser.email,
    phone: mockUser.phone,
    school: mockUser.school,
    location: 'Lagos, Nigeria',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const stats = [
    { icon: Wallet, label: 'Wallet', value: formatNaira(mockUser.walletBalance), color: 'text-primary' },
    { icon: TrendingUp, label: 'Earnings', value: formatNaira(mockUser.totalEarnings), color: 'text-success' },
    { icon: Download, label: 'Downloads', value: String(mockUser.totalDownloads), color: 'text-secondary' },
  ];

  const menuItems = [
    { label: 'My Listings', path: '/my-listings' },
    { label: 'My Uploads', path: '/my-uploads' },
    { label: 'My Purchases', path: '/my-purchases' },
    { label: 'Transactions', path: '/transactions' },
    { label: 'Request Withdrawal', path: '/withdrawal' },
  ];

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!profile.name.trim()) errs.name = 'Name is required';
    if (!profile.email.trim()) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(profile.email)) errs.email = 'Invalid email';
    if (!profile.phone.trim()) errs.phone = 'Phone is required';
    if (!profile.school) errs.school = 'School is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleImageSave = () => {
    if (!imagePreview) return;
    setUploading(true);
    // Simulate upload delay
    setTimeout(() => {
      setProfileImage(imagePreview);
      setImagePreview(null);
      setUploading(false);
    }, 1200);
  };

  const handleImageCancel = () => {
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSave = () => {
    if (!validate()) return;
    setEditing(false);
    setErrors({});
  };

  const currentAvatar = profileImage || imagePreview;

  const inputClass = 'w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring';

  return (
    <div className="min-h-screen pb-20">
      <div className="bg-primary px-4 pb-8 pt-12">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Avatar with upload */}
            <div className="relative">
              {currentAvatar ? (
                <img src={currentAvatar} alt="Profile" className="h-14 w-14 rounded-full object-cover border-2 border-primary-foreground/30" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-foreground/20 text-lg font-bold text-primary-foreground border-2 border-primary-foreground/30">
                  {profile.name.charAt(0)}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-secondary-foreground shadow-md"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />
            </div>
            <div>
              <h1 className="text-base font-bold text-primary-foreground">{profile.name}</h1>
              <p className="text-xs text-primary-foreground/70">{profile.school}</p>
            </div>
          </div>
          {!editing && (
            <button onClick={() => setEditing(true)} className="flex items-center gap-1 rounded-full bg-primary-foreground/20 px-3 py-1.5 text-xs font-medium text-primary-foreground">
              <Edit2 className="h-3.5 w-3.5" /> Edit
            </button>
          )}
        </div>
      </div>

      {/* Image preview confirmation */}
      {imagePreview && (
        <div className="px-4 -mt-4 mb-2">
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-medium text-card-foreground mb-3">Preview new profile picture</p>
            <div className="flex items-center gap-4">
              <img src={imagePreview} alt="Preview" className="h-20 w-20 rounded-full object-cover border-2 border-primary/30" />
              <div className="flex flex-col gap-2 flex-1">
                <button
                  onClick={handleImageSave}
                  disabled={uploading}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
                >
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  {uploading ? 'Uploading...' : 'Save Photo'}
                </button>
                <button
                  onClick={handleImageCancel}
                  disabled={uploading}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-border py-2.5 text-xs font-medium text-muted-foreground"
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className={`px-4 ${imagePreview ? '' : '-mt-4'}`}>
        <div className="grid grid-cols-3 gap-3">
          {stats.map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="rounded-xl bg-card p-3 text-center shadow-sm border border-border">
              <Icon className={`mx-auto mb-1 h-5 w-5 ${color}`} />
              <p className="text-xs font-bold text-card-foreground">{value}</p>
              <p className="text-[10px] text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Form */}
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
              <input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className={inputClass} />
              {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email}</p>}
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Phone Number</label>
              <input type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className={inputClass} />
              {errors.phone && <p className="mt-1 text-xs text-destructive">{errors.phone}</p>}
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Location</label>
              <input type="text" value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} className={inputClass} />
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

      {/* Menu */}
      <div className="mt-6 px-4">
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {menuItems.map((item, i) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`flex w-full items-center justify-between px-4 py-3.5 text-sm font-medium text-card-foreground transition-colors hover:bg-muted ${
                i < menuItems.length - 1 ? 'border-b border-border' : ''
              }`}
            >
              {item.label}
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          ))}
        </div>
      </div>

      {/* Admin (only visible to admin account) */}
      {isAdmin && (
        <div className="mt-4 px-4">
          <button
            onClick={() => navigate('/admin')}
            className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-3.5 text-sm font-medium text-card-foreground"
          >
            <span className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              Admin Dashboard
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
      )}

      {/* Logout */}
      <div className="mt-4 px-4">
        <button
          onClick={() => { logout(); navigate('/auth', { replace: true }); }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/20 py-3 text-sm font-medium text-destructive"
        >
          <LogOut className="h-4 w-4" />
          Log Out
        </button>
      </div>
    </div>
  );
};

export default Profile;
