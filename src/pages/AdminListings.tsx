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

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader><DialogTitle className="text-base">{selected.title}</DialogTitle></DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <div className="flex justify-between"><span className="text-muted-foreground">Type</span><span className="font-medium capitalize">{selected.type}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">School</span><span className="font-medium">{selected.school}</span></div>
                  {selected.location && <div className="flex justify-between"><span className="text-muted-foreground">Location</span><span className="font-medium">{selected.location}</span></div>}
                  <div className="flex justify-between"><span className="text-muted-foreground">Price</span><span className="font-semibold text-primary">{formatNaira(selected.price)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Status</span><span className="font-medium capitalize">{selected.status}</span></div>
                </div>
                <ListingImageGallery images={selected.images ?? []} label="Listing photos" />
                {selected.description && (
                  <div className="rounded-lg border border-border p-3">
                    <p className="mb-1 text-[10px] uppercase text-muted-foreground">Description</p>
                    <p className="whitespace-pre-wrap text-xs text-muted-foreground">{selected.description}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminListings;
