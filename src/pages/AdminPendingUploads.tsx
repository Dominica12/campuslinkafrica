import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toUserMessage } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Check, X, Trash2, Download, FileText, BookOpen } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatNaira, mapPQ, mapMaterial, type PastQuestion, type Material } from '@/lib/data';
import { notify } from '@/lib/notifications';

type Tab = 'past_questions' | 'materials';

const AdminPendingUploads = () => {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>('past_questions');
  const [pqs, setPqs] = useState<PastQuestion[]>([]);
  const [mats, setMats] = useState<Material[]>([]);

  const load = async () => {
    const [pq, m] = await Promise.all([
      supabase.from('past_questions').select('*').eq('status', 'pending').order('created_at', { ascending: false }),
      supabase.from('materials').select('*').eq('status', 'pending').order('created_at', { ascending: false }),
    ]);
    setPqs((pq.data ?? []).map(mapPQ));
    setMats((m.data ?? []).map(mapMaterial));
  };
  useEffect(() => { load(); }, []);

  // Past Questions actions
  const approvePQ = async (q: PastQuestion) => {
    const { error } = await supabase.from('past_questions').update({ status: 'approved' }).eq('id', q.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    await notify({ userId: q.userId, type: 'pq_approved', title: 'Past question approved', body: `"${q.course}" is now live.`, link: '/my-uploads' });
    toast({ title: 'Approved' });
    load();
  };
  const rejectPQ = async (q: PastQuestion) => {
    const reason = prompt('Reason for rejection (optional):') ?? '';
    const { error } = await supabase.from('past_questions').update({ status: 'rejected', rejected_reason: reason || null }).eq('id', q.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    await notify({ userId: q.userId, type: 'pq_rejected', title: 'Past question rejected', body: reason || 'Please review and re-upload.', link: '/my-uploads' });
    toast({ title: 'Rejected' });
    load();
  };
  const deletePQ = async (q: PastQuestion) => {
    if (!confirm(`Delete "${q.course}" permanently?`)) return;
    const { error } = await supabase.from('past_questions').delete().eq('id', q.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Deleted' });
    load();
  };
  const previewPQ = async (q: PastQuestion) => {
    const { data } = await supabase.storage.from('past-questions').createSignedUrl(q.filePath, 60);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
  };

  // Materials actions
  const setMatStatus = async (m: Material, status: 'approved' | 'rejected') => {
    const { error } = await supabase.from('materials').update({ status }).eq('id', m.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    await notify({ userId: m.userId, type: 'material_moderation', title: status === 'approved' ? 'Material approved' : 'Material rejected', body: m.title, link: '/materials' });
    toast({ title: `Marked ${status}` });
    load();
  };
  const deleteMat = async (m: Material) => {
    if (!confirm(`Delete "${m.title}" permanently?`)) return;
    const { error } = await supabase.from('materials').delete().eq('id', m.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Deleted' });
    load();
  };
  const previewMat = async (m: Material) => {
    const { data } = await supabase.storage.from('materials').createSignedUrl(m.filePath, 60);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Pending Uploads</h1>
        <p className="text-sm text-muted-foreground">Review, approve, reject or delete new uploads awaiting moderation</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className={`cursor-pointer ${tab === 'past_questions' ? 'ring-2 ring-primary' : ''}`} onClick={() => setTab('past_questions')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><FileText className="h-5 w-5 text-primary" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Pending Past Questions</p>
              <p className="text-xl font-bold">{pqs.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className={`cursor-pointer ${tab === 'materials' ? 'ring-2 ring-primary' : ''}`} onClick={() => setTab('materials')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-secondary/20 flex items-center justify-center"><BookOpen className="h-5 w-5 text-secondary-foreground" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Pending Materials</p>
              <p className="text-xl font-bold">{mats.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-auto">
        {tab === 'past_questions' ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead className="hidden md:table-cell">School</TableHead>
                <TableHead>Uploader</TableHead>
                <TableHead>Price</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pqs.map((q) => (
                <TableRow key={q.id}>
                  <TableCell className="text-sm font-medium">{q.course}<div className="text-[11px] text-muted-foreground">{q.year}</div></TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{q.school}</TableCell>
                  <TableCell className="text-xs">{q.uploaderName}</TableCell>
                  <TableCell className="text-sm">{formatNaira(q.price)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-primary" onClick={() => previewPQ(q)} title="Preview"><Download className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => approvePQ(q)} title="Approve"><Check className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-warning" onClick={() => rejectPQ(q)} title="Reject"><X className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deletePQ(q)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {pqs.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No pending past questions</TableCell></TableRow>}
            </TableBody>
          </Table>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead className="hidden md:table-cell">School</TableHead>
                <TableHead>Seller</TableHead>
                <TableHead>Price</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mats.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="text-sm font-medium">{m.title}<div className="text-[11px] text-muted-foreground">{m.category}</div></TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{m.school}</TableCell>
                  <TableCell className="text-xs">{m.uploaderName}</TableCell>
                  <TableCell className="text-sm">{formatNaira(m.price)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-primary" onClick={() => previewMat(m)} title="Preview"><Download className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => setMatStatus(m, 'approved')} title="Approve"><Check className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-warning" onClick={() => setMatStatus(m, 'rejected')} title="Reject"><X className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deleteMat(m)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {mats.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No pending materials</TableCell></TableRow>}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
};

export default AdminPendingUploads;
