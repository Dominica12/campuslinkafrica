import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, LifeBuoy, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { mapSupportTicket, type SupportTicket } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toUserMessage } from '@/lib/errors';

const CATEGORIES = [
  { value: 'question', label: 'Question' },
  { value: 'complaint', label: 'Complaint' },
  { value: 'technical', label: 'Technical issue' },
  { value: 'suggestion', label: 'Suggestion' },
];

export default function Support() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('question');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from('support_tickets').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setTickets((data ?? []).map(mapSupportTicket));
    setLoading(false);
  };
  useEffect(() => { load(); }, [user]);

  const submit = async () => {
    if (!user || !subject.trim() || !message.trim()) return;
    setSubmitting(true);
    const { error } = await supabase.from('support_tickets').insert({
      user_id: user.id, user_name: user.name, user_email: user.email,
      subject: subject.trim(), category, message: message.trim(),
    });
    setSubmitting(false);
    if (error) { toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' }); return; }
    setSubject(''); setMessage(''); setCategory('question');
    toast({ title: 'Ticket submitted', description: 'Our team will get back to you soon.' });
    load();
  };

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md pt-12">
        <button onClick={() => navigate('/profile')}><ArrowLeft className="h-5 w-5" /></button>
        <h1 className="text-lg font-bold">Contact Support</h1>
      </div>

      <div className="px-4 pt-4 space-y-3">
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center gap-2"><LifeBuoy className="h-4 w-4 text-primary" /><h2 className="text-sm font-semibold">Submit a request</h2></div>
          <Input placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          <Textarea placeholder="Describe your question, complaint or suggestion…" rows={4} maxLength={1500} value={message} onChange={(e) => setMessage(e.target.value)} />
          <Button onClick={submit} disabled={submitting || !subject.trim() || !message.trim()} className="w-full">
            <Send className="mr-1 h-3.5 w-3.5" /> {submitting ? 'Sending…' : 'Submit ticket'}
          </Button>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold">Your tickets</h3>
          {loading ? <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin" /></div>
            : tickets.length === 0 ? <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">No tickets yet</p>
            : tickets.map((t) => (
              <div key={t.id} className="mb-3 rounded-xl border border-border bg-card p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{t.subject}</span>
                  <Badge variant={t.status === 'resolved' ? 'default' : t.status === 'replied' ? 'secondary' : 'outline'} className="text-[10px] capitalize">{t.status}</Badge>
                </div>
                <p className="text-[11px] text-muted-foreground capitalize">{t.category} · {new Date(t.createdAt).toLocaleString()}</p>
                <p className="text-xs whitespace-pre-line text-foreground/80">{t.message}</p>
                {t.adminReply && (
                  <div className="rounded-lg bg-primary/5 p-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">Admin reply</p>
                    <p className="mt-1 text-xs whitespace-pre-line text-foreground">{t.adminReply}</p>
                  </div>
                )}
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}
