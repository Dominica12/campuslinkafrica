import { useEffect, useState } from 'react';
import { ArrowLeft, GraduationCap, Loader2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import Seo from '@/components/Seo';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira } from '@/lib/data';
import { toUserMessage } from '@/lib/errors';
import { breadcrumbSchema, productSchema, truncateDescription } from '@/lib/seo';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';

export default function StoreProductDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();
  const { toast } = useToast();
  const [product, setProduct] = useState<Tables<'exam_products'> | null>(null);
  const [available, setAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from('public_store_products').select('*').eq('id', id).maybeSingle(),
      supabase.rpc('store_ready_products'),
    ]).then(([productResult, readyResult]) => {
      if (!active) return;
      setProduct((productResult.data ?? null) as unknown as Tables<'exam_products'> | null);
      setAvailable((readyResult.data ?? []).includes(id));
      setLoading(false);
    });
    return () => { active = false; };
  }, [id]);

  const buy = async () => {
    if (!product) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('create_exam_order', { _product_id: product.id });
    setBusy(false);
    if (error || !data) {
      toast({ title: 'Could not create order', description: toUserMessage(error), variant: 'destructive' });
      return;
    }
    navigate(`/exam-orders/${(data as { id: string }).id}`);
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  if (!product) return <main className="flex min-h-screen items-center justify-center px-4"><Seo title="Store Product Unavailable" description="This CampusLink Store product is not active." path={`/store/${id}`} robots="noindex,nofollow" /><p className="text-sm text-muted-foreground">This Store product is not available.</p></main>;

  const exam = product.store_exam === 'WAEC' ? 'WAEC' : 'JAMB';
  const title = exam === 'JAMB' ? (product.kind === 'cbt_subscription' ? 'JAMB CBT Practice' : 'JAMB PDF Past Questions') : product.name;
  const path = `/store/${product.id}`;
  const description = truncateDescription(product.description || `${title} for Nigerian students on CampusLink.`);
  return <main className="min-h-screen pb-24">
    <Seo title={`${title} — CampusLink Store`} description={description} path={path} robots={available ? 'index,follow' : 'noindex,nofollow'} type="product" jsonLd={available ? [productSchema({ name: title, description, path, price: product.price, category: `${exam} Preparation` }), breadcrumbSchema([{ name: 'Store', path: '/exam-prep' }, { name: title, path }])] : undefined} />
    <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md">
      <button aria-label="Back to Store" onClick={() => navigate(`/exam-prep/${exam.toLowerCase()}`)} className="rounded-full p-1.5 hover:bg-muted"><ArrowLeft className="h-5 w-5" /></button>
      <h1 className="truncate text-sm font-semibold">{title}</h1>
    </div>
    <div className="mx-auto max-w-2xl px-4 pt-6">
      <article className="rounded-xl border border-border bg-card p-5">
        <GraduationCap className="h-10 w-10 text-primary" />
        <span className="mt-4 inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{exam}</span>
        <h2 className="mt-3 text-xl font-bold text-card-foreground">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        {product.kind === 'cbt_subscription' && <p className="mt-3 text-xs text-muted-foreground">Access duration: {product.duration_months ?? 12} months after confirmed payment.</p>}
        {!available && <p className="mt-3 rounded-lg bg-muted p-3 text-xs text-muted-foreground">Coming soon — this product is not currently available for purchase.</p>}
        <div className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-5">
          <span className="text-2xl font-bold text-primary">{formatNaira(product.price)}</span>
          <Button disabled={!available || busy} onClick={() => requireAuth(() => void buy(), path, `Log in or create a free account to buy ${title}. Access is granted only after confirmed payment.`)}>{busy ? 'Creating order…' : available ? 'Buy Now' : 'Coming Soon'}</Button>
        </div>
      </article>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Your orders, payment receipts, entitlements and learning progress remain private to your account.</p>
    </div>
  </main>;
}
