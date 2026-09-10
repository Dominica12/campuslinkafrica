import { useEffect, useState } from 'react';
import { toUserMessage } from '@/lib/errors';
import { Check, X, Trash2, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira, mapListing, type Listing } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import ListingImageGallery from '@/components/ListingImageGallery';

const AdminListings = () => {
  const { toast } = useToast();
  const [listings, setListings] = useState<Listing[]>([]);
  const [selected, setSelected] = useState<Listing | null>(null);

  const load = async () => {
    const { data } = await supabase.from('listings').select('*').order('created_at', { ascending: false });
    setListings((data ?? []).map(mapListing));
  };
  useEffect(() => { load(); }, []);

  const setStatus = async (id: string, status: 'approved' | 'rejected' | 'pending') => {
    const { error } = await supabase.from('listings').update({ status }).eq('id', id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: `Listing ${status}` });
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from('listings').delete().eq('id', id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Listing deleted' });
    load();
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
        <p className="text-sm text-muted-foreground">{listings.length} total listings</p>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead className="hidden md:table-cell">Type</TableHead>
              <TableHead className="hidden md:table-cell">School</TableHead>
              <TableHead>Price</TableHead>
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
                      <img src={l.images[0]} alt="" className="h-8 w-8 rounded object-cover cursor-pointer" onClick={() => setSelected(l)} />
                    ) : (
                      <div className="h-8 w-8 rounded bg-muted flex items-center justify-center text-[10px] text-muted-foreground">N/A</div>
                    )}
                    <span className="text-sm font-medium">{l.title}</span>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell text-xs capitalize text-muted-foreground">{l.type}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{l.school}</TableCell>
                <TableCell className="text-sm">{formatNaira(l.price)}</TableCell>
                <TableCell>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusColor(l.status)}`}>{l.status}</span>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="outline" className="h-7 w-7" title="View details" onClick={() => setSelected(l)}><Eye className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => setStatus(l.id, 'approved')}><Check className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setStatus(l.id, 'rejected')}><X className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => remove(l.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {listings.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">No listings yet</TableCell></TableRow>
            )}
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
