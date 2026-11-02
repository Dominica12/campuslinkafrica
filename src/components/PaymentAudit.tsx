import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import type { PaymentKind } from '@/lib/paymentWorkflow';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';

export default function PaymentAudit({ kind, id }: { kind: PaymentKind; id: string }) {
  const [rows, setRows] = useState<Tables<'payment_audit_events'>[]>([]);
  const [error, setError] = useState(false);
  const { toast } = useToast();
  useEffect(() => {
    let active = true;
    supabase.from('payment_audit_events').select('*').eq('payment_kind', kind).eq('payment_id', id).order('created_at').then(({ data, error }) => { if (active) { setRows(data ?? []); setError(!!error); } });
    return () => { active = false; };
  }, [kind, id]);
  const openReceipt = async (path: string) => {
    const { data, error } = await supabase.storage.from('payment-proofs').createSignedUrl(path, 300);
    if (error) return toast({ title: 'Receipt unavailable', description: toUserMessage(error), variant: 'destructive' });
    if (data?.signedUrl) window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };
  return <section className="space-y-2 border-t border-border pt-3 text-xs">
    <h3 className="font-semibold">Payment audit history</h3>
    {error ? <p className="text-destructive">Payment history could not be loaded.</p> : rows.length === 0 ? <p className="text-muted-foreground">No new audit events recorded.</p> : rows.map((row) => {
      const d = row.details && typeof row.details === 'object' && !Array.isArray(row.details) ? row.details : {};
      return <div key={row.id} className="space-y-1 border-b border-border pb-2 break-words">
        <p>{new Date(row.created_at).toLocaleString()} · {row.event.replace(/_/g, ' ')}</p>
        <p className="text-muted-foreground">Actor: {row.actor ?? 'System'}</p>
        {['previous_status', 'status', 'reason', 'note', 'reference', 'previous_reference', 'previous_submitted_at'].map((key) => typeof d[key] === 'string' ? <p key={key}>{key.replace(/_/g, ' ')}: {String(d[key])}</p> : null)}
        <div className="flex flex-wrap gap-2">{['previous_receipt', 'receipt_path'].map((key) => typeof d[key] === 'string' ? <Button key={key} size="sm" variant="outline" onClick={() => openReceipt(String(d[key]))}>{key === 'previous_receipt' ? 'Previous receipt' : 'Submitted receipt'}</Button> : null)}</div>
      </div>;
    })}
  </section>;
}