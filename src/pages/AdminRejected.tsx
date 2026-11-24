import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { RotateCcw, Home, Users, FileText, BookOpen } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';
import { REFUND_LABELS } from '@/lib/listingRefunds';

type Kind = 'accommodation' | 'roommate' | 'past_question' | 'material';
interface Row { id: string; kind: Kind; title: string; school: string; reason: string | null; rejectedAt: string | null; ownerId: string; refund?: string }

const kindMeta: Record<Kind, { label: string; icon: React.ElementType; table: 'listings' | 'past_questions' | 'materials' }> = {
  accommodation: { label: 'Accommodation', icon: Home, table: 'listings' },
  roommate: { label: 'Roommate', icon: Users, table: 'listings' },
  past_question: { label: 'Past Question', icon: FileText, table: 'past_questions' },
  material: { label: 'Material', icon: BookOpen, table: 'materials' },
};

export default function AdminRejected() {
  const { toast } = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [tab, setTab] = useState<'all' | Kind>('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [l, pq, m] = await Promise.all([
      fetchAdminRows((from, to) => supabase.from('listings').select('id,type,title,school,rejection_reason,rejected_at,user_id,refund_status').eq('status', 'rejected').order('id').range(from, to)),
      fetchAdminRows((from, to) => supabase.from('past_questions').select('id,course,year,school,rejected_reason,rejected_at,user_id').eq('status', 'rejected').order('id').range(from, to)),
      fetchAdminRows((from, to) => supabase.from('materials').select('id,title,school,rejection_reason,rejected_at,user_id').eq('status', 'rejected').order('id').range(from, to)),
    ]);
    const all: Row[] = [
      ...(l.data ?? []).map((x) => ({ id: x.id, kind: (x.type === 'roommate' ? 'roommate' : 'accommodation') as Kind, title: x.title, school: x.school, reason: x.rejection_reason, rejectedAt: x.rejected_at, ownerId: x.user_id, refund: (x as { refund_status?: string }).refund_status })),
      ...(pq.data ?? []).map((x) => ({ id: x.id, kind: 'past_question' as Kind, title: `${x.course} (${x.year})`, school: x.school, reason: x.rejected_reason, rejectedAt: x.rejected_at, ownerId: x.user_id })),
      ...(m.data ?? []).map((x) => ({ id: x.id, kind: 'material' as Kind, title: x.title, school: x.school, reason: x.rejection_reason, rejectedAt: x.rejected_at, ownerId: x.user_id })),
    ].sort((a, b) => (b.rejectedAt ?? '').localeCompare(a.rejectedAt ?? ''));
    setRows(all);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const restore = async (r: Row) => {
    if (!confirm(`Move "${r.title}" back to pending review?`)) return;
    const table = kindMeta[r.kind].table;
    const { error } = await supabase.from(table).update({ status: 'pending' }).eq('id', r.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Moved back to pending review' });
    load();
  };

  const shown = tab === 'all' ? rows : rows.filter((r) => r.kind === tab);
  const count = (k: Kind) => rows.filter((r) => r.kind === k).length;

  const list = useAdminList(shown, { scope: tab, search: r => [r.id, r.title, r.school, r.reason, r.ownerId], date: r => r.rejectedAt, fields: [{ key: 'school', label: 'Institution', get: r => r.school }, { key: 'refund', label: 'Refund status', get: r => r.refund }] });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Rejected Uploads</h1>
        <p className="text-sm text-muted-foreground">{rows.length} rejected item{rows.length === 1 ? '' : 's'} across all upload types</p>
      </div>
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="all">All ({rows.length})</TabsTrigger>
          {(Object.keys(kindMeta) as Kind[]).map((k) => (
            <TabsTrigger key={k} value={k}>{kindMeta[k].label} ({count(k)})</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <AdminFilterBar list={list} />
      <div className="space-y-3">
        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {!loading && list.total === 0 && <p className="rounded-lg border border-border bg-card py-10 text-center text-sm text-muted-foreground">No rejected uploads</p>}
        {list.items.map((r) => {
          const Icon = kindMeta[r.kind].icon;
          return (
            <div key={`${r.kind}-${r.id}`} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold text-destructive">
                  <Icon className="h-3 w-3" /> {kindMeta[r.kind].label}
                </span>
                <p className="font-medium text-foreground">{r.title}</p>
                <p className="text-xs text-muted-foreground">{r.school}{r.rejectedAt ? ` · Rejected ${format(new Date(r.rejectedAt), 'PP p')}` : ''}</p>
                <p className="text-xs text-foreground"><span className="text-muted-foreground">Reason:</span> {r.reason || '—'}</p>
                {r.refund && r.refund !== 'none' && <p className="text-xs"><span className="text-muted-foreground">Refund:</span> {REFUND_LABELS[r.refund] ?? r.refund}</p>}
              </div>
              <Button size="sm" variant="outline" className="shrink-0 gap-1" onClick={() => restore(r)}>
                <RotateCcw className="h-3.5 w-3.5" /> Back to review
              </Button>
            </div>
          );
        })}
      </div>
      <AdminPagination list={list} />
    </div>
  );
}
