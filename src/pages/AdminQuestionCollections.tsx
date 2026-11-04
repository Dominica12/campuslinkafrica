import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Plus, Pencil, Trash2, Search, RotateCcw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { allCollectionFilters, filterCollections, questionCollectionSchema } from '@/lib/questionCollections';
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
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';

type Row = Tables<'question_collections'> & { questions: { count: number }[] };
const blank = { subject: '', exam_type: 'JAMB', exam_year: '', status: 'draft' };

export default function AdminQuestionCollections() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [removing, setRemoving] = useState(false);
  const [filters, setFilters] = useState(allCollectionFilters);
  const [appliedFilters, setAppliedFilters] = useState(allCollectionFilters);
  const visibleRows = filterCollections(rows, appliedFilters);
  const filterFields = [
    { key: 'subject' as const, label: 'Subject', options: [...new Set(rows.map(r => r.subject))].sort().map(value => ({ value, label: value })) },
    { key: 'exam_year' as const, label: 'Exam Year', options: [...new Set(rows.map(r => r.exam_year))].sort((a, b) => b - a).map(value => ({ value: String(value), label: String(value) })) },
    { key: 'exam_type' as const, label: 'Exam Type', options: ['JAMB', 'WAEC'].map(value => ({ value, label: value })) },
    { key: 'status' as const, label: 'Status', options: [{ value: 'published', label: 'Live' }, { value: 'draft', label: 'Draft' }] },
  ];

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
    const metadata = {
      subject: r.data.subject as string, exam_type: r.data.exam_type as string, exam_year: r.data.exam_year as number,
    };
    const { error } = editing
      ? await supabase.from('question_collections').update({ ...metadata, status: form.status }).eq('id', editing.id).select('id').single()
      : await supabase.from('question_collections').insert({ ...metadata, created_by_name: user?.name || user?.email || null });
    setSaving(false);
    if (error) return toast({ title: 'Could not save collection', description: toUserMessage(error), variant: 'destructive' });
    setForm(blank); setOpen(false); setEditing(null); toast({ title: editing ? 'Collection updated' : 'Collection added' }); void load();
  };

  const remove = async () => {
    if (!deleting || removing) return;
    setRemoving(true);
    const { error } = await supabase.from('question_collections').delete().eq('id', deleting.id).select('id').single();
    setRemoving(false);
    if (error) return toast({ title: 'Could not delete collection', description: toUserMessage(error), variant: 'destructive' });
    setDeleting(null); toast({ title: 'Collection deleted' }); void load();
  };

  const toggleStatus = async (row: Row) => {
    const status = row.status === 'published' ? 'draft' : 'published';
    const { error } = await supabase.from('question_collections').update({ status }).eq('id', row.id);
    if (error) return toast({ title: 'Could not update status', description: toUserMessage(error), variant: 'destructive' });
    void load();
  };

  return (
    <div className="w-full max-w-[calc(100vw-2rem)] space-y-6 md:max-w-none">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Question Collections</h1>
          <p className="text-sm text-muted-foreground">Build the JAMB and WAEC question bank, one subject and year at a time.</p>
        </div>
        <div className="flex flex-wrap gap-2"><Button variant="outline" asChild><Link to="/jamb-practice">JAMB practice preview</Link></Button><Button variant="outline" asChild><Link to="/jamb-preview/pdf">PDF review</Link></Button><Button variant="outline" asChild><Link to="/jamb-practice?exam=WAEC">WAEC practice preview</Link></Button><Button variant="outline" asChild><Link to="/jamb-preview/pdf?exam=WAEC">WAEC PDF review</Link></Button><Button onClick={() => { setEditing(null); setForm(blank); setOpen(true); }}><Plus className="mr-2 h-4 w-4" />Add</Button></div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); setAppliedFilters({ ...filters }); }} className="flex flex-wrap items-end gap-3">
        {filterFields.map(({ key, label, options }) => <div key={key} className="min-w-0 w-full space-y-2 sm:w-40 sm:flex-1">
          <Label htmlFor={`filter-${key}`}>{label}</Label>
          <Select value={filters[key]} onValueChange={(value) => setFilters({ ...filters, [key]: value })}>
            <SelectTrigger id={`filter-${key}`}><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All</SelectItem>{options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>)}
        <Button type="submit"><Search className="mr-2 h-4 w-4" />Search</Button>
        <Button type="button" variant="outline" onClick={() => { setFilters(allCollectionFilters); setAppliedFilters(allCollectionFilters); }}><RotateCcw className="mr-2 h-4 w-4" />Reset</Button>
      </form>

      {loading ? <p className="text-sm text-muted-foreground">Loading collections…</p> : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No collections yet. Click Add to create one.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table aria-label="Question collections" className="w-full text-left text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>{['Subject', 'Exam Type', 'Exam Year', '# Questions', 'Status', 'Created By', 'Actions'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {visibleRows.map((c) => (
                <tr key={c.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-3 font-medium text-foreground">{c.subject}</td>
                  <td className="px-3 py-3">{c.exam_type}</td>
                  <td className="px-3 py-3">{c.exam_year}</td>
                  <td className="px-3 py-3">{c.questions?.[0]?.count ?? 0}</td>
                  <td className="px-3 py-3">
                    <Button variant="ghost" size="sm" onClick={() => toggleStatus(c)} title="Click to change status">
                      <Badge variant={c.status === 'published' ? 'default' : 'secondary'}>{c.status === 'published' ? 'Live' : 'Draft'}</Badge>
                    </Button>
                  </td>
                  <td className="px-3 py-3 text-muted-foreground">{c.created_by_name || '—'}</td>
                  <td className="px-3 py-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button size="sm" variant="outline">Edit<ChevronDown className="ml-1 h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => { setEditing(c); setForm({ subject: c.subject, exam_type: c.exam_type, exam_year: String(c.exam_year), status: c.status }); setOpen(true); }}><Pencil className="mr-2 h-4 w-4" />Edit Collection</DropdownMenuItem>
                        <DropdownMenuItem asChild><Link to={`/admin/question-collections/${c.id}/questions`}>Questions</Link></DropdownMenuItem>
                        <DropdownMenuItem asChild><Link to={`/admin/question-collections/${c.id}/references`}>Question Reference</Link></DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDeleting(c)}><Trash2 className="mr-2 h-4 w-4" />Delete Collection</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
              {visibleRows.length === 0 && <tr><td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">No collections match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={(value) => { if (!saving) setOpen(value); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit Collection' : 'Add Collection'}</DialogTitle></DialogHeader>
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
            {editing && <div className="space-y-2"><Label htmlFor="c-status">Status</Label>
              <Select value={form.status} onValueChange={(status) => setForm({ ...form, status })}>
                <SelectTrigger id="c-status"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="published">Live</SelectItem><SelectItem value="draft">Draft</SelectItem></SelectContent>
              </Select></div>}
            <Button type="submit" className="w-full" disabled={saving}>{saving ? 'Saving…' : 'Save Collection'}</Button>
          </form>
        </DialogContent>
      </Dialog>
      <AlertDialog open={Boolean(deleting)} onOpenChange={(value) => { if (!value && !removing) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.subject} — {deleting?.exam_type} {deleting?.exam_year}?</AlertDialogTitle>
            <AlertDialogDescription>This permanently deletes this collection, all {deleting?.questions?.[0]?.count ?? 0} associated questions (including their answers and explanations), and all its question references. It cannot be undone and may interrupt active practice sessions. Other collections and purchase/order history are not affected. To keep the content but remove it from published practice, cancel and change its status to Draft instead.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={removing} onClick={(e) => { e.preventDefault(); void remove(); }}>{removing ? 'Deleting…' : 'Delete Collection'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
