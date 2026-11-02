import { useEffect, useState } from 'react';
import { ArrowLeft, FileText, Clock, CheckCircle, XCircle, Download, Mail, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { downloadPurchaseFile } from '@/lib/downloadPurchase';
import { toUserMessage } from '@/lib/errors';
import { mapPurchase, formatNaira, type Purchase } from '@/lib/data';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { canRequestPurchaseRefund, canDownloadPurchase, isValidAccountNumber, purchaseRefundLabel } from '@/lib/purchaseRefunds';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import PaymentActions from '@/components/PaymentActions';

const statusBadge: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  pending: { label: 'Pending Confirmation', className: 'bg-warning/10 text-warning', icon: Clock },
  approved: { label: 'Approved – Check your email', className: 'bg-success/10 text-success', icon: CheckCircle },
  completed: { label: 'Completed', className: 'bg-success/10 text-success', icon: CheckCircle },
  rejected: { label: 'Rejected', className: 'bg-destructive/10 text-destructive', icon: XCircle },
};

const MyPurchases = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from('purchases').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setPurchases((data ?? []).map(mapPurchase));
    setLoading(false);
  };
  useEffect(() => { load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const [refundFor, setRefundFor] = useState<Purchase | null>(null);
  const [bank, setBank] = useState('');
  const [accName, setAccName] = useState('');
  const [accNo, setAccNo] = useState('');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const submitRefund = async () => {
    if (!refundFor) return;
    if (!bank.trim() || !accName.trim()) return toast({ title: 'Enter your bank and account name', variant: 'destructive' });
    if (!isValidAccountNumber(accNo)) return toast({ title: 'Account number must be 10 digits', variant: 'destructive' });
    setSending(true);
    const { error } = await supabase.rpc('request_purchase_refund', { _purchase_id: refundFor.id, _bank: bank, _account_name: accName, _account_number: accNo, _note: note });
    setSending(false);
    if (error) return toast({ title: 'Could not submit', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Refund request sent', description: 'We will notify you once it is processed.' });
    setRefundFor(null); setBank(''); setAccName(''); setAccNo(''); setNote('');
    load();
  };

  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const downloadFile = async (p: Purchase) => {
    setDownloadingId(p.id);
    try {
      await downloadPurchaseFile(p.id, `${p.pqCourse || 'campuslink'}.pdf`);
    } catch (err) {
      toast({ title: 'Download failed', description: toUserMessage(err, 'Could not download the file.'), variant: 'destructive' });
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md pt-12">
        <button onClick={() => navigate('/profile')} className="rounded-full p-1.5 hover:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-sm font-semibold text-foreground">My Purchases</h1>
      </div>

      <div className="px-4 pt-4 space-y-3">
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : purchases.length === 0 ? (
          <div className="flex flex-col items-center pt-20 text-center">
            <FileText className="h-10 w-10 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">You haven't purchased any past questions yet.</p>
            <button onClick={() => navigate('/past-questions')} className="mt-4 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground">Browse Past Questions</button>
          </div>
        ) : (
          purchases.map(p => {
            const cfg = statusBadge[p.status];
            const Icon = cfg.icon;
            return (
              <div key={p.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-card-foreground leading-tight">{p.pqCourse}</h3>
                    <p className="text-xs text-muted-foreground">{p.pqSchool} · {p.pqYear}</p>
                  </div>
                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${cfg.className}`}>
                    <Icon className="h-3 w-3" /> {cfg.label}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{format(new Date(p.createdAt), 'PP')}</span>
                  <span className="font-semibold text-primary">{formatNaira(p.price)}</span>
                </div>
                {p.status === 'rejected' && p.rejectedReason && (
                  <p className="rounded bg-destructive/10 px-2 py-1.5 text-[11px] text-destructive">Reason: {p.rejectedReason}</p>
                )}
                {p.refundStatus && p.refundStatus !== 'none' && (
                  <p className="rounded bg-primary/10 px-2 py-1.5 text-[11px] font-medium text-primary">{purchaseRefundLabel(p.refundStatus)}{p.refundReason ? ` · ${p.refundReason}` : ''}</p>
                )}
                <PaymentActions kind="purchase" id={p.id} verified={!!p.paymentVerified} status={p.status} refundStatus={p.refundStatus} eligibilityReason={p.refundEligibilityReason} reference={p.paymentReference} onSaved={load} />
                {p.accessRevoked && (
                  <p className="rounded bg-muted px-2 py-1.5 text-[11px] text-muted-foreground">This purchase was refunded, so the file is no longer available.</p>
                )}
                {canDownloadPurchase(p) && (
                  <div className="space-y-2 rounded-lg bg-success/10 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-success">
                      <Mail className="h-3 w-3" /> A download link was sent to {p.buyerEmail}
                    </div>
                    <button onClick={() => downloadFile(p)} disabled={downloadingId === p.id} className="flex items-center justify-center gap-1.5 rounded-lg bg-success py-2 text-xs font-semibold text-success-foreground w-full disabled:opacity-60">
                      {downloadingId === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />} Download
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <Dialog open={!!refundFor} onOpenChange={(o) => !o && setRefundFor(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Request Refund</DialogTitle>
            <DialogDescription className="text-xs">{refundFor ? `${formatNaira(refundFor.price)} for ${refundFor.pqCourse} will be sent to this bank account.` : ''}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Input placeholder="Bank name" value={bank} onChange={(e) => setBank(e.target.value)} />
            <Input placeholder="Account name" value={accName} onChange={(e) => setAccName(e.target.value)} />
            <Input placeholder="10-digit account number" inputMode="numeric" maxLength={10} value={accNo} onChange={(e) => setAccNo(e.target.value.replace(/\D/g, ''))} />
            <Textarea rows={2} placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setRefundFor(null)}>Cancel</Button>
            <Button size="sm" disabled={sending} onClick={submitRefund}>{sending ? 'Sending…' : 'Submit request'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MyPurchases;
