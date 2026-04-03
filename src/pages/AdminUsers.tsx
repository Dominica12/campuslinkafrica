import { useState } from 'react';
import { Trash2, Ban, ShieldCheck } from 'lucide-react';
import { mockAdminUsers } from '@/lib/admin-mock-data';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';

const AdminUsers = () => {
  const { toast } = useToast();
  const [users, setUsers] = useState(mockAdminUsers);

  const handleDelete = (id: string) => {
    setUsers(prev => prev.filter(u => u.id !== id));
    toast({ title: 'User deleted' });
  };

  const toggleSuspend = (id: string) => {
    setUsers(prev => prev.map(u => {
      if (u.id !== id) return u;
      const newStatus = u.status === 'active' ? 'suspended' as const : 'active' as const;
      toast({ title: newStatus === 'suspended' ? 'User suspended' : 'User reactivated' });
      return { ...u, status: newStatus };
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">User Management</h1>
        <p className="text-sm text-muted-foreground">{users.length} registered users</p>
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
              <TableRow key={u.id}>
                <TableCell className="text-sm font-medium">{u.name}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{u.email}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{u.phone}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{u.school}</TableCell>
                <TableCell>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${u.status === 'active' ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>
                    {u.status}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => toggleSuspend(u.id)} title={u.status === 'active' ? 'Suspend' : 'Reactivate'}>
                      {u.status === 'active' ? <Ban className="h-3.5 w-3.5 text-warning" /> : <ShieldCheck className="h-3.5 w-3.5 text-success" />}
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => handleDelete(u.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default AdminUsers;
