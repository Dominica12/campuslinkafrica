import { useEffect, useState } from 'react';
import { ArrowLeft, FileText, Clock, CheckCircle, XCircle, Download, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getPurchases, subscribe, type Purchase } from '@/lib/platform-store';
import { useAuth } from '@/contexts/AuthContext';
import { formatNaira } from '@/lib/mock-data';
import { format } from 'date-fns';

const statusBadge: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  pending: { label: 'Pending Confirmation', className: 'bg-warning/10 text-warning', icon: Clock },
  approved: { label: 'Approved – Check your email', className: 'bg-success/10 text-success', icon: CheckCircle },
  completed: { label: 'Completed', className: 'bg-success/10 text-success', icon: CheckCircle },
  rejected: { label: 'Rejected', className: 'bg-destructive/10 text-destructive', icon: XCircle },
};

const MyPurchases = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [purchases, setPurchases] = useState<Purchase[]>([]);

  const refresh = () => {
    const all = getPurchases();
    setPurchases(user ? all.filter(p => p.buyer.email.toLowerCase() === user.email.toLowerCase()) : []);
  };

  useEffect(() => {
    refresh();
    return subscribe('purchases', refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email]);

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md pt-12">
        <button onClick={() => navigate('/profile')} className="rounded-full p-1.5 hover:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-sm font-semibold text-foreground">My Purchases</h1>
      </div>

      <div className="px-4 pt-4 space-y-3">
        {purchases.length === 0 ? (
          <div className="flex flex-col items-center pt-20 text-center">
            <FileText className="h-10 w-10 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">You haven't purchased any past questions yet.</p>
            <button
              onClick={() => navigate('/past-questions')}
              className="mt-4 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground"
            >
              Browse Past Questions
            </button>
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
                  <p className="rounded bg-destructive/10 px-2 py-1.5 text-[11px] text-destructive">
                    Reason: {p.rejectedReason}
                  </p>
                )}
                {(p.status === 'approved' || p.status === 'completed') && p.downloadToken && (
                  <div className="space-y-2 rounded-lg bg-success/10 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-success">
                      <Mail className="h-3 w-3" /> A download link was sent to {p.buyer.email}
                    </div>
                    <a
                      href={`#download-${p.downloadToken}`}
                      onClick={(e) => { e.preventDefault(); alert(`In production, this opens a secure signed PDF link for token: ${p.downloadToken}`); }}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-success py-2 text-xs font-semibold text-success-foreground"
                    >
                      <Download className="h-3.5 w-3.5" /> Download Past Question
                    </a>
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
