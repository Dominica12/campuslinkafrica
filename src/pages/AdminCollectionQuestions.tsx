import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { OPTION_KEYS, QUESTION_TYPES, QUESTION_TYPE_LABELS, questionSchema, type OptionKey, type QuestionType } from '@/lib/questionCollections';
import { toUserMessage } from '@/lib/errors';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { AnswerOptionEditor } from '@/components/AnswerOptionEditor';
import { Label } from '@/components/ui/label';
import { RichTextEditor } from '@/components/RichTextEditor';
import { RichTextView } from '@/components/RichTextView';
import { normalizeRich } from '@/lib/richText';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type Q = Tables<'questions'>;
const blank = { question_type: 'objective' as QuestionType, body: '', option_a: '', option_b: '', option_c: '', option_d: '', option_e: '', correct_option: 'A', explanation: '', reference_id: null as string | null };

export default function AdminCollectionQuestions() {
  const { id = '' } = useParams();
  const { toast } = useToast();
  const [collection, setCollection] = useState<Tables<'question_collections'> | null>(null);
  const [questions, setQuestions] = useState<Q[]>([]);
  const [refs, setRefs] = useState<Tables<'question_references'>[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeOption, setActiveOption] = useState<OptionKey | null>(null);

  const load = async () => {
    const [c, q, r] = await Promise.all([
      supabase.from('question_collections').select('*').eq('id', id).maybeSingle(),
      fetchAdminRows((from, to) => supabase.from('questions').select('*').eq('collection_id', id).order('position').order('created_at').order('id').range(from, to)),
      fetchAdminRows((from, to) => supabase.from('question_references').select('*').eq('collection_id', id).order('created_at').order('id').range(from, to)),
    ]);
    setCollection(c.data ?? null); setQuestions(q.data ?? []); setRefs(r.data ?? []);
  };
  useEffect(() => { void load(); }, [id]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = questionSchema.safeParse(form);
    if (!r.success) return toast({ title: r.error.issues[0]?.message ?? 'Check the question', variant: 'destructive' });
    const d = r.data;
    const objective = d.question_type === 'objective';
    const payload = {
      question_type: d.question_type, body: normalizeRich(d.body),
      option_a: objective ? normalizeRich(d.option_a) : null, option_b: objective ? normalizeRich(d.option_b) : null,
      option_c: objective ? normalizeRich(d.option_c) || null : null, option_d: objective ? normalizeRich(d.option_d) || null : null, option_e: objective ? normalizeRich(d.option_e) || null : null,
      correct_option: objective ? d.correct_option : null, explanation: normalizeRich(d.explanation) || null, reference_id: d.reference_id,
    };
    setSaving(true);
    const { error } = editing
      ? await supabase.from('questions').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing)
      : await supabase.from('questions').insert({ ...payload, collection_id: id, position: questions.length + 1 });
    setSaving(false);
    if (error) return toast({ title: 'Could not save question', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: editing ? 'Question updated' : `Question ${questions.length + 1} saved` });
    setForm({ ...blank, reference_id: editing ? null : form.reference_id }); setEditing(null); setActiveOption(null); void load();
  };

  const edit = (q: Q) => {
    setEditing(q.id);
    setActiveOption(null);
    setForm({ question_type: (q.question_type as QuestionType) ?? 'objective', body: q.body, option_a: q.option_a ?? '', option_b: q.option_b ?? '', option_c: q.option_c ?? '', option_d: q.option_d ?? '', option_e: q.option_e ?? '', correct_option: q.correct_option ?? 'A', explanation: q.explanation ?? '', reference_id: q.reference_id });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const remove = async (q: Q) => {
    if (!confirm('Delete this question?')) return;
    const { error } = await supabase.from('questions').delete().eq('id', q.id);
    if (error) return toast({ title: 'Could not delete', description: toUserMessage(error), variant: 'destructive' });
    void load();
  };

  const isWaec = collection?.exam_type === 'WAEC';
  const isObjective = form.question_type === 'objective';
  const list = useAdminList(questions, { scope: id, search: q => [q.position, q.body, q.explanation], fields: [{ key: 'type', label: 'Question type', get: q => q.question_type }, { key: 'reference', label: 'Reference', get: q => q.reference_id || 'none', options: [{ value: 'none', label: 'No reference' }, ...refs.map(r => ({ value: r.id, label: r.title }))] }] });
  return (
    <div className="space-y-6">
      <Link to="/admin/question-collections" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="mr-1 h-4 w-4" />Question Collections</Link>
      <h1 className="text-2xl font-bold text-foreground">Questions{collection ? ` — ${collection.subject} ${collection.exam_type} ${collection.exam_year}` : ''}</h1>

      <form onSubmit={save} className="space-y-4 rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold text-foreground">{editing ? 'Edit question' : `Add question ${questions.length + 1}`}</h2>
        {isWaec && <div className="space-y-2"><Label htmlFor="q-type">Question Type</Label>
          <Select value={form.question_type} onValueChange={(v) => { setActiveOption(null); setForm((f) => ({ ...f, question_type: v as QuestionType })); }}>
            <SelectTrigger id="q-type" className="sm:w-60"><SelectValue /></SelectTrigger>
            <SelectContent>{QUESTION_TYPES.map((t) => <SelectItem key={t} value={t}>{QUESTION_TYPE_LABELS[t]}</SelectItem>)}</SelectContent>
          </Select></div>}
        <div className="space-y-2"><Label htmlFor="q-body">Question</Label>
          <RichTextEditor id="q-body" ariaLabel="Question" imageFolder={id} value={form.body} onChange={(body) => setForm((f) => ({ ...f, body }))} /></div>
        {isObjective && <RadioGroup value={form.correct_option} onValueChange={(correct_option) => setForm({ ...form, correct_option })} className="space-y-2">
          <p className="text-sm text-muted-foreground">Fill options (A and B required) and select the correct answer.</p>
          {OPTION_KEYS.map((k) => {
            const key = `option_${k.toLowerCase()}` as 'option_a';
            return (
              <div key={k} className="flex min-w-0 items-start gap-2">
                <RadioGroupItem value={k} id={`correct-${k}`} aria-label={`Mark ${k} correct`} />
                <Label htmlFor={`correct-${k}`} className="w-5 shrink-0">{k}</Label>
                <AnswerOptionEditor option={k} value={form[key]} active={activeOption === k}
                  onActivate={() => setActiveOption((current) => current === k ? null : k)}
                  onFocus={() => setActiveOption((current) => current === k ? k : null)} imageFolder={id}
                  onChange={(value) => setForm((f) => ({ ...f, [key]: value }))} />
              </div>
            );
          })}
        </RadioGroup>}
        <div className="space-y-2"><Label htmlFor="q-exp">{isObjective ? 'Answer explanation' : 'Explanation'}</Label>
          <RichTextEditor id="q-exp" ariaLabel={isObjective ? 'Answer explanation' : 'Explanation'} imageFolder={id} minHeight={80} value={form.explanation} onChange={(explanation) => setForm((f) => ({ ...f, explanation }))} /></div>
        <div className="space-y-2"><Label htmlFor="q-ref">Reference (optional)</Label>
          <Select value={form.reference_id ?? 'none'} onValueChange={(v) => setForm({ ...form, reference_id: v === 'none' ? null : v })}>
            <SelectTrigger id="q-ref"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="none">No reference</SelectItem>{refs.map((r) => <SelectItem key={r.id} value={r.id}>{r.title}</SelectItem>)}</SelectContent>
          </Select></div>
        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Update question' : 'Save & add another'}</Button>
          {editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); setForm(blank); setActiveOption(null); }}>Cancel</Button>}
        </div>
      </form>

      <section className="space-y-3">
        <h2 className="font-semibold text-foreground">Saved questions ({questions.length})</h2>
        <AdminFilterBar list={list} />
        {list.total === 0 && <p className="text-sm text-muted-foreground">No matching records.</p>}
        {list.items.map((q, i) => (
          <div key={q.id} className="rounded-xl border border-border bg-card p-4 text-sm">
            <div className="flex justify-between gap-2">
              <div className="flex gap-1 font-medium text-foreground"><span>{questions.findIndex(item => item.id === q.id) + 1}.</span>{isWaec && <span className="shrink-0 rounded bg-muted px-1.5 text-xs leading-5 text-muted-foreground">{QUESTION_TYPE_LABELS[(q.question_type as QuestionType) ?? 'objective']}</span>}<RichTextView value={q.body} className="min-w-0 flex-1" /></div>
              <div className="flex shrink-0 gap-1">
                <Button size="icon" variant="ghost" aria-label="Edit question" onClick={() => edit(q)}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="Delete question" onClick={() => remove(q)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
            {q.question_type === 'objective' && <ul className="mt-2 space-y-1">
              {OPTION_KEYS.map((k) => { const v = q[`option_${k.toLowerCase()}` as 'option_a']; return v ? <li key={k} className={`grid min-w-0 grid-cols-[1.25rem_minmax(0,1fr)_1rem] items-start gap-1 ${k === q.correct_option ? 'text-primary' : 'text-muted-foreground'}`}><span>{k}.</span><RichTextView value={v} className="min-w-0 overflow-x-auto break-words [&>:first-child]:mt-0 [&>:last-child]:mb-0" />{k === q.correct_option && <span aria-label="Correct answer">✓</span>}</li> : null; })}
            </ul>}
            {q.reference_id && <p className="mt-2 text-xs text-muted-foreground">Reference: {refs.find((r) => r.id === q.reference_id)?.title}</p>}
            {q.explanation && <div className="mt-2 text-xs text-muted-foreground"><span className="font-medium">Explanation:</span><RichTextView value={q.explanation} /></div>}
          </div>
        ))}
        <AdminPagination list={list} />
      </section>
    </div>
  );
}
