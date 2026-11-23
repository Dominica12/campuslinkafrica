import SectionIllustration from '@/components/illustrations/SectionIllustration';
import { StoreArt, CbtTimerIcon, CbtChecklistIcon, PdfBadgeIcon } from '@/components/illustrations/Art';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira } from '@/lib/data';
import { toUserMessage } from '@/lib/errors';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { storeOrderAccess, simulatorPath, JAMB_PDF_PRODUCT_ID } from '@/lib/storeAccess';

export default function ExamPrep() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Tables<'exam_orders'>[]>([]);
  const [ents, setEnts] = useState<Tables<'exam_entitlements'>[]>([]);
  const [ready, setReady] = useState<string[]>([]);
  const { toast } = useToast();
  const [products, setProducts] = useState<Tables<'exam_products'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('exam_products').select('*').eq('active', true).not('store_exam', 'is', null).order('sort_order'),
      supabase.from('exam_orders').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('exam_entitlements').select('*').eq('user_id', user.id),
      supabase.rpc('store_ready_products'),
    ]).then(([p,o,e,r]) => {
      if (p.error || o.error || e.error || r.error) toast({ title: 'Could not load Store', variant: 'destructive' });
      setProducts(p.data ?? []); setOrders(o.data ?? []); setEnts(e.data ?? []); setReady(r.data ?? []); setLoading(false);
    });
  }, [user]);

  const buy = async (id: string) => {
    setBusy(id);
    const { data, error } = await supabase.rpc('create_exam_order', { _product_id: id });
    setBusy(null);
    if (error || !data) return toast({ title: 'Could not create order', description: toUserMessage(error), variant: 'destructive' });
    navigate(`/exam-orders/${(data as { id: string }).id}`);
  };

  return (
    <div className="min-h-screen pb-24 px-4 pt-6 space-y-4">
      <div className="flex items-center gap-2">
        <GraduationCap className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-bold text-foreground">Store</h1>
      </div>
      <SectionIllustration className="mx-0 mt-0" text="Independent JAMB and WAEC packages. Each package is purchased separately."><StoreArt /></SectionIllustration>
      <Button variant="link" onClick={() => navigate('/my-purchases')}>My Purchases</Button>
      {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /> : (
        <div className="grid gap-3 md:grid-cols-3">
          {products.map((p) => {
            const activeOrder = orders.find(o => o.product_id === p.id && storeOrderAccess(o, ents.find(e => e.order_id === o.id)));
            const pending = orders.find(o => o.product_id === p.id && ['awaiting_payment','receipt_submitted','rejected','confirmed'].includes(o.payment_status));
            const available = ready.includes(p.id);
            const exam = (p.store_exam ?? '').toLowerCase();
            const isWaecCbt = p.kind === 'cbt_subscription' && exam === 'waec';
            const isJamb = exam === 'jamb';
            return (
              <div key={p.id} className="flex flex-col rounded-xl border border-border bg-card p-4">
                {p.kind === 'cbt_subscription' ? (exam === 'waec' ? <CbtChecklistIcon /> : <CbtTimerIcon />) : <PdfBadgeIcon letter={exam === 'waec' ? 'W' : 'J'} />}
                <h2 className="mt-2 text-sm font-semibold text-card-foreground">{p.name}</h2>
                {isWaecCbt && <span className="mt-1 inline-flex w-fit rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">Coming Soon</span>}
                {isJamb && <p className="mt-1 text-xs font-medium text-muted-foreground">Questions Covered: 2025–2026</p>}
                {p.description && <p className="mt-1 flex-1 text-xs text-muted-foreground">{p.description}</p>}
                {isWaecCbt && <p className="mt-1 text-xs text-muted-foreground">CBT Simulator is not available yet.</p>}
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-lg font-bold text-primary">{formatNaira(p.price)}</span>
                  {p.kind === 'cbt_subscription' && <span className="text-[11px] text-muted-foreground">{p.duration_months ?? 12} months</span>}
                </div>
                {activeOrder && <span className="mt-2 text-xs font-semibold text-success">Activated</span>}
                {p.id === JAMB_PDF_PRODUCT_ID && available && !activeOrder && <span className="mt-2 text-xs font-semibold text-success">Available</span>}
                {!available && p.kind !== 'cbt_subscription' && <p className="mt-2 text-xs text-muted-foreground">Coming soon — PDF files are not available yet.</p>}
                <Button size="sm" className="mt-3" disabled={busy === p.id || (!available && !activeOrder && !pending)} onClick={() => activeOrder ? navigate(p.kind === 'cbt_subscription' ? simulatorPath(p.store_exam ?? 'JAMB') : '/my-purchases') : pending ? navigate(`/exam-orders/${pending.id}`) : buy(p.id)}>
                  {busy === p.id ? 'Creating order…' : activeOrder ? p.kind === 'cbt_subscription' ? 'Practice Simulator' : 'My Purchases' : pending ? pending.payment_status === 'rejected' ? 'Payment rejected — review' : 'Pending' : available ? 'Buy now' : 'Coming soon'}
                </Button>
              </div>
            );
          })}
          {products.length === 0 && <p className="text-sm text-muted-foreground">No products available yet.</p>}
        </div>
      )}
    </div>
  );
}
