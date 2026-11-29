import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { mapSupportTicket, type SupportTicket } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';
import { notify } from '@/lib/notifications';
import { Trash2, Reply, CheckCircle } from 'lucide-react';

type Tracking = { assigned: string | null; replied: string | null; updated: string | null; at: string | null };

function SupportHandling({ id, rows }: { id: string; rows: Record<string, Tracking> }) {
  const t = rows[id];
  if (!t || (!t.assigned && !t.updated)) return <p className="text-[11px] text-muted-foreground">Assigned Admin: Unassigned</p>;
  return (
    <div className="grid gap-x-4 gap-y-0.5 text-[11px] text-muted-foreground sm:grid-cols-2">
      <span>Assigned Admin: <b className="text-foreground">{t.assigned || '—'}</b></span>
      <span>Last Replied By: <b className="text-foreground">{t.replied || '—'}</b></span>
      <span>Last Updated By: <b className="text-foreground">{t.updated || '—'}</b></span>
      <span>Last Activity: {t.at ? new Date(t.at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}</span>
    </div>
  );
}

export default function AdminSupport() {
  const { toast } = useToast();
  const [items, setItems] = useState<SupportTicket[]>([]);
  const [replyTo, setReplyTo] = useState<SupportTicket | null>(null);
  const [reply, setReply] = useState('');
  const [tracking, setTracking] = useState<Record<string, Tracking>>({});

  const load = async () => {
    const { data } = await fetchAdminRows((from, to) => supabase.from('support_tickets').select('*').order('created_at', { ascending: false }).order('id').range(from, to));
    setItems((data ?? []).map(mapSupportTicket));
    setTracking(Object.fromEntries((data ?? []).map((r) => [r.id, { assigned: r.assigned_admin_name, replied: r.last_replied_by_name, updated: r.last_updated_by_name, at: r.last_activity_at }])));
  };
  useEffect(() => { load(); }, []);

  const send = async () => {
    if (!replyTo || !reply.trim()) return;
    const { error } = await supabase.from('support_tickets').update({
      admin_reply: reply.trim(), replied_at: new Date().toISOString(), status: 'replied',
    }).eq('id', replyTo.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    await notify({ userId: replyTo.userId, type: 'support_reply', title: 'Support replied to your ticket', body: replyTo.subject, link: '/support' });
    setReplyTo(null); setReply('');
    toast({ title: 'Reply sent' });
    load();
  };

  const resolve = async (t: SupportTicket) => {
    await supabase.from('support_tickets').update({ status: 'resolved' }).eq('id', t.id);
    load();
  };

  const del = async (id: string) => {
    if (!confirm('Delete this ticket?')) return;
    await supabase.from('support_tickets').delete().eq('id', id);
    load();
  };

  const list = useAdminList(items, { search: t => [t.id, t.subject, t.userName, t.userEmail, t.message], date: t => t.createdAt, fields: [{ key: 'status', label: 'Status', get: t => t.status }, { key: 'category', label: 'Category', get: t => t.category }] });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Support Center</h1>
      <AdminFilterBar list={list} />
      <div className="space-y-3">
        {list.total === 0 ? <p className="text-sm text-muted-foreground">No tickets yet.</p> :
          list.items.map((t) => (
            <div key={t.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">{t.subject}</h3>
                  <p className="text-[11px] text-muted-foreground">{t.userName} · {t.userEmail} · {new Date(t.createdAt).toLocaleString()}</p>
                </div>
                <Badge className="capitalize text-[10px]">{t.status}</Badge>
              </div>
              <SupportHandling id={t.id} rows={tracking} />
              <p className="text-xs text-foreground/80 whitespace-pre-line">{t.message}</p>
              {t.adminReply && <div className="rounded bg-primary/5 p-2 text-xs"><span className="font-semibold">Your reply:</span> {t.adminReply}</div>}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button size="sm" variant="outline" onClick={() => { setReplyTo(t); setReply(t.adminReply || ''); }}><Reply className="mr-1 h-3.5 w-3.5" /> Reply</Button>
                {t.status !== 'resolved' && <Button size="sm" variant="outline" onClick={() => resolve(t)}><CheckCircle className="mr-1 h-3.5 w-3.5" /> Resolve</Button>}
                <Button size="sm" variant="outline" className="text-destructive" onClick={() => del(t.id)}><Trash2 className="mr-1 h-3.5 w-3.5" /> Delete</Button>
              </div>
            </div>
          ))
        }
      </div>

      <AdminPagination list={list} />

      <Dialog open={!!replyTo} onOpenChange={(o) => !o && setReplyTo(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reply to {replyTo?.userName}</DialogTitle></DialogHeader>
          <Textarea rows={6} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type your reply…" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplyTo(null)}>Cancel</Button>
            <Button onClick={send}>Send reply</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
