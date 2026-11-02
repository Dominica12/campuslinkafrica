import { useEffect, useMemo, useState } from 'react';
import { toUserMessage } from '@/lib/errors';
import { useNavigate } from 'react-router-dom';
import { Plus, MoreVertical, Trash2, EyeOff, Home, Users, ArrowLeft, Loader2, RefreshCcw, Upload, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { mapListing, formatNaira, LISTING_FEES, PLATFORM_BANK, type Listing } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { notify } from '@/lib/notifications';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { canResubmit, canRequestRefund, REFUND_LABELS } from '@/lib/listingRefunds';
import PaymentActions from '@/components/PaymentActions';

type DisplayStatus = 'pending_payment' | 'payment_review' | 'approved' | 'active' | 'expiring' | 'expired' | 'rejected' | 'unavailable';

const statusConfig: Record<DisplayStatus, { label: string; className: string }> = {
  pending_payment: { label: 'Pending Payment', className: 'bg-amber-100 text-amber-700 border-amber-200' },
  payment_review: { label: 'Payment Under Review', className: 'bg-blue-100 text-blue-700 border-blue-200' },
  approved: { label: 'Approved', className: 'bg-success/15 text-success border-success/20' },
  active: { label: 'Active', className: 'bg-success/15 text-success border-success/20' },
  expiring: { label: 'Expiring Soon', className: 'bg-amber-100 text-amber-700 border-amber-200' },
  expired: { label: 'Expired', className: 'bg-muted text-muted-foreground border-border' },
  rejected: { label: 'Rejected', className: 'bg-destructive/15 text-destructive border-destructive/20' },
  unavailable: { label: 'Unavailable', className: 'bg-muted text-muted-foreground border-border' },
};

const getDisplayStatus = (l: Listing): DisplayStatus => {
  if (l.paymentStatus === 'rejected' || l.status === 'rejected') return 'rejected';
  if (l.paymentStatus === 'unpaid') return 'pending_payment';
  if (l.paymentStatus === 'pending_review') return 'payment_review';
  if (!l.available) return 'unavailable';
  if (l.expiresAt) {
    const ms = new Date(l.expiresAt).getTime() - Date.now();
    if (ms <= 0) return 'expired';
    if (ms < 3 * 24 * 60 * 60 * 1000) return 'expiring';
  }
  if (l.status === 'approved') return 'active';
  return 'approved';
};

const MyListings = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [renewing, setRenewing] = useState<Listing | null>(null);
  const [renewReceipt, setRenewReceipt] = useState<File | null>(null);
  const [submittingRenew, setSubmittingRenew] = useState(false);
  const [editing, setEditing] = useState<Listing | null>(null);
  const [form, setForm] = useState({ title: '', description: '', location: '', price: '' });
  const [refunding, setRefunding] = useState<Listing | null>(null);
  const [bank, setBank] = useState({ bank: '', name: '', number: '', note: '' });
  const [busy, setBusy] = useState(false);

  const [keptImages, setKeptImages] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const openEdit = (l: Listing) => { setEditing(l); setKeptImages(l.images ?? []); setNewFiles([]); setForm({ title: l.title, description: l.description ?? '', location: l.location ?? '', price: String(l.price) }); };
  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const imgs = Array.from(list).filter((f) => f.type.startsWith('image/') && f.size <= 5 * 1024 * 1024);
    if (imgs.length < list.length) toast({ title: 'Only images up to 5MB are allowed', variant: 'destructive' });
    setNewFiles((p) => [...p, ...imgs].slice(0, Math.max(0, 5 - keptImages.length)));
  };
  const submitResubmit = async () => {
    if (!editing || !user) return;
    if (!form.title.trim() || !(Number(form.price) > 0)) return toast({ title: 'Enter a title and valid price', variant: 'destructive' });
    if (editing.type === 'accommodation' && keptImages.length + newFiles.length === 0) return toast({ title: 'Add at least one photo', variant: 'destructive' });
    setBusy(true);
    const images = [...keptImages];
    for (const file of newFiles) {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from('listing-images').upload(path, file);
      if (upErr) { setBusy(false); return toast({ title: 'Photo upload failed', description: toUserMessage(upErr), variant: 'destructive' }); }
      images.push(supabase.storage.from('listing-images').getPublicUrl(path).data.publicUrl);
    }
    const { error: e1 } = await supabase.from('listings').update({ title: form.title.trim(), description: form.description.trim() || null, location: form.location.trim() || null, price: Number(form.price), images }).eq('id', editing.id);
    const { error } = e1 ? { error: e1 } : await supabase.rpc('resubmit_listing', { _listing_id: editing.id });
    setBusy(false);
    if (error) return toast({ title: 'Could not resubmit', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Resubmitted for review', description: 'No extra fee needed. We will notify you after review.' });
    setEditing(null); refresh();
  };
  const submitRefund = async () => {
    if (!refunding) return;
    if (!bank.bank.trim() || !bank.name.trim() || !/^\d{10}$/.test(bank.number)) return toast({ title: 'Enter bank, account name and a 10-digit account number', variant: 'destructive' });
    setBusy(true);
    const { error } = await supabase.rpc('request_listing_refund', { _listing_id: refunding.id, _bank: bank.bank.trim(), _account_name: bank.name.trim(), _account_number: bank.number, _note: bank.note.trim() });
    setBusy(false);
    if (error) return toast({ title: 'Could not request refund', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Refund requested', description: 'The fee will be sent to your bank account, not your wallet.' });
    setRefunding(null); setBank({ bank: '', name: '', number: '', note: '' }); refresh();
  };

  const refresh = async () => {
    if (!user) return;
    const { data } = await supabase.from('listings').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setItems((data ?? []).map(mapListing));
    setLoading(false);
  };
  useEffect(() => { refresh(); }, [user]);

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('listings').delete().eq('id', id);
    if (error) { toast({ title: 'Could not delete', description: toUserMessage(error), variant: 'destructive' }); return; }
    setItems(prev => prev.filter(i => i.id !== id));
    toast({ title: 'Listing deleted' });
  };

  const handleToggleAvailability = async (item: Listing) => {
    const { error } = await supabase.from('listings').update({ available: !item.available }).eq('id', item.id);
    if (error) { toast({ title: 'Update failed', description: toUserMessage(error), variant: 'destructive' }); return; }
    setItems(prev => prev.map(i => i.id === item.id ? { ...i, available: !i.available } : i));
    toast({ title: 'Listing updated' });
  };

  const submitRenewal = async () => {
    if (!renewing || !renewReceipt || !user) return;
    setSubmittingRenew(true);
    try {
      const ext = renewReceipt.name.split('.').pop() || 'jpg';
      const path = `${user.id}/renew-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from('payment-proofs').upload(path, renewReceipt);
      if (upErr) throw upErr;
      const fee = LISTING_FEES[renewing.type];
      const { error } = await supabase.from('listings').update({
        payment_status: 'pending_review',
        payment_proof_path: path,
        payment_submitted_at: new Date().toISOString(),
        payment_approved_at: null,
        rejection_reason: null,
        listing_fee: fee,
      }).eq('id', renewing.id);
      if (error) throw error;
      await notify({
        userId: user.id,
        type: 'payment_confirmed',
        title: 'Renewal payment received',
        body: `We received your ${formatNaira(fee)} renewal payment. Your listing will be reactivated once approved.`,
        link: '/my-listings',
      });
      toast({ title: 'Renewal submitted', description: 'We will notify you once your payment is approved.' });
      setRenewing(null);
      setRenewReceipt(null);
      refresh();
    } catch (err) {
      toast({ title: 'Could not submit', description: toUserMessage(err as { message?: string }), variant: 'destructive' });
    } finally {
      setSubmittingRenew(false);
    }
  };

  const daysLeft = (expiresAt: string | null) => {
    if (!expiresAt) return null;
    const ms = new Date(expiresAt).getTime() - Date.now();
    if (ms <= 0) return 0;
    return Math.ceil(ms / (24 * 60 * 60 * 1000));
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-background px-4 py-3">
        <button onClick={() => navigate('/profile')} className="text-foreground"><ArrowLeft className="h-5 w-5" /></button>
        <h1 className="text-base font-bold text-foreground">My Listings</h1>
      </div>

      {loading ? (
        <div className="flex justify-center pt-24"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 pt-32 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted"><Home className="h-7 w-7 text-muted-foreground" /></div>
          <p className="mb-1 text-sm font-semibold text-foreground">You haven't posted any listings yet</p>
          <p className="mb-6 text-xs text-muted-foreground">Create your first accommodation or roommate listing</p>
          <Button onClick={() => navigate('/create-listing')}><Plus className="h-4 w-4" />Create Listing</Button>
        </div>
      ) : (
        <div className="space-y-3 p-4">
          {items.map((item) => {
            const key = getDisplayStatus(item);
            const st = statusConfig[key];
            const days = daysLeft(item.expiresAt);
            const canRenew = key === 'expired' || key === 'expiring';
            return (
              <div key={item.id} className={`rounded-xl border border-border bg-card p-4 shadow-sm ${key === 'expired' || key === 'unavailable' ? 'opacity-70' : ''}`}>
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {item.type === 'accommodation' ? <Home className="h-4 w-4 shrink-0 text-primary" /> : <Users className="h-4 w-4 shrink-0 text-accent" />}
                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{item.type}</span>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="rounded-md p-1 hover:bg-secondary"><MoreVertical className="h-4 w-4 text-muted-foreground" /></button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onClick={() => handleToggleAvailability(item)}>
                        <EyeOff className="mr-2 h-3.5 w-3.5" />{item.available ? 'Mark Unavailable' : 'Mark Available'}
                      </DropdownMenuItem>
                      {canRenew && (
                        <DropdownMenuItem onClick={() => setRenewing(item)}>
                          <RefreshCcw className="mr-2 h-3.5 w-3.5" />Renew Listing
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDelete(item.id)}>
                        <Trash2 className="mr-2 h-3.5 w-3.5" />Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <h3 className="mb-1 text-sm font-semibold leading-tight text-card-foreground line-clamp-2">{item.title}</h3>
                <p className="mb-2 text-xs text-muted-foreground">{item.school}</p>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-primary">{formatNaira(item.price)}</span>
                  <Badge variant="outline" className={`text-[10px] ${st.className}`}>{st.label}</Badge>
                </div>
                {item.expiresAt && key !== 'pending_payment' && key !== 'payment_review' && key !== 'rejected' && (
                  <p className="text-[10px] text-muted-foreground">
                    {days && days > 0 ? `Expires in ${days} day${days === 1 ? '' : 's'}` : 'Expired'} · {new Date(item.expiresAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                )}
                {key === 'rejected' && item.rejectionReason && (
                  <p className="text-[10px] text-destructive mt-1">Reason: {item.rejectionReason}</p>
                )}
                {key === 'rejected' && item.refundStatus !== 'none' && (
                  <p className="text-[10px] mt-1 text-muted-foreground">Refund: <span className="font-semibold text-foreground">{REFUND_LABELS[item.refundStatus]}</span></p>
                )}
                {(canResubmit(item) || canRequestRefund(item)) && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {canResubmit(item) && <Button size="sm" className="h-8 text-xs" onClick={() => openEdit(item)}>Edit & resubmit</Button>}
                  </div>
                )}
                <PaymentActions kind="listing" id={item.id} verified={!!item.paymentVerified} status={item.paymentStatus} refundStatus={item.refundStatus} eligibilityReason={item.refundEligibilityReason} reference={item.paymentReference} onSaved={refresh} />
                {canRenew && (
                  <Button size="sm" variant="outline" className="mt-3 w-full h-8 text-xs" onClick={() => setRenewing(item)}>
                    <RefreshCcw className="h-3 w-3" /> Renew for {formatNaira(LISTING_FEES[item.type])}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {items.length > 0 && (
        <button onClick={() => navigate('/create-listing')} className="fixed bottom-24 right-4 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg active:scale-95">
          <Plus className="h-5 w-5" />
        </button>
      )}

      <Dialog open={!!renewing} onOpenChange={(o) => { if (!o) { setRenewing(null); setRenewReceipt(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Renew listing</DialogTitle>
            <DialogDescription>
              Pay {renewing && formatNaira(LISTING_FEES[renewing.type])} to reactivate this listing for another 30 days.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="rounded-lg border border-border p-3 space-y-1">
              <p className="text-[10px] uppercase text-muted-foreground">Transfer to</p>
              <p className="font-medium">{PLATFORM_BANK.bankName}</p>
              <p className="text-xs">{PLATFORM_BANK.accountName} · {PLATFORM_BANK.accountNumber}</p>
            </div>
            <label className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border py-5 cursor-pointer hover:border-primary">
              {renewReceipt ? (
                <><CheckCircle2 className="h-5 w-5 text-success" /><span className="text-xs">{renewReceipt.name}</span></>
              ) : (
                <><Upload className="h-5 w-5 text-muted-foreground" /><span className="text-xs text-muted-foreground">Tap to upload receipt</span></>
              )}
              <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => setRenewReceipt(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenewing(null)}>Cancel</Button>
            <Button disabled={!renewReceipt || submittingRenew} onClick={submitRenewal}>
              {submittingRenew && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-md max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit & resubmit</DialogTitle>
            <DialogDescription>Fix the issue{editing?.rejectionReason ? ` (“${editing.rejectionReason}”)` : ''} and send it back for review. No extra fee.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Input placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <Input type="number" placeholder="Price (₦)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            <Textarea rows={4} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <p className="text-xs font-medium text-muted-foreground">Photos ({keptImages.length + newFiles.length}/5)</p>
            <div className="grid grid-cols-4 gap-2">
              {keptImages.map((src) => (
                <div key={src} className="relative">
                  <img src={src} alt="" className="h-16 w-full rounded object-cover" />
                  <button type="button" aria-label="Remove photo" onClick={() => setKeptImages((p) => p.filter((x) => x !== src))} className="absolute right-0.5 top-0.5 rounded-full bg-background/90 p-0.5"><Trash2 className="h-3 w-3 text-destructive" /></button>
                </div>
              ))}
              {newFiles.map((f, i) => (
                <div key={i} className="relative">
                  <img src={URL.createObjectURL(f)} alt="" className="h-16 w-full rounded object-cover" />
                  <button type="button" aria-label="Remove photo" onClick={() => setNewFiles((p) => p.filter((_, j) => j !== i))} className="absolute right-0.5 top-0.5 rounded-full bg-background/90 p-0.5"><Trash2 className="h-3 w-3 text-destructive" /></button>
                </div>
              ))}
              {keptImages.length + newFiles.length < 5 && (
                <label className="flex h-16 cursor-pointer flex-col items-center justify-center rounded border border-dashed border-border text-[10px] text-muted-foreground">
                  <Upload className="h-4 w-4" />Add
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
                </label>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button disabled={busy} onClick={submitResubmit}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Resubmit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!refunding} onOpenChange={(o) => !o && setRefunding(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Request refund</DialogTitle>
            <DialogDescription>{refunding && formatNaira(refunding.listingFee)} will be sent to your bank account (not your wallet). After a refund you can't resubmit this listing.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Input placeholder="Bank name" value={bank.bank} onChange={(e) => setBank({ ...bank, bank: e.target.value })} />
            <Input placeholder="Account name" value={bank.name} onChange={(e) => setBank({ ...bank, name: e.target.value })} />
            <Input inputMode="numeric" maxLength={10} placeholder="10-digit account number" value={bank.number} onChange={(e) => setBank({ ...bank, number: e.target.value.replace(/\D/g, '') })} />
            <Textarea rows={2} placeholder="Note (optional)" value={bank.note} onChange={(e) => setBank({ ...bank, note: e.target.value })} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefunding(null)}>Cancel</Button>
            <Button disabled={busy} onClick={submitRefund}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Submit request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MyListings;
