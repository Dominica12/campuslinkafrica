import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';

type Account = { user_id: string; username: string; email: string; status: string; is_super: boolean; created_at: string };
type Pending = { acc: Account; kind: 'approved' | 'rejected' | 'deactivated' | 'reactivate' | 'delete' };

const statusCls: Record<string, string> = {
  approved: 'bg-green-600/15 text-green-700 dark:text-green-400',
  pending: 'bg-secondary/30 text-foreground',
  rejected: 'bg-destructive/15 text-destructive',
  deactivated: 'bg-muted text-muted-foreground',
  deleted: 'bg-destructive/10 text-destructive',
};
const label = (s: string) => (s === 'approved' ? 'Active' : s.charAt(0).toUpperCase() + s.slice(1));

export default function AdminAccounts() {
  const { toast } = useToast();
  const [rows, setRows] = useState<Account[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<Pending | null>(null);

  const load = async () => {
    const { data } = await supabase.from('admin_accounts').select('user_id,username,email,status,is_super,created_at').order('created_at', { ascending: false });
    setRows((data ?? []) as Account[]);
  };
  useEffect(() => { load(); }, []);

  const run = async () => {
    if (!confirm) return;
    setBusy(true);
    const { acc, kind } = confirm;
    let error: unknown = null;
    if (kind === 'delete') {
      const { data, error: e } = await supabase.functions.invoke('admin-users', { body: { action: 'delete-admin', userId: acc.user_id } });
      error = e || (data?.error ? new Error(data.error) : null);
    } else {
      const { error: e } = await supabase.rpc('super_set_admin_status', { _user_id: acc.user_id, _status: kind === 'reactivate' ? 'approved' : kind });
      error = e;
    }
    setBusy(false);
    setConfirm(null);
    if (error) toast({ title: 'Action failed', description: toUserMessage(error), variant: 'destructive' });
    else toast({ title: 'Done', description: `${acc.username} updated.` });
    load();
  };

  const text: Record<Pending['kind'], string> = {
    approved: 'approve this Admin account? They will get access to the 15 Admin sections.',
    rejected: 'reject this registration? They will not be able to access the admin area.',
    deactivated: 'deactivate this Admin? They lose admin access immediately.',
    reactivate: 'reactivate this Admin? Their access to the 15 Admin sections is restored.',
    delete: 'permanently delete this Admin account? Their sign-in is removed and they are signed out. Their activity history and all business records stay. This cannot be undone.',
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Admin Accounts</h1>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Username</TableHead><TableHead>Email Address</TableHead><TableHead>Registration Date</TableHead><TableHead>Account Status</TableHead><TableHead>Actions</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? <TableRow><TableCell colSpan={5} className="text-sm text-muted-foreground">No admin accounts yet.</TableCell></TableRow> :
              rows.map((a) => (
                <TableRow key={a.user_id}>
                  <TableCell className="font-medium">{a.username}{a.is_super && <Badge className="ml-2 text-[10px]">Super Admin</Badge>}</TableCell>
                  <TableCell className="text-xs">{a.email}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}</TableCell>
                  <TableCell><Badge className={`text-[10px] ${statusCls[a.status] ?? ''}`}>{label(a.status)}</Badge></TableCell>
                  <TableCell>
                    {a.is_super || a.status === 'deleted' ? <span className="text-xs text-muted-foreground">—</span> : (
                      <div className="flex flex-wrap gap-1">
                        {a.status === 'pending' && <><Button size="sm" onClick={() => setConfirm({ acc: a, kind: 'approved' })}>Approve</Button><Button size="sm" variant="outline" onClick={() => setConfirm({ acc: a, kind: 'rejected' })}>Reject</Button></>}
                        {a.status === 'rejected' && <Button size="sm" variant="outline" onClick={() => setConfirm({ acc: a, kind: 'approved' })}>Approve</Button>}
                        {a.status === 'approved' && <Button size="sm" variant="outline" onClick={() => setConfirm({ acc: a, kind: 'deactivated' })}>Deactivate</Button>}
                        {a.status === 'deactivated' && <Button size="sm" variant="outline" onClick={() => setConfirm({ acc: a, kind: 'reactivate' })}>Reactivate</Button>}
                        <Button size="sm" variant="outline" className="text-destructive" onClick={() => setConfirm({ acc: a, kind: 'delete' })}>Delete</Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Please confirm</AlertDialogTitle>
            <AlertDialogDescription>Are you sure you want to {confirm && text[confirm.kind]} <b>{confirm?.acc.username} ({confirm?.acc.email})</b></AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); run(); }} className={confirm?.kind === 'delete' ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : ''}>
              {confirm?.kind === 'delete' ? 'Delete permanently' : 'Confirm'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
