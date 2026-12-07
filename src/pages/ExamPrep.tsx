import SectionIllustration from '@/components/illustrations/SectionIllustration';
import { StoreArt, CbtTimerIcon, CbtChecklistIcon, PdfBadgeIcon } from '@/components/illustrations/Art';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, ChartNoAxesColumnIncreasing, GraduationCap, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira } from '@/lib/data';
import { toUserMessage } from '@/lib/errors';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { storeOrderAccess, simulatorPath, JAMB_PDF_PRODUCT_ID } from '@/lib/storeAccess';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import Seo from '@/components/Seo';
import { absoluteSiteUrl } from '@/lib/seo';

type Exam = 'JAMB' | 'WAEC';

export default function ExamPrep({ exam }: { exam?: Exam }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const requireAuth = useRequireAuth();
  const [orders, setOrders] = useState<Tables<'exam_orders'>[]>([]);
  const [ents, setEnts] = useState<Tables<'exam_entitlements'>[]>([]);
  const [ready, setReady] = useState<string[]>([]);
  const { toast } = useToast();
  const [products, setProducts] = useState<Tables<'exam_products'>[]>([]);
  const [loading, setLoading] = useState(!!exam);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!exam) { setLoading(false); return; }
    let active = true;
    setLoading(true);
    (async () => {
      const [productResult, readyResult] = await Promise.all([
        supabase.from('public_store_products').select('*').eq('store_exam', exam).order('sort_order'),
        supabase.rpc('store_ready_products'),
      ]);
      if (!active) return;
      if (productResult.error || readyResult.error) toast({ title: 'Could not load Store', variant: 'destructive' });
      setProducts((productResult.data ?? []) as unknown as Tables<'exam_products'>[]);
      setReady(readyResult.data ?? []);
      if (user) {
        const [orderResult, entitlementResult] = await Promise.all([
          supabase.from('exam_orders').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('exam_entitlements').select('*').eq('user_id', user.id),
        ]);
        if (!active) return;
        if (orderResult.error || entitlementResult.error) toast({ title: 'Could not load your purchase access', variant: 'destructive' });
        setOrders(orderResult.data ?? []);
        setEnts(entitlementResult.data ?? []);
      } else {
        setOrders([]);
        setEnts([]);
      }
      setLoading(false);
    })();
    return () => { active = false; };
  }, [user, exam]);

  const buy = async (id: string) => {
    setBusy(id);
    const { data, error } = await supabase.rpc('create_exam_order', { _product_id: id });
    setBusy(null);
    if (error || !data) return toast({ title: 'Could not create order', description: toUserMessage(error), variant: 'destructive' });
    navigate(`/exam-orders/${(data as { id: string }).id}`);
  };

  if (!exam) {
    const entries: { key: string; badge: string; path: string; title: string; description: string; art: React.ReactNode }[] = [
      { key: 'jamb', badge: 'JAMB', path: '/exam-prep/jamb', title: 'JAMB Preparation', description: 'Prepare for your UTME with CBT practice, past questions and progress tracking.', art: <CbtTimerIcon /> },
      { key: 'waec', badge: 'WAEC', path: '/exam-prep/waec', title: 'WAEC Preparation', description: 'Explore WAEC preparation packages and track your learning progress.', art: <CbtChecklistIcon /> },
      { key: 'novels', badge: 'Library', path: '/novels', title: 'Novels', description: 'A central literature library with chapter summaries, characters, themes and quizzes for JAMB and WAEC texts.', art: <BookOpen className="h-10 w-10 text-primary" /> },
    ];
    return <main className="min-h-screen space-y-5 px-4 pb-24 pt-6">
      <Seo title="JAMB & WAEC Exam Preparation Store" description="Explore CampusLink JAMB and WAEC CBT practice, past-question PDF packages and the student literature library. Log in to purchase or study." path="/exam-prep" />
      <div className="flex items-center gap-2"><GraduationCap className="h-6 w-6 text-primary" /><h1 className="text-xl font-bold text-foreground">Store</h1></div>
      <SectionIllustration className="mx-0 mt-0" text="Choose an examination or open the literature library."><StoreArt /></SectionIllustration>
      <div className="grid gap-4 md:grid-cols-3">
        {entries.map(entry => <button key={entry.key} type="button" onClick={() => entry.path === '/novels' ? requireAuth(() => navigate(entry.path), entry.path, 'Log in or create a free account to open the private literature study centre.') : navigate(entry.path)} className="group rounded-xl border border-border bg-card p-5 text-left shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring hover:border-primary">
          <div className="flex items-start justify-between gap-4"><div>{entry.art}<h2 className="mt-3 text-xl font-bold text-card-foreground">{entry.title}</h2><p className="mt-2 text-sm text-muted-foreground">{entry.description}</p></div><span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-bold text-primary">{entry.badge}</span></div>
          <span className="mt-5 inline-flex items-center text-sm font-semibold text-primary">Explore <ArrowRight className="ml-1 h-4 w-4" /></span>
        </button>)}
      </div>
      <Button variant="link" className="px-0" onClick={() => requireAuth(() => navigate('/my-purchases'), '/my-purchases', 'Log in to view your private purchases and confirmed downloads.')}>My Purchases</Button>
    </main>;
  }

  const renderProduct = (p: Tables<'exam_products'>) => {
    const activeOrder = orders.find(o => o.product_id === p.id && storeOrderAccess(o, ents.find(e => e.order_id === o.id)));
    const pending = orders.find(o => o.product_id === p.id && ['awaiting_payment', 'receipt_submitted', 'rejected', 'confirmed'].includes(o.payment_status));
    const available = ready.includes(p.id);
    const isWaecCbt = p.kind === 'cbt_subscription' && exam === 'WAEC';
    const title = exam === 'JAMB' ? (p.kind === 'cbt_subscription' ? 'JAMB CBT Practice' : 'JAMB PDF Past Questions') : p.name;
    const description = exam === 'JAMB'
      ? p.kind === 'cbt_subscription' ? 'Practise objective questions and test your readiness for the JAMB examination.' : 'Access downloadable JAMB past-question practice materials.'
      : p.description;
    const productPath = `/store/${p.id}`;
    const action = () => activeOrder ? navigate(p.kind === 'cbt_subscription' ? simulatorPath(exam) : '/my-purchases') : pending ? navigate(`/exam-orders/${pending.id}`) : requireAuth(() => void buy(p.id), productPath, `Log in or create a free account to buy ${title}. Access is granted only after confirmed payment.`);
    return <article key={p.id} className="flex flex-col rounded-xl border border-border bg-card p-4">
      {p.kind === 'cbt_subscription' ? (exam === 'WAEC' ? <CbtChecklistIcon /> : <CbtTimerIcon />) : <PdfBadgeIcon letter={exam === 'WAEC' ? 'W' : 'J'} />}
      <button onClick={() => navigate(productPath)} className="mt-2 text-left text-sm font-semibold text-card-foreground hover:text-primary">{title}</button>
      {isWaecCbt && <span className="mt-1 inline-flex w-fit rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">Coming Soon</span>}
      {exam === 'JAMB' && <p className="mt-1 text-xs font-medium text-muted-foreground">Questions Covered: 2025–2026</p>}
      {description && <p className="mt-1 flex-1 text-xs text-muted-foreground">{description}</p>}
      {isWaecCbt && <p className="mt-1 text-xs text-muted-foreground">CBT Simulator is not available yet.</p>}
      <div className="mt-3 flex items-center justify-between"><span className="text-lg font-bold text-primary">{formatNaira(p.price)}</span>{p.kind === 'cbt_subscription' && <span className="text-[11px] text-muted-foreground">{p.duration_months ?? 12} months</span>}</div>
      {activeOrder && <span className="mt-2 text-xs font-semibold text-success">Activated</span>}
      {p.id === JAMB_PDF_PRODUCT_ID && available && !activeOrder && <span className="mt-2 text-xs font-semibold text-success">Available</span>}
      {!available && p.kind !== 'cbt_subscription' && <p className="mt-2 text-xs text-muted-foreground">Coming soon — PDF files are not available yet.</p>}
      <Button variant="link" className="mt-2 h-auto justify-start px-0 text-xs" onClick={() => navigate(productPath)}>View product details</Button>
      <Button size="sm" className="mt-3" disabled={busy === p.id || (!available && !activeOrder && !pending)} onClick={action}>
        {busy === p.id ? 'Creating order…' : activeOrder ? p.kind === 'cbt_subscription' ? 'Practice Simulator' : 'My Purchases' : pending ? pending.payment_status === 'rejected' ? 'Payment rejected — review' : 'Pending' : available ? 'Buy now' : 'Coming soon'}
      </Button>
    </article>;
  };

  const freeCards = [
    { key: 'progress', title: 'My Progress', description: `Track your scores and learning progress across your ${exam} practice sessions.`, icon: ChartNoAxesColumnIncreasing, action: 'View Progress', path: `/${exam.toLowerCase()}/progress` },
  ];
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: products.map((product, index) => ({ '@type': 'ListItem', position: index + 1, url: absoluteSiteUrl(`/store/${product.id}`), name: product.name })),
  };

  return <main className="min-h-screen space-y-4 px-4 pb-24 pt-6">
    <Seo title={`${exam} Preparation Packages`} description={exam === 'JAMB' ? 'Explore JAMB CBT practice and downloadable past-question PDFs for 2025–2026 on CampusLink. Log in to purchase or track progress.' : 'Explore WAEC CBT practice and past-question PDF packages on CampusLink. Log in to purchase or track progress.'} path={`/exam-prep/${exam.toLowerCase()}`} jsonLd={itemList} />
    <Button variant="ghost" size="sm" className="-ml-2" onClick={() => navigate('/exam-prep')}><ArrowLeft className="mr-1 h-4 w-4" />Store</Button>
    <div><h1 className="text-xl font-bold text-foreground">{exam} Preparation</h1><p className="mt-1 text-sm text-muted-foreground">{exam === 'JAMB' ? 'Practice, study and track your UTME preparation.' : 'Explore available WAEC preparation packages.'}</p></div>
    <Button variant="link" className="px-0" onClick={() => requireAuth(() => navigate('/my-purchases'), '/my-purchases', 'Log in to view your private purchases and confirmed downloads.')}>My Purchases</Button>
    {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /> : <div className="grid gap-4 md:grid-cols-2">
      {products.map(renderProduct)}
      {freeCards.map(card => <button key={card.key} type="button" onClick={() => requireAuth(() => navigate(card.path), card.path, `Log in to view your private ${exam} learning progress.`)} className="flex flex-col rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <card.icon className="h-10 w-10 text-primary" /><span className="mt-2 text-sm font-semibold text-card-foreground">{card.title}</span><span className="mt-1 flex-1 text-xs text-muted-foreground">{card.description}</span><span className="mt-3 text-xs font-semibold text-success">Free for registered users</span><span className="mt-3 inline-flex items-center text-sm font-semibold text-primary">{card.action}<ArrowRight className="ml-1 h-4 w-4" /></span>
      </button>)}
      {products.length === 0 && !freeCards.length && <p className="text-sm text-muted-foreground">No products available yet.</p>}
    </div>}
  </main>;
}
