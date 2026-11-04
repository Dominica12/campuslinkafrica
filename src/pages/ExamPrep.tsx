import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Loader2, MonitorPlay, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira } from '@/lib/data';
import { toUserMessage } from '@/lib/errors';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';

export default function ExamPrep() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [products, setProducts] = useState<Tables<'exam_products'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('exam_products').select('*').eq('active', true).order('sort_order').then(({ data }) => {
      setProducts(data ?? []); setLoading(false);
    });
  }, []);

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
        <h1 className="text-xl font-bold text-foreground">Exam Preparation</h1>
      </div>
      <p className="text-sm text-muted-foreground">Past question PDFs and CBT practice for JAMB, WAEC, NECO and Junior WAEC (BECE). Each product is bought separately.</p>
      <Button variant="outline" onClick={() => navigate('/jamb-practice')}><MonitorPlay className="mr-2 h-4 w-4" />JAMB 2025 Practice Preview</Button>
      <Button variant="outline" onClick={() => navigate('/jamb-practice?exam=WAEC')}><MonitorPlay className="mr-2 h-4 w-4" />WAEC Practice Preview</Button>
      <button onClick={() => navigate('/exam-orders')} className="text-xs font-semibold text-primary underline">View my exam orders</button>
      {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /> : (
        <div className="grid gap-3 md:grid-cols-3">
          {products.map((p) => {
            const Icon = p.kind === 'cbt_subscription' ? MonitorPlay : FileText;
            return (
              <div key={p.id} className="flex flex-col rounded-xl border border-border bg-card p-4">
                <Icon className="h-6 w-6 text-primary" />
                <h2 className="mt-2 text-sm font-semibold text-card-foreground">{p.name}</h2>
                {p.description && <p className="mt-1 flex-1 text-xs text-muted-foreground">{p.description}</p>}
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-lg font-bold text-primary">{formatNaira(p.price)}</span>
                  {p.kind === 'cbt_subscription' && <span className="text-[11px] text-muted-foreground">{p.duration_months ?? 12} months</span>}
                </div>
                {p.kind === 'cbt_subscription' && <p className="mt-1 text-[11px] text-muted-foreground">The practice simulator is coming soon. Access starts once it launches and your payment is confirmed.</p>}
                <button disabled={busy === p.id} onClick={() => buy(p.id)} className="mt-3 rounded-lg bg-primary py-2 text-xs font-semibold text-primary-foreground disabled:opacity-60">
                  {busy === p.id ? 'Creating order…' : 'Buy now'}
                </button>
              </div>
            );
          })}
          {products.length === 0 && <p className="text-sm text-muted-foreground">No products available yet.</p>}
        </div>
      )}
    </div>
  );
}
