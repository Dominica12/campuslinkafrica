import { useEffect, useMemo, useState } from 'react';
import { toUserMessage } from '@/lib/errors';
import { Check, X, Trash2, Eye, EyeOff } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira, mapListing, type Listing } from '@/lib/data';
import { notify } from '@/lib/notifications';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import ListingImageGallery from '@/components/ListingImageGallery';

type Filter = 'all' | 'pending' | 'active' | 'expired' | 'rejected';
interface Profile { id: string; name: string; email: string; phone: string | null; school: string | null; suspended: boolean }
interface Comment { id: string; author_name: string; is_lister: boolean; body: string; hidden: boolean; created_at: string }

const lifecycle = (l: Listing): Exclude<Filter, 'all'> => {
  if (l.status === 'rejected') return 'rejected';
  if (l.status === 'approved') {
    if (l.expiresAt && new Date(l.expiresAt) <= new Date()) return 'expired';
    return 'active';
  }
  return 'pending';
};

const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

const AdminListings = () => {
  const { toast } = useToast();
  const [listings, setListings] = useState<Listing[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<Listing | null>(null);
  const [owner, setOwner] = useState<Profile | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [rejectFor, setRejectFor] = useState<Listing | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [refund, setRefund] = useState({ amount: '', reference: '', notes: '' });

  const load = async () => {
    const { data } = await supabase.from('listings').select('*').order('created_at', { ascending: false });
    const mapped = (data ?? []).map(mapListing);
    setListings(mapped);
    if (selected) setSelected(mapped.find((m) => m.id === selected.id) ?? null);
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const open = async (l: Listing) => {
    setSelected(l);
    setOwner(null);
    setComments([]);
    setRefund({ amount: String(l.refundAmount ?? l.listingFee ?? ''), reference: l.refundReference ?? '', notes: l.refundNotes ?? '' });
    const [{ data: p }, { data: c }] = await Promise.all([
      supabase.from('profiles').select('id,name,email,phone,school,suspended').eq('id', l.userId).maybeSingle(),
      supabase.from('listing_comments').select('id,author_name,is_lister,body,hidden,created_at').eq('listing_id', l.id).order('created_at'),
    ]);
    setOwner((p as Profile) ?? null);
    setComments((c ?? []) as Comment[]);
  };

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: listings.length, pending: 0, active: 0, expired: 0, rejected: 0 };
    listings.forEach((l) => { c[lifecycle(l)]++; });
    return c;
  }, [listings]);
  const shown = filter === 'all' ? listings : listings.filter((l) => lifecycle(l) === filter);
  const ownerHistory = selected ? listings.filter((l) => l.userId === selected.userId && l.id !== selected.id) : [];

  const approve = async (l: Listing) => {
    const { error } = await supabase.from('listings').update({ status: 'approved', rejection_reason: null }).eq('id', l.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    await notify({ userId: l.userId, type: 'listing_moderation', title: 'Listing approved', body: l.title, link: '/my-listings' });
    toast({ title: 'Listing approved' });
    load();
  };

  const confirmReject = async () => {
    if (!rejectFor) return;
    const reason = rejectReason.trim();
    if (reason.length < 5) return toast({ title: 'Please give a reason (at least 5 characters)', variant: 'destructive' });
    const { error } = await supabase.from('listings').update({ status: 'rejected', rejection_reason: reason }).eq('id', rejectFor.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    await notify({ userId: rejectFor.userId, type: 'listing_moderation', title: 'Listing rejected', body: `"${rejectFor.title}" was rejected. Reason: ${reason}`, link: '/my-listings' });
    toast({ title: 'Listing rejected' });
    setRejectFor(null); setRejectReason('');
    load();
  };

  const remove = async (id: string) => {
    if (!confirm('Permanently delete this listing?')) return;
    const { error } = await supabase.from('listings').delete().eq('id', id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Listing deleted' });
    setSelected(null);
    load();
  };

  const setRefundStatus = async (l: Listing, status: 'refund_pending' | 'refunded' | 'none') => {
    const { data: { user } } = await supabase.auth.getUser();
    const amount = Number(refund.amount) || null;
    const patch: Record<string, unknown> = { refund_status: status };
    if (status === 'refund_pending') Object.assign(patch, { refund_initiated_at: new Date().toISOString(), refund_amount: amount, refund_notes: refund.notes || null });
    if (status === 'refunded') {
      if (!refund.reference.trim()) return toast({ title: 'Enter the transfer reference', variant: 'destructive' });
      Object.assign(patch, { refund_date: new Date().toISOString(), refund_amount: amount, refund_reference: refund.reference.trim(), refund_notes: refund.notes || null, refund_by: user?.id ?? null });
    }
    if (status === 'none') Object.assign(patch, { refund_amount: null, refund_reference: null, refund_notes: null, refund_date: null, refund_initiated_at: null, refund_by: null });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await supabase.from('listings').update(patch as any).eq('id', l.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    if (status === 'refunded') await notify({ userId: l.userId, type: 'listing_refund', title: 'Listing fee refunded', body: `${formatNaira(amount ?? 0)} for "${l.title}" has been refunded. Reference: ${refund.reference}`, link: '/my-listings' });
    toast({ title: status === 'none' ? 'Refund cleared' : status === 'refunded' ? 'Marked as refunded' : 'Refund started' });
    load();
  };

  const toggleComment = async (c: Comment) => {
    const { error } = await supabase.from('listing_comments').update({ hidden: !c.hidden }).eq('id', c.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    setComments((cs) => cs.map((x) => (x.id === c.id ? { ...x, hidden: !c.hidden } : x)));
  };

  const statusColor = (s: string) => {
    if (s === 'active') return 'bg-success/10 text-success';
    if (s === 'rejected') return 'bg-destructive/10 text-destructive';
    if (s === 'expired') return 'bg-muted text-muted-foreground';
    return 'bg-warning/10 text-warning';
  };

  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
    <div className="flex justify-between gap-3"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium">{v}</span></div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Listings Management</h1>
        <p className="text-sm text-muted-foreground">{listings.length} total listings</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'pending', 'active', 'expired', 'rejected'] as Filter[]).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} className="h-8 capitalize" onClick={() => setFilter(f)}>
            {f} ({counts[f]})
          </Button>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-card overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead className="hidden md:table-cell">Type</TableHead>
              <TableHead className="hidden md:table-cell">Payment</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((l) => {
              const lc = lifecycle(l);
              return (
                <TableRow key={l.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {l.images?.[0] ? (
                        <img src={l.images[0]} alt="" className="h-8 w-8 rounded object-cover cursor-pointer" onClick={() => open(l)} />
                      ) : (
                        <div className="h-8 w-8 rounded bg-muted flex items-center justify-center text-[10px] text-muted-foreground">N/A</div>
                      )}
                      <span className="text-sm font-medium">{l.title}</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-xs capitalize text-muted-foreground">{l.type}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs capitalize text-muted-foreground">{l.paymentStatus.replace('_', ' ')}{l.refundStatus !== 'none' && ` · ${l.refundStatus.replace('_', ' ')}`}</TableCell>
                  <TableCell className="text-sm">{formatNaira(l.price)}</TableCell>
                  <TableCell><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${statusColor(lc)}`}>{lc}</span></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="outline" className="h-7 w-7" title="View details" onClick={() => open(l)}><Eye className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-success" title="Approve" onClick={() => approve(l)}><Check className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" title="Reject" onClick={() => { setRejectFor(l); setRejectReason(''); }}><X className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" title="Delete" onClick={() => remove(l.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {shown.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">No listings here</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader><DialogTitle className="text-base">{selected.title}</DialogTitle></DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <Row k="Type" v={<span className="capitalize">{selected.type}</span>} />
                  <Row k="School" v={selected.school} />
                  {selected.location && <Row k="Location" v={selected.location} />}
                  <Row k="Price" v={<span className="text-primary">{formatNaira(selected.price)}</span>} />
                  <Row k="Status" v={<span className="capitalize">{lifecycle(selected)}</span>} />
                  <Row k="Submitted" v={fmtDate(selected.createdAt)} />
                  {selected.expiresAt && <Row k="Expires" v={fmtDate(selected.expiresAt)} />}
                  {selected.status === 'rejected' && <Row k="Rejected" v={fmtDate(selected.rejectedAt)} />}
                  {selected.rejectionReason && <Row k="Rejection reason" v={selected.rejectionReason} />}
                </div>

                <div className="rounded-lg border border-border p-3 space-y-1">
                  <p className="mb-1 text-[10px] uppercase text-muted-foreground">Lister</p>
                  {owner ? (
                    <>
                      <Row k="Name" v={owner.name} />
                      <Row k="Email" v={owner.email} />
                      <Row k="Phone" v={owner.phone || '—'} />
                      <Row k="WhatsApp" v={selected.whatsapp} />
                      <Row k="School" v={owner.school || '—'} />
                      <Row k="Account" v={owner.suspended ? 'Suspended' : 'Active'} />
                    </>
                  ) : <p className="text-xs text-muted-foreground">Loading…</p>}
                </div>

                <ListingImageGallery images={selected.images ?? []} label="Listing photos" />

                {selected.description && (
                  <div className="rounded-lg border border-border p-3">
                    <p className="mb-1 text-[10px] uppercase text-muted-foreground">Description</p>
                    <p className="whitespace-pre-wrap text-xs text-muted-foreground">{selected.description}</p>
                  </div>
                )}

                <div className="rounded-lg border border-border p-3 space-y-2">
                  <p className="text-[10px] uppercase text-muted-foreground">Listing fee & refund</p>
                  <Row k="Fee" v={formatNaira(selected.listingFee)} />
                  <Row k="Payment" v={<span className="capitalize">{selected.paymentStatus.replace('_', ' ')}</span>} />
                  <Row k="Refund" v={<span className="capitalize">{selected.refundStatus.replace('_', ' ')}</span>} />
                  {selected.refundDate && <Row k="Refunded on" v={fmtDate(selected.refundDate)} />}
                  {selected.refundReference && <Row k="Reference" v={selected.refundReference} />}
                  {selected.refundStatus !== 'refunded' && (
                    <div className="grid gap-2 pt-1 sm:grid-cols-2">
                      <Input type="number" placeholder="Refund amount (₦)" value={refund.amount} onChange={(e) => setRefund({ ...refund, amount: e.target.value })} />
                      <Input placeholder="Transfer reference" value={refund.reference} onChange={(e) => setRefund({ ...refund, reference: e.target.value })} />
                      <Textarea className="sm:col-span-2 text-xs" rows={2} placeholder="Refund notes (optional)" value={refund.notes} onChange={(e) => setRefund({ ...refund, notes: e.target.value })} />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {selected.refundStatus === 'none' && <Button size="sm" variant="outline" onClick={() => setRefundStatus(selected, 'refund_pending')}>Start refund</Button>}
                    {selected.refundStatus !== 'refunded' && <Button size="sm" onClick={() => setRefundStatus(selected, 'refunded')}>Mark refunded</Button>}
                    {selected.refundStatus !== 'none' && <Button size="sm" variant="ghost" onClick={() => setRefundStatus(selected, 'none')}>Clear refund</Button>}
                  </div>
                </div>

                <div className="rounded-lg border border-border p-3">
                  <p className="mb-2 text-[10px] uppercase text-muted-foreground">Questions & comments ({comments.length})</p>
                  {comments.length === 0 ? <p className="text-xs text-muted-foreground">No comments</p> : (
                    <div className="max-h-56 space-y-2 overflow-y-auto">
                      {comments.map((c) => (
                        <div key={c.id} className={`flex items-start gap-2 rounded border border-border p-2 ${c.hidden ? 'opacity-50' : ''}`}>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold">{c.author_name}{c.is_lister && <span className="ml-1 text-primary">· Lister</span>}{c.hidden && <span className="ml-1 text-destructive">· Removed</span>}</p>
                            <p className="break-words text-xs text-muted-foreground">{c.body}</p>
                          </div>
                          <Button size="icon" variant="ghost" className="h-7 w-7" title={c.hidden ? 'Restore' : 'Remove'} onClick={() => toggleComment(c)}>
                            {c.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-border p-3">
                  <p className="mb-2 text-[10px] uppercase text-muted-foreground">Lister's other listings ({ownerHistory.length})</p>
                  {ownerHistory.length === 0 ? <p className="text-xs text-muted-foreground">None</p> : (
                    <div className="space-y-1">
                      {ownerHistory.map((h) => (
                        <button key={h.id} onClick={() => open(h)} className="flex w-full justify-between rounded px-2 py-1 text-left text-xs hover:bg-muted">
                          <span className="truncate">{h.title}</span>
                          <span className={`ml-2 shrink-0 rounded-full px-2 text-[10px] capitalize ${statusColor(lifecycle(h))}`}>{lifecycle(h)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <DialogFooter className="flex-wrap gap-2">
                <Button size="sm" onClick={() => approve(selected)}><Check className="mr-1 h-3.5 w-3.5" /> Approve</Button>
                <Button size="sm" variant="outline" onClick={() => { setRejectFor(selected); setRejectReason(''); }}><X className="mr-1 h-3.5 w-3.5" /> Reject</Button>
                <Button size="sm" variant="destructive" onClick={() => remove(selected.id)}><Trash2 className="mr-1 h-3.5 w-3.5" /> Delete</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!rejectFor} onOpenChange={(o) => !o && setRejectFor(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="text-base">Reject "{rejectFor?.title}"</DialogTitle></DialogHeader>
          <Textarea rows={3} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Reason for rejection (required — the lister will see this)" />
          <DialogFooter>
            <Button size="sm" variant="ghost" onClick={() => setRejectFor(null)}>Cancel</Button>
            <Button size="sm" variant="destructive" onClick={confirmReject}>Reject listing</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminListings;
