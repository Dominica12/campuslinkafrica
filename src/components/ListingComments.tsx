import { useEffect, useState, useCallback } from 'react';
import { MessageSquare, Reply, Trash2, Flag, Loader2, BadgeCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import ReportDialog from '@/components/ReportDialog';

const MAX = 400;

interface Comment {
  id: string;
  listing_id: string;
  user_id: string;
  parent_id: string | null;
  author_name: string;
  is_lister: boolean;
  body: string;
  created_at: string;
}

interface Props {
  listingId: string;
  listingTitle: string;
  school: string;
}

export default function ListingComments({ listingId, listingTitle, school }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [reporting, setReporting] = useState<Comment | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('listing_comments')
      .select('*')
      .eq('listing_id', listingId)
      .eq('hidden', false)
      .order('created_at', { ascending: true });
    setComments((data ?? []) as Comment[]);
    setLoading(false);
  }, [listingId]);

  useEffect(() => { load(); }, [load]);

  const post = async (text: string, parentId: string | null) => {
    if (!user) return toast({ title: 'Please log in to comment', variant: 'destructive' });
    const t = text.trim();
    if (!t) return;
    if (t.length > MAX) return toast({ title: `Max ${MAX} characters`, variant: 'destructive' });
    setPosting(true);
    const { error } = await supabase.from('listing_comments').insert({
      listing_id: listingId, user_id: user.id, parent_id: parentId, body: t,
      author_name: user.name || 'Student', is_lister: false,
    });
    setPosting(false);
    if (error) return toast({ title: 'Could not post', description: toUserMessage(error), variant: 'destructive' });
    if (parentId) { setReplyBody(''); setReplyTo(null); } else setBody('');
    load();
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this comment?')) return;
    const { error } = await supabase.from('listing_comments').delete().eq('id', id);
    if (error) return toast({ title: 'Could not delete', description: toUserMessage(error), variant: 'destructive' });
    load();
  };

  const roots = comments.filter((c) => !c.parent_id);
  const repliesOf = (id: string) => comments.filter((c) => c.parent_id === id);

  const Item = ({ c, isReply }: { c: Comment; isReply?: boolean }) => (
    <div className={`rounded-lg border border-border bg-card p-3 ${isReply ? 'ml-6 mt-2' : ''}`}>
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-foreground">{c.author_name}</span>
        {c.is_lister && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
            <BadgeCheck className="h-3 w-3" /> Lister
          </span>
        )}
        <span className="ml-auto text-[10px] text-muted-foreground">{new Date(c.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}</span>
      </div>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{c.body}</p>
      <div className="mt-2 flex gap-3 text-[11px]">
        {!isReply && user && (
          <button onClick={() => { setReplyTo(replyTo === c.id ? null : c.id); setReplyBody(''); }} className="flex items-center gap-1 font-medium text-primary hover:underline">
            <Reply className="h-3 w-3" /> Reply
          </button>
        )}
        {user?.id === c.user_id ? (
          <button onClick={() => remove(c.id)} className="flex items-center gap-1 text-muted-foreground hover:text-destructive">
            <Trash2 className="h-3 w-3" /> Delete
          </button>
        ) : user && (
          <button onClick={() => setReporting(c)} className="flex items-center gap-1 text-muted-foreground hover:text-destructive">
            <Flag className="h-3 w-3" /> Report
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="mt-6">
      <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-foreground">
        <MessageSquare className="h-4 w-4" /> Questions & Comments ({comments.length})
      </h3>

      {user ? (
        <div className="space-y-2">
          <Textarea value={body} onChange={(e) => setBody(e.target.value.slice(0, MAX))} placeholder="Ask the lister a question…" rows={2} className="text-sm" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">{body.length}/{MAX}</span>
            <Button size="sm" disabled={posting || !body.trim()} onClick={() => post(body, null)}>Post</Button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Log in to ask a question.</p>
      )}

      <div className="mt-3 space-y-3">
        {loading ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : roots.length === 0 ? (
          <p className="text-xs text-muted-foreground">No questions yet. Be the first to ask.</p>
        ) : roots.map((c) => (
          <div key={c.id}>
            <Item c={c} />
            {repliesOf(c.id).map((r) => <Item key={r.id} c={r} isReply />)}
            {replyTo === c.id && (
              <div className="ml-6 mt-2 space-y-2">
                <Textarea value={replyBody} onChange={(e) => setReplyBody(e.target.value.slice(0, MAX))} placeholder={`Reply to ${c.author_name}…`} rows={2} className="text-sm" autoFocus />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-muted-foreground">{replyBody.length}/{MAX}</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setReplyTo(null)}>Cancel</Button>
                    <Button size="sm" disabled={posting || !replyBody.trim()} onClick={() => post(replyBody, c.id)}>Reply</Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {reporting && (
        <ReportDialog
          open={!!reporting}
          onOpenChange={(o) => !o && setReporting(null)}
          target={{
            type: 'comment',
            targetId: reporting.id,
            targetName: `Comment by ${reporting.author_name} on "${listingTitle}"`,
            reportedUser: { name: reporting.author_name, email: '—', phone: '—', school },
            relatedContent: { contentDescription: reporting.body },
          }}
        />
      )}
    </div>
  );
}
