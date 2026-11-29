import ActionBy from '@/components/ActionBy';
import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, BadgeCheck, Eye, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira } from '@/lib/data';
import { notify } from '@/lib/notifications';
import { toUserMessage } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

interface Row {
  id: string;
  user_id: string;
  amount: number;
  bank: string;
  account_number: string;
  account_name: string;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  admin_note: string | null;
  paid_at: string | null;
  created_at: string;
  profile?: { name: string | null; email: string | null; phone: string | null };
  available_balance?: number;
}

const statusBadge = {
  pending: { label: 'Pending', cls: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  approved: { label: 'Approved', cls: 'bg-blue-100 text-blue-800 border-blue-200' },
  paid: { label: 'Paid', cls: 'bg-green-100 text-green-800 border-green-200' },
  rejected: { label: 'Rejected', cls: 'bg-red-100 text-red-800 border-red-200' },
};

const AdminWithdrawals = () => {
  const { toast } = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'paid' | 'rejected'>('all');
  const [selected, setSelected] = useState<Row | null>(null);
  const [rejecting, setRejecting] = useState<Row | null>(null);
  const [rejectNote, setRejectNote] = useState('');

  const load = async () => {
    const { data: ws } = await fetchAdminRows<{ user_id: string } & Record<string, unknown>>((from, to) => supabase.from('withdrawals').select('*').order('created_at', { ascending: false }).order('id').range(from, to));
    if (!ws) return setRows([]);
    const userIds = Array.from(new Set(ws.map((w) => w.user_id))) as string[];
    const [{ data: profiles }, ...summaries] = await Promise.all([
      supabase.from('profiles').select('id, name, email, phone').in('id', userIds),
      ...userIds.map((id) => supabase.rpc('wallet_summary_for', { _target_user_id: id })),
    ]);

    const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
    const summaryMap = new Map<string, { available_balance: number }>();
    summaries.forEach((result, index) => {
      const row = Array.isArray(result.data) ? result.data[0] : result.data;
      summaryMap.set(userIds[index], { available_balance: Number(row?.available_balance ?? 0) });
    });

    setRows(
      ws.map((w) => ({
        ...(w as Row),
        profile: profileMap.get(w.user_id) ?? undefined,
        available_balance: summaryMap.get(w.user_id)?.available_balance ?? 0,
      })),
    );
  };
  useEffect(() => { load(); }, []);

  const filtered = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
  const counts = {
    pending: rows.filter((r) => r.status === 'pending').length,
    approved: rows.filter((r) => r.status === 'approved').length,
    paid: rows.filter((r) => r.status === 'paid').length,
    rejected: rows.filter((r) => r.status === 'rejected').length,
  };

  const updateStatus = async (
    row: Row,
    next: 'approved' | 'paid' | 'rejected',
    note?: string,
  ) => {
    const patch: {
      status: string;
      paid_at?: string;
      paid_by?: string | null;
      admin_note?: string | null;
    } = { status: next };
    if (next === 'paid') {
      patch.paid_at = new Date().toISOString();
      const { data: user } = await supabase.auth.getUser();
      patch.paid_by = user.user?.id ?? null;
    }
    if (typeof note === 'string') patch.admin_note = note || null;

    const { error } = await supabase.from('withdrawals').update(patch).eq('id', row.id);
    if (error) {
      toast({ title: 'Update failed', description: toUserMessage(error), variant: 'destructive' });
      return;
    }

    if (next === 'approved') {
      await notify({
        userId: row.user_id,
        type: 'withdrawal_approved',
        title: 'Withdrawal approved',
        body: `Your withdrawal request of ${formatNaira(row.amount)} has been approved and is being processed.`,
        link: '/withdrawal',
      });
    } else if (next === 'paid') {
      await notify({
        userId: row.user_id,
        type: 'withdrawal_paid',
        title: 'Withdrawal paid',
        body: `${formatNaira(row.amount)} has been sent to your bank account.`,
        link: '/withdrawal',
      });
    } else if (next === 'rejected') {
      await notify({
        userId: row.user_id,
        type: 'withdrawal_rejected',
        title: 'Withdrawal rejected',
        body: note?.trim() || 'Your withdrawal request was rejected. Please contact support.',
        link: '/withdrawal',
      });
    }

    toast({ title: `Marked ${next}` });
    setSelected(null);
    setRejecting(null);
    setRejectNote('');
    load();
  };

  const list = useAdminList(filtered, { scope: filter, search: r => [r.id, r.profile?.name, r.profile?.email, r.profile?.phone, r.bank, r.account_name, r.account_number], date: r => r.created_at, fields: [{ key: 'bank', label: 'Bank', get: r => r.bank }] });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Payout Requests</h1>
          <p className="text-sm text-muted-foreground">
            {counts.pending} pending · {counts.approved} approved · {counts.paid} paid · {counts.rejected} rejected
          </p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
          {(['all', 'pending', 'approved', 'paid', 'rejected'] as const).map((k) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === k ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <AdminFilterBar list={list} />
      <div className="overflow-auto rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead className="hidden md:table-cell">Contact</TableHead>
              <TableHead>Requested Amount</TableHead>
              <TableHead className="hidden lg:table-cell">Balance</TableHead>
              <TableHead className="hidden md:table-cell">Bank Details</TableHead>
              <TableHead className="hidden md:table-cell">Requested</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.items.map((r) => {
              const s = statusBadge[r.status];
              return (
                <TableRow key={r.id}>
                  <TableCell className="text-sm font-medium">
                    {r.profile?.name ?? '—'}
                    <div className="text-[11px] font-normal text-muted-foreground">{r.profile?.email ?? '—'}</div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{r.profile?.phone ?? '—'}</TableCell>
                  <TableCell className="text-sm font-semibold text-primary">{formatNaira(r.amount)}</TableCell>
                  <TableCell className="hidden lg:table-cell text-xs">{formatNaira(r.available_balance ?? 0)}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs">
                    {r.bank}
                    <div className="text-[10px] text-muted-foreground">{r.account_number}</div>
                    <div className="text-[10px] text-muted-foreground">{r.account_name}</div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                    {format(new Date(r.created_at), 'MMM d, p')}
                  </TableCell>
                  <TableCell><Badge className={`text-[10px] ${s.cls}`}>{s.label}</Badge><ActionBy recordId={r.id} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => setSelected(r)} title="View">
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      {r.status === 'pending' && (
                        <>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-blue-600" onClick={() => updateStatus(r, 'approved')} title="Approve">
                            <CheckCircle className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setRejecting(r)} title="Reject">
                            <XCircle className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                      {r.status === 'approved' && (
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => updateStatus(r, 'paid')} title="Mark Paid">
                          <BadgeCheck className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {list.total === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-12 text-center text-sm text-muted-foreground">
                  No withdrawal requests
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <AdminPagination list={list} />

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-lg">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Withdrawal Request</DialogTitle>
                <DialogDescription className="flex items-center gap-1 text-xs">
                  <Clock className="h-3 w-3" /> {format(new Date(selected.created_at), 'PPpp')}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs">
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <p className="text-[10px] uppercase text-muted-foreground">User</p>
                  <p className="font-medium">{selected.profile?.name ?? '—'}</p>
                  <p className="text-muted-foreground">{selected.profile?.email ?? '—'}</p>
                  <p className="text-muted-foreground">{selected.profile?.phone ?? '—'}</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1">
                  <p>Amount requested: <span className="font-semibold text-primary">{formatNaira(selected.amount)}</span></p>
                  <p>Available balance: <span className="font-semibold">{formatNaira(selected.available_balance ?? 0)}</span></p>
                </div>
                <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1">
                  <p>Bank: <span className="font-medium">{selected.bank}</span></p>
                  <p>Account #: <span className="font-mono">{selected.account_number}</span></p>
                  <p>Account name: <span className="font-medium">{selected.account_name}</span></p>
                </div>
                {selected.paid_at && (
                  <p className="rounded-lg bg-success/10 p-2 text-success">
                    Paid on {format(new Date(selected.paid_at), 'PPpp')}
                  </p>
                )}
                {selected.admin_note && (
                  <p className="rounded-lg bg-muted p-2">Note: {selected.admin_note}</p>
                )}
              </div>
              <DialogFooter className="gap-2">
                {selected.status === 'pending' && (
                  <>
                    <Button variant="outline" size="sm" onClick={() => setRejecting(selected)}>
                      <XCircle className="mr-1 h-3.5 w-3.5" /> Reject
                    </Button>
                    <Button size="sm" onClick={() => updateStatus(selected, 'approved')}>
                      <CheckCircle className="mr-1 h-3.5 w-3.5" /> Approve
                    </Button>
                  </>
                )}
                {selected.status === 'approved' && (
                  <Button size="sm" onClick={() => updateStatus(selected, 'paid')}>
                    <BadgeCheck className="mr-1 h-3.5 w-3.5" /> Mark as Paid
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Withdrawal</DialogTitle>
            <DialogDescription className="text-xs">The user will be notified with this reason.</DialogDescription>
          </DialogHeader>
          <Input
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
            placeholder="e.g. Bank details don't match account"
          />
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => rejecting && updateStatus(rejecting, 'rejected', rejectNote.trim())}
            >
              Reject Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminWithdrawals;
