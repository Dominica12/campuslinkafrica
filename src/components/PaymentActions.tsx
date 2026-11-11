import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';
import { canCorrectReceipt, canRequestVerifiedRefund, purchaseActionsFor, type NextAction, type PaymentKind } from '@/lib/paymentWorkflow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

type Props = { kind: PaymentKind; id: string; verified: boolean; status: string; refundStatus?: string; eligibilityReason?: string | null; reference?: string | null; nextAction?: NextAction; onSaved: () => void };
export default function PaymentActions({ kind, id, verified, status, refundStatus = 'none', eligibilityReason, reference, nextAction, onSaved }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [mode, setMode] = useState<'receipt' | 'refund' | null>(null);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [ref, setRef] = useState(reference ?? '');
  const [form, setForm] = useState({ bank: '', name: '', number: '', reason: '', note: '' });
  const [busy, setBusy] = useState(false);
  const allowed = kind === 'purchase'
    ? purchaseActionsFor({ verified, status, refundStatus, eligibilityReason, nextAction })
    : { reupload: canCorrectReceipt(verified, status, refundStatus), refund: canRequestVerifiedRefund(verified, eligibilityReason, refundStatus) };
  const correction = allowed.reupload;
  const refund = allowed.refund;
  const submit = async () => {
    if (!user || !mode) return;
    if (mode === 'receipt' && (!receipt || (!receipt.type.startsWith('image/') && receipt.type !== 'application/pdf') || receipt.size > 5 * 1024 * 1024)) {
      return toast({ title: 'Choose an image or PDF receipt up to 5MB', variant: 'destructive' });
    }
    if (mode === 'refund' && (!form.bank.trim() || !form.name.trim() || !/^\d{10}$/.test(form.number) || form.reason.trim().length < 5)) {
      return toast({ title: 'Enter bank details and a refund reason of at least 5 characters', variant: 'destructive' });
    }
    setBusy(true);
    try {
      if (mode === 'receipt' && receipt) {
        const path = `${user.id}/${kind}/${id}/${crypto.randomUUID()}.${receipt.name.split('.').pop() || 'jpg'}`;
        const { error: uploadError } = await supabase.storage.from('payment-proofs').upload(path, receipt);
        if (uploadError) throw uploadError;
        const { error } = await supabase.rpc('correct_payment_receipt', { _kind: kind, _id: id, _receipt_path: path, _reference: ref });
        if (error) throw error;
      } else {
        const { error } = await supabase.rpc('request_payment_refund', { _kind: kind, _id: id, _bank: form.bank, _account_name: form.name, _account_number: form.number, _reason: form.reason, _note: form.note });
        if (error) throw error;
      }
      toast({ title: mode === 'receipt' ? 'Receipt submitted for verification' : 'Refund request received' });
      setMode(null); setReceipt(null); setForm({ bank: '', name: '', number: '', reason: '', note: '' }); onSaved();
    } catch (error) { toast({ title: 'Could not submit', description: toUserMessage(error), variant: 'destructive' }); }
    finally { setBusy(false); }
  };
  return <>
    <div className="flex flex-wrap gap-2">
      {correction && <Button size="sm" variant="outline" className="h-8 flex-1 px-2 text-xs" onClick={() => { setRef(reference ?? ''); setMode('receipt'); }}>Edit / Re-upload</Button>}
      {correction && status === 'rejected' && <p className="w-full text-xs text-muted-foreground">Payment is not verified. Submit a clearer or corrected receipt for review.</p>}
      {refund && <Button size="sm" variant="outline" className="h-8 flex-1 px-2 text-xs" onClick={() => setMode('refund')}>Request Refund</Button>}
    </div>
    <Dialog open={!!mode} onOpenChange={(open) => { if (!open && !busy) setMode(null); }}>
      <DialogContent className="max-w-md max-h-[88vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{mode === 'receipt' ? 'Edit and Re-upload Receipt' : 'Request Refund'}</DialogTitle><DialogDescription>{mode === 'receipt' ? 'Your existing payment record will return to verification.' : (eligibilityReason || 'Your purchase will be placed on hold while an admin reviews this request. No money is sent automatically.')}</DialogDescription></DialogHeader>
        {mode === 'receipt' ? <div className="space-y-3">
          <Input aria-label="Replacement receipt" type="file" accept="image/*,application/pdf" onChange={(e) => setReceipt(e.target.files?.[0] ?? null)} />
          <Input aria-label="Payment reference" placeholder="Payment reference" value={ref} onChange={(e) => setRef(e.target.value)} />
        </div> : <div className="space-y-2">
          <Input aria-label="Bank name" placeholder="Bank name" value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })} />
          <Input aria-label="Account holder name" placeholder="Account holder name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input aria-label="Bank account number" placeholder="10-digit account number" inputMode="numeric" maxLength={10} value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value.replace(/\D/g, '') })} />
          <Textarea aria-label="Refund reason" placeholder="Reason for refund" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          <Textarea aria-label="Additional explanation" placeholder="Additional explanation (optional)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </div>}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setMode(null)}>Cancel</Button><Button disabled={busy} onClick={submit}>{busy ? 'Submitting…' : mode === 'receipt' ? 'Submit corrected receipt' : 'Submit request'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}