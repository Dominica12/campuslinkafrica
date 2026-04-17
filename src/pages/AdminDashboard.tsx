import { Building2, FileText, Users, Flag, TrendingUp, CreditCard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { mockListings, mockPastQuestions, mockRoommateRequests, formatNaira } from '@/lib/mock-data';
import { mockAdminUsers } from '@/lib/admin-mock-data';
import { getReports, getPurchases, subscribe, platformEarnings } from '@/lib/platform-store';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [reportsCount, setReportsCount] = useState(0);
  const [pendingPurchases, setPendingPurchases] = useState(0);
  const [platformRevenue, setPlatformRevenue] = useState(0);

  useEffect(() => {
    const refresh = () => {
      setReportsCount(getReports().filter(r => r.status === 'pending').length);
      const purchases = getPurchases();
      setPendingPurchases(purchases.filter(p => p.status === 'pending').length);
      // platform revenue from completed purchases (20% of each)
      const revenue = purchases
        .filter(p => p.status === 'completed' || p.status === 'approved')
        .reduce((sum, p) => sum + Math.round(p.price * 0.2), 0);
      // plus commission from past question downloads (mock)
      const downloadRevenue = mockPastQuestions
        .filter(q => q.status === 'approved')
        .reduce((sum, q) => sum + platformEarnings(q.price, q.downloads), 0);
      setPlatformRevenue(revenue + downloadRevenue);
    };
    refresh();
    const u1 = subscribe('reports', refresh);
    const u2 = subscribe('purchases', refresh);
    return () => { u1(); u2(); };
  }, []);

  const stats = [
    { label: 'Total Users', value: mockAdminUsers.length, icon: Users, color: 'text-primary', bg: 'bg-primary/10', path: '/admin/users' },
    { label: 'Total Listings', value: mockListings.length + mockRoommateRequests.length, icon: Building2, color: 'text-success', bg: 'bg-success/10', path: '/admin/listings' },
    { label: 'PQ Uploads', value: mockPastQuestions.length, icon: FileText, color: 'text-secondary-foreground', bg: 'bg-secondary/20', path: '/admin/questions' },
    { label: 'Pending Payments', value: pendingPurchases, icon: CreditCard, color: 'text-warning', bg: 'bg-warning/10', path: '/admin/payments' },
    { label: 'Reports', value: reportsCount, icon: Flag, color: 'text-destructive', bg: 'bg-destructive/10', path: '/admin/reports' },
    { label: 'Platform Revenue (20%)', value: formatNaira(platformRevenue), icon: TrendingUp, color: 'text-success', bg: 'bg-success/10', path: '/admin/payments' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of CampusLink platform activity</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {stats.map((s) => (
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
          {getReports().slice(0, 3).map((r) => (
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
    </div>
  );
};

export default AdminDashboard;
