import { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, FileText, School, Calendar, User, Copy, Check,
  Upload, Loader2, ShieldCheck, Info,
} from 'lucide-react';
import { mockPastQuestions, formatNaira } from '@/lib/mock-data';
import { addPurchase, PLATFORM_BANK } from '@/lib/platform-store';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const BuyPastQuestion = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pq = mockPastQuestions.find(p => p.id === id);
  const [proof, setProof] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  if (!pq) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Past question not found</p>
      </div>
    );
  }

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      toast({ title: 'Upload an image or PDF receipt', variant: 'destructive' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Maximum 5MB', variant: 'destructive' });
      return;
    }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      setProof(reader.result as string);
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!proof) {
      toast({ title: 'Upload your proof of payment first', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    addPurchase({
      pqId: pq.id,
      pqCourse: pq.course,
      pqSchool: pq.school,
      pqYear: pq.year,
      price: pq.price,
      uploaderName: pq.uploaderName,
      buyer: {
        name: user?.name ?? 'Guest',
        email: user?.email ?? 'unknown@campuslink.ng',
        phone: user?.phone ?? '—',
      },
      proofDataUrl: proof,
    });
    setTimeout(() => {
      setSubmitting(false);
      navigate('/my-purchases', { replace: true });
    }, 600);
  };

  const inputClass = 'w-full rounded-xl border border-input bg-card px-4 py-3 text-sm';

  return (
    <div className="min-h-screen pb-24">
      <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md pt-12">
        <button onClick={() => navigate(-1)} className="rounded-full p-1.5 hover:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-sm font-semibold text-foreground">Buy Past Question</h1>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* File details */}
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-card-foreground leading-tight">{pq.course}</h2>
              <div className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5"><School className="h-3 w-3" /> {pq.school}</div>
                <div className="flex items-center gap-1.5"><Calendar className="h-3 w-3" /> {pq.year}</div>
                <div className="flex items-center gap-1.5"><User className="h-3 w-3" /> Seller: {pq.uploaderName}</div>
              </div>
            </div>
            <span className="shrink-0 text-base font-bold text-primary">{formatNaira(pq.price)}</span>
          </div>
        </div>

        {/* Bank details */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-success" />
            <h3 className="text-sm font-semibold text-card-foreground">Payment Instructions</h3>
          </div>
          <p className="text-xs text-muted-foreground">
            Make payment to the account below, then upload proof of payment to access your file.
          </p>
          <div className="rounded-lg border border-border bg-muted/40 divide-y divide-border">
            {[
              { label: 'Bank Name', value: PLATFORM_BANK.bankName, key: 'bank' },
              { label: 'Account Number', value: PLATFORM_BANK.accountNumber, key: 'acct' },
              { label: 'Account Name', value: PLATFORM_BANK.accountName, key: 'name' },
              { label: 'Amount', value: formatNaira(pq.price), key: 'amt' },
            ].map(row => (
              <div key={row.key} className="flex items-center justify-between px-3 py-2.5">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{row.label}</p>
                  <p className="text-sm font-medium text-foreground">{row.value}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copy(row.value, row.key)}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-background hover:text-foreground"
                  aria-label={`Copy ${row.label}`}
                >
                  {copied === row.key ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            ))}
          </div>
          <div className="flex items-start gap-2 rounded-lg bg-warning/10 p-2.5">
            <Info className="h-3.5 w-3.5 text-warning mt-0.5 shrink-0" />
            <p className="text-[11px] text-foreground/80 leading-relaxed">
              Use your full name as payment reference so we can match it quickly.
            </p>
          </div>
        </div>

        {/* Proof upload */}
        <form onSubmit={handleSubmit} className="rounded-xl border border-border bg-card p-4 space-y-3">
          <h3 className="text-sm font-semibold text-card-foreground">Upload Proof of Payment</h3>
          <p className="text-xs text-muted-foreground">Receipt screenshot or PDF (max 5MB).</p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            onChange={handleProofUpload}
            className="hidden"
          />

          {proof ? (
            <div className="rounded-lg border border-border overflow-hidden">
              {proof.startsWith('data:image') ? (
                <img src={proof} alt="Proof" className="w-full max-h-64 object-contain bg-muted" />
              ) : (
                <div className="flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground">
                  <FileText className="h-5 w-5 text-primary" /> PDF receipt attached
                </div>
              )}
              <div className="flex justify-between gap-2 border-t border-border bg-muted/40 px-3 py-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-medium text-primary"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => setProof(null)}
                  className="text-xs font-medium text-destructive"
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 py-8 text-sm text-muted-foreground hover:border-primary hover:text-primary"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Reading file…
                </>
              ) : (
                <>
                  <Upload className="h-6 w-6" />
                  Tap to upload receipt
                </>
              )}
            </button>
          )}

          <button
            type="submit"
            disabled={!proof || submitting}
            className={inputClass + ' bg-primary text-primary-foreground font-semibold disabled:opacity-50 disabled:cursor-not-allowed'}
          >
            {submitting ? 'Submitting…' : 'Submit for Confirmation'}
          </button>
          <p className="text-center text-[11px] text-muted-foreground">
            Your purchase will appear as <span className="font-medium text-warning">Pending Confirmation</span> until admin approves.
          </p>
        </form>
      </div>
    </div>
  );
};

export default BuyPastQuestion;
