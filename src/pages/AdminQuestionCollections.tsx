import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { questionCollectionSchema } from '@/lib/questionCollections';
import { toUserMessage } from '@/lib/errors';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

type Row = Tables<'question_collections'> & { questions: { count: number }[] };
const blank = { subject: '', exam_type: 'JAMB', exam_year: '' };

export default function AdminQuestionCollections() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('question_collections').select('*, questions(count)').order('created_at', { ascending: false });
    if (error) toast({ title: 'Could not load collections', description: toUserMessage(error), variant: 'destructive' });
    else setRows((data ?? []) as Row[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = questionCollectionSchema.safeParse(form);
    if (!r.success) return toast({ title: 'Enter a subject, JAMB or WAEC, and a four-digit exam year', variant: 'destructive' });
    setSaving(true);
    const { error } = await supabase.from('question_collections').insert({
      subject: r.data.subject as string, exam_type: r.data.exam_type as string, exam_year: r.data.exam_year as number,
      created_by_name: user?.name || user?.email || null,
    });
    setSaving(false);
    if (error) return toast({ title: 'Could not save collection', description: toUserMessage(error), variant: 'destructive' });
    setForm(blank); setOpen(false); toast({ title: 'Collection added' }); void load();
  };

  const toggleStatus = async (row: Row) => {
    const status = row.status === 'published' ? 'draft' : 'published';
    const { error } = await supabase.from('question_collections').update({ status }).eq('id', row.id);
    if (error) return toast({ title: 'Could not update status', description: toUserMessage(error), variant: 'destructive' });
    void load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Question Collections</h1>
          <p className="text-sm text-muted-foreground">Build the JAMB and WAEC question bank, one subject and year at a time.</p>
        </div>
        <div className="flex flex-wrap gap-2"><Button variant="outline" asChild><Link to="/jamb-practice">JAMB practice preview</Link></Button><Button variant="outline" asChild><Link to="/jamb-preview/pdf">PDF review</Link></Button><Button variant="outline" asChild><Link to="/jamb-practice?exam=WAEC">WAEC practice preview</Link></Button><Button variant="outline" asChild><Link to="/jamb-preview/pdf?exam=WAEC">WAEC PDF review</Link></Button><Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" />Add</Button></div>
      </div>

      {loading ? <p className="text-sm text-muted-foreground">Loading collections…</p> : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No collections yet. Click Add to create one.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table aria-label="Question collections" className="w-full text-left text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>{['Subject', 'Exam Type', 'Exam Year', '# Questions', 'Status', 'Created By', 'Actions'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-3 font-medium text-foreground">{c.subject}</td>
                  <td className="px-3 py-3">{c.exam_type}</td>
                  <td className="px-3 py-3">{c.exam_year}</td>
                  <td className="px-3 py-3">{c.questions?.[0]?.count ?? 0}</td>
                  <td className="px-3 py-3">
                    <button onClick={() => toggleStatus(c)} title="Click to change status">
                      <Badge variant={c.status === 'published' ? 'default' : 'secondary'} className="capitalize">{c.status}</Badge>
                    </button>
                  </td>
                  <td className="px-3 py-3 text-muted-foreground">{c.created_by_name || '—'}</td>
                  <td className="px-3 py-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button size="sm" variant="outline">Edit<ChevronDown className="ml-1 h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild><Link to={`/admin/question-collections/${c.id}/questions`}>Questions</Link></DropdownMenuItem>
                        <DropdownMenuItem asChild><Link to={`/admin/question-collections/${c.id}/references`}>Question Reference</Link></DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Collection</DialogTitle></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="c-subject">Subject</Label>
              <Input id="c-subject" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="c-type">Exam Type</Label>
              <Select value={form.exam_type} onValueChange={(exam_type) => setForm({ ...form, exam_type })}>
                <SelectTrigger id="c-type"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="JAMB">JAMB</SelectItem><SelectItem value="WAEC">WAEC</SelectItem></SelectContent>
              </Select></div>
            <div className="space-y-2"><Label htmlFor="c-year">Exam Year</Label>
              <Input id="c-year" type="number" min="1000" max="9999" required value={form.exam_year} onChange={(e) => setForm({ ...form, exam_year: e.target.value })} /></div>
            <Button type="submit" className="w-full" disabled={saving}>{saving ? 'Saving…' : 'Save Collection'}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
