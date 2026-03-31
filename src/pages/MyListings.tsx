import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, MoreVertical, Pencil, Trash2, EyeOff, Home, Users, ArrowLeft } from 'lucide-react';
import { mockListings, mockRoommateRequests, formatNaira } from '@/lib/mock-data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';

type ListingItem = {
  id: string;
  title: string;
  type: 'accommodation' | 'roommate';
  school: string;
  price: number;
  status: 'pending' | 'approved' | 'rejected';
  available: boolean;
};

const statusConfig: Record<string, { label: string; className: string }> = {
  approved: { label: 'Active', className: 'bg-success/15 text-success border-success/20' },
  pending: { label: 'Pending Approval', className: 'bg-amber-100 text-amber-700 border-amber-200' },
  rejected: { label: 'Rejected', className: 'bg-destructive/15 text-destructive border-destructive/20' },
  unavailable: { label: 'Unavailable', className: 'bg-muted text-muted-foreground border-border' },
};

const MyListings = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const initialItems: ListingItem[] = [
    ...mockListings.map((l) => ({
      id: l.id,
      title: l.title,
      type: 'accommodation' as const,
      school: l.school,
      price: l.price,
      status: l.status,
      available: true,
    })),
    ...mockRoommateRequests.map((r) => ({
      id: `rm-${r.id}`,
      title: `Roommate Request – ${r.school}`,
      type: 'roommate' as const,
      school: r.school,
      price: r.budget,
      status: r.status,
      available: true,
    })),
  ];

  const [items, setItems] = useState<ListingItem[]>(initialItems);

  const handleDelete = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    toast({ title: 'Listing deleted' });
  };

  const handleToggleAvailability = (id: string) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, available: !i.available } : i))
    );
    toast({ title: 'Listing updated' });
  };

  const getStatus = (item: ListingItem) => {
    if (!item.available) return statusConfig.unavailable;
    return statusConfig[item.status];
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-background px-4 py-3">
        <button onClick={() => navigate('/profile')} className="text-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-base font-bold text-foreground">My Listings</h1>
      </div>

      {items.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center px-6 pt-32 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <Home className="h-7 w-7 text-muted-foreground" />
          </div>
          <p className="mb-1 text-sm font-semibold text-foreground">You haven't posted any listings yet</p>
          <p className="mb-6 text-xs text-muted-foreground">Create your first accommodation or roommate listing</p>
          <Button onClick={() => navigate('/create-listing')}>
            <Plus className="h-4 w-4" />
            Create Listing
          </Button>
        </div>
      ) : (
        <div className="space-y-3 p-4">
          {items.map((item) => {
            const st = getStatus(item);
            return (
              <div
                key={item.id}
                className={`rounded-xl border border-border bg-card p-4 shadow-sm transition-opacity ${!item.available ? 'opacity-60' : ''}`}
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {item.type === 'accommodation' ? (
                      <Home className="h-4 w-4 shrink-0 text-primary" />
                    ) : (
                      <Users className="h-4 w-4 shrink-0 text-accent" />
                    )}
                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      {item.type}
                    </span>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="rounded-md p-1 hover:bg-secondary">
                        <MoreVertical className="h-4 w-4 text-muted-foreground" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onClick={() => navigate('/create-listing')}>
                        <Pencil className="mr-2 h-3.5 w-3.5" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleToggleAvailability(item.id)}>
                        <EyeOff className="mr-2 h-3.5 w-3.5" />
                        {item.available ? 'Mark Unavailable' : 'Mark Available'}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 className="mr-2 h-3.5 w-3.5" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <h3 className="mb-2 text-sm font-semibold leading-tight text-card-foreground line-clamp-2">
                  {item.title}
                </h3>

                <p className="mb-3 text-xs text-muted-foreground">{item.school}</p>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-primary">{formatNaira(item.price)}</span>
                  <Badge variant="outline" className={`text-[10px] ${st.className}`}>
                    {st.label}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FAB */}
      {items.length > 0 && (
        <button
          onClick={() => navigate('/create-listing')}
          className="fixed bottom-24 right-4 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg active:scale-95"
        >
          <Plus className="h-5 w-5" />
        </button>
      )}
    </div>
  );
};

export default MyListings;
