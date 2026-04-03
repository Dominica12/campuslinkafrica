import { Building2, FileText, Users, Flag, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { mockListings, mockPastQuestions, mockRoommateRequests } from '@/lib/mock-data';
import { mockAdminUsers, mockAdminReports } from '@/lib/admin-mock-data';

const AdminDashboard = () => {
  const navigate = useNavigate();

  const stats = [
    { label: 'Total Users', value: mockAdminUsers.length, icon: Users, color: 'text-primary', bg: 'bg-primary/10', path: '/admin/users' },
    { label: 'Total Listings', value: mockListings.length + mockRoommateRequests.length, icon: Building2, color: 'text-success', bg: 'bg-success/10', path: '/admin/listings' },
    { label: 'PQ Uploads', value: mockPastQuestions.length, icon: FileText, color: 'text-secondary-foreground', bg: 'bg-secondary/20', path: '/admin/questions' },
    { label: 'Reports', value: mockAdminReports.filter(r => r.status === 'pending').length, icon: Flag, color: 'text-destructive', bg: 'bg-destructive/10', path: '/admin/reports' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of CampusLink platform activity</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate(s.path)}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.bg}`}>
                  <s.icon className={`h-5 w-5 ${s.color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" /> Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {mockAdminReports.slice(0, 3).map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg border border-border p-3">
              <div>
                <p className="text-sm font-medium text-foreground">{r.targetName}</p>
                <p className="text-xs text-muted-foreground">{r.reason}</p>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${r.status === 'pending' ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'}`}>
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
