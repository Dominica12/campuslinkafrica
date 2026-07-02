import { useEffect, useState } from 'react';
import { Trash2, Ban, CheckCircle2, ShieldAlert } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface UserRow {
  id: string; name: string; email: string; phone: string | null;
  school: string | null; created_at: string; suspended: boolean;
}

const AdminUsers = () => {
  const { toast } = useToast();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<UserRow | null>(null);

  const load = async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    setUsers((data ?? []) as UserRow[]);
  };
  useEffect(() => { load(); }, []);

  const toggleSuspend = async (u: UserRow) => {
    const next = !u.suspended;
    const { error } = await supabase.from('profiles').update({ suspended: next }).eq('id', u.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: next ? 'User suspended' : 'User reinstated' });
    load();
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    const { error } = await supabase.from('profiles').delete().eq('id', confirmDelete.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'User deleted', description: 'Profile and related content removed.' });
    setConfirmDelete(null);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">User Management</h1>
        <p className="text-sm text-muted-foreground">{users.length} registered users · suspend or remove accounts</p>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="hidden md:table-cell">Email</TableHead>
              <TableHead className="hidden md:table-cell">Phone</TableHead>
              <TableHead>School</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.id} className={u.suspended ? 'opacity-70' : ''}>
                <TableCell className="text-sm font-medium">{u.name}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{u.email}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{u.phone ?? '—'}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{u.school ?? '—'}</TableCell>
                <TableCell>
                  {u.suspended ? (
                    <Badge variant="destructive" className="text-[10px]">Suspended</Badge>
                  ) : (
                    <Badge variant="secondary" className="text-[10px]">Active</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className={`h-7 w-7 ${u.suspended ? 'text-success' : 'text-warning'}`}
                      onClick={() => toggleSuspend(u)}
                      title={u.suspended ? 'Reinstate user' : 'Suspend user'}
                    >
                      {u.suspended ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive"
                      onClick={() => setConfirmDelete(u)}
                      title="Delete user"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {users.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">No users yet</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-destructive" /> Delete user account?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove <b>{confirmDelete?.name}</b> ({confirmDelete?.email}) and their profile data.
              Their listings, uploads and purchases may also be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminUsers;
