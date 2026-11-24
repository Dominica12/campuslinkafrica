import { useId } from 'react';
import { Search, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { AdminFilters } from '@/lib/adminLists';

interface FilterProps {
  draft: AdminFilters;
  setDraft: (filters: AdminFilters) => void;
  fields: { key: string; label: string; options: { value: string; label: string }[] }[];
  hasDate: boolean;
  apply: () => void;
  reset: () => void;
}
export function AdminFilterBar({ list }: { list: FilterProps }) {
  const id = useId();
  const { draft, setDraft } = list;
  return <form aria-label="Record filters" onSubmit={event => { event.preventDefault(); list.apply(); }} className="flex min-w-0 flex-wrap items-end gap-3">
    <div className="w-full min-w-0 space-y-1 sm:w-56 sm:flex-1">
      <Label htmlFor={`${id}-search`}>Search records</Label>
      <Input id={`${id}-search`} placeholder="Search records…" value={draft.search} onChange={event => setDraft({ ...draft, search: event.target.value })} />
    </div>
    {list.fields.map(field => <div key={field.key} className="w-full min-w-0 space-y-1 sm:w-40">
      <Label htmlFor={`${id}-${field.key}`}>{field.label}</Label>
      <Select value={draft.values[field.key] || 'all'} onValueChange={value => setDraft({ ...draft, values: { ...draft.values, [field.key]: value } })}>
        <SelectTrigger id={`${id}-${field.key}`} className="capitalize"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">All</SelectItem>{field.options.map(option => <SelectItem key={option.value} value={option.value} className="capitalize">{option.label}</SelectItem>)}</SelectContent>
      </Select>
    </div>)}
    {list.hasDate && (['from', 'to'] as const).map(key => <div key={key} className="w-full min-w-0 space-y-1 sm:w-40">
      <Label htmlFor={`${id}-${key}`}>{key === 'from' ? 'From date' : 'To date'}</Label>
      <Input id={`${id}-${key}`} type="date" value={draft[key]} max={key === 'from' ? draft.to || undefined : undefined} min={key === 'to' ? draft.from || undefined : undefined} onChange={event => setDraft({ ...draft, [key]: event.target.value })} />
    </div>)}
    <div className="flex flex-wrap gap-2"><Button type="submit"><Search />Search</Button><Button type="button" variant="outline" onClick={list.reset}><RotateCcw />Reset</Button></div>
  </form>;
}

interface PaginationProps { page: number; pageCount: number; total: number; start: number; end: number; setPage: (page: number) => void }
export function AdminPagination({ list }: { list: PaginationProps }) {
  return <nav aria-label="Record pagination" className="flex min-w-0 flex-col gap-3 border-t border-border pt-4">
    <p className="text-sm text-muted-foreground" aria-live="polite">Showing {list.start}–{list.end} of {list.total} records</p>
    <div className="flex flex-wrap items-center gap-1">
      <Button variant="outline" size="sm" disabled={list.page === 1} onClick={() => list.setPage(list.page - 1)}><ChevronLeft />Previous</Button>
      {Array.from({ length: list.pageCount }, (_, index) => index + 1).map(page => <Button key={page} size="sm" className="h-9 min-w-9 px-2" variant={page === list.page ? 'default' : 'outline'} aria-label={`Page ${page}`} aria-current={page === list.page ? 'page' : undefined} onClick={() => list.setPage(page)}>{page}</Button>)}
      <Button variant="outline" size="sm" disabled={list.page === list.pageCount} onClick={() => list.setPage(list.page + 1)}>Next<ChevronRight /></Button>
    </div>
  </nav>;
}