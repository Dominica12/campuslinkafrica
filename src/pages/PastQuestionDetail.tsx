import { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, FileText, Loader2, School, User } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import Seo from '@/components/Seo';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira, mapPQ, type PastQuestion } from '@/lib/data';
import { breadcrumbSchema, productSchema, truncateDescription } from '@/lib/seo';
import { useRequireAuth } from '@/hooks/useRequireAuth';

export default function PastQuestionDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();
  const [item, setItem] = useState<PastQuestion | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase.from('public_past_questions').select('*').eq('id', id).maybeSingle().then(({ data }) => {
      if (!active) return;
      setItem(data ? mapPQ(data) : null);
      setLoading(false);
    });
    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  if (!item) return <main className="flex min-h-screen items-center justify-center px-4"><Seo title="Past Question Unavailable" description="This past-question product is not approved or available." path={`/past-questions/${id}`} robots="noindex,nofollow" /><p className="text-sm text-muted-foreground">This past question is not available.</p></main>;

  const path = `/past-questions/${item.id}`;
  const description = truncateDescription(`${item.course} past questions for ${item.school}, academic year ${item.year}. View product information and log in to purchase the protected PDF.`);
  return <main className="min-h-screen pb-24">
    <Seo title={`${item.course} ${item.year} Past Questions — ${item.school}`} description={description} path={path} type="product" jsonLd={[productSchema({ name: `${item.course} ${item.year} Past Questions`, description, path, price: item.price, category: 'Past Questions' }), breadcrumbSchema([{ name: 'Past Questions', path: '/past-questions' }, { name: item.course, path }])]} />
    <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md">
      <button aria-label="Back to past questions" onClick={() => navigate('/past-questions')} className="rounded-full p-1.5 hover:bg-muted"><ArrowLeft className="h-5 w-5" /></button>
      <h1 className="truncate text-sm font-semibold">{item.course}</h1>
    </div>
    <div className="mx-auto max-w-2xl px-4 pt-6">
      <article className="rounded-xl border border-border bg-card p-5">
        <FileText className="h-10 w-10 text-primary" />
        <h2 className="mt-4 text-xl font-bold text-card-foreground">{item.course}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Approved {item.year} past-question PDF shared by a fellow student. Purchase requires an account and admin confirmation of payment.</p>
        <div className="mt-5 space-y-3 text-sm text-muted-foreground">
          <p className="flex items-center gap-2"><School className="h-4 w-4" />{item.school}</p>
          <p className="flex items-center gap-2"><Calendar className="h-4 w-4" />Academic year: {item.year}</p>
          <p className="flex items-center gap-2"><User className="h-4 w-4" />Uploaded by {item.uploaderName}</p>
        </div>
        <div className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-5">
          <span className="text-2xl font-bold text-primary">{formatNaira(item.price)}</span>
          <Button onClick={() => requireAuth(() => navigate(`/buy/${item.id}`), `/buy/${item.id}`, 'Log in or create a free account to buy this past question. The PDF is delivered only after confirmed payment.')}>Buy Now</Button>
        </div>
      </article>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">The downloadable file is never publicly accessible. After purchase, open My Purchases to check confirmation and access your file.</p>
    </div>
  </main>;
}
