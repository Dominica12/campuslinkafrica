import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira } from '@/lib/data';
import { toUserMessage } from '@/lib/errors';
import { PAYMENT_LABELS, DELIVERY_LABELS, canConfirm, canDeliver, canReject } from '@/lib/examPrep';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';
import { format } from 'date-fns';
import PaymentAudit from '@/components/PaymentAudit';
import AuthorisePaymentRefund from '@/components/AuthorisePaymentRefund';

type Order = Tables<'exam_orders'>;
const FILTERS: { k: string; label: string; test: (o: Order) => boolean }[] = [
  { k: 'all', label: 'All', test: () => true },
  { k: 'verify', label: 'Awaiting Verification', test: (o) => o.payment_status === 'receipt_submitted' },
  { k: 'confirmed', label: 'Payment Confirmed', test: (o) => o.payment_status === 'confirmed' },
  { k: 'rejected', label: 'Rejected', test: (o) => o.payment_status === 'rejected' },
  { k: 'ready', label: 'Ready for Delivery', test: (o) => o.payment_status === 'confirmed' && ['ready', 'failed'].includes(o.delivery_status) },
  { k: 'delivered', label: 'Delivered', test: (o) => o.delivery_status === 'delivered' },
  { k: 'cancelled', label: 'Cancelled', test: (o) => o.payment_status === 'cancelled' },
  { k: 'refunded', label: 'Refunded', test: (o) => o.payment_status === 'refunded' },
];
const fmt = (d: string | null) => (d ? format(new Date(d), 'PP p') : '—');

export default function AdminExamOrders() {
  const { toast } = useToast();
  const [rows, setRows] = useState<Order[]>([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('verify');
  const [sel, setSel] = useState<Order | null>(null);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [events, setEvents] = useState<Tables<'exam_order_events'>[]>([]);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await fetchAdminRows((from, to) => supabase.from('exam_orders').select('*').order('created_at', { ascending: false }).order('id').range(from, to));
    setRows(data ?? []);
    if (sel) setSel((data ?? []).find((o) => o.id === sel.id) ?? null);
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setReceiptUrl(null); setEvents([]);
    if (!sel) return;
    supabase.from('exam_order_events').select('*').eq('order_id', sel.id).order('created_at').then(({ data }) => setEvents(data ?? []));
    if (sel.receipt_path) {
      supabase.storage.from('payment-proofs').download(sel.receipt_path).then(({ data }) => { if (data) setReceiptUrl(URL.createObjectURL(data)); });
    }
  }, [sel?.id, sel?.receipt_path]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    const f = FILTERS.find((x) => x.k === filter);
    return rows.filter((o) => (!f || f.test(o)) && (!t || [o.order_code, o.student_name, o.student_email, o.product_name, o.payment_reference ?? ''].some((v) => v.toLowerCase().includes(t))));
  }, [rows, q, filter]);

  const run = async (fn: () => PromiseLike<{ error: unknown }>, ok: string) => {
    setBusy(true);
    const { error } = await fn();
    setBusy(false);
    if (error) { toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' }); return false; }
    toast({ title: ok }); await load(); return true;
  };
  const confirm = () => sel ? run(() => supabase.rpc('admin_confirm_exam_payment', { _order_id: sel.id }), 'Payment confirmed') : Promise.resolve(false);
  const deliver = () => sel ? run(() => supabase.rpc('admin_deliver_exam_order', { _order_id: sel.id }), 'Access granted') : Promise.resolve(false);
  const both = async () => { if (await confirm()) await deliver(); };
  const reject = () => {
    if (!sel || !reason.trim()) return toast({ title: 'Enter a rejection reason', variant: 'destructive' });
    run(() => supabase.rpc('admin_reject_exam_payment', { _order_id: sel.id, _reason: reason }), 'Payment rejected').then((ok) => ok && setReason(''));
  };

  const count = (k: string) => rows.filter((o) => FILTERS.find((x) => x.k === k)?.test(o)).length;
  const isPdf = sel?.receipt_path?.toLowerCase().endsWith('.pdf');
  const R = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex justify-between gap-3"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium break-all">{v}</span></div>;

  const list = useAdminList(shown, { scope: filter, search: o => [o.order_code, o.student_name, o.student_email, o.product_name, o.payment_reference], date: o => o.created_at, fields: [{ key: 'kind', label: 'Package type', get: o => o.product_kind }, { key: 'payment', label: 'Payment status', get: o => o.payment_status }, { key: 'delivery', label: 'Delivery status', get: o => o.delivery_status }] });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Exam Prep Orders</h1>
        <p className="text-sm text-muted-foreground">{count('verify')} awaiting verification · {count('ready')} awaiting delivery · {count('delivered')} delivered</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => <Button key={f.k} size="sm" className="h-8" variant={filter === f.k ? 'default' : 'outline'} onClick={() => setFilter(f.k)}>{f.label} ({count(f.k)})</Button>)}
      </div>
      <AdminFilterBar list={list} />
      <div className="space-y-2">
        {list.total === 0 && <p className="rounded-lg border border-border bg-card py-10 text-center text-sm text-muted-foreground">No orders</p>}
        {list.items.map((o) => (
          <button key={o.id} onClick={() => setSel(o)} className="flex w-full flex-col gap-1 rounded-lg border border-border bg-card p-4 text-left hover:border-primary md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <p className="font-mono text-sm font-semibold text-foreground">{o.order_code}</p>
              <p className="truncate text-sm text-foreground">{o.product_name}</p>
              <p className="text-xs text-muted-foreground">{o.student_name} · {o.student_email} · {fmt(o.created_at)}</p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2 text-[11px]">
              <span className="font-semibold text-foreground">{formatNaira(o.amount)}</span>
              <span className="rounded-full bg-muted px-2 py-0.5">{PAYMENT_LABELS[o.payment_status]}</span>
              <span className="rounded-full bg-muted px-2 py-0.5">{DELIVERY_LABELS[o.delivery_status]}</span>
            </div>
          </button>
        ))}
      </div>

      <AdminPagination list={list} />

      <Dialog open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          {sel && (<>
            <DialogHeader><DialogTitle className="font-mono">{sel.order_code}</DialogTitle></DialogHeader>
            <div className="space-y-3 text-sm">
              <div className="space-y-1 rounded-lg border border-border p-3">
                <p className="text-[10px] uppercase text-muted-foreground">Student</p>
                <R k="Name" v={sel.student_name || '—'} /><R k="Email" v={sel.student_email || '—'} /><R k="Account ID" v={<span className="text-xs">{sel.user_id}</span>} />
              </div>
              <div className="space-y-1 rounded-lg border border-border p-3">
                <p className="text-[10px] uppercase text-muted-foreground">Order</p>
                <R k="Product" v={sel.product_name} /><R k="Category" v={sel.category || '—'} /><R k="Session" v={sel.session || '—'} />
                <R k="Amount" v={formatNaira(sel.amount)} /><R k="Reference" v={sel.payment_reference || '—'} />
                <R k="Placed" v={fmt(sel.created_at)} /><R k="Receipt uploaded" v={fmt(sel.receipt_uploaded_at)} />
                <R k="Payment" v={PAYMENT_LABELS[sel.payment_status]} /><R k="Access" v={DELIVERY_LABELS[sel.delivery_status]} />
                {sel.rejection_reason && <R k="Rejection reason" v={sel.rejection_reason} />}
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold">Payment receipt</p>
                {!sel.receipt_path ? <p className="rounded-lg bg-muted p-4 text-center text-xs text-muted-foreground">No receipt uploaded yet</p>
                  : !receiptUrl ? <p className="rounded-lg bg-muted p-4 text-center text-xs text-muted-foreground">Loading receipt…</p>
                  : isPdf ? <a href={receiptUrl} target="_blank" rel="noreferrer" className="block rounded-lg bg-muted p-4 text-center text-xs text-primary">Open PDF receipt</a>
                  : <a href={receiptUrl} target="_blank" rel="noreferrer"><img src={receiptUrl} alt="Payment receipt" className="max-h-80 w-full rounded-lg bg-muted object-contain" /></a>}
                {receiptUrl && <a href={receiptUrl} download={`${sel.order_code}-receipt`} className="text-xs text-primary underline">View / download receipt</a>}
              </div>
              {events.length > 0 && (
                <div className="space-y-0.5 rounded-lg border border-border p-3 text-xs">
                  <p className="text-[10px] uppercase text-muted-foreground">History</p>
                  {events.map((e) => <p key={e.id}>{fmt(e.created_at)} · {e.event.replace(/_/g, ' ')}{e.note ? ` — ${e.note}` : ''}</p>)}
                </div>
              )}
              {canReject(sel) && <Input placeholder="Rejection reason (required to reject)" value={reason} onChange={(e) => setReason(e.target.value)} />}
              <PaymentAudit kind="exam" id={sel.id} />
              {!!sel.confirmed_at && <AuthorisePaymentRefund kind="exam" id={sel.id} status={sel.refund_status} onSaved={() => { setSel(null); load(); }} />}
            </div>
            <DialogFooter className="flex-wrap gap-2">
              {canReject(sel) && <Button size="sm" variant="outline" className="text-destructive" disabled={busy} onClick={reject}>Reject Payment</Button>}
              {canConfirm(sel) && <Button size="sm" variant="outline" disabled={busy} onClick={confirm}>Confirm Payment</Button>}
              {canConfirm(sel) && <Button size="sm" disabled={busy} onClick={both}>Confirm Payment & Deliver</Button>}
              {canDeliver(sel) && <Button size="sm" disabled={busy} onClick={deliver}>{sel.delivery_status === 'failed' ? 'Retry Delivery' : 'Deliver / Grant Access'}</Button>}
            </DialogFooter>
          </>)}
        </DialogContent>
      </Dialog>
    </div>
  );
}
