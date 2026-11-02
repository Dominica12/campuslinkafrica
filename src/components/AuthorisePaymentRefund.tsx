import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';
import type { PaymentKind } from '@/lib/paymentWorkflow';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

export default function AuthorisePaymentRefund({ kind, id, status = 'none', onSaved }: { kind: PaymentKind; id: string; status?: string; onSaved: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!['none', 'failed', 'rejected'].includes(status)) return null;
  const submit = async () => {
    if (!confirmed || reason.trim().length < 5) return toast({ title: 'Confirm payment and provide a fulfilment issue or policy exception', variant: 'destructive' });
    setBusy(true);
    const { error } = await supabase.rpc('admin_authorise_payment_refund', { _kind: kind, _id: id, _reason: reason, _confirmed: confirmed });
    setBusy(false);
    if (error) return toast({ title: 'Could not authorise refund', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Refund authorised — student notified' }); setOpen(false); setReason(''); setConfirmed(false); onSaved();
  };
  return <><Button size="sm" variant="outline" onClick={() => setOpen(true)}>Authorise refund</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Authorise refund eligibility</DialogTitle></DialogHeader>
      <Textarea aria-label="Fulfilment issue or policy exception" placeholder="Fulfilment issue or authorised policy exception" value={reason} onChange={(e) => setReason(e.target.value)} />
      <label className="flex items-start gap-2 text-sm"><Checkbox checked={confirmed} onCheckedChange={(checked) => setConfirmed(checked === true)} aria-label="Payment independently verified" /><span>I independently verified the money reached our bank account. This refund is for a fulfilment issue or an authorised policy exception, not an unclear receipt.</span></label>
      <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={busy} onClick={submit}>Authorise refund</Button></DialogFooter>
    </DialogContent></Dialog></>;
}