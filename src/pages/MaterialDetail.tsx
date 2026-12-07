import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, BookOpen, Upload, FileText, Copy, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { mapMaterial, formatNaira, PLATFORM_BANK, MATERIAL_CATEGORIES, type Material } from '@/lib/data';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import ReviewsSection from '@/components/ReviewsSection';
import PaymentNotice from '@/components/PaymentNotice';
import Seo from '@/components/Seo';
import { Button } from '@/components/ui/button';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { breadcrumbSchema, productSchema, truncateDescription } from '@/lib/seo';
import { toUserMessage } from '@/lib/errors';

export default function MaterialDetail({ checkout = false }: { checkout?: boolean }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const requireAuth = useRequireAuth();
  const { toast } = useToast();
  const [m, setM] = useState<Material | null>(null);
  const [loading, setLoading] = useState(true);
  const [proof, setProof] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!id || authLoading) return;
    setLoading(true);
    (async () => {
      const { data } = checkout
        ? await supabase.from('materials').select('*').eq('id', id).maybeSingle()
        : await supabase.from('public_materials').select('*').eq('id', id).maybeSingle();
      setM(data ? mapMaterial(data) : null);
      setLoading(false);
    })();
  }, [id, authLoading, checkout]);

  const copy = (v: string, k: string) => { navigator.clipboard.writeText(v); setCopied(k); setTimeout(() => setCopied(null), 1500); };

  const submit = async () => {
    if (!m || !user || !proof) return;
    setSubmitting(true);
    try {
      const ext = proof.name.split('.').pop() || 'jpg';
      const path = `${user.id}/${m.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('payment-proofs').upload(path, proof);
      if (upErr) throw upErr;
      const { error } = await supabase.from('purchases').insert({
        user_id: user.id,
        pq_id: null,
        material_id: m.id,
        item_type: 'material',
        pq_course: m.title, pq_school: m.school, pq_year: MATERIAL_CATEGORIES.find(c => c.value === m.category)?.label || 'Material',
        price: m.price, uploader_name: m.uploaderName,
        buyer_name: user.name, buyer_email: user.email, buyer_phone: user.phone || '—',
        proof_path: path,
      });
      if (error) throw error;
      navigate('/my-purchases', { replace: true });
    } catch (err) {
      toast({ title: 'Could not submit', description: toUserMessage(err as { message?: string }), variant: 'destructive' });
    } finally { setSubmitting(false); }
  };

  if (loading || authLoading) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  if (!m) return <main className="flex min-h-screen items-center justify-center px-4"><Seo title="Material Unavailable" description="This learning material is not approved or available." path={`/materials/${id}${checkout ? '/buy' : ''}`} robots="noindex,nofollow" /><p className="text-sm text-muted-foreground">Material not found or no longer available.</p></main>;

  const category = MATERIAL_CATEGORIES.find(c => c.value === m.category)?.label || 'Academic Material';
  const publicPath = `/materials/${m.id}`;
  const path = checkout ? `${publicPath}/buy` : publicPath;
  const description = truncateDescription(m.description || `${m.title}: ${category} for ${m.school} on CampusLink.`);

  return <main className="min-h-screen pb-24">
    <Seo
      title={checkout ? `Buy ${m.title}` : `${m.title} — ${m.school}`}
      description={checkout ? 'Private CampusLink material checkout.' : description}
      path={path}
      robots={checkout || m.status !== 'approved' ? 'noindex,nofollow' : 'index,follow'}
      type={checkout ? 'website' : 'product'}
      jsonLd={checkout || m.status !== 'approved' ? undefined : [productSchema({ name: m.title, description, path: publicPath, price: m.price, category }), breadcrumbSchema([{ name: 'Materials', path: '/materials' }, { name: m.title, path: publicPath }])]}
    />
    <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md">
      <button aria-label="Back" onClick={() => checkout ? navigate(publicPath) : navigate('/materials')} className="rounded-full p-1.5 hover:bg-muted"><ArrowLeft className="h-5 w-5" /></button>
      <h1 className="truncate text-sm font-semibold">{checkout ? `Buy ${m.title}` : m.title}</h1>
    </div>

    <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
      <article className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10"><BookOpen className="h-5 w-5 text-primary" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{category}</p>
            <h2 className="text-sm font-semibold leading-tight">{m.title}</h2>
            <p className="text-xs text-muted-foreground">{m.school} · Seller: {m.uploaderName}</p>
          </div>
          <span className="text-base font-bold text-primary">{formatNaira(m.price)}</span>
        </div>
        {m.description && <p className="mt-3 whitespace-pre-line text-xs text-foreground/80">{m.description}</p>}
        {!checkout && <Button className="mt-5 w-full" onClick={() => requireAuth(() => navigate(`${publicPath}/buy`), `${publicPath}/buy`, 'Log in or create a free account to buy this learning material. The PDF is delivered only after confirmed payment.')}>Buy Now</Button>}
      </article>

      {checkout && <>
        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 className="text-sm font-semibold">Payment Instructions</h2>
          <p className="text-xs text-muted-foreground">Transfer to the account below then upload your receipt.</p>
          <div className="divide-y divide-border rounded-lg border border-border bg-muted/40">
            {[
              { label: 'Bank Name', value: PLATFORM_BANK.bankName, key: 'bank' },
              { label: 'Account Number', value: PLATFORM_BANK.accountNumber, key: 'acct' },
              { label: 'Account Name', value: PLATFORM_BANK.accountName, key: 'name' },
              { label: 'Amount', value: formatNaira(m.price), key: 'amt' },
            ].map(row => <div key={row.key} className="flex items-center justify-between px-3 py-2.5">
              <div><p className="text-[10px] uppercase tracking-wider text-muted-foreground">{row.label}</p><p className="text-sm font-medium">{row.value}</p></div>
              <button aria-label={`Copy ${row.label}`} onClick={() => copy(row.value, row.key)} className="rounded-md p-1.5 text-muted-foreground hover:bg-background">
                {copied === row.key ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>)}
          </div>
          <PaymentNotice />
        </section>

        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 className="text-sm font-semibold">Upload Proof of Payment</h2>
          <input ref={fileRef} type="file" accept="image/*,application/pdf" onChange={(e) => setProof(e.target.files?.[0] ?? null)} className="hidden" />
          {proof ? <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs">
            <FileText className="h-4 w-4 text-primary" /> {proof.name}
            <button onClick={() => setProof(null)} className="ml-auto text-destructive">Remove</button>
          </div> : <button onClick={() => fileRef.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border py-6 text-xs text-muted-foreground hover:border-primary">
            <Upload className="h-5 w-5" /> Tap to upload receipt
          </button>}
          <button onClick={submit} disabled={!proof || submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Submitting…' : 'Submit for Confirmation'}
          </button>
        </section>
      </>}

      {!checkout && <p className="text-xs leading-relaxed text-muted-foreground">The downloadable file is protected. After purchase, open My Purchases to check confirmation and access your file.</p>}
      <ReviewsSection itemType="material" itemId={m.id} />
    </div>
  </main>;
}
