import ActionBy from '@/components/ActionBy';
import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { toUserMessage } from '@/lib/errors';
import { Eye, CheckCircle, XCircle, Mail, FileText, BookOpen, Clock, Send } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira, mapPurchase, type Purchase } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { notify } from '@/lib/notifications';
import { defaultNextActionFor } from '@/lib/paymentWorkflow';
import { REJECT_CATEGORIES, purchaseRefundLabel } from '@/lib/purchaseRefunds';
import { validateReceiptRejection } from '@/lib/paymentWorkflow';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import PaymentAudit from '@/components/PaymentAudit';
import AuthorisePaymentRefund from '@/components/AuthorisePaymentRefund';

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending: { label: 'Pending', variant: 'destructive' },
  approved: { label: 'Approved', variant: 'default' },
  completed: { label: 'Completed', variant: 'default' },
  rejected: { label: 'Rejected', variant: 'outline' },
};

const generateToken = () => `dl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

const AdminPayments = () => {
  const { toast } = useToast();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [selected, setSelected] = useState<Purchase | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectCategory, setRejectCategory] = useState('');
  const [paymentReceived, setPaymentReceived] = useState(false);
  const [duplicate, setDuplicate] = useState(false);
  const [nextAction, setNextAction] = useState<'reupload' | 'refund' | 'both' | ''>('');
  const [confirmBoth, setConfirmBoth] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'rejected'>('all');

  const load = async () => {
    const { data } = await fetchAdminRows((from, to) => supabase.from('purchases').select('*').order('created_at', { ascending: false }).order('id').range(from, to));
    setPurchases((data ?? []).map(mapPurchase));
  };
  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!selected?.proofPath) { setProofUrl(null); return; }
    (async () => {
      const { data } = await supabase.storage.from('payment-proofs').createSignedUrl(selected.proofPath, 300);
      setProofUrl(data?.signedUrl ?? null);
    })();
  }, [selected?.proofPath]);

  const filtered = filter === 'all' ? purchases : purchases.filter(p => p.status === filter || (filter === 'completed' && p.status === 'approved'));
  const pendingCount = purchases.filter(p => p.status === 'pending').length;

  const handleApprove = async (p: Purchase) => {
    const token = generateToken();
    const { error } = await supabase.from('purchases').update({
      status: 'completed',
      payment_verified: true,
      approved_at: new Date().toISOString(),
      download_token: token,
    }).eq('id', p.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });

    // Fetch the seller for notifications. Earnings, downloads, and ledger entries
    // are synced atomically by backend triggers when the purchase is approved.
    let sellerId: string | null = null;
    if (p.itemType === 'material' && p.materialId) {
      const { data: m } = await supabase.from('materials').select('user_id').eq('id', p.materialId).maybeSingle();
      if (m) {
        sellerId = (m.user_id as string) ?? null;
      }
    } else if (p.pqId) {
      const { data: pq } = await supabase.from('past_questions').select('user_id').eq('id', p.pqId).maybeSingle();
      if (pq) {
        sellerId = (pq.user_id as string) ?? null;
      }
    }

    await notify({
      userId: p.userId,
      type: 'payment_confirmed',
      title: 'Payment confirmed',
      body: `Your payment for ${p.pqCourse} has been verified.`,
      link: '/my-purchases',
    });
    await notify({
      userId: p.userId,
      type: 'download_sent',
      title: 'Download ready',
      body: `Your download link for ${p.pqCourse} has been sent to ${p.buyerEmail}.`,
      link: '/my-purchases',
    });
    if (sellerId) {
      await notify({
        userId: sellerId,
        type: 'payment_confirmed',
        title: 'You made a sale',
        body: `${p.pqCourse} just sold for ${formatNaira(p.price)}.`,
        link: '/my-uploads',
      });
    }

    toast({ title: 'Payment approved & email sent', description: `Download link delivered to ${p.buyerEmail} (simulated).` });
    setSelected(null);
    load();
  };

  const handleReject = async () => {
    if (!rejectId) return;
    const invalid = validateReceiptRejection({ category: rejectCategory, explanation: rejectReason, nextAction: nextAction || null, paymentReceived, confirmBoth });
    if (invalid) return toast({ title: invalid, variant: 'destructive' });
    const { error } = await supabase.rpc('admin_reject_purchase_v2', {
      _purchase_id: rejectId, _category: rejectCategory, _explanation: rejectReason, _next_action: nextAction,
      _payment_received: paymentReceived, _duplicate: duplicate, _confirm_both: confirmBoth,
    });
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Receipt rejected', description: 'The student was notified with the reason, explanation and next step.' });
    setRejectId(null); setRejectReason(''); setRejectCategory(''); setPaymentReceived(false); setDuplicate(false); setNextAction(''); setConfirmBoth(false);
    setSelected(null);
    load();
  };

  const list = useAdminList(filtered, { scope: filter, search: p => [p.id, p.pqCourse, p.buyerName, p.buyerEmail, p.uploaderName, p.paymentReference], date: p => p.createdAt, fields: [{ key: 'type', label: 'Item type', get: p => p.itemType }, { key: 'verified', label: 'Payment verification', get: p => String(p.paymentVerified), options: [{ value: 'true', label: 'Verified' }, { value: 'false', label: 'Unverified' }] }, { key: 'refund', label: 'Refund status', get: p => p.refundStatus }] });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Payments & Purchases</h1>
          <p className="text-sm text-muted-foreground">{pendingCount} pending verification</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
          {(['all', 'pending', 'completed', 'rejected'] as const).map(k => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === k ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <AdminFilterBar list={list} />
      <div className="rounded-lg border border-border bg-card overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead className="hidden md:table-cell">Buyer</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead className="hidden md:table-cell">Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.items.map(p => {
              const st = statusConfig[p.status] ?? statusConfig.pending;
              return (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="flex items-start gap-2">
                      <FileText className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-tight">{p.pqCourse}</p>
                        <p className="text-[11px] text-muted-foreground">{p.pqSchool} · {p.pqYear}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-xs">
                    <div className="font-medium">{p.buyerName}</div>
                    <div className="text-muted-foreground">{p.buyerEmail}</div>
                  </TableCell>
                  <TableCell className="text-sm font-semibold text-primary">{formatNaira(p.price)}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{format(new Date(p.createdAt), 'MMM d, p')}</TableCell>
                  <TableCell>
                    <Badge variant={st.variant} className="text-[10px]">{st.label}</Badge>
                    {p.refundStatus && p.refundStatus !== 'none' && (
                      <Badge variant="secondary" className="ml-1 text-[10px]">{purchaseRefundLabel(p.refundStatus)}</Badge>
                    )}
                    <ActionBy recordId={p.id} />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => setSelected(p)} title="View details">
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      {p.status === 'pending' && !['requested','under_review','approved','processing','refunded'].includes(p.refundStatus ?? 'none') && (
                        <>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => handleApprove(p)} title="Approve & email">
                            <CheckCircle className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setRejectId(p.id)} title="Reject">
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
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-sm text-muted-foreground">
                  No purchases {filter !== 'all' ? `with status "${filter}"` : 'yet'}
                </TableCell>
              </TableRow>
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
                <DialogTitle>Purchase Request</DialogTitle>
                <DialogDescription className="flex items-center gap-1 text-xs">
                  <Clock className="h-3 w-3" /> {format(new Date(selected.createdAt), 'PPpp')}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1.5 text-xs">
                  <p className="font-semibold text-sm text-foreground">{selected.pqCourse}</p>
                  <p className="text-muted-foreground">{selected.pqSchool} · {selected.pqYear}</p>
                  <p>Seller: <span className="font-medium text-foreground">{selected.uploaderName}</span></p>
                  <p>Amount: <span className="font-semibold text-primary">{formatNaira(selected.price)}</span></p>
                </div>

                <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1 text-xs">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Buyer</p>
                  <p><span className="text-muted-foreground">Name:</span> <span className="font-medium">{selected.buyerName}</span></p>
                  <p><span className="text-muted-foreground">Email:</span> {selected.buyerEmail}</p>
                  <p><span className="text-muted-foreground">Phone:</span> {selected.buyerPhone}</p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-foreground">Proof of payment</p>
                  <div className="rounded-lg border border-border overflow-hidden bg-muted">
                    {proofUrl ? (
                      /\.(png|jpe?g|webp|gif)$/i.test(selected.proofPath) ? (
                        <img src={proofUrl} alt="Proof" className="w-full max-h-80 object-contain" />
                      ) : (
                        <a href={proofUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 py-8 text-sm text-primary">
                          <FileText className="h-4 w-4" /> Open receipt
                        </a>
                      )
                    ) : (
                      <p className="py-8 text-center text-xs text-muted-foreground">Loading proof…</p>
                    )}
                  </div>
                </div>

                {selected.status === 'rejected' && selected.rejectedReason && (
                  <p className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive">Reason: {selected.rejectedReason}</p>
                )}
                {selected.downloadToken && (
                  <p className="rounded-lg bg-success/10 p-3 text-xs text-success flex items-center gap-1.5">
                    <Mail className="h-3 w-3" /> Download link sent to {selected.buyerEmail}
                  </p>
                )}
                <p className="text-xs">Payment reference: {selected.paymentReference || '—'}</p>
                <PaymentAudit kind="purchase" id={selected.id} />
                <AuthorisePaymentRefund kind="purchase" id={selected.id} status={selected.refundStatus} onSaved={() => { setSelected(null); load(); }} />
              </div>

              {selected.status === 'pending' && (
                <DialogFooter className="gap-2">
                  <Button size="sm" variant="outline" onClick={() => setRejectId(selected.id)}>
                    <XCircle className="mr-1 h-3.5 w-3.5" /> Reject
                  </Button>
                  <Button size="sm" onClick={() => handleApprove(selected)}>
                    <Send className="mr-1 h-3.5 w-3.5" /> Approve & Send Link
                  </Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!rejectId} onOpenChange={(o) => !o && setRejectId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Payment Receipt</DialogTitle>
            <DialogDescription className="text-xs">The student will be notified with this reason.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {REJECT_CATEGORIES.map((c) => (
                <button key={c} type="button" onClick={() => { setRejectCategory(c); setNextAction(defaultNextActionFor(c)); }}
                  className={`rounded-full border px-2.5 py-1 text-[11px] ${rejectCategory === c ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground'}`}>{c}</button>
              ))}
            </div>
            <Textarea aria-label="Explanation for the student" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Explanation for the student (required)" />
            <div className="space-y-1">
              <p className="text-xs font-semibold">Next action for the student</p>
              <div className="flex flex-wrap gap-1.5">
                {([['reupload', 'Re-edit / Re-upload Receipt'], ['refund', 'Refund'], ['both', 'Allow both']] as const).map(([v, l]) => (
                  <button key={v} type="button" onClick={() => setNextAction(v)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] ${nextAction === v ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground'}`}>{l}</button>
                ))}
              </div>
            </div>
            {nextAction === 'both' && <label className="flex items-start gap-2 text-xs">
              <input type="checkbox" className="mt-0.5" checked={confirmBoth} onChange={(e) => setConfirmBoth(e.target.checked)} />
              <span>I explicitly authorise both options; whichever the student uses first closes the other</span>
            </label>}
            <label className="flex items-start gap-2 text-xs">
              <input type="checkbox" className="mt-0.5" checked={paymentReceived} onChange={(e) => setPaymentReceived(e.target.checked)} />
              <span>{rejectCategory.startsWith('Duplicate') ? 'I verified a second payment was actually received in our bank account' : 'I independently verified the money reached our bank account'}{nextAction && nextAction !== 'reupload' ? ' (required for refund)' : ''}</span>
            </label>
            <label className="flex items-start gap-2 text-xs">
              <input type="checkbox" className="mt-0.5" checked={duplicate} onChange={(e) => setDuplicate(e.target.checked)} />
              <span>This is a duplicate payment</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setRejectId(null)}>Cancel</Button>
            <Button variant="destructive" size="sm" onClick={handleReject}>Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


    </div>
  );
};

export default AdminPayments;
