import { useState } from 'react';
import { Check, X, Trash2, Flag, Eye } from 'lucide-react';
import { mockListings, mockRoommateRequests, formatNaira } from '@/lib/mock-data';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';

const AdminListings = () => {
  const { toast } = useToast();
  const [listings, setListings] = useState(mockListings);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const handleAction = (id: string, action: string) => {
    toast({ title: `Listing ${action}`, description: `Listing ID ${id} has been ${action.toLowerCase()}.` });
    if (action === 'Deleted') setListings(prev => prev.filter(l => l.id !== id));
  };

  const statusColor = (s: string) => {
    if (s === 'approved') return 'bg-success/10 text-success';
    if (s === 'rejected') return 'bg-destructive/10 text-destructive';
    return 'bg-warning/10 text-warning';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Listings Management</h1>
        <p className="text-sm text-muted-foreground">{listings.length} accommodation listings · {mockRoommateRequests.length} roommate requests</p>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead className="hidden md:table-cell">School</TableHead>
              <TableHead>Price</TableHead>
              <TableHead className="hidden md:table-cell">WhatsApp</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {listings.map((l) => (
              <TableRow key={l.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {l.images?.[0] ? (
                      <img src={l.images[0]} alt="" className="h-8 w-8 rounded object-cover cursor-pointer" onClick={() => setPreviewImage(l.images[0])} />
                    ) : (
                      <div className="h-8 w-8 rounded bg-muted flex items-center justify-center text-[10px] text-muted-foreground">N/A</div>
                    )}
                    <span className="text-sm font-medium">{l.title}</span>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{l.school}</TableCell>
                <TableCell className="text-sm">{formatNaira(l.price)}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{l.whatsapp}</TableCell>
                <TableCell>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusColor(l.status)}`}>{l.status}</span>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => handleAction(l.id, 'Approved')}><Check className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => handleAction(l.id, 'Rejected')}><X className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-warning" onClick={() => handleAction(l.id, 'Flagged')}><Flag className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => handleAction(l.id, 'Deleted')}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Image Preview</DialogTitle></DialogHeader>
          {previewImage && <img src={previewImage} alt="Listing" className="w-full rounded-lg object-contain max-h-[70vh]" />}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminListings;
