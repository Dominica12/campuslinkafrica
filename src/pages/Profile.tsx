import { Wallet, Download, TrendingUp, LogOut, ChevronRight, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { mockUser, formatNaira } from '@/lib/mock-data';

const Profile = () => {
  const navigate = useNavigate();
  const user = mockUser;

  const stats = [
    { icon: Wallet, label: 'Wallet', value: formatNaira(user.walletBalance), color: 'text-primary' },
    { icon: TrendingUp, label: 'Earnings', value: formatNaira(user.totalEarnings), color: 'text-success' },
    { icon: Download, label: 'Downloads', value: String(user.totalDownloads), color: 'text-accent' },
  ];

  const menuItems = [
    { label: 'My Listings', path: '/my-listings' },
    { label: 'My Uploads', path: '/my-uploads' },
    { label: 'Transactions', path: '/transactions' },
    { label: 'Request Withdrawal', path: '/withdrawal' },
  ];

  return (
    <div className="min-h-screen pb-20">
      <div className="bg-primary px-4 pb-8 pt-12">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-foreground/20 text-lg font-bold text-primary-foreground">
            {user.name.charAt(0)}
          </div>
          <div>
            <h1 className="text-base font-bold text-primary-foreground">{user.name}</h1>
            <p className="text-xs text-primary-foreground/70">{user.school}</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="px-4 -mt-4">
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

      {/* Menu */}
      <div className="mt-6 px-4">
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {menuItems.map((item, i) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`flex w-full items-center justify-between px-4 py-3.5 text-sm font-medium text-card-foreground transition-colors hover:bg-secondary ${
                i < menuItems.length - 1 ? 'border-b border-border' : ''
              }`}
            >
              {item.label}
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          ))}
        </div>
      </div>

      {/* Admin */}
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

      {/* Logout */}
      <div className="mt-4 px-4">
        <button className="flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/20 py-3 text-sm font-medium text-destructive">
          <LogOut className="h-4 w-4" />
          Log Out
        </button>
      </div>
    </div>
  );
};

export default Profile;
