import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toUserMessage } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Check, X, Trash2, Eye, FileText, BookOpen, Download, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { formatNaira, mapPQ, mapMaterial, type PastQuestion, type Material } from '@/lib/data';
import { notify } from '@/lib/notifications';
import { openStorageFile, downloadStorageFile, getStorageFileInfo, formatBytes } from '@/lib/adminFiles';

type Tab = 'past_questions' | 'materials';

interface Review {
  kind: Tab;
  id: string;
  userId: string;
  title: string;
  subtitle: string;
  school: string;
  uploader: string;
  price: number;
  createdAt: string;
  bucket: string;
  filePath: string;
  description?: string;
}

const AdminPendingUploads = () => {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>('past_questions');
  const [pqs, setPqs] = useState<PastQuestion[]>([]);
  const [mats, setMats] = useState<Material[]>([]);
  const [review, setReview] = useState<Review | null>(null);
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number | null; mimeType: string | null } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [pq, m] = await Promise.all([
      fetchAdminRows((from, to) => supabase.from('past_questions').select('*').eq('status', 'pending').order('created_at', { ascending: false }).order('id').range(from, to)),
      fetchAdminRows((from, to) => supabase.from('materials').select('*').eq('status', 'pending').order('created_at', { ascending: false }).order('id').range(from, to)),
    ]);
    setPqs((pq.data ?? []).map(mapPQ));
    setMats((m.data ?? []).map(mapMaterial));
  };
  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!review) { setFileInfo(null); return; }
    let cancelled = false;
    (async () => {
      try {
        const info = await getStorageFileInfo(review.bucket, review.filePath);
        if (!cancelled) setFileInfo(info);
      } catch { if (!cancelled) setFileInfo(null); }
    })();
    return () => { cancelled = true; };
  }, [review]);

  const openPQReview = (q: PastQuestion & { description?: string; createdAt?: string }) => setReview({
    kind: 'past_questions',
    id: q.id,
    userId: q.userId,
    title: q.course,
    subtitle: `${q.year}`,
    school: q.school,
    uploader: q.uploaderName,
    price: q.price,
    createdAt: (q as { createdAt?: string }).createdAt ?? '',
    bucket: 'past-questions',
    filePath: q.filePath,
  });

  const openMatReview = (m: Material & { description?: string; createdAt?: string }) => setReview({
    kind: 'materials',
    id: m.id,
    userId: m.userId,
    title: m.title,
    subtitle: m.category,
    school: m.school,
    uploader: m.uploaderName,
    price: m.price,
    createdAt: (m as { createdAt?: string }).createdAt ?? '',
    bucket: 'materials',
    filePath: m.filePath,
    description: (m as { description?: string }).description,
  });

  const viewFile = async (bucket: string, path: string, download = false) => {
    setBusy(true);
    try {
      if (download) await downloadStorageFile(bucket, path);
      else await openStorageFile(bucket, path);
    } catch (e) {
      toast({ title: 'Could not open file', description: toUserMessage(e), variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  // Past Questions actions
  const approvePQ = async (q: { id: string; userId: string; course: string }) => {
    const { error } = await supabase.from('past_questions').update({ status: 'approved' }).eq('id', q.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    await notify({ userId: q.userId, type: 'pq_approved', title: 'Past question approved', body: `"${q.course}" is now live.`, link: '/my-uploads' });
    toast({ title: 'Approved' });
    setReview(null);
    load();
  };
  const rejectPQ = async (q: { id: string; userId: string }) => {
    const reason = prompt('Reason for rejection (optional):') ?? '';
    const { error } = await supabase.from('past_questions').update({ status: 'rejected', rejected_reason: reason || null }).eq('id', q.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    await notify({ userId: q.userId, type: 'pq_rejected', title: 'Past question rejected', body: reason || 'Please review and re-upload.', link: '/my-uploads' });
    toast({ title: 'Rejected' });
    setReview(null);
    load();
  };
  const deletePQ = async (q: PastQuestion) => {
    if (!confirm(`Delete "${q.course}" permanently?`)) return;
    const { error } = await supabase.from('past_questions').delete().eq('id', q.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Deleted' });
    load();
  };

  // Materials actions
  const setMatStatus = async (m: { id: string; userId: string; title: string }, status: 'approved' | 'rejected') => {
    const { error } = await supabase.from('materials').update({ status }).eq('id', m.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    await notify({ userId: m.userId, type: 'material_moderation', title: status === 'approved' ? 'Material approved' : 'Material rejected', body: m.title, link: '/materials' });
    toast({ title: `Marked ${status}` });
    setReview(null);
    load();
  };
  const deleteMat = async (m: Material) => {
    if (!confirm(`Delete "${m.title}" permanently?`)) return;
    const { error } = await supabase.from('materials').delete().eq('id', m.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Deleted' });
    load();
  };

  const pqList = useAdminList(pqs, { scope: tab, search: q => [q.id, q.course, q.school, q.uploaderName, q.year], date: q => q.createdAt, fields: [{ key: 'year', label: 'Year', get: q => q.year }, { key: 'school', label: 'Institution', get: q => q.school }] });
  const matList = useAdminList(mats, { scope: tab, search: m => [m.id, m.title, m.school, m.uploaderName, m.description], date: m => m.createdAt, fields: [{ key: 'category', label: 'Category', get: m => m.category }, { key: 'school', label: 'Institution', get: m => m.school }] });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Pending Uploads</h1>
        <p className="text-sm text-muted-foreground">Open each upload, inspect the actual file, then approve, reject or delete</p>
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

      <AdminFilterBar list={tab === 'past_questions' ? pqList : matList} />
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
              {pqList.items.map((q) => (
                <TableRow key={q.id}>
                  <TableCell className="text-sm font-medium">{q.course}<div className="text-[11px] text-muted-foreground">{q.year}</div></TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{q.school}</TableCell>
                  <TableCell className="text-xs">{q.uploaderName}</TableCell>
                  <TableCell className="text-sm">{formatNaira(q.price)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => openPQReview(q)}><Eye className="h-3.5 w-3.5" /> Review</Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => approvePQ(q)} title="Approve"><Check className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-warning" onClick={() => rejectPQ(q)} title="Reject"><X className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deletePQ(q)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {pqList.total === 0 && <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No pending past questions</TableCell></TableRow>}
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
              {matList.items.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="text-sm font-medium">{m.title}<div className="text-[11px] text-muted-foreground">{m.category}</div></TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{m.school}</TableCell>
                  <TableCell className="text-xs">{m.uploaderName}</TableCell>
                  <TableCell className="text-sm">{formatNaira(m.price)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => openMatReview(m)}><Eye className="h-3.5 w-3.5" /> Review</Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => setMatStatus(m, 'approved')} title="Approve"><Check className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-warning" onClick={() => setMatStatus(m, 'rejected')} title="Reject"><X className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deleteMat(m)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {matList.total === 0 && <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No pending materials</TableCell></TableRow>}
            </TableBody>
          </Table>
        )}
      </div>

      <AdminPagination list={tab === 'past_questions' ? pqList : matList} />

      <Dialog open={!!review} onOpenChange={(o) => !o && setReview(null)}>
        <DialogContent className="max-h-[88vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto">
          {review && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">{review.title}</DialogTitle>
                <DialogDescription className="text-xs">
                  {review.kind === 'past_questions' ? 'Past question' : 'Material'} · {review.subtitle}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 text-sm">
                <div className="space-y-1 rounded-lg border border-border p-3">
                  <div className="flex justify-between gap-3"><span className="text-muted-foreground">Uploader</span><span className="font-medium">{review.uploader}</span></div>
                  <div className="flex justify-between gap-3"><span className="text-muted-foreground">Institution</span><span className="max-w-[60%] text-right font-medium">{review.school}</span></div>
                  <div className="flex justify-between gap-3"><span className="text-muted-foreground">{review.kind === 'past_questions' ? 'Year' : 'Category'}</span><span className="font-medium">{review.subtitle}</span></div>
                  <div className="flex justify-between gap-3"><span className="text-muted-foreground">Price</span><span className="font-semibold text-primary">{formatNaira(review.price)}</span></div>
                  <div className="flex justify-between gap-3"><span className="text-muted-foreground">Uploaded</span><span className="font-medium">{review.createdAt ? format(new Date(review.createdAt), 'PPp') : '—'}</span></div>
                </div>

                {review.description && (
                  <div className="rounded-lg border border-border p-3">
                    <p className="mb-1 text-[10px] uppercase text-muted-foreground">Description</p>
                    <p className="whitespace-pre-wrap text-xs text-muted-foreground">{review.description}</p>
                  </div>
                )}

                <div className="space-y-2 rounded-lg border border-border p-3">
                  <p className="text-[10px] uppercase text-muted-foreground">Uploaded file</p>
                  <div className="flex justify-between gap-3 text-xs"><span className="text-muted-foreground">File name</span><span className="max-w-[60%] truncate font-medium">{fileInfo?.name ?? review.filePath.split('/').pop()}</span></div>
                  <div className="flex justify-between gap-3 text-xs"><span className="text-muted-foreground">File type</span><span className="font-medium">{fileInfo?.mimeType ?? 'application/pdf'}</span></div>
                  <div className="flex justify-between gap-3 text-xs"><span className="text-muted-foreground">File size</span><span className="font-medium">{formatBytes(fileInfo?.size ?? null)}</span></div>
                  <div className="flex gap-2 pt-1">
                    <Button size="sm" variant="outline" disabled={busy} className="gap-1" onClick={() => viewFile(review.bucket, review.filePath)}>
                      <ExternalLink className="h-3.5 w-3.5" /> View file
                    </Button>
                    <Button size="sm" variant="outline" disabled={busy} className="gap-1" onClick={() => viewFile(review.bucket, review.filePath, true)}>
                      <Download className="h-3.5 w-3.5" /> Download
                    </Button>
                  </div>
                </div>
              </div>

              <DialogFooter className="gap-2 sm:justify-between">
                <Button
                  variant="outline"
                  className="text-destructive"
                  onClick={() => (review.kind === 'past_questions'
                    ? rejectPQ({ id: review.id, userId: review.userId })
                    : setMatStatus({ id: review.id, userId: review.userId, title: review.title }, 'rejected'))}
                >
                  <X className="h-4 w-4" /> Reject
                </Button>
                <Button
                  onClick={() => (review.kind === 'past_questions'
                    ? approvePQ({ id: review.id, userId: review.userId, course: review.title })
                    : setMatStatus({ id: review.id, userId: review.userId, title: review.title }, 'approved'))}
                >
                  <Check className="h-4 w-4" /> Approve
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPendingUploads;
