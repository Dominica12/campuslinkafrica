import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira } from '@/lib/data';
import { toUserMessage } from '@/lib/errors';
import { refundNextStatus } from '@/lib/paymentWorkflow';
import { purchaseRefundLabel } from '@/lib/purchaseRefunds';
import { maskAccount } from '@/lib/listingRefunds';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import PaymentAudit from '@/components/PaymentAudit';

type Row = Tables<'purchase_refunds'> | Tables<'listing_refunds'>;
const listing = (r: Row): r is Tables<'listing_refunds'> => 'listing_title' in r;
const title = (r: Row) => listing(r) ? r.listing_title : r.item_title;
const kind = (r: Row) => listing(r) ? 'listing' as const : r.exam_order_id ? 'exam' as const : 'purchase' as const;
const paymentId = (r: Row) => listing(r) ? r.listing_id : r.exam_order_id ?? r.purchase_id;
const labels: Record<string, string> = { under_review: 'Mark under review', approved: 'Approve refund', processing: 'Mark processing', refunded: 'Confirm sent · Mark refunded' };

export default function PaymentRefundsAdmin({ category }: { category: 'listing' | 'purchase' }) {
  const { toast } = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Row | null>(null);
  const [filter, setFilter] = useState('open');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [payment, setPayment] = useState<string>('Loading…');
  const [transaction, setTransaction] = useState<string>('Loading…');
  const [error, setError] = useState(false);
  const load = async () => {
    const { data, error } = await fetchAdminRows((from, to) => supabase.from(category === 'listing' ? 'listing_refunds' : 'purchase_refunds').select('*').order('created_at', { ascending: false }).order('id').range(from, to));
    setError(!!error); setRows(data ?? []);
  };
  useEffect(() => { load(); }, [category]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let active = true;
    if (!selected) return;
    const k = kind(selected); const id = paymentId(selected);
    setPayment('Loading…'); setTransaction('Loading…');
    if (!id) { setPayment('Original item removed; refund record retained'); setTransaction('Original transaction not linked'); return; }
    (async () => {
      const result = k === 'listing'
        ? await supabase.from('listings').select('payment_status,payment_verified,payment_approved_at').eq('id', id).maybeSingle()
        : k === 'exam' ? await supabase.from('exam_orders').select('payment_status,confirmed_at,order_code').eq('id', id).maybeSingle()
        : await supabase.from('purchases').select('status,payment_verified').eq('id', id).maybeSingle();
      const { data: tx, error: txError } = await supabase.from('transactions').select('txn_ref,status,refund_amount').eq('user_id', selected.user_id).eq('txn_ref', `${k === 'purchase' ? 'purchase' : k}:${id}`).maybeSingle();
      if (!active) return;
      const d = result.data;
      setPayment(result.error ? 'Could not load original payment' : d ? Object.entries(d).map(([key, value]) => `${key.replace(/_/g, ' ')}: ${value ?? '—'}`).join(' · ') : 'Original payment record unavailable');
      setTransaction(txError ? 'Could not load original transaction' : tx ? `${tx.txn_ref} · ${tx.status} · refunded ${formatNaira(Number(tx.refund_amount))}` : 'No separate ledger entry; original payment remains linked above');
    })();
    return () => { active = false; };
  }, [selected]);
  const act = async (status: string) => {
    if (!selected) return;
    if (status === 'refunded' && (!reference.trim() || !confirmed)) return toast({ title: 'Confirm the completed bank transfer and enter its reference', variant: 'destructive' });
    if (['rejected', 'failed'].includes(status) && !notes.trim()) return toast({ title: 'Enter an administrative reason', variant: 'destructive' });
    setBusy(true);
    const { error } = await supabase.rpc('admin_update_payment_refund', { _kind: category, _refund_id: selected.id, _status: status, _reference: reference, _notes: notes, _transfer_confirmed: confirmed });
    setBusy(false);
    if (error) return toast({ title: 'Could not update refund', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Refund updated — student notified' }); setSelected(null); setConfirmed(false); load();
  };
  const shown = rows.filter((r) => filter === 'all' || (filter === 'open' ? !!refundNextStatus(r.status) : filter === 'refunded' ? r.status === 'refunded' : ['failed', 'rejected'].includes(r.status)));
  const next = selected ? refundNextStatus(selected.status) : undefined;
  const list = useAdminList(shown, { scope: `${category}:${filter}`, search: r => [r.id, title(r), r.account_name, r.bank, r.reference, r.user_id, paymentId(r)], date: r => r.created_at, fields: [{ key: 'status', label: 'Refund status', get: r => r.status }, { key: 'kind', label: 'Payment type', get: r => listing(r) ? r.listing_type : r.item_type }] });
  return <div className="space-y-4">
    <div className="flex flex-wrap gap-2">{['open', 'refunded', 'closed', 'all'].map((f) => <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} onClick={() => setFilter(f)} className="capitalize">{f}</Button>)}</div>
    <AdminFilterBar list={list} />
    {error && <p className="text-sm text-destructive">Refund requests could not be loaded.</p>}
    {!error && list.total === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No refund requests</p>}
    {list.items.map((r) => <Button key={r.id} variant="outline" onClick={() => { setSelected(r); setReference(r.reference ?? ''); setNotes(''); setConfirmed(false); }} className="h-auto w-full justify-between gap-3 whitespace-normal p-4 text-left">
      <span className="min-w-0 break-words"><span className="block font-semibold">{title(r)}</span><span className="block text-xs text-muted-foreground">{listing(r) ? r.listing_type : r.item_type} · {r.bank} {maskAccount(r.account_number)}</span></span>
      <span className="shrink-0 text-right text-xs">{formatNaira(r.amount)}<br />{purchaseRefundLabel(r.status)}</span>
    </Button>)}
    <AdminPagination list={list} />
    <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}><DialogContent className="max-w-xl max-h-[88vh] overflow-y-auto">
      {selected && <><DialogHeader><DialogTitle>Refund · {title(selected)}</DialogTitle></DialogHeader>
        <dl className="space-y-2 text-sm break-words">
          {[
            ['Original payment ID', paymentId(selected) ?? 'Removed'], ['Payment status', payment], ['Original transaction', transaction],
            ['Admin-authorised issue', listing(selected) ? selected.rejection_reason ?? 'See authorisation history' : selected.reason ?? '—'],
            ['Student refund reason', selected.student_reason ?? 'Not recorded in legacy request'], ['Additional explanation', selected.user_note ?? '—'],
            ['Amount', formatNaira(selected.amount)], ['Bank', selected.bank], ['Account holder', selected.account_name], ['Account number', selected.account_number],
            ['Status', purchaseRefundLabel(selected.status)], ['Requested', new Date(selected.created_at).toLocaleString()], ['Reference', selected.reference ?? '—'], ['Previous admin note', selected.admin_notes ?? '—'],
          ].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd>{value}</dd></div>)}
        </dl>
        {paymentId(selected) && <PaymentAudit kind={kind(selected)} id={paymentId(selected) ?? selected.id} />}
        {next && <div className="space-y-2">
          <Textarea aria-label="Administrative note" placeholder="Administrative note (required to reject or mark failed)" value={notes} onChange={(e) => setNotes(e.target.value)} />
          {next === 'refunded' && <><Input aria-label="Transfer reference" placeholder="Completed bank transfer reference" value={reference} onChange={(e) => setReference(e.target.value)} /><label className="flex items-start gap-2 text-sm"><Checkbox aria-label="Bank transfer completed" checked={confirmed} onCheckedChange={(v) => setConfirmed(v === true)} /><span>I have completed the actual bank transfer to the account above.</span></label></>}
        </div>}
        <DialogFooter className="flex-wrap gap-2">{next ? <><Button size="sm" variant="outline" disabled={busy} onClick={() => act('rejected')}>Reject refund</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => act('failed')}>Mark failed</Button><Button size="sm" disabled={busy} onClick={() => act(next)}>{labels[next]}</Button></> : <p className="text-sm text-muted-foreground">This refund is finalised.</p>}</DialogFooter>
      </>}
    </DialogContent></Dialog>
  </div>;
}