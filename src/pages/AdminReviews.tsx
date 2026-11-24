import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { mapReview, type Review } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Star, Check, X, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';

export default function AdminReviews() {
  const { toast } = useToast();
  const [items, setItems] = useState<Review[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  const load = async () => {
    const { data } = await fetchAdminRows((from, to) => supabase.from('reviews').select('*').order('created_at', { ascending: false }).order('id').range(from, to));
    setItems((data ?? []).map(mapReview));
  };
  useEffect(() => { load(); }, []);

  const setStatus = async (r: Review, status: 'approved' | 'rejected') => {
    const { error } = await supabase.from('reviews').update({ status }).eq('id', r.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    load();
  };
  const del = async (id: string) => {
    if (!confirm('Delete review?')) return;
    await supabase.from('reviews').delete().eq('id', id);
    load();
  };

  const filtered = filter === 'all' ? items : items.filter((r) => r.status === filter);

  const list = useAdminList(filtered, { scope: filter, search: r => [r.id, r.userName, r.itemId, r.comment], date: r => r.createdAt, fields: [{ key: 'type', label: 'Item type', get: r => r.itemType }, { key: 'rating', label: 'Rating', get: r => r.rating }] });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Reviews moderation</h1>
        <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((k) => (
            <button key={k} onClick={() => setFilter(k)} className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${filter === k ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>{k}</button>
          ))}
        </div>
      </div>
      <AdminFilterBar list={list} />
      <div className="space-y-3">
        {list.total === 0 ? <p className="text-sm text-muted-foreground">No reviews.</p> :
          list.items.map((r) => (
            <div key={r.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{r.userName}</span>
                  <div className="flex">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`h-3.5 w-3.5 ${i < r.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`} />
                    ))}
                  </div>
                </div>
                <Badge className="capitalize text-[10px]">{r.status}</Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">{r.itemType.replace('_', ' ')} · item {r.itemId.slice(0, 8)} · {new Date(r.createdAt).toLocaleString()}</p>
              {r.comment && <p className="text-xs">{r.comment}</p>}
              <div className="flex gap-2 pt-1">
                {r.status !== 'approved' && <Button size="sm" variant="outline" className="text-success" onClick={() => setStatus(r, 'approved')}><Check className="mr-1 h-3.5 w-3.5" /> Approve</Button>}
                {r.status !== 'rejected' && <Button size="sm" variant="outline" className="text-destructive" onClick={() => setStatus(r, 'rejected')}><X className="mr-1 h-3.5 w-3.5" /> Reject</Button>}
                <Button size="sm" variant="outline" onClick={() => del(r.id)}><Trash2 className="mr-1 h-3.5 w-3.5" /> Delete</Button>
              </div>
            </div>
          ))
        }
      </div>
      <AdminPagination list={list} />
    </div>
  );
}
