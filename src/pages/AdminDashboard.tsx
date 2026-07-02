import { Building2, FileText, Users, Flag, TrendingUp, CreditCard, Wallet, BarChart3, Inbox } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira, mapReport, type Report } from '@/lib/data';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    users: 0, listings: 0, pqs: 0, pendingPayments: 0, reports: 0, revenue: 0, pendingWithdrawals: 0,
  });
  const [recentReports, setRecentReports] = useState<Report[]>([]);

  useEffect(() => {
    (async () => {
      const [users, listings, pqs, pendingPayments, reports, completedPurchases, allReports, pendingWds] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('listings').select('id', { count: 'exact', head: true }),
        supabase.from('past_questions').select('id', { count: 'exact', head: true }),
        supabase.from('purchases').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('purchases').select('price').in('status', ['completed', 'approved']),
        supabase.from('reports').select('*').order('created_at', { ascending: false }).limit(3),
        supabase.from('withdrawals').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);
      const revenue = (completedPurchases.data ?? []).reduce((s, p) => s + Math.round(Number(p.price) * 0.2), 0);
      setStats({
        users: users.count ?? 0,
        listings: listings.count ?? 0,
        pqs: pqs.count ?? 0,
        pendingPayments: pendingPayments.count ?? 0,
        reports: reports.count ?? 0,
        revenue,
        pendingWithdrawals: pendingWds.count ?? 0,
      });
      setRecentReports((allReports.data ?? []).map(mapReport));
    })();
  }, []);

  const tiles = [
    { label: 'Total Users', value: stats.users, icon: Users, color: 'text-primary', bg: 'bg-primary/10', path: '/admin/users' },
    { label: 'Listings', value: stats.listings, icon: Building2, color: 'text-success', bg: 'bg-success/10', path: '/admin/listings' },
    { label: 'Pending Uploads', value: stats.pqs, icon: Inbox, color: 'text-secondary-foreground', bg: 'bg-secondary/20', path: '/admin/pending-uploads' },
    { label: 'PQ Uploads', value: stats.pqs, icon: FileText, color: 'text-secondary-foreground', bg: 'bg-secondary/20', path: '/admin/questions' },
    { label: 'Pending Payments', value: stats.pendingPayments, icon: CreditCard, color: 'text-warning', bg: 'bg-warning/10', path: '/admin/payments' },
    { label: 'Payout Requests', value: stats.pendingWithdrawals, icon: Wallet, color: 'text-warning', bg: 'bg-warning/10', path: '/admin/withdrawals' },
    { label: 'Reports', value: stats.reports, icon: Flag, color: 'text-destructive', bg: 'bg-destructive/10', path: '/admin/reports' },
    { label: 'Revenue (20%)', value: formatNaira(stats.revenue), icon: TrendingUp, color: 'text-success', bg: 'bg-success/10', path: '/admin/analytics' },
    { label: 'Analytics', value: 'Open', icon: BarChart3, color: 'text-primary', bg: 'bg-primary/10', path: '/admin/analytics' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of CampusLink platform activity</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {tiles.map((s) => (
          <Card key={s.label} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate(s.path)}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.bg}`}>
                  <s.icon className={`h-5 w-5 ${s.color}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-xl font-bold text-foreground truncate">{s.value}</p>
                  <p className="text-[11px] text-muted-foreground">{s.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" /> Recent Reports
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {recentReports.length === 0 && <p className="text-xs text-muted-foreground">No reports yet.</p>}
          {recentReports.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg border border-border p-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{r.targetName}</p>
                <p className="text-xs text-muted-foreground truncate">{r.reason}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${r.status === 'pending' ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'}`}>
                {r.status}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" /> Backend Info
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <p className="text-muted-foreground">
            This project runs on <span className="font-medium text-foreground">Lovable Cloud</span>.
            You can manage your database, authentication, storage, secrets and edge functions from
            the backend panel in the Lovable sidebar.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
              <div className="flex items-center gap-2 font-semibold text-foreground"><Database className="h-3.5 w-3.5" /> Project URL</div>
              <p className="font-mono text-[11px] break-all text-muted-foreground">{SUPABASE_URL}</p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
              <div className="flex items-center gap-2 font-semibold text-foreground"><Lock className="h-3.5 w-3.5" /> Authentication</div>
              <p className="text-muted-foreground">Email/password + Google sign-in. Configure providers in <span className="font-medium">Cloud → Users → Auth Settings</span>.</p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
              <div className="flex items-center gap-2 font-semibold text-foreground"><HardDrive className="h-3.5 w-3.5" /> Storage buckets</div>
              <ul className="text-muted-foreground list-disc pl-4 space-y-0.5">
                <li><span className="font-mono">listing-images</span> – public, accommodation/roommate photos</li>
                <li><span className="font-mono">past-questions</span> – private, uploaded PDFs</li>
                <li><span className="font-mono">payment-proofs</span> – private, purchase receipts</li>
              </ul>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
              <div className="flex items-center gap-2 font-semibold text-foreground"><FileText className="h-3.5 w-3.5" /> Tables in use</div>
              <p className="text-muted-foreground">
                profiles, user_roles, listings, past_questions, purchases, transactions, withdrawals, reports, notifications, page_visits
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1 md:col-span-2">
              <div className="flex items-center gap-2 font-semibold text-foreground"><Bell className="h-3.5 w-3.5" /> Manage</div>
              <p className="text-muted-foreground">
                Open <span className="font-medium">Lovable Cloud → View Backend</span> to inspect tables, edit RLS policies, browse storage,
                rotate secrets, and view edge function logs.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;
