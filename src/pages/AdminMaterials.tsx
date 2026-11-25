import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { mapMaterial, formatNaira, MATERIAL_CATEGORIES, type Material } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Check, X, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';
import { notify } from '@/lib/notifications';

export default function AdminMaterials() {
  const { toast } = useToast();
  const [items, setItems] = useState<Material[]>([]);
  const load = async () => {
    const { data } = await fetchAdminRows((from, to) => supabase.from('materials').select('*').order('created_at', { ascending: false }).order('id').range(from, to));
    setItems((data ?? []).map(mapMaterial));
  };
  useEffect(() => { load(); }, []);

  const setStatus = async (m: Material, status: 'approved' | 'rejected') => {
    const { error } = await supabase.from('materials').update({ status }).eq('id', m.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    await notify({ userId: m.userId, type: 'material_moderation', title: status === 'approved' ? 'Material approved' : 'Material rejected', body: m.title, link: '/materials' });
    toast({ title: `Marked ${status}` });
    load();
  };

  const del = async (id: string) => {
    if (!confirm('Delete this material?')) return;
    const { error } = await supabase.from('materials').delete().eq('id', id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    load();
  };

  const list = useAdminList(items, { search: m => [m.id, m.title, m.description, m.school, m.uploaderName], date: m => m.createdAt, fields: [{ key: 'status', label: 'Status', get: m => m.status }, { key: 'category', label: 'Category', get: m => m.category, options: [...MATERIAL_CATEGORIES] }, { key: 'school', label: 'Institution', get: m => m.school }] });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Materials moderation</h1>
      <AdminFilterBar list={list} />
      <div className="rounded-lg border border-border bg-card overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead><TableHead>Category</TableHead><TableHead>School</TableHead>
              <TableHead>Seller</TableHead><TableHead>Price</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.items.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="text-sm">{m.title}</TableCell>
                <TableCell className="text-xs">{MATERIAL_CATEGORIES.find(c => c.value === m.category)?.label}</TableCell>
                <TableCell className="text-xs">{m.school}</TableCell>
                <TableCell className="text-xs">{m.uploaderName}</TableCell>
                <TableCell className="text-sm font-semibold text-primary">{formatNaira(m.price)}</TableCell>
                <TableCell><Badge className="capitalize text-[10px]">{m.status}</Badge></TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    {m.status !== 'approved' && <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => setStatus(m, 'approved')}><Check className="h-3.5 w-3.5" /></Button>}
                    {m.status !== 'rejected' && <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setStatus(m, 'rejected')}><X className="h-3.5 w-3.5" /></Button>}
                    <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => del(m.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {list.total === 0 && <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">No materials yet</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <AdminPagination list={list} />
    </div>
  );
}
