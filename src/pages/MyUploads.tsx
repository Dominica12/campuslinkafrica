import { useEffect, useState } from 'react';
import { toUserMessage } from '@/lib/errors';
import { ArrowLeft, Plus, Pencil, Trash2, Upload, FileText, Download, TrendingUp, Wallet, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { mapPQ, formatNaira, sellerEarnings, platformEarnings, type PastQuestion } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const statusConfig = {
  pending: { label: 'Pending', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  approved: { label: 'Approved', className: 'bg-green-100 text-green-800 border-green-200' },
  rejected: { label: 'Rejected', className: 'bg-red-100 text-red-800 border-red-200' },
};

const MyUploads = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [uploads, setUploads] = useState<PastQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<PastQuestion | null>(null);
  const [editPrice, setEditPrice] = useState('');

  const refresh = async () => {
    if (!user) return;
    const { data } = await supabase.from('past_questions').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setUploads((data ?? []).map(mapPQ));
    setLoading(false);
  };
  useEffect(() => { refresh(); }, [user]);

  const totalGross = uploads.filter((u) => u.status === 'approved').reduce((sum, u) => sum + u.price * u.downloads, 0);
  const totalEarnings = Math.round(totalGross * 0.8);
  const totalCommission = Math.round(totalGross * 0.2);
  const totalDownloads = uploads.reduce((sum, u) => sum + u.downloads, 0);

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('past_questions').delete().eq('id', id);
    if (error) { toast({ title: 'Could not delete', description: toUserMessage(error), variant: 'destructive' }); return; }
    setUploads(prev => prev.filter(u => u.id !== id));
    toast({ title: 'Upload deleted' });
  };

  const handleEditPrice = async () => {
    if (!editingItem) return;
    const price = Number(editPrice);
    if (price < 100 || price > 3000) {
      toast({ title: 'Price must be ₦100 – ₦3,000', variant: 'destructive' });
      return;
    }
    const { error } = await supabase.from('past_questions').update({ price }).eq('id', editingItem.id);
    if (error) { toast({ title: 'Update failed', description: toUserMessage(error), variant: 'destructive' }); return; }
    setUploads(prev => prev.map(u => u.id === editingItem.id ? { ...u, price } : u));
    setEditingItem(null);
    toast({ title: 'Price updated' });
  };

  const openEdit = (item: PastQuestion) => {
    setEditingItem(item);
    setEditPrice(String(item.price));
  };

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  }

  if (uploads.length === 0) {
    return (
      <div className="min-h-screen pb-20">
        <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-12 pb-3">
          <button onClick={() => navigate('/profile')} className="text-foreground"><ArrowLeft className="h-5 w-5" /></button>
          <h1 className="text-lg font-bold text-foreground">My Uploads</h1>
        </div>
        <div className="flex flex-col items-center justify-center px-6 pt-32 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted"><Upload className="h-8 w-8 text-muted-foreground" /></div>
          <h2 className="mb-1 text-base font-semibold text-foreground">You haven't uploaded any past questions yet</h2>
          <p className="mb-6 text-sm text-muted-foreground">Start earning by sharing past questions with students</p>
          <Button onClick={() => navigate('/past-questions')}><Plus className="mr-1 h-4 w-4" />Upload Past Question</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-12 pb-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/profile')} className="text-foreground"><ArrowLeft className="h-5 w-5" /></button>
          <h1 className="text-lg font-bold text-foreground">My Uploads</h1>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 px-4 pt-4">
        <div className="rounded-xl border border-border bg-card p-3 text-center shadow-sm">
          <Download className="mx-auto mb-1 h-5 w-5 text-accent" />
          <p className="text-sm font-bold text-card-foreground">{totalDownloads}</p>
          <p className="text-[10px] text-muted-foreground">Downloads</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 text-center shadow-sm">
          <TrendingUp className="mx-auto mb-1 h-5 w-5 text-success" />
          <p className="text-sm font-bold text-card-foreground">{formatNaira(totalEarnings)}</p>
          <p className="text-[10px] text-muted-foreground">Your earnings (80%)</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 text-center shadow-sm">
          <Wallet className="mx-auto mb-1 h-5 w-5 text-muted-foreground" />
          <p className="text-sm font-bold text-card-foreground">{formatNaira(totalCommission)}</p>
          <p className="text-[10px] text-muted-foreground">Platform (20%)</p>
        </div>
      </div>

      <div className="space-y-3 px-4 pt-4">
        {uploads.map((item) => {
          const status = statusConfig[item.status];
          const earnings = item.status === 'approved' ? sellerEarnings(item.price, item.downloads) : 0;
          const commission = item.status === 'approved' ? platformEarnings(item.price, item.downloads) : 0;

          return (
            <div key={item.id} className="animate-fade-in rounded-xl border border-border bg-card p-4 shadow-sm">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <FileText className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold leading-tight text-card-foreground">{item.course}</h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">{item.school} · {item.year}</p>
                  </div>
                </div>
                <Badge className={`shrink-0 text-[10px] ${status.className}`}>{status.label}</Badge>
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="font-semibold text-primary">{formatNaira(item.price)}</span>
                <span className="flex items-center gap-1"><Download className="h-3 w-3" />{item.downloads}</span>
                <span className="flex items-center gap-1 text-success"><TrendingUp className="h-3 w-3" />You: {formatNaira(earnings)}</span>
                <span className="flex items-center gap-1">Platform: {formatNaira(commission)}</span>
              </div>

              <div className="flex gap-2">
                {item.status === 'approved' && (
                  <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => openEdit(item)}>
                    <Pencil className="mr-1 h-3 w-3" /> Edit Price
                  </Button>
                )}
                <Button variant="outline" size="sm" className="h-8 text-xs text-destructive hover:text-destructive" onClick={() => handleDelete(item.id)}>
                  <Trash2 className="mr-1 h-3 w-3" /> Delete
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={!!editingItem} onOpenChange={() => setEditingItem(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Price</DialogTitle></DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Price (₦100 – ₦3,000)</Label>
            <Input type="number" min={100} max={3000} value={editPrice} onChange={(e) => setEditPrice(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingItem(null)}>Cancel</Button>
            <Button onClick={handleEditPrice}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MyUploads;
