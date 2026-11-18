import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Eye, Printer, MonitorPlay } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { PAYMENT_LABELS, downloadExamFile } from '@/lib/examPrep';
import { storeOrderAccess, simulatorPath, JAMB_PDF_PRODUCT_ID, jambPdfPath } from '@/lib/storeAccess';
import { formatNaira } from '@/lib/data';
export default function StorePurchases() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [orders, setOrders] = useState<Tables<'exam_orders'>[]>([]);
  const [ents, setEnts] = useState<Tables<'exam_entitlements'>[]>([]);
  const [files, setFiles] = useState<Tables<'exam_files'>[]>([]);
  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('exam_orders').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('exam_entitlements').select('*').eq('user_id', user.id),
      supabase.from('exam_files').select('*').eq('status', 'published'),
    ]).then(([o,e,f]) => { setOrders(o.data ?? []); setEnts(e.data ?? []); setFiles(f.data ?? []); });
  }, [user]);
  const openFile = async (id: string, mode: 'download' | 'preview' | 'print') => {
    try { await downloadExamFile(id, mode); }
    catch (e) { toast({ title: 'Could not open PDF', description: e instanceof Error ? e.message : 'Please retry', variant: 'destructive' }); }
  };
  return <>{orders.map(o => {
    const active = storeOrderAccess(o, ents.find(e => e.order_id === o.id));
    const exams = ['JAMB', 'WAEC'].filter(exam => o.category?.includes(exam));
    return <article key={o.id} className="space-y-2 rounded-xl border border-border bg-card p-3">
      <div className="flex flex-wrap justify-between gap-2"><h3 className="text-sm font-semibold">{o.product_name}</h3><span className="text-xs font-semibold text-primary">{formatNaira(o.amount)}</span></div>
      <p className="text-xs text-muted-foreground">{o.category} · {o.product_kind === 'pdf_bundle' ? 'PDF' : 'CBT Simulator'} · {new Date(o.created_at).toLocaleDateString()} · {PAYMENT_LABELS[o.payment_status]}{active ? ' · Activated' : ''}</p>
      <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => navigate(`/exam-orders/${o.id}`)}>Order details</Button>
        {active && o.product_kind === 'cbt_subscription' && exams.map(exam => <Button key={exam} size="sm" onClick={() => navigate(simulatorPath(exam))}><MonitorPlay className="mr-1 h-4 w-4" />{exam} Practice Simulator</Button>)}
        {active && o.product_id === JAMB_PDF_PRODUCT_ID && <><Button size="sm" variant="outline" onClick={() => navigate(jambPdfPath())}><Eye className="mr-1 h-4 w-4" />Preview</Button><Button size="sm" onClick={() => navigate(jambPdfPath('download'))}><Download className="mr-1 h-4 w-4" />Download</Button><Button size="sm" variant="outline" onClick={() => navigate(jambPdfPath('print'))}><Printer className="mr-1 h-4 w-4" />Print</Button></>}
        {active && o.product_kind === 'pdf_bundle' && files.filter(f => f.product_id === o.product_id).map(f => <div key={f.id} className="flex flex-wrap items-center gap-2"><span className="text-xs">{f.title}</span><Button size="sm" variant="outline" onClick={() => openFile(f.id,'preview')}><Eye className="mr-1 h-4 w-4" />Preview</Button><Button size="sm" onClick={() => openFile(f.id,'download')}><Download className="mr-1 h-4 w-4" />Download</Button><Button size="sm" variant="outline" onClick={() => openFile(f.id,'print')}><Printer className="mr-1 h-4 w-4" />Print</Button></div>)}
      </div>
    </article>;
  })}</>;
}