import ActionBy from '@/components/ActionBy';
import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { Eye, CheckCircle, XCircle, Home, Users, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { mapListing, formatNaira, type Listing } from '@/lib/data';
import { toUserMessage } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { notify } from '@/lib/notifications';
import ListingImageGallery from '@/components/ListingImageGallery';
import PaymentAudit from '@/components/PaymentAudit';
import AuthorisePaymentRefund from '@/components/AuthorisePaymentRefund';

type OwnerInfo = { name: string; email: string };

const statusBadge = (l: Listing) => {
  if (l.paymentStatus === 'approved') return { label: 'Approved', variant: 'default' as const };
  if (l.paymentStatus === 'rejected') return { label: 'Rejected', variant: 'outline' as const };
  if (l.paymentStatus === 'pending_review') return { label: 'Pending', variant: 'destructive' as const };
  return { label: 'Unpaid', variant: 'secondary' as const };
};

const AdminListingPayments = () => {
  const { toast } = useToast();
  const [items, setItems] = useState<Listing[]>([]);
  const [owners, setOwners] = useState<Record<string, OwnerInfo>>({});
  const [selected, setSelected] = useState<Listing | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending_review' | 'approved' | 'rejected'>('pending_review');

  const load = async () => {
    const { data } = await fetchAdminRows((from, to) => supabase
      .from('listings')
      .select('*')
      .in('payment_status', ['pending_review', 'approved', 'rejected'])
      .order('payment_submitted_at', { ascending: false, nullsFirst: false }).order('id').range(from, to));
    const mapped = (data ?? []).map(mapListing);
    setItems(mapped);
    const ids = Array.from(new Set(mapped.map((l) => l.userId))) as string[];
    if (ids.length) {
      const { data: profs } = await supabase.from('profiles').select('id,name,email').in('id', ids);
      const m: Record<string, OwnerInfo> = {};
      (profs ?? []).forEach((p) => { m[p.id as string] = { name: (p.name as string) ?? '', email: (p.email as string) ?? '' }; });
      setOwners(m);
    }
  };
  useEffect(() => { load(); }, []);

  useEffect(() => {
    const path = selected?.paymentProofPath;
    if (!path) { setProofUrl(null); return; }
    (async () => {
      const { data } = await supabase.storage.from('payment-proofs').createSignedUrl(path, 300);
      setProofUrl(data?.signedUrl ?? null);
    })();
  }, [selected?.paymentProofPath]);

  const filtered = filter === 'all' ? items : items.filter((i) => i.paymentStatus === filter);
  const pendingCount = items.filter((i) => i.paymentStatus === 'pending_review').length;

  const handleApprove = async (l: Listing) => {
    if (['requested', 'under_review', 'approved', 'processing', 'refunded'].includes(l.refundStatus)) return toast({ title: 'Refund in progress or completed', variant: 'destructive' });
    const now = new Date();
    const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const { error } = await supabase.from('listings').update({
      payment_status: 'approved',
      payment_approved_at: now.toISOString(),
      status: 'approved',
      activated_at: now.toISOString(),
      expires_at: expires.toISOString(),
      rejection_reason: null,
    }).eq('id', l.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    await notify({
      userId: l.userId,
      type: 'payment_confirmed',
      title: 'Listing payment approved',
      body: `Your ${l.type} listing "${l.title}" is now live until ${expires.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}.`,
      link: '/my-listings',
    });
    toast({ title: 'Payment approved', description: 'Listing is now live for 30 days.' });
    setSelected(null);
    load();
  };

  const handleReject = async () => {
    if (!rejectId) return;
    const reason = rejectReason.trim() || 'Payment could not be verified.';
    const target = items.find((i) => i.id === rejectId);
    const { error } = await supabase.from('listings').update({
      payment_status: 'rejected',
      status: 'rejected',
      rejection_reason: reason,
    }).eq('id', rejectId);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    if (target) {
      await notify({
        userId: target.userId,
        type: 'payment_confirmed',
        title: 'Listing payment rejected',
        body: reason,
        link: '/my-listings',
      });
    }
    toast({ title: 'Payment rejected', description: 'User has been notified.' });
    setRejectId(null);
    setRejectReason('');
    setSelected(null);
    load();
  };

  const list = useAdminList(filtered, { scope: filter, search: l => [l.id, l.title, l.school, l.paymentReference, owners[l.userId]?.name, owners[l.userId]?.email], date: l => l.paymentSubmittedAt, fields: [{ key: 'type', label: 'Listing type', get: l => l.type }, { key: 'refund', label: 'Refund status', get: l => l.refundStatus }] });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Listing Payments</h1>
          <p className="text-sm text-muted-foreground">{pendingCount} awaiting review</p>
        </div>
        <div className="flex gap-1 rounded-lg bg-muted p-1 flex-wrap">
          {(['pending_review', 'approved', 'rejected', 'all'] as const).map((k) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === k ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
              }`}
            >
              {k === 'pending_review' ? 'Pending' : k}
            </button>
          ))}
        </div>
      </div>

      <AdminFilterBar list={list} />
      <div className="rounded-lg border border-border bg-card overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead className="hidden md:table-cell">Listing</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead className="hidden md:table-cell">Submitted</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.items.map((l) => {
              const st = statusBadge(l);
              const owner = owners[l.userId] ?? { name: '—', email: '' };
              return (
                <TableRow key={l.id}>
                  <TableCell className="text-xs">
                    <div className="font-medium">{owner.name}</div>
                    <div className="text-muted-foreground">{owner.email}</div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm max-w-[240px] truncate">{l.title}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-xs capitalize">
                      {l.type === 'accommodation' ? <Home className="h-3.5 w-3.5 text-primary" /> : <Users className="h-3.5 w-3.5 text-accent" />}
                      {l.type}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm font-semibold text-primary">{formatNaira(l.listingFee)}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                    {l.paymentSubmittedAt ? format(new Date(l.paymentSubmittedAt), 'MMM d, p') : '—'}
                  </TableCell>
                  <TableCell><Badge variant={st.variant} className="text-[10px]">{st.label}</Badge><ActionBy recordId={l.id} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => setSelected(l)} title="View">
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      {l.paymentStatus === 'pending_review' && !['requested', 'under_review', 'approved', 'processing', 'refunded'].includes(l.refundStatus) && (
                        <>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => handleApprove(l)} title="Approve">
                            <CheckCircle className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setRejectId(l.id)} title="Reject">
                            <XCircle className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {list.total === 0 && (
              <TableRow><TableCell colSpan={7} className="text-center py-12 text-sm text-muted-foreground">No listing payments</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <AdminPagination list={list} />

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Listing Payment</DialogTitle>
                <DialogDescription className="flex items-center gap-1 text-xs">
                  <Clock className="h-3 w-3" /> {selected.paymentSubmittedAt ? format(new Date(selected.paymentSubmittedAt), 'PPpp') : '—'}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <div className="flex justify-between"><span className="text-muted-foreground">User</span><span className="font-medium">{owners[selected.userId]?.name || '—'}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Email</span><span className="font-medium">{owners[selected.userId]?.email || '—'}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Listing type</span><span className="font-medium capitalize">{selected.type}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Title</span><span className="font-medium text-right max-w-[60%] truncate">{selected.title}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">School</span><span className="font-medium">{selected.school}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Amount paid</span><span className="font-semibold text-primary">{formatNaira(selected.listingFee)}</span></div>
                </div>
                <ListingImageGallery images={selected.images ?? []} label="Listing photos" />
                <p className="text-xs">Payment reference: {selected.paymentReference || '—'}</p>
                <PaymentAudit kind="listing" id={selected.id} />
                <AuthorisePaymentRefund kind="listing" id={selected.id} status={selected.refundStatus} onSaved={() => { setSelected(null); load(); }} />
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[10px] uppercase text-muted-foreground mb-2">Uploaded receipt</p>
                  {proofUrl ? (
                    /\.(pdf)(\?|$)/i.test(proofUrl) ? (
                      <a href={proofUrl} target="_blank" rel="noreferrer" className="text-xs text-primary underline">Open receipt (PDF)</a>
                    ) : (
                      <img src={proofUrl} alt="Receipt" className="max-h-80 rounded-md border border-border" />
                    )
                  ) : (
                    <p className="text-xs text-muted-foreground">No receipt uploaded</p>
                  )}
                </div>
              </div>
              {selected.paymentStatus === 'pending_review' && !['requested', 'under_review', 'approved', 'processing', 'refunded'].includes(selected.refundStatus) && (
                <DialogFooter className="gap-2">
                  <Button variant="outline" className="text-destructive" onClick={() => setRejectId(selected.id)}>
                    <XCircle className="h-4 w-4" /> Reject
                  </Button>
                  <Button onClick={() => handleApprove(selected)}>
                    <CheckCircle className="h-4 w-4" /> Approve & Activate
                  </Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!rejectId} onOpenChange={(o) => !o && setRejectId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Reject payment</DialogTitle>
            <DialogDescription>Share a short reason so the user can retry.</DialogDescription>
          </DialogHeader>
          <Input placeholder="Reason (optional)" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject}>Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminListingPayments;
