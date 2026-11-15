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
import { canDownloadPurchase, purchaseRefundLabel } from '@/lib/purchaseRefunds';
import PaymentActions from '@/components/PaymentActions';
import StorePurchases from '@/components/StorePurchases';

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
        <StorePurchases />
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
              <div key={p.id} className="rounded-xl border border-border bg-card p-3 space-y-1.5">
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
                  <div className="rounded border-l-2 border-destructive bg-muted px-2 py-1.5 text-xs font-medium text-foreground space-y-0.5">
                    {p.rejectionExplanation ? <>
                      <p><span className="font-semibold">Reason:</span> {p.rejectedReason.split(':')[0]}</p>
                      <p><span className="font-semibold">Explanation:</span> {p.rejectionExplanation}</p>
                    </> : <p>Reason: {p.rejectedReason}</p>}
                    {p.nextAction && <p className="font-semibold">Next step: {p.nextAction === 'reupload' ? 'Re-upload a corrected receipt' : p.nextAction === 'refund' ? 'Request a refund' : 'Re-upload a corrected receipt or request a refund'}</p>}
                  </div>
                )}
                {p.refundStatus && p.refundStatus !== 'none' && (
                  <p className="rounded bg-primary/10 px-2 py-1.5 text-[11px] font-medium text-primary">{purchaseRefundLabel(p.refundStatus)}{p.status === 'pending' && ['requested','under_review','approved','processing'].includes(p.refundStatus) ? ' · On hold until the refund request is resolved' : ''}{p.refundReason ? ` · ${p.refundReason}` : ''}</p>
                )}
                <PaymentActions kind="purchase" id={p.id} verified={!!p.paymentVerified} status={p.status} refundStatus={p.refundStatus} eligibilityReason={p.refundEligibilityReason} reference={p.paymentReference} nextAction={p.nextAction} onSaved={load} />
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


    </div>
  );
};

export default MyPurchases;
