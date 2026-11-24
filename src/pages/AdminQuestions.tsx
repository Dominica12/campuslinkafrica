import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { toUserMessage } from '@/lib/errors';
import { Check, X, Trash2, Download } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira, mapPQ, sellerEarnings, platformEarnings, type PastQuestion } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { notify } from '@/lib/notifications';

const AdminQuestions = () => {
  const { toast } = useToast();
  const [questions, setQuestions] = useState<PastQuestion[]>([]);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = async () => {
    const { data } = await fetchAdminRows((from, to) => supabase.from('past_questions').select('*').order('created_at', { ascending: false }).order('id').range(from, to));
    setQuestions((data ?? []).map(mapPQ));
  };
  useEffect(() => { load(); }, []);

  const handleApprove = async (id: string) => {
    const target = questions.find((q) => q.id === id);
    const { error } = await supabase.from('past_questions').update({ status: 'approved' }).eq('id', id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    if (target) {
      await notify({
        userId: target.userId,
        type: 'pq_approved',
        title: 'Past question approved',
        body: `Your upload "${target.course}" is now live on CampusLink.`,
        link: '/my-uploads',
      });
    }
    toast({ title: 'Approved', description: 'Past question is now visible on platform.' });
    load();
  };

  const handleReject = async () => {
    if (!rejectId) return;
    const target = questions.find((q) => q.id === rejectId);
    const reason = rejectReason.trim() || null;
    const { error } = await supabase.from('past_questions').update({ status: 'rejected', rejected_reason: reason }).eq('id', rejectId);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    if (target) {
      await notify({
        userId: target.userId,
        type: 'pq_rejected',
        title: 'Past question rejected',
        body: reason || 'Your past question upload was rejected. Please review and re-upload.',
        link: '/my-uploads',
      });
    }
    toast({ title: 'Rejected', description: rejectReason || 'Past question has been rejected.' });
    setRejectId(null);
    setRejectReason('');
    load();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('past_questions').delete().eq('id', id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Deleted' });
    load();
  };

  const handleDownload = async (q: PastQuestion) => {
    const { data, error } = await supabase.storage.from('past-questions').createSignedUrl(q.filePath, 60);
    if (error || !data?.signedUrl) return toast({ title: 'Cannot create download link', variant: 'destructive' });
    window.open(data.signedUrl, '_blank');
  };

  const statusColor = (s: string) => {
    if (s === 'approved') return 'bg-success/10 text-success';
    if (s === 'rejected') return 'bg-destructive/10 text-destructive';
    return 'bg-warning/10 text-warning';
  };

  const list = useAdminList(questions, { search: q => [q.id, q.course, q.school, q.uploaderName, q.year], date: q => q.createdAt, fields: [{ key: 'status', label: 'Status', get: q => q.status }, { key: 'year', label: 'Year', get: q => q.year }, { key: 'school', label: 'Institution', get: q => q.school }] });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Past Questions Moderation</h1>
        <p className="text-sm text-muted-foreground">{questions.length} uploads</p>
      </div>

      <AdminFilterBar list={list} />
      <div className="rounded-lg border border-border bg-card overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Course</TableHead>
              <TableHead className="hidden md:table-cell">School</TableHead>
              <TableHead>Price</TableHead>
              <TableHead className="hidden md:table-cell">Downloads</TableHead>
              <TableHead className="hidden lg:table-cell text-success">Seller (80%)</TableHead>
              <TableHead className="hidden lg:table-cell">Platform (20%)</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.items.map((q) => (
              <TableRow key={q.id}>
                <TableCell className="text-sm font-medium">
                  {q.course}
                  <div className="text-[11px] text-muted-foreground font-normal">{q.year} · {q.uploaderName}</div>
                </TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{q.school}</TableCell>
                <TableCell className="text-sm">{formatNaira(q.price)}</TableCell>
                <TableCell className="hidden md:table-cell text-xs">{q.downloads}</TableCell>
                <TableCell className="hidden lg:table-cell text-xs font-semibold text-success">{formatNaira(sellerEarnings(q.price, q.downloads))}</TableCell>
                <TableCell className="hidden lg:table-cell text-xs">{formatNaira(platformEarnings(q.price, q.downloads))}</TableCell>
                <TableCell>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusColor(q.status)}`}>{q.status}</span>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-primary" onClick={() => handleDownload(q)} title="Download"><Download className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => handleApprove(q.id)}><Check className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setRejectId(q.id)}><X className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => handleDelete(q.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {list.total === 0 && (
              <TableRow><TableCell colSpan={8} className="text-center py-10 text-muted-foreground">No past questions yet</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <AdminPagination list={list} />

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
