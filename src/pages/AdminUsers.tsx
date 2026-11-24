import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { Trash2, Ban, ShieldCheck, ShieldAlert, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface UserRow {
  id: string; name: string; email: string; phone: string | null;
  school: string | null; created_at: string; suspended: boolean;
  suspended_at: string | null; suspended_until: string | null;
  suspension_reason: string | null; suspension_revoked_at: string | null;
  suspension_ended_at: string | null;
}

const DURATIONS = [
  { label: '1 day', days: 1 },
  { label: '3 days', days: 3 },
  { label: '7 days', days: 7 },
  { label: '14 days', days: 14 },
  { label: '30 days', days: 30 },
  { label: 'Custom', days: 0 },
];

type SuspensionState = 'active' | 'expired' | 'revoked' | 'none';

const suspensionState = (u: UserRow): SuspensionState => {
  if (u.suspended && (!u.suspended_until || new Date(u.suspended_until) > new Date())) return 'active';
  if (u.suspension_revoked_at) return 'revoked';
  if (u.suspended_at) return 'expired';
  return 'none';
};

const AdminUsers = () => {
  const { toast } = useToast();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<UserRow | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<UserRow | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<UserRow | null>(null);
  const [durationDays, setDurationDays] = useState(7);
  const [customDays, setCustomDays] = useState('');
  const [reason, setReason] = useState('');
  const [confirmSuspend, setConfirmSuspend] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await fetchAdminRows((from, to) => supabase.from('profiles').select('*').order('created_at', { ascending: false }).order('id').range(from, to));
    setUsers((data ?? []) as unknown as UserRow[]);
  };

  useEffect(() => {
    (async () => {
      // Lets the backend lift any suspensions that have run their course
      await supabase.functions.invoke('admin-users', { body: { action: 'sync' } });
      load();
    })();
  }, []);

  const effectiveDays = durationDays === 0 ? Number(customDays) : durationDays;
  const endDate = effectiveDays > 0 ? new Date(Date.now() + effectiveDays * 86_400_000) : null;

  const openSuspend = (u: UserRow) => {
    setSuspendTarget(u);
    setDurationDays(7);
    setCustomDays('');
    setReason('');
    setConfirmSuspend(false);
  };

  const callAdmin = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('admin-users', { body });
    if (error) throw new Error((data as { error?: string })?.error ?? error.message);
    if ((data as { error?: string })?.error) throw new Error((data as { error: string }).error);
  };

  const doSuspend = async () => {
    if (!suspendTarget || !endDate) return;
    setBusy(true);
    try {
      await callAdmin({
        action: 'suspend',
        userId: suspendTarget.id,
        until: endDate.toISOString(),
        reason: reason.trim(),
      });
      toast({ title: 'User suspended', description: `${suspendTarget.name} is suspended until ${format(endDate, 'PPp')}.` });
      setSuspendTarget(null);
      load();
    } catch (e) {
      toast({ title: 'Failed', description: toUserMessage(e), variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const doRevoke = async () => {
    if (!revokeTarget) return;
    setBusy(true);
    try {
      await callAdmin({ action: 'revoke', userId: revokeTarget.id });
      toast({ title: 'Suspension revoked', description: `${revokeTarget.name} is active again.` });
      setRevokeTarget(null);
      load();
    } catch (e) {
      toast({ title: 'Failed', description: toUserMessage(e), variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      await callAdmin({ action: 'delete', userId: confirmDelete.id });
      toast({ title: 'User deleted', description: 'The account and all related records were permanently removed.' });
      setConfirmDelete(null);
      load();
    } catch (e) {
      toast({ title: 'Failed', description: toUserMessage(e), variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const statusBadge = (u: UserRow) => {
    const s = suspensionState(u);
    if (s === 'active') return <Badge variant="destructive" className="text-[10px]">Suspended</Badge>;
    if (s === 'revoked') return <Badge variant="secondary" className="text-[10px]">Active · suspension revoked</Badge>;
    if (s === 'expired') return <Badge variant="secondary" className="text-[10px]">Active · suspension expired</Badge>;
    return <Badge variant="secondary" className="text-[10px]">Active</Badge>;
  };

  const list = useAdminList(users, { search: u => [u.id, u.name, u.email, u.phone, u.school], date: u => u.created_at, fields: [{ key: 'status', label: 'Account status', get: u => suspensionState(u) === 'active' ? 'suspended' : 'active', options: [{ value: 'active', label: 'Active' }, { value: 'suspended', label: 'Suspended' }] }, { key: 'school', label: 'Institution', get: u => u.school }] });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">User Management</h1>
        <p className="text-sm text-muted-foreground">{users.length} registered users · suspend, revoke or remove accounts</p>
      </div>

      <AdminFilterBar list={list} />
      <div className="rounded-lg border border-border bg-card overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="hidden md:table-cell">Email</TableHead>
              <TableHead className="hidden lg:table-cell">Phone</TableHead>
              <TableHead className="hidden lg:table-cell">School</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.items.map((u) => {
              const state = suspensionState(u);
              return (
                <TableRow key={u.id} className={state === 'active' ? 'opacity-70' : ''}>
                  <TableCell className="text-sm font-medium">{u.name}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">{u.phone ?? '—'}</TableCell>
                  <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">{u.school ?? '—'}</TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      {statusBadge(u)}
                      {state === 'active' && (
                        <p className="text-[10px] text-muted-foreground">
                          {u.suspended_until ? `Until ${format(new Date(u.suspended_until), 'PPp')}` : 'Indefinite'}
                          {u.suspension_reason ? ` · ${u.suspension_reason}` : ''}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {state === 'active' ? (
                        <Button size="sm" variant="ghost" className="h-7 text-success gap-1"
                          onClick={() => setRevokeTarget(u)}>
                          <ShieldCheck className="h-3.5 w-3.5" /> Revoke
                        </Button>
                      ) : (
                        <Button size="sm" variant="ghost" className="h-7 text-warning gap-1"
                          onClick={() => openSuspend(u)}>
                          <Ban className="h-3.5 w-3.5" /> Suspend
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive"
                        onClick={() => setConfirmDelete(u)} title="Delete user">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {list.total === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">No users yet</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <AdminPagination list={list} />

      {/* Suspend dialog */}
      <Dialog open={!!suspendTarget} onOpenChange={(o) => !o && setSuspendTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Suspend {suspendTarget?.name}</DialogTitle>
            <DialogDescription>Choose how long the account should stay suspended and why.</DialogDescription>
          </DialogHeader>

          {!confirmSuspend ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Duration</Label>
                <div className="flex flex-wrap gap-2">
                  {DURATIONS.map((d) => (
                    <Button key={d.label} type="button" size="sm"
                      variant={durationDays === d.days ? 'default' : 'outline'}
                      onClick={() => setDurationDays(d.days)}>
                      {d.label}
                    </Button>
                  ))}
                </div>
                {durationDays === 0 && (
                  <Input type="number" min={1} placeholder="Number of days" value={customDays}
                    onChange={(e) => setCustomDays(e.target.value)} />
                )}
              </div>
              <div className="space-y-2">
                <Label>Reason</Label>
                <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Repeated fake accommodation listings" />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSuspendTarget(null)}>Cancel</Button>
                <Button disabled={!endDate || !reason.trim()} onClick={() => setConfirmSuspend(true)}>Continue</Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm space-y-1">
                <p><span className="text-muted-foreground">User:</span> <b>{suspendTarget?.name}</b></p>
                <p><span className="text-muted-foreground">Reason:</span> {reason}</p>
                <p><span className="text-muted-foreground">Starts:</span> {format(new Date(), 'PPp')}</p>
                <p><span className="text-muted-foreground">Ends:</span> {endDate ? format(endDate, 'PPp') : '—'}</p>
              </div>
              <p className="text-xs text-muted-foreground">
                The user will be notified and blocked from buying, uploading and creating listings until the end date.
              </p>
              <DialogFooter>
                <Button variant="outline" onClick={() => setConfirmSuspend(false)}>Back</Button>
                <Button onClick={doSuspend} disabled={busy}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Confirm suspension
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Revoke confirmation */}
      <AlertDialog open={!!revokeTarget} onOpenChange={(o) => !o && setRevokeTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke suspension?</AlertDialogTitle>
            <AlertDialogDescription>
              <b>{revokeTarget?.name}</b> will regain full access immediately and will be notified.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doRevoke} disabled={busy}>Revoke suspension</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-destructive" /> Delete this account permanently?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete <b>{confirmDelete?.name}</b> ({confirmDelete?.email})?
              Their profile, login, uploads, listings, purchases, transactions, payouts, notifications and stored
              files will be removed. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doDelete} disabled={busy}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminUsers;
