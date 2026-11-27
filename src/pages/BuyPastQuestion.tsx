import { useState, useRef, useEffect } from 'react';
import { toUserMessage } from '@/lib/errors';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, FileText, School, Calendar, User, Copy, Check,
  Upload, Loader2, ShieldCheck, Info,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { mapPQ, formatNaira, PLATFORM_BANK, type PastQuestion } from '@/lib/data';
import PaymentNotice from '@/components/PaymentNotice';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const BuyPastQuestion = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [pq, setPq] = useState<PastQuestion | null>(null);
  const [loading, setLoading] = useState(true);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data } = await supabase.from('past_questions').select('*').eq('id', id).maybeSingle();
      setPq(data ? mapPQ(data) : null);
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  }
  if (!pq) {
    return <div className="flex min-h-screen items-center justify-center"><p className="text-muted-foreground">Past question not found</p></div>;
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
    setProofFile(file);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setProofPreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setProofPreview(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofFile || !user) {
      toast({ title: 'Upload your proof of payment first', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      const ext = proofFile.name.split('.').pop() || 'jpg';
      const path = `${user.id}/${pq.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('payment-proofs').upload(path, proofFile);
      if (upErr) throw upErr;
      const { error } = await supabase.from('purchases').insert({
        user_id: user.id,
        pq_id: pq.id,
        pq_course: pq.course,
        pq_school: pq.school,
        pq_year: pq.year,
        price: pq.price,
        uploader_name: pq.uploaderName,
        buyer_name: user.name,
        buyer_email: user.email,
        buyer_phone: user.phone || '—',
        proof_path: path,
      });
      if (error) throw error;
      navigate('/my-purchases', { replace: true });
    } catch (err) {
      const e = err as { message?: string };
      toast({ title: 'Could not submit', description: toUserMessage(e, 'Try again'), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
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
                <button type="button" onClick={() => copy(row.value, row.key)} className="rounded-md p-1.5 text-muted-foreground hover:bg-background hover:text-foreground" aria-label={`Copy ${row.label}`}>
                  {copied === row.key ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            ))}
          </div>
          <PaymentNotice />
          <div className="flex items-start gap-2 rounded-lg bg-warning/10 p-2.5">
            <Info className="h-3.5 w-3.5 text-warning mt-0.5 shrink-0" />
            <p className="text-[11px] text-foreground/80 leading-relaxed">Use your full name as payment reference so we can match it quickly.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="rounded-xl border border-border bg-card p-4 space-y-3">
          <h3 className="text-sm font-semibold text-card-foreground">Upload Proof of Payment</h3>
          <p className="text-xs text-muted-foreground">Receipt screenshot or PDF (max 5MB).</p>

          <input ref={fileInputRef} type="file" accept="image/*,application/pdf" onChange={handleProofUpload} className="hidden" />

          {proofFile ? (
            <div className="rounded-lg border border-border overflow-hidden">
              {proofPreview ? (
                <img src={proofPreview} alt="Proof" className="w-full max-h-64 object-contain bg-muted" />
              ) : (
                <div className="flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground">
                  <FileText className="h-5 w-5 text-primary" /> {proofFile.name}
                </div>
              )}
              <div className="flex justify-between gap-2 border-t border-border bg-muted/40 px-3 py-2">
                <button type="button" onClick={() => fileInputRef.current?.click()} className="text-xs font-medium text-primary">Replace</button>
                <button type="button" onClick={() => { setProofFile(null); setProofPreview(null); }} className="text-xs font-medium text-destructive">Remove</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => fileInputRef.current?.click()} className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 py-8 text-sm text-muted-foreground hover:border-primary hover:text-primary">
              <Upload className="h-6 w-6" /> Tap to upload receipt
            </button>
          )}

          <button type="submit" disabled={!proofFile || submitting} className={inputClass + ' bg-primary text-primary-foreground font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2'}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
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
