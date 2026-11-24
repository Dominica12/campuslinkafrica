import { useAdminList } from '@/hooks/useAdminList';
import { AdminFilterBar, AdminPagination } from '@/components/AdminListControls';
import { fetchAdminRows } from '@/lib/adminLists';
import { useState, useEffect } from 'react';
import { toUserMessage } from '@/lib/errors';
import { CheckCircle, Trash2, Eye, ShieldOff, XCircle, StickyNote, Home, User, FileText, Users, Image as ImageIcon, MapPin, DollarSign, Mail, Phone, GraduationCap, MessageSquare, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { mapReport, type Report } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

const typeConfig: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  listing: { label: 'Listing', icon: Home, className: 'bg-primary/10 text-primary' },
  roommate: { label: 'Roommate', icon: Users, className: 'bg-secondary/20 text-secondary-foreground' },
  user: { label: 'User', icon: User, className: 'bg-destructive/10 text-destructive' },
  'past-question': { label: 'Past Question', icon: FileText, className: 'bg-success/10 text-success' },
  comment: { label: 'Comment', icon: MessageSquare, className: 'bg-muted text-foreground' },
};

/** Find the account behind the reported item. */
async function resolveOffenderId(r: Report): Promise<string | null> {
  if (r.type === 'user') return r.targetId;
  const table = r.type === 'comment' ? 'listing_comments' : r.type === 'past-question' ? 'past_questions' : 'listings';
  const { data } = await supabase.from(table).select('user_id').eq('id', r.targetId).maybeSingle();
  return (data as { user_id?: string } | null)?.user_id ?? null;
}

const AdminReports = () => {
  const { toast } = useToast();
  const [reports, setReports] = useState<Report[]>([]);
  const [selected, setSelected] = useState<Report | null>(null);
  const [noteText, setNoteText] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);

  const load = async () => {
    const { data } = await fetchAdminRows((from, to) => supabase.from('reports').select('*').order('created_at', { ascending: false }).order('id').range(from, to));
    setReports((data ?? []).map(mapReport));
  };
  useEffect(() => { load(); }, []);

  const markResolved = async (r: Report) => {
    const { error } = await supabase.from('reports').update({ status: 'resolved' }).eq('id', r.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Report marked as resolved' });
    setSelected(null); load();
  };

  const ignoreReport = async (r: Report) => {
    const { error } = await supabase.from('reports').delete().eq('id', r.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Report ignored and removed' });
    setSelected(null); load();
  };

  const deleteContent = async (r: Report) => {
    const table = r.type === 'past-question' ? 'past_questions' : r.type === 'listing' || r.type === 'roommate' ? 'listings' : null;
    if (!table) return;
    await supabase.from(table).delete().eq('id', r.targetId);
    await supabase.from('reports').update({ status: 'resolved' }).eq('id', r.id);
    toast({ title: 'Content deleted and report resolved' });
    setSelected(null); load();
  };

  const [busy, setBusy] = useState(false);
  const resolveWith = async (r: Report, note: string) => {
    const notes = [...r.adminNotes, `${format(new Date(), 'PP p')}: ${note}`];
    await supabase.from('reports').update({ status: 'resolved', admin_notes: notes }).eq('id', r.id);
  };

  const removeComment = async (r: Report) => {
    if (!confirm('Hide this comment from the listing page?')) return;
    setBusy(true);
    const { error } = await supabase.from('listing_comments').update({ hidden: true }).eq('id', r.targetId);
    if (!error) await resolveWith(r, 'Comment removed');
    setBusy(false);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Comment removed and report resolved' });
    setSelected(null); load();
  };

  const rejectListing = async (r: Report) => {
    const reason = prompt('Reason for rejecting this listing:', `Rejected after report: ${r.reason}`);
    if (!reason?.trim()) return;
    setBusy(true);
    const { error } = await supabase.from('listings').update({ status: 'rejected', rejection_reason: reason.trim() }).eq('id', r.targetId);
    if (!error) {
      await resolveWith(r, `Listing rejected — ${reason.trim()}`);
      const ownerId = await resolveOffenderId(r);
      if (ownerId) await supabase.from('notifications').insert({ user_id: ownerId, type: 'listing_rejected', title: 'Your listing was rejected', body: `"${r.targetName}" was rejected. Reason: ${reason.trim()}`, link: '/my-listings' });
    }
    setBusy(false);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    toast({ title: 'Listing rejected and report resolved' });
    setSelected(null); load();
  };

  const suspendUser = async (r: Report) => {
    const daysStr = prompt('Suspend for how many days? (leave empty for indefinite)', '7');
    if (daysStr === null) return;
    const days = Number(daysStr);
    const reason = prompt('Reason shown to the user:', `Reported for: ${r.reason}`);
    if (reason === null) return;
    setBusy(true);
    try {
      const userId = await resolveOffenderId(r);
      if (!userId) throw new Error('Could not find the account behind this report');
      const until = daysStr.trim() && days > 0 ? new Date(Date.now() + days * 86400000).toISOString() : null;
      const { data, error } = await supabase.functions.invoke('admin-users', { body: { action: 'suspend', userId, until, reason } });
      if (error || (data as { error?: string })?.error) throw new Error((data as { error?: string })?.error ?? error?.message);
      await resolveWith(r, `User suspended ${until ? `until ${format(new Date(until), 'PP')}` : 'indefinitely'}`);
      toast({ title: 'User suspended and report resolved' });
      setSelected(null); load();
    } catch (e) {
      toast({ title: 'Failed to suspend', description: e instanceof Error ? e.message : 'Error', variant: 'destructive' });
    } finally { setBusy(false); }
  };

  const addNote = async (r: Report) => {
    if (!noteText.trim()) return;
    const updated = [...r.adminNotes, noteText.trim()];
    const { error } = await supabase.from('reports').update({ admin_notes: updated }).eq('id', r.id);
    if (error) return toast({ title: 'Failed', description: toUserMessage(error), variant: 'destructive' });
    setSelected({ ...r, adminNotes: updated });
    setNoteText('');
    setShowNoteInput(false);
    toast({ title: 'Note added' });
    load();
  };

  const TypeBadge = ({ type }: { type: string }) => {
    const cfg = typeConfig[type] || typeConfig.listing;
    const Icon = cfg.icon;
    const list = useAdminList(reports, { search: r => [r.id, r.targetName, r.targetId, r.reason, r.description, r.reporterName, r.reporterEmail], date: r => r.createdAt, fields: [{ key: 'status', label: 'Status', get: r => r.status }, { key: 'type', label: 'Report type', get: r => r.type }] });

  return (
      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${cfg.className}`}>
        <Icon className="h-3 w-3" /> {cfg.label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Reports & Complaints</h1>
        <p className="text-sm text-muted-foreground">{reports.filter(r => r.status === 'pending').length} pending reports</p>
      </div>

      <AdminFilterBar list={list} />
      <div className="rounded-lg border border-border bg-card overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Target</TableHead>
              <TableHead className="hidden md:table-cell">Reason</TableHead>
              <TableHead className="hidden md:table-cell">Reported By</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.items.map((r) => (
              <TableRow key={r.id}>
                <TableCell><TypeBadge type={r.type} /></TableCell>
                <TableCell className="text-sm font-medium">{r.targetName}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground max-w-[200px] truncate">{r.reason}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{r.reporterName}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{format(new Date(r.createdAt), 'MMM d, yyyy')}</TableCell>
                <TableCell>
                  <Badge variant={r.status === 'pending' ? 'destructive' : 'secondary'} className="text-[10px]">
                    {r.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => { setSelected(r); setShowNoteInput(false); setNoteText(''); }} title="View details">
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                    {r.status === 'pending' && (
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => markResolved(r)} title="Mark resolved">
                        <CheckCircle className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => ignoreReport(r)} title="Ignore report">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {list.total === 0 && (
              <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">No reports</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <AdminPagination list={list} />

      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <TypeBadge type={selected.type} />
                  <Badge variant={selected.status === 'pending' ? 'destructive' : 'secondary'} className="text-[10px]">{selected.status}</Badge>
                </div>
                <DialogTitle className="text-lg">{selected.targetName}</DialogTitle>
                <DialogDescription className="flex items-center gap-1 text-xs">
                  <Clock className="h-3 w-3" /> {format(new Date(selected.createdAt), "PPpp")}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5 mt-2">
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5"><MessageSquare className="h-4 w-4 text-primary" /> Report Details</h3>
                  <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-2">
                    <div className="flex gap-2 text-xs"><span className="font-medium text-muted-foreground w-16 shrink-0">Reason:</span><span className="text-foreground">{selected.reason}</span></div>
                    <div className="flex gap-2 text-xs"><span className="font-medium text-muted-foreground w-16 shrink-0">Details:</span><span className="text-foreground">{selected.description}</span></div>
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5"><User className="h-4 w-4 text-primary" /> Reported By</h3>
                  <div className="rounded-lg border border-border bg-muted/40 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-1.5"><User className="h-3 w-3 text-muted-foreground" /> {selected.reporterName}</div>
                    <div className="flex items-center gap-1.5"><Mail className="h-3 w-3 text-muted-foreground" /> {selected.reporterEmail}</div>
                    <div className="flex items-center gap-1.5"><Phone className="h-3 w-3 text-muted-foreground" /> {selected.reporterPhone}</div>
                  </div>
                </section>

                {selected.reportedUser && (
                  <section className="space-y-2">
                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5"><ShieldOff className="h-4 w-4 text-destructive" /> Reported User</h3>
                    <div className="rounded-lg border border-border bg-muted/40 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center gap-1.5"><User className="h-3 w-3 text-muted-foreground" /> {selected.reportedUser.name}</div>
                      <div className="flex items-center gap-1.5"><Mail className="h-3 w-3 text-muted-foreground" /> {selected.reportedUser.email}</div>
                      <div className="flex items-center gap-1.5"><Phone className="h-3 w-3 text-muted-foreground" /> {selected.reportedUser.phone}</div>
                      <div className="flex items-center gap-1.5"><GraduationCap className="h-3 w-3 text-muted-foreground" /> {selected.reportedUser.school}</div>
                    </div>
                  </section>
                )}

                {selected.relatedContent && (
                  <section className="space-y-2">
                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                      {selected.type === 'past-question' ? <FileText className="h-4 w-4 text-primary" /> : <ImageIcon className="h-4 w-4 text-primary" />}
                      Related Content
                    </h3>
                    <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-3">
                      {selected.relatedContent.images && selected.relatedContent.images.length > 0 && (
                        <div className="flex gap-2 flex-wrap">
                          {selected.relatedContent.images.map((img, i) => (
                            <img key={i} src={img} alt={`Evidence ${i + 1}`} className="h-24 w-24 rounded-lg border border-border object-cover bg-background" />
                          ))}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {selected.relatedContent.price && (
                          <div className="flex items-center gap-1.5"><DollarSign className="h-3 w-3 text-muted-foreground" /> {selected.relatedContent.price}</div>
                        )}
                        {selected.relatedContent.location && (
                          <div className="flex items-center gap-1.5"><MapPin className="h-3 w-3 text-muted-foreground" /> {selected.relatedContent.location}</div>
                        )}
                        {selected.relatedContent.course && (
                          <div className="flex items-center gap-1.5"><GraduationCap className="h-3 w-3 text-muted-foreground" /> {selected.relatedContent.course}</div>
                        )}
                        {selected.relatedContent.fileName && (
                          <div className="flex items-center gap-1.5"><FileText className="h-3 w-3 text-muted-foreground" /> {selected.relatedContent.fileName}</div>
                        )}
                      </div>
                      {selected.relatedContent.contentDescription && (
                        <p className="text-xs text-muted-foreground">{selected.relatedContent.contentDescription}</p>
                      )}
                    </div>
                  </section>
                )}

                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5"><StickyNote className="h-4 w-4 text-secondary-foreground" /> Admin Notes</h3>
                    {!showNoteInput && (
                      <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setShowNoteInput(true)}>Add Note</Button>
                    )}
                  </div>
                  {selected.adminNotes.length > 0 ? (
                    <div className="space-y-1.5">
                      {selected.adminNotes.map((note, i) => (
                        <div key={i} className="rounded border border-border bg-background px-3 py-2 text-xs text-foreground">{note}</div>
                      ))}
                    </div>
                  ) : (
                    !showNoteInput && <p className="text-xs text-muted-foreground">No notes yet.</p>
                  )}
                  {showNoteInput && (
                    <div className="space-y-2">
                      <Textarea placeholder="Write an internal note…" value={noteText} onChange={e => setNoteText(e.target.value)} className="text-xs min-h-[60px]" />
                      <div className="flex gap-2">
                        <Button size="sm" className="h-7 text-xs" onClick={() => addNote(selected)}>Save Note</Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setShowNoteInput(false); setNoteText(''); }}>Cancel</Button>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              {selected.status === 'pending' && (
                <DialogFooter className="mt-4 flex-wrap gap-2">
                  <Button size="sm" onClick={() => markResolved(selected)} className="gap-1"><CheckCircle className="h-3.5 w-3.5" /> Mark Resolved</Button>
                  {(selected.type === 'listing' || selected.type === 'roommate' || selected.type === 'past-question') && (
                    <Button size="sm" variant="destructive" onClick={() => deleteContent(selected)} className="gap-1"><Trash2 className="h-3.5 w-3.5" /> Delete Content</Button>
                  )}
                  {selected.type === 'comment' && (
                    <Button size="sm" variant="destructive" disabled={busy} onClick={() => removeComment(selected)} className="gap-1"><Trash2 className="h-3.5 w-3.5" /> Remove Comment</Button>
                  )}
                  {(selected.type === 'listing' || selected.type === 'roommate') && (
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => rejectListing(selected)} className="gap-1"><XCircle className="h-3.5 w-3.5" /> Reject Listing</Button>
                  )}
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => suspendUser(selected)} className="gap-1 text-destructive"><ShieldOff className="h-3.5 w-3.5" /> Suspend User</Button>
                  <Button size="sm" variant="outline" onClick={() => ignoreReport(selected)} className="gap-1"><XCircle className="h-3.5 w-3.5" /> Ignore</Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminReports;
