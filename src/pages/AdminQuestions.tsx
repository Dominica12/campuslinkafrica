import { useState } from 'react';
import { Check, X, Trash2, Download } from 'lucide-react';
import { mockPastQuestions, formatNaira } from '@/lib/mock-data';
import { sellerEarnings, platformEarnings } from '@/lib/platform-store';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

const AdminQuestions = () => {
  const { toast } = useToast();
  const [questions, setQuestions] = useState(mockPastQuestions);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const handleApprove = (id: string) => {
    setQuestions(prev => prev.map(q => q.id === id ? { ...q, status: 'approved' as const } : q));
    toast({ title: 'Approved', description: 'Past question is now visible on platform.' });
  };

  const handleReject = () => {
    if (!rejectId) return;
    setQuestions(prev => prev.map(q => q.id === rejectId ? { ...q, status: 'rejected' as const } : q));
    toast({ title: 'Rejected', description: rejectReason || 'Past question has been rejected.' });
    setRejectId(null);
    setRejectReason('');
  };

  const handleDelete = (id: string) => {
    setQuestions(prev => prev.filter(q => q.id !== id));
    toast({ title: 'Deleted', description: 'File has been removed.' });
  };

  const statusColor = (s: string) => {
    if (s === 'approved') return 'bg-success/10 text-success';
    if (s === 'rejected') return 'bg-destructive/10 text-destructive';
    return 'bg-warning/10 text-warning';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Past Questions Moderation</h1>
        <p className="text-sm text-muted-foreground">{questions.length} uploads</p>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Course</TableHead>
              <TableHead className="hidden md:table-cell">School</TableHead>
              <TableHead>Price</TableHead>
              <TableHead className="hidden md:table-cell">Downloads</TableHead>
              <TableHead className="hidden lg:table-cell">Revenue</TableHead>
              <TableHead className="hidden lg:table-cell text-success">Seller (80%)</TableHead>
              <TableHead className="hidden lg:table-cell">Platform (20%)</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {questions.map((q) => {
              const revenue = q.price * q.downloads;
              return (
                <TableRow key={q.id}>
                  <TableCell className="text-sm font-medium">
                    {q.course}
                    <div className="text-[11px] text-muted-foreground font-normal">{q.year} · {q.uploaderName}</div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{q.school}</TableCell>
                  <TableCell className="text-sm">{formatNaira(q.price)}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs">{q.downloads}</TableCell>
                  <TableCell className="hidden lg:table-cell text-xs font-medium">{formatNaira(revenue)}</TableCell>
                  <TableCell className="hidden lg:table-cell text-xs font-semibold text-success">{formatNaira(sellerEarnings(q.price, q.downloads))}</TableCell>
                  <TableCell className="hidden lg:table-cell text-xs">{formatNaira(platformEarnings(q.price, q.downloads))}</TableCell>
                  <TableCell>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusColor(q.status)}`}>{q.status}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-primary" title="Download"><Download className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => handleApprove(q.id)}><Check className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setRejectId(q.id)}><X className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => handleDelete(q.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!rejectId} onOpenChange={() => setRejectId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject Past Question</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <label className="text-sm font-medium text-foreground">Reason for rejection</label>
            <Input value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="e.g. Wrong file format, unreadable scan..." />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectId(null)}>Cancel</Button>
              <Button variant="destructive" onClick={handleReject}>Reject</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminQuestions;
