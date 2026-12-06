import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Library } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { novelQuizRequest } from '@/lib/novelQuiz';
import { applicabilityLabel } from '@/lib/novels';
import { toUserMessage } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function Novels() {
  const navigate = useNavigate();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['novels-library'],
    queryFn: async () => {
      const { data: novels, error: e } = await supabase.from('jamb_novels')
        .select('id,title,author,exam_applicability,cover_path').eq('status', 'published').order('title');
      if (e) throw e;
      const covers = await Promise.all((novels ?? []).map(n => n.cover_path
        ? novelQuizRequest({ action: 'assets', novelId: n.id }).then(a => a.coverUrl ?? '').catch(() => '')
        : Promise.resolve('')));
      return (novels ?? []).map((n, i) => ({ ...n, coverUrl: covers[i] }));
    },
  });

  return <main className="mx-auto max-w-5xl space-y-5 px-4 pb-24 pt-6">
    <Button variant="ghost" size="sm" className="-ml-2" onClick={() => navigate('/exam-prep')}><ArrowLeft className="mr-1 h-4 w-4" />Store</Button>
    <div className="flex items-start gap-3"><Library className="mt-1 h-7 w-7 shrink-0 text-primary" /><div><h1 className="text-2xl font-bold text-foreground">Novels</h1><p className="mt-1 text-sm text-muted-foreground">Every literature text on CampusLink in one library. Each novel shows which examination it applies to.</p></div></div>
    {isLoading ? <p className="py-12 text-center text-sm text-muted-foreground">Loading the library…</p>
      : error ? <div role="alert" className="rounded-lg border border-destructive p-4 text-sm text-destructive"><p>{toUserMessage(error)}</p><Button variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>Try again</Button></div>
      : !data?.length ? <section className="rounded-xl border border-border bg-card p-8 text-center"><BookOpen className="mx-auto h-12 w-12 text-primary" /><h2 className="mt-4 text-lg font-semibold">No novels published yet</h2><p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Study materials will appear here after administrators add and verify them from authorised copies of each novel.</p></section>
      : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.map(n => <Link key={n.id} to={`/novels/${n.id}`} className="group flex gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <div className="flex h-28 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">{n.coverUrl ? <img src={n.coverUrl} alt={`Cover of ${n.title}`} className="h-full w-full object-contain" loading="lazy" /> : <BookOpen className="h-8 w-8 text-primary" />}</div>
          <div className="flex min-w-0 flex-1 flex-col">{applicabilityLabel(n.exam_applicability) && <Badge variant="secondary" className="w-fit">{applicabilityLabel(n.exam_applicability)}</Badge>}<h2 className="mt-2 font-semibold text-card-foreground">{n.title}</h2>{n.author && <p className="text-xs text-muted-foreground">{n.author}</p>}<span className="mt-auto inline-flex items-center pt-2 text-sm font-semibold text-primary">Study <ArrowRight className="ml-1 h-4 w-4" /></span></div>
        </Link>)}</div>}
  </main>;
}
