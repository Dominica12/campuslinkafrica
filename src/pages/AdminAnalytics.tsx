import { useEffect, useState } from 'react';
import {
  Users, Building2, FileText, Download, TrendingUp, Wallet,
  CreditCard, BarChart3, LineChart as LineIcon, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira } from '@/lib/data';
import { ga4Enabled } from '@/lib/analytics';
import ListingFeeFinance from '@/components/ListingFeeFinance';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

interface Stats {
  users: { total: number; week: number; month: number };
  visits: { total: number; unique: number; returning: number; today: number; week: number; month: number };
  listings: { accommodation: number; roommate: number; active: number; removed: number };
  pq: { total: number; approved: number; rejected: number; downloads: number; revenue: number };
  finance: { sales: number; commission: number; paidOut: number; pendingWithdrawals: number };
  visitsSeries: { date: string; visits: number; unique: number }[];
  revenueSeries: { month: string; revenue: number }[];
  pqBreakdown: { name: string; value: number }[];
  listingBreakdown: { name: string; value: number }[];
}

const COLORS = ['hsl(var(--primary))', 'hsl(var(--success))', 'hsl(var(--destructive))', 'hsl(var(--accent))'];

const StatCard = ({
  label, value, icon: Icon, delta, hint,
}: { label: string; value: string | number; icon: any; delta?: number; hint?: string }) => (
  <Card>
    <CardContent className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{value}</p>
          {hint && <p className="text-[10px] text-muted-foreground mt-0.5">{hint}</p>}
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-5 w-5 text-primary" />
        </div>
      </div>
      {typeof delta === 'number' && (
        <div className={`mt-2 flex items-center gap-1 text-[11px] font-medium ${delta >= 0 ? 'text-success' : 'text-destructive'}`}>
          {delta >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
          {Math.abs(delta).toFixed(1)}% vs previous period
        </div>
      )}
    </CardContent>
  </Card>
);

const AdminAnalytics = () => {
  const [s, setS] = useState<Stats | null>(null);

  useEffect(() => {
    (async () => {
      const now = new Date();
      const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
      const weekAgo = new Date(now.getTime() - 7 * 86400000);
      const monthAgo = new Date(now.getTime() - 30 * 86400000);
      const twoMonthsAgo = new Date(now.getTime() - 60 * 86400000);

      const [profilesAll, profWeek, profMonth, visits, listings, pqs, purchases, withdrawals] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).gte('created_at', weekAgo.toISOString()),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).gte('created_at', monthAgo.toISOString()),
        supabase.from('page_visits').select('visitor_id, created_at').gte('created_at', monthAgo.toISOString()),
        supabase.from('listings').select('type, status, available'),
        supabase.from('past_questions').select('status, downloads, price'),
        supabase.from('purchases').select('price, status, created_at').in('status', ['completed', 'approved']),
        supabase.from('withdrawals').select('amount, status'),
      ]);

      // Visits
      const allVisits = (visits.data ?? []) as { visitor_id: string; created_at: string }[];
      const uniqueAll = new Set(allVisits.map((v) => v.visitor_id));
      const counts = new Map<string, number>();
      for (const v of allVisits) counts.set(v.visitor_id, (counts.get(v.visitor_id) ?? 0) + 1);
      const returning = Array.from(counts.values()).filter((n) => n > 1).length;
      const todayCount = allVisits.filter((v) => new Date(v.created_at) >= startOfDay).length;
      const weekCount = allVisits.filter((v) => new Date(v.created_at) >= weekAgo).length;

      // Visits series (last 14 days)
      const visitsSeries: { date: string; visits: number; unique: number }[] = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 86400000);
        const key = d.toISOString().slice(0, 10);
        const dayVisits = allVisits.filter((v) => v.created_at.slice(0, 10) === key);
        visitsSeries.push({
          date: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
          visits: dayVisits.length,
          unique: new Set(dayVisits.map((v) => v.visitor_id)).size,
        });
      }

      // Listings
      const lst = listings.data ?? [];
      const accommodation = lst.filter((l) => l.type === 'accommodation').length;
      const roommate = lst.filter((l) => l.type === 'roommate').length;
      const active = lst.filter((l) => l.status === 'approved' && l.available).length;
      const removed = lst.filter((l) => l.status === 'rejected' || !l.available).length;

      // PQ
      const pqList = pqs.data ?? [];
      const pqApproved = pqList.filter((q) => q.status === 'approved').length;
      const pqRejected = pqList.filter((q) => q.status === 'rejected').length;
      const pqPending = pqList.filter((q) => q.status === 'pending').length;
      const totalDownloads = pqList.reduce((sum, q) => sum + Number(q.downloads ?? 0), 0);

      // Finance
      const pur = purchases.data ?? [];
      const sales = pur.reduce((sum, p) => sum + Number(p.price), 0);
      const commission = Math.round(sales * 0.2);
      const sellerEarn = sales - commission;
      const wds = withdrawals.data ?? [];
      const paidOut = wds.filter((w) => w.status === 'paid').reduce((s2, w) => s2 + Number(w.amount), 0);
      const pendingWithdrawals = wds
        .filter((w) => w.status === 'pending' || w.status === 'approved')
        .reduce((s2, w) => s2 + Number(w.amount), 0);

      // Revenue series — last 6 months
      const revenueSeries: { month: string; revenue: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        const monthRevenue = pur
          .filter((p) => {
            const t = new Date(p.created_at);
            return t >= d && t < next;
          })
          .reduce((sum, p) => sum + Math.round(Number(p.price) * 0.2), 0);
        revenueSeries.push({ month: d.toLocaleDateString('en', { month: 'short' }), revenue: monthRevenue });
      }

      setS({
        users: { total: profilesAll.count ?? 0, week: profWeek.count ?? 0, month: profMonth.count ?? 0 },
        visits: {
          total: allVisits.length,
          unique: uniqueAll.size,
          returning,
          today: todayCount,
          week: weekCount,
          month: allVisits.length,
        },
        listings: { accommodation, roommate, active, removed },
        pq: { total: pqList.length, approved: pqApproved, rejected: pqRejected, downloads: totalDownloads, revenue: sellerEarn },
        finance: { sales, commission, paidOut, pendingWithdrawals },
        visitsSeries,
        revenueSeries,
        pqBreakdown: [
          { name: 'Approved', value: pqApproved },
          { name: 'Pending', value: pqPending },
          { name: 'Rejected', value: pqRejected },
        ],
        listingBreakdown: [
          { name: 'Accommodation', value: accommodation },
          { name: 'Roommate', value: roommate },
        ],
      });
    })();
  }, []);

  if (!s) return <div className="text-sm text-muted-foreground">Loading analytics…</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="text-sm text-muted-foreground">Platform growth, traffic, content, and finance</p>
        </div>
        <div className={`rounded-full px-3 py-1 text-[11px] font-medium ${ga4Enabled ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}`}>
          {ga4Enabled ? 'Google Analytics 4: connected' : 'Google Analytics 4: not configured'}
        </div>
      </div>

      <ListingFeeFinance />

      {/* Traffic */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Traffic (last 30 days)</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="Total visits" value={s.visits.total} icon={LineIcon} />
          <StatCard label="Unique visitors" value={s.visits.unique} icon={Users} />
          <StatCard label="Returning" value={s.visits.returning} icon={ArrowUpRight} />
          <StatCard label="Today" value={s.visits.today} icon={BarChart3} hint={`This week: ${s.visits.week}`} />
        </div>
        <Card>
          <CardHeader><CardTitle className="text-sm">Visitors (last 14 days)</CardTitle></CardHeader>
          <CardContent style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={s.visitsSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="visits" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="unique" stroke="hsl(var(--success))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </section>

      {/* Users */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Users</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <StatCard label="Registered" value={s.users.total} icon={Users} />
          <StatCard label="New this week" value={s.users.week} icon={ArrowUpRight} />
          <StatCard label="New this month" value={s.users.month} icon={ArrowUpRight} />
        </div>
      </section>

      {/* Listings */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Listings</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="Accommodation" value={s.listings.accommodation} icon={Building2} />
          <StatCard label="Roommate" value={s.listings.roommate} icon={Users} />
          <StatCard label="Active" value={s.listings.active} icon={ArrowUpRight} />
          <StatCard label="Removed" value={s.listings.removed} icon={ArrowDownRight} />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-sm">Listings by type</CardTitle></CardHeader>
            <CardContent style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={s.listingBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm">Past questions status</CardTitle></CardHeader>
            <CardContent style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={s.pqBreakdown} dataKey="value" nameKey="name" outerRadius={80} innerRadius={45}>
                    {s.pqBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Past Questions */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Past Questions</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="Total uploads" value={s.pq.total} icon={FileText} />
          <StatCard label="Approved" value={s.pq.approved} icon={ArrowUpRight} />
          <StatCard label="Rejected" value={s.pq.rejected} icon={ArrowDownRight} />
          <StatCard label="Downloads" value={s.pq.downloads} icon={Download} />
        </div>
      </section>

      {/* Finance */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Finance</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="Total sales" value={formatNaira(s.finance.sales)} icon={CreditCard} />
          <StatCard label="Commission (20%)" value={formatNaira(s.finance.commission)} icon={TrendingUp} />
          <StatCard label="Paid out to users" value={formatNaira(s.finance.paidOut)} icon={Wallet} />
          <StatCard label="Pending withdrawals" value={formatNaira(s.finance.pendingWithdrawals)} icon={Wallet} />
        </div>
        <Card>
          <CardHeader><CardTitle className="text-sm">Commission revenue (last 6 months)</CardTitle></CardHeader>
          <CardContent style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatNaira(v)} />
                <Bar dataKey="revenue" fill="hsl(var(--success))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </section>
    </div>
  );
};

export default AdminAnalytics;
