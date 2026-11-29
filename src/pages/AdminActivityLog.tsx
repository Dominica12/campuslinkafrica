import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { fetchAdminRows } from '@/lib/adminLists';
import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type Entry = { id: string; actor_username: string; actor_email: string | null; action: string; section: string; record_ref: string | null; previous_status: string | null; new_status: string | null; created_at: string };

export default function AdminActivityLog() {
  const [rows, setRows] = useState<Entry[]>([]);
  useEffect(() => {
    fetchAdminRows((from, to) => supabase.from('admin_activity_log').select('id,actor_username,actor_email,action,section,record_ref,previous_status,new_status,created_at').order('created_at', { ascending: false }).order('id').range(from, to))
      .then(({ data }) => setRows((data ?? []) as Entry[]));
  }, []);
  const list = useAdminList(rows, {
    search: (e) => [e.actor_username, e.actor_email, e.action, e.section, e.record_ref, e.previous_status, e.new_status],
    date: (e) => e.created_at,
    fields: [
      { key: 'admin', label: 'Administrator', get: (e) => e.actor_username },
      { key: 'action', label: 'Action', get: (e) => e.action },
      { key: 'section', label: 'Section', get: (e) => e.section },
    ],
  });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Admin Activity Log</h1>
      <AdminFilterBar list={list} />
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Date &amp; Time</TableHead><TableHead>Admin</TableHead><TableHead>Action</TableHead><TableHead>Section</TableHead><TableHead>Record</TableHead><TableHead>Previous</TableHead><TableHead>New</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {list.total === 0 ? <TableRow><TableCell colSpan={7} className="text-sm text-muted-foreground">No activity recorded yet.</TableCell></TableRow> :
              list.items.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="whitespace-nowrap text-xs">{new Date(e.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}</TableCell>
                  <TableCell className="text-xs"><div className="font-medium">{e.actor_username}</div><div className="text-muted-foreground">{e.actor_email}</div></TableCell>
                  <TableCell className="text-xs">{e.action}</TableCell>
                  <TableCell className="text-xs">{e.section}</TableCell>
                  <TableCell className="max-w-[160px] truncate font-mono text-[10px]" title={e.record_ref ?? ''}>{e.record_ref ?? '—'}</TableCell>
                  <TableCell className="text-xs capitalize">{e.previous_status ?? '—'}</TableCell>
                  <TableCell className="text-xs capitalize">{e.new_status ?? '—'}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>
      <AdminPagination list={list} />
    </div>
  );
}
