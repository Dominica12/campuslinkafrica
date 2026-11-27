import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Copy, Download, Loader2, Upload } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira, PLATFORM_BANK } from '@/lib/data';
import { toUserMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { PAYMENT_LABELS, DELIVERY_LABELS, canUploadReceipt, hasAccess, downloadExamFile } from '@/lib/examPrep';
import type { Tables } from '@/integrations/supabase/types';
import { format } from 'date-fns';
import PaymentActions from '@/components/PaymentActions';
import PaymentNotice from '@/components/PaymentNotice';
import { Button } from '@/components/ui/button';
import { storeOrderAccess, simulatorPath } from '@/lib/storeAccess';

type Order = Tables<'exam_orders'>;
type File = Tables<'exam_files'>;

export default function ExamOrders() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [ents, setEnts] = useState<Tables<'exam_entitlements'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [receipt, setReceipt] = useState<globalThis.File | null>(null);
  const [ref, setRef] = useState('');
  const [sending, setSending] = useState(false);
  const [dl, setDl] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const load = async () => {
    if (!user) return;
    const [o, e, f] = await Promise.all([
      supabase.from('exam_orders').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('exam_entitlements').select('*').eq('user_id', user.id),
      supabase.from('exam_files').select('*').eq('status', 'published').order('title'),
    ]);
    setOrders(o.data ?? []); setEnts(e.data ?? []); setFiles(f.data ?? []); setLoading(false);
  };
  useEffect(() => { load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const order = id ? orders.find((o) => o.id === id) : null;

  const submit = async () => {
    if (!order || !receipt || !user) return toast({ title: 'Choose your receipt first', variant: 'destructive' });
    if (!receipt.type.startsWith('image/') && receipt.type !== 'application/pdf') return toast({ title: 'Upload an image or PDF', variant: 'destructive' });
    if (receipt.size > 5 * 1024 * 1024) return toast({ title: 'Maximum 5MB', variant: 'destructive' });
    setSending(true);
    try {
      const path = `${user.id}/exam/${order.id}/${Date.now()}.${receipt.name.split('.').pop() || 'jpg'}`;
      const up = await supabase.storage.from('payment-proofs').upload(path, receipt);
      if (up.error) throw up.error;
      const { error } = await supabase.rpc('submit_exam_receipt', { _order_id: order.id, _receipt_path: path, _reference: ref });
      if (error) throw error;
      toast({ title: 'Receipt submitted', description: 'Access will be granted after we confirm your payment.' });
      setReceipt(null); setRef(''); load();
    } catch (err) {
      toast({ title: 'Could not submit', description: toUserMessage(err), variant: 'destructive' });
    } finally { setSending(false); }
  };

  const download = async (fid: string) => {
    setDl(fid);
    try { await downloadExamFile(fid); } catch (e) { toast({ title: 'Download failed', description: toUserMessage(e), variant: 'destructive' }); }
    setDl(null);
  };

  const header = (
    <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 pt-12 backdrop-blur-md">
      <button onClick={() => navigate(id ? '/exam-orders' : '/exam-prep')} className="rounded-full p-1.5 hover:bg-muted"><ArrowLeft className="h-5 w-5" /></button>
      <h1 className="text-sm font-semibold text-foreground">{id ? 'Order details' : 'Exam Prep Orders'}</h1>
    </div>
  );
  if (loading) return <div className="min-h-screen">{header}<Loader2 className="mx-auto mt-10 h-5 w-5 animate-spin text-muted-foreground" /></div>;

  if (id) {
    if (!order) return <div className="min-h-screen">{header}<p className="p-6 text-sm text-muted-foreground">Order not found.</p></div>;
    const ent = ents.find((e) => e.order_id === order.id);
    const myFiles = files.filter((f) => f.product_id === order.product_id);
    return (
      <div className="min-h-screen pb-24">{header}
        <div className="space-y-4 px-4 pt-4">
          <div className="space-y-1 rounded-xl border border-border bg-card p-4 text-xs">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Order code</p>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold text-foreground">{order.order_code}</span>
              <button onClick={() => navigator.clipboard.writeText(order.order_code)} aria-label="Copy order code"><Copy className="h-3.5 w-3.5 text-muted-foreground" /></button>
            </div>
            <p className="pt-2 text-sm font-semibold text-foreground">{order.product_name}</p>
            <p>Amount: <b className="text-primary">{formatNaira(order.amount)}</b></p>
            <p>Placed: {format(new Date(order.created_at), 'PPp')}</p>
            <p>Payment: <b>{PAYMENT_LABELS[order.payment_status]}</b></p>
            <p>Access: <b>{DELIVERY_LABELS[order.delivery_status]}</b></p>
            {ent?.expires_at && <p>CBT access: {format(new Date(ent.starts_at), 'PP')} – {format(new Date(ent.expires_at), 'PP')}</p>}
            {order.rejection_reason && order.payment_status === 'rejected' && <p className="rounded bg-destructive/10 p-2 text-destructive">Reason: {order.rejection_reason}</p>}
          </div>

          {canUploadReceipt(order) && !order.receipt_path && (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4 text-xs">
              <p className="text-sm font-semibold text-foreground">Payment instructions</p>
              <p className="text-muted-foreground">Transfer {formatNaira(order.amount)} and write <b>{order.order_code}</b> as the narration, then upload your receipt.</p>
              <div className="rounded-lg bg-muted p-3 space-y-0.5">
                <p>Bank: <b>{PLATFORM_BANK.bankName}</b></p>
                <p>Account name: <b>{PLATFORM_BANK.accountName}</b></p>
                <p>Account number: <b>{PLATFORM_BANK.accountNumber}</b></p>
              </div>
              <PaymentNotice />
              <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => setReceipt(e.target.files?.[0] ?? null)} />
              <button onClick={() => input.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border py-3">
                <Upload className="h-4 w-4" /> {receipt ? receipt.name : 'Choose receipt (image or PDF, max 5MB)'}
              </button>
              <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Payment reference (optional)" className="w-full rounded-lg border border-input bg-card px-3 py-2" />
              <button disabled={sending} onClick={submit} className="w-full rounded-lg bg-primary py-2 font-semibold text-primary-foreground disabled:opacity-60">{sending ? 'Submitting…' : 'Submit receipt'}</button>
            </div>
          )}
          {order.payment_status === 'receipt_submitted' && <p className="rounded-xl bg-warning/10 p-3 text-xs text-warning">Your payment is being reviewed. Access will be granted after confirmation.</p>}
          <PaymentActions kind="exam" id={order.id} verified={!!order.confirmed_at} status={order.payment_status} refundStatus={order.refund_status} eligibilityReason={order.refund_eligibility_reason} reference={order.payment_reference} onSaved={load} />
          {order.refund_status !== 'none' && <p className="text-xs text-muted-foreground">Refund: {order.refund_status.replace(/_/g, ' ')}</p>}
          {order.payment_status === 'confirmed' && !hasAccess(order) && <p className="rounded-xl bg-primary/10 p-3 text-xs text-primary">Payment confirmed. Your access is being prepared.</p>}

          {storeOrderAccess(order, ent) && order.product_kind === 'pdf_bundle' && (
            <div className="space-y-2 rounded-xl border border-border bg-card p-4">
              <p className="text-sm font-semibold text-foreground">Your downloads</p>
              {myFiles.length === 0 && <p className="text-xs text-muted-foreground">Papers will appear here as they are published.</p>}
              {myFiles.map((f) => (
                <button key={f.id} disabled={dl === f.id} onClick={() => download(f.id)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-border p-3 text-left text-xs">
                  <span><b className="text-foreground">{f.title}</b><br /><span className="text-muted-foreground">{[f.exam_body, f.year, f.subject, f.paper].filter(Boolean).join(' · ')}</span></span>
                  {dl === f.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4 text-primary" />}
                </button>
              ))}
            </div>
          )}
          {storeOrderAccess(order, ent) && order.product_kind === 'cbt_subscription' && (
            <div className="flex flex-wrap gap-2">{['JAMB', 'WAEC'].filter(exam => order.category?.includes(exam)).map(exam => <Button key={exam} onClick={() => navigate(simulatorPath(exam))}>{exam} Practice Simulator</Button>)}</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">{header}
      <div className="space-y-3 px-4 pt-4">
        {orders.length === 0 && <p className="pt-10 text-center text-sm text-muted-foreground">No exam orders yet.</p>}
        {orders.map((o) => (
          <button key={o.id} onClick={() => navigate(`/exam-orders/${o.id}`)} className="w-full space-y-1 rounded-xl border border-border bg-card p-4 text-left text-xs">
            <div className="flex justify-between gap-2"><span className="font-mono font-semibold text-foreground">{o.order_code}</span><span className="font-semibold text-primary">{formatNaira(o.amount)}</span></div>
            <p className="text-sm text-foreground">{o.product_name}</p>
            <p className="text-muted-foreground">{format(new Date(o.created_at), 'PP')} · {PAYMENT_LABELS[o.payment_status]} · {DELIVERY_LABELS[o.delivery_status]}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
