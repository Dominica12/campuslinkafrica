import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira } from '@/lib/data';
import { toUserMessage } from '@/lib/errors';
import { maskAccount, REFUND_LABELS, type ListingRefund, type RefundStatus } from '@/lib/listingRefunds';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import PurchaseRefundsAdmin from '@/components/PurchaseRefundsAdmin';
import PaymentRefundsAdmin from '@/components/PaymentRefundsAdmin';

type Filter = 'all' | RefundStatus;
const fmt = (d: string | null) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const badge: Record<RefundStatus, string> = {
  under_review: 'bg-warning/10 text-warning',
  approved: 'bg-primary/10 text-primary',
  rejected: 'bg-destructive/10 text-destructive',
  requested: 'bg-warning/10 text-warning',
  processing: 'bg-primary/10 text-primary',
  refunded: 'bg-success/10 text-success',
  failed: 'bg-destructive/10 text-destructive',
};

export default function AdminRefunds() {
  const { toast } = useToast();
  const [rows, setRows] = useState<ListingRefund[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<Filter>('requested');
  const [sel, setSel] = useState<ListingRefund | null>(null);
  const [ref, setRef] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'listings' | 'purchases'>('listings');

  const load = async () => {
    const { data } = await supabase.from('listing_refunds').select('*').order('created_at', { ascending: false });
    const list = (data ?? []) as ListingRefund[];
    setRows(list);
    const ids = [...new Set(list.flatMap((r) => [r.user_id, r.processed_by]).filter(Boolean))] as string[];
    if (ids.length) {
      const { data: p } = await supabase.from('profiles').select('id,name').in('id', ids);
      setNames(Object.fromEntries((p ?? []).map((x) => [x.id, x.name])));
    }
    if (sel) setSel(list.find((r) => r.id === sel.id) ?? null);
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (status: 'processing' | 'refunded' | 'failed') => {
    if (!sel) return;
    if (status === 'refunded' && !ref.trim()) return toast({ title: 'Enter the bank transfer reference first', variant: 'destructive' });
    if (status === 'refunded' && !confirm(`Confirm you have ALREADY sent ${formatNaira(sel.amount)} to ${sel.account_name} (${sel.bank})?`)) return;
    setBusy(true);
    const { error } = await supabase.rpc('admin_update_listing_refund', { _refund_id: sel.id, _status: status, _reference: ref, _notes: notes });
    setBusy(false);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: status === 'refunded' ? 'Refund recorded — user notified' : 'Refund updated' });
    load();
  };

  const shown = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
  const count = (f: Filter) => (f === 'all' ? rows.length : rows.filter((r) => r.status === f).length);
  const totalRefunded = rows.filter((r) => r.status === 'refunded').reduce((s, r) => s + r.amount, 0);
  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
    <div className="flex justify-between gap-3"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium break-all">{v}</span></div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Refunds</h1>
        <p className="text-sm text-muted-foreground">Refunds go to the user's bank account, never their wallet.{tab === 'listings' ? ` Listing fees refunded: ${formatNaira(totalRefunded)}` : ''}</p>
      </div>
      <div className="flex gap-1 rounded-lg bg-muted p-1 w-fit">
        {(['listings', 'purchases'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-md px-3 py-1.5 text-xs font-medium ${tab === t ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}>
            {t === 'listings' ? 'Listing fees' : 'Purchases, PDFs & CBT'}
          </button>
        ))}
      </div>
      <PaymentRefundsAdmin key={tab} category={tab === 'listings' ? 'listing' : 'purchase'} />
      {false && <>
      <div className="flex flex-wrap gap-2">
        {(['requested', 'processing', 'refunded', 'failed', 'all'] as Filter[]).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} className="h-8" onClick={() => setFilter(f)}>
            {f === 'all' ? 'All' : REFUND_LABELS[f]} ({count(f)})
          </Button>
        ))}
      </div>
      <div className="space-y-3">
        {shown.length === 0 && <p className="rounded-lg border border-border bg-card py-10 text-center text-sm text-muted-foreground">No refund requests</p>}
        {shown.map((r) => (
          <button key={r.id} onClick={() => { setSel(r); setRef(r.reference ?? ''); setNotes(r.admin_notes ?? ''); }}
            className="flex w-full flex-col gap-1 rounded-lg border border-border bg-card p-4 text-left hover:border-primary sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-medium text-foreground truncate">{r.listing_title}</p>
              <p className="text-xs text-muted-foreground capitalize">{r.listing_type} · {names[r.user_id] ?? 'User'} · {r.bank} {maskAccount(r.account_number)} · Requested {fmt(r.created_at)}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-semibold text-foreground">{formatNaira(r.amount)}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge[r.status]}`}>{REFUND_LABELS[r.status]}</span>
            </div>
          </button>
        ))}
      </div>

      </>}
      <Dialog open={false} onOpenChange={(o) => !o && setSel(null)}>
        <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
          {sel && (
            <>
              <DialogHeader><DialogTitle className="text-base">Refund · {sel.listing_title}</DialogTitle></DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <Row k="User" v={names[sel.user_id] ?? '—'} />
                  <Row k="User ID" v={<span className="text-xs">{sel.user_id}</span>} />
                  <Row k="Listing ID" v={<span className="text-xs">{sel.listing_id}</span>} />
                  <Row k="Type" v={<span className="capitalize">{sel.listing_type}</span>} />
                  <Row k="Original fee" v={formatNaira(sel.original_fee)} />
                  <Row k="Original payment" v={fmt(sel.original_payment_date)} />
                  <Row k="Rejected" v={fmt(sel.rejected_at)} />
                  <Row k="Rejection reason" v={sel.rejection_reason || '—'} />
                </div>
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <p className="text-[10px] uppercase text-muted-foreground">Send refund to</p>
                  <Row k="Amount" v={<span className="text-primary">{formatNaira(sel.amount)}</span>} />
                  <Row k="Bank" v={sel.bank} />
                  <Row k="Account name" v={sel.account_name} />
                  <Row k="Account number" v={sel.account_number} />
                  {sel.user_note && <Row k="User note" v={sel.user_note} />}
                </div>
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <Row k="Status" v={REFUND_LABELS[sel.status]} />
                  <Row k="Requested" v={fmt(sel.created_at)} />
                  <Row k="Processed" v={fmt(sel.processed_at)} />
                  <Row k="Processed by" v={sel.processed_by ? names[sel.processed_by] ?? 'Admin' : '—'} />
                  <Row k="Reference" v={sel.reference || '—'} />
                  <Row k="Admin notes" v={sel.admin_notes || '—'} />
                </div>
                {sel.status === 'refunded' ? (
                  <p className="rounded-lg bg-success/10 p-3 text-xs font-medium text-success">Refund already completed. It cannot be processed again.</p>
                ) : sel.status === 'failed' ? (
                  <p className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive">Marked as failed. The user may submit a new request.</p>
                ) : (
                  <div className="space-y-2">
                    <Input placeholder="Bank transfer reference (required to mark refunded)" value={ref} onChange={(e) => setRef(e.target.value)} />
                    <Textarea rows={2} className="text-xs" placeholder="Admin notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
                    <p className="text-[11px] text-muted-foreground">Send the money from your bank first, then mark it as refunded. Only completed refunds reduce CampusLink's totals.</p>
                  </div>
                )}
              </div>
              {(sel.status === 'requested' || sel.status === 'processing') && (
                <DialogFooter className="flex-wrap gap-2">
                  {sel.status === 'requested' && <Button size="sm" variant="outline" disabled={busy} onClick={() => act('processing')}>Mark processing</Button>}
                  <Button size="sm" variant="outline" className="text-destructive" disabled={busy} onClick={() => act('failed')}>Mark failed / issue</Button>
                  <Button size="sm" disabled={busy} onClick={() => act('refunded')}>Confirm sent · Mark refunded</Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
