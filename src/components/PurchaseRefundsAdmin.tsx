import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira } from '@/lib/data';
import { toUserMessage } from '@/lib/errors';
import { maskAccount } from '@/lib/listingRefunds';
import { purchaseRefundLabel } from '@/lib/purchaseRefunds';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';
import PaymentRefundsAdmin from '@/components/PaymentRefundsAdmin';

type R = Tables<'purchase_refunds'>;
const OPEN = ['requested', 'under_review', 'approved', 'processing'];
const fmt = (d: string | null) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

/** Admin review of refunds for past question & material purchases. */
export default function PurchaseRefundsAdmin() {
  return <PaymentRefundsAdmin category="purchase" />;
}

function LegacyPurchaseRefundsAdmin() {
  const { toast } = useToast();
  const [rows, setRows] = useState<R[]>([]);
  const [filter, setFilter] = useState<'open' | 'refunded' | 'closed' | 'all'>('open');
  const [sel, setSel] = useState<R | null>(null);
  const [ref, setRef] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await supabase.from('purchase_refunds').select('*').order('created_at', { ascending: false });
    setRows(data ?? []);
    if (sel) setSel((data ?? []).find((r) => r.id === sel.id) ?? null);
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (status: string) => {
    if (!sel) return;
    if (status === 'refunded' && !ref.trim()) return toast({ title: 'Enter the bank transfer reference first', variant: 'destructive' });
    if (status === 'refunded' && !confirm(`Confirm you have ALREADY sent ${formatNaira(sel.amount)} to ${sel.account_name} (${sel.bank})?`)) return;
    setBusy(true);
    const { error } = await supabase.rpc('admin_update_purchase_refund', { _refund_id: sel.id, _status: status, _reference: ref, _notes: notes });
    setBusy(false);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Refund updated — student notified' });
    load();
  };

  const shown = rows.filter((r) =>
    filter === 'all' ? true : filter === 'open' ? OPEN.includes(r.status) : filter === 'refunded' ? r.status === 'refunded' : ['failed', 'rejected'].includes(r.status));
  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
    <div className="flex justify-between gap-3"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium break-all">{v}</span></div>
  );
  const isOpen = sel && OPEN.includes(sel.status);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(['open', 'refunded', 'closed', 'all'] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} className="h-8 capitalize" onClick={() => setFilter(f)}>
            {f === 'closed' ? 'Failed / declined' : f}
          </Button>
        ))}
      </div>
      <div className="space-y-3">
        {shown.length === 0 && <p className="rounded-lg border border-border bg-card py-10 text-center text-sm text-muted-foreground">No refund requests</p>}
        {shown.map((r) => (
          <button key={r.id} onClick={() => { setSel(r); setRef(r.reference ?? ''); setNotes(r.admin_notes ?? ''); }}
            className="flex w-full flex-col gap-1 rounded-lg border border-border bg-card p-4 text-left hover:border-primary sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-medium text-foreground truncate">{r.item_title}</p>
              <p className="text-xs text-muted-foreground">{r.item_type === 'material' ? 'Material' : 'Past question'} · Seller {r.seller_name || '—'} · {r.bank} {maskAccount(r.account_number)} · {fmt(r.created_at)}{r.is_duplicate ? ' · Duplicate' : ''}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-semibold text-foreground">{formatNaira(r.amount)}</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold">{purchaseRefundLabel(r.status)}</span>
            </div>
          </button>
        ))}
      </div>

      <Dialog open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
          {sel && (
            <>
              <DialogHeader><DialogTitle className="text-base">Refund · {sel.item_title}</DialogTitle></DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <Row k="Type" v={sel.item_type === 'material' ? 'Material' : 'Past question'} />
                  <Row k="Seller" v={sel.seller_name || '—'} />
                  <Row k="Amount paid" v={formatNaira(sel.original_amount)} />
                  <Row k="Payment date" v={fmt(sel.payment_date)} />
                  <Row k="Duplicate payment" v={sel.is_duplicate ? 'Yes (student keeps access)' : 'No (access removed when refunded)'} />
                  <Row k="Reason" v={sel.reason || '—'} />
                </div>
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <p className="text-[10px] uppercase text-muted-foreground">Send refund to</p>
                  <Row k="Amount" v={<span className="text-primary">{formatNaira(sel.amount)}</span>} />
                  <Row k="Bank" v={sel.bank} />
                  <Row k="Account name" v={sel.account_name} />
                  <Row k="Account number" v={sel.account_number} />
                  {sel.user_note && <Row k="Student note" v={sel.user_note} />}
                </div>
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <Row k="Status" v={purchaseRefundLabel(sel.status)} />
                  <Row k="Processed" v={fmt(sel.processed_at)} />
                  <Row k="Reference" v={sel.reference || '—'} />
                  <Row k="Admin notes" v={sel.admin_notes || '—'} />
                </div>
                {isOpen ? (
                  <div className="space-y-2">
                    <Input placeholder="Bank transfer reference (required to mark refunded)" value={ref} onChange={(e) => setRef(e.target.value)} />
                    <Textarea rows={2} className="text-xs" placeholder="Admin notes (shown to student if declined or failed)" value={notes} onChange={(e) => setNotes(e.target.value)} />
                  </div>
                ) : (
                  <p className="rounded-lg bg-muted p-3 text-xs">This refund is finalised and cannot be processed again.</p>
                )}
              </div>
              {isOpen && (
                <DialogFooter className="flex-wrap gap-2">
                  {sel.status === 'requested' && <Button size="sm" variant="outline" disabled={busy} onClick={() => act('under_review')}>Under review</Button>}
                  {sel.status !== 'processing' && <Button size="sm" variant="outline" disabled={busy} onClick={() => act('processing')}>Processing</Button>}
                  <Button size="sm" variant="outline" className="text-destructive" disabled={busy} onClick={() => act('rejected')}>Decline</Button>
                  <Button size="sm" variant="outline" className="text-destructive" disabled={busy} onClick={() => act('failed')}>Failed</Button>
                  <Button size="sm" disabled={busy} onClick={() => act('refunded')}>Mark refunded</Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
