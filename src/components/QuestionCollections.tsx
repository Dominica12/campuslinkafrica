import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { questionCollectionSchema } from '@/lib/questionCollections';
import { toUserMessage } from '@/lib/errors';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const blank = { subject: '', exam_type: 'JAMB', exam_year: '' };

export default function QuestionCollections() {
  const { toast } = useToast();
  const [collections, setCollections] = useState<Tables<'question_collections'>[]>([]);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('question_collections').select('*').order('created_at', { ascending: false });
    setLoadError(Boolean(error));
    if (error) toast({ title: 'Could not load collections', description: toUserMessage(error), variant: 'destructive' });
    else setCollections(data ?? []);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const result = questionCollectionSchema.safeParse(form);
    if (!result.success) {
      toast({ title: 'Enter a subject, JAMB or WAEC, and a four-digit exam year', variant: 'destructive' });
      return;
    }
    const { subject, exam_type, exam_year } = result.data;
    if (typeof subject !== 'string' || typeof exam_type !== 'string' || typeof exam_year !== 'number') return;
    setSaving(true);
    const { data, error } = await supabase.from('question_collections').insert({ subject, exam_type, exam_year }).select('*').single();
    setSaving(false);
    if (error) return toast({ title: 'Could not save collection', description: toUserMessage(error), variant: 'destructive' });
    if (data) setCollections((current) => [data, ...current]);
    setForm(blank);
    toast({ title: 'Collection added' });
  };

  return (
    <section aria-labelledby="question-collections-heading" className="space-y-4 border-b border-border pb-6">
      <h2 id="question-collections-heading" className="text-xl font-semibold text-foreground">Question Collections</h2>
      <form onSubmit={save} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="collection-subject">Subject</Label>
          <Input id="collection-subject" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="collection-exam-type">Exam Type</Label>
          <Select value={form.exam_type} onValueChange={(exam_type) => setForm({ ...form, exam_type })}>
            <SelectTrigger id="collection-exam-type"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="JAMB">JAMB</SelectItem><SelectItem value="WAEC">WAEC</SelectItem></SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="collection-exam-year">Exam Year</Label>
          <Input id="collection-exam-year" type="number" min="1000" max="9999" step="1" required value={form.exam_year} onChange={(e) => setForm({ ...form, exam_year: e.target.value })} />
        </div>
        <Button type="submit" disabled={saving || loading}><Plus className="mr-2 h-4 w-4" />{saving ? 'Saving…' : 'Add Collection'}</Button>
      </form>
      {loading ? <p className="text-sm text-muted-foreground">Loading collections…</p> : loadError ? (
        <Button variant="outline" onClick={load}>Retry loading collections</Button>
      ) : collections.length === 0 ? <p className="text-sm text-muted-foreground">No collections yet.</p> : (
        <div className="overflow-x-auto">
          <table aria-label="Question collections" className="w-full text-left text-sm">
            <thead className="border-b border-border text-muted-foreground"><tr><th className="px-3 py-2 font-medium">Subject</th><th className="px-3 py-2 font-medium">Exam Type</th><th className="px-3 py-2 font-medium">Exam Year</th></tr></thead>
            <tbody>{collections.map((collection) => <tr key={collection.id} className="border-b border-border"><td className="px-3 py-3 text-foreground break-words">{collection.subject}</td><td className="px-3 py-3">{collection.exam_type}</td><td className="px-3 py-3">{collection.exam_year}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}