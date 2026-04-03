import { useState } from 'react';
import { CheckCircle, Trash2, Ban, ShieldCheck } from 'lucide-react';
import { mockAdminReports } from '@/lib/admin-mock-data';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';

const AdminReports = () => {
  const { toast } = useToast();
  const [reports, setReports] = useState(mockAdminReports);

  const markResolved = (id: string) => {
    setReports(prev => prev.map(r => r.id === id ? { ...r, status: 'resolved' as const } : r));
    toast({ title: 'Report resolved' });
  };

  const deleteReport = (id: string) => {
    setReports(prev => prev.filter(r => r.id !== id));
    toast({ title: 'Report removed' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Reports & Complaints</h1>
        <p className="text-sm text-muted-foreground">{reports.filter(r => r.status === 'pending').length} pending reports</p>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Target</TableHead>
              <TableHead className="hidden md:table-cell">Reason</TableHead>
              <TableHead className="hidden md:table-cell">Reported By</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.map((r) => (
              <TableRow key={r.id}>
                <TableCell>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${r.type === 'listing' ? 'bg-primary/10 text-primary' : 'bg-secondary/20 text-secondary-foreground'}`}>
                    {r.type}
                  </span>
                </TableCell>
                <TableCell className="text-sm font-medium">{r.targetName}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground max-w-[200px] truncate">{r.reason}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{r.reportedBy}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{r.date}</TableCell>
                <TableCell>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${r.status === 'pending' ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'}`}>
                    {r.status}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    {r.status === 'pending' && (
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => markResolved(r.id)} title="Mark resolved">
                        <CheckCircle className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deleteReport(r.id)} title="Delete report">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default AdminReports;
