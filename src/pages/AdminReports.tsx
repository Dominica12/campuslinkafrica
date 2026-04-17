import { useState, useEffect } from 'react';
import { CheckCircle, Trash2, Eye, ShieldOff, XCircle, StickyNote, Home, User, FileText, Users, Image as ImageIcon, MapPin, DollarSign, Mail, Phone, GraduationCap, MessageSquare, Clock } from 'lucide-react';
import { type AdminReport } from '@/lib/admin-mock-data';
import { getReports, setReports as persistReports, subscribe } from '@/lib/platform-store';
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
};

const AdminReports = () => {
  const { toast } = useToast();
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [selected, setSelected] = useState<AdminReport | null>(null);
  const [noteText, setNoteText] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);

  useEffect(() => {
    setReports(getReports());
    return subscribe('reports', () => setReports(getReports()));
  }, []);

  const update = (next: AdminReport[]) => {
    setReports(next);
    persistReports(next);
  };

  const act = (id: string, action: string, updater?: (r: AdminReport) => AdminReport) => {
    if (updater) {
      update(reports.map(r => r.id === id ? updater(r) : r));
    } else {
      update(reports.filter(r => r.id !== id));
    }
    setSelected(null);
    toast({ title: action });
  };

  const markResolved = (id: string) => act(id, 'Report marked as resolved', r => ({ ...r, status: 'resolved' as const }));
  const ignoreReport = (id: string) => act(id, 'Report ignored and removed');
  const deleteListing = (id: string) => act(id, 'Listing deleted and report resolved', r => ({ ...r, status: 'resolved' as const }));
  const deleteUser = (id: string) => act(id, 'User deleted and report resolved', r => ({ ...r, status: 'resolved' as const }));
  const suspendUser = (id: string) => act(id, 'User suspended and report resolved', r => ({ ...r, status: 'resolved' as const }));

  const addNote = (id: string) => {
    if (!noteText.trim()) return;
    const next = reports.map(r => r.id === id ? { ...r, adminNotes: [...r.adminNotes, noteText.trim()] } : r);
    update(next);
    setSelected(prev => prev && prev.id === id ? { ...prev, adminNotes: [...prev.adminNotes, noteText.trim()] } : prev);
    setNoteText('');
    setShowNoteInput(false);
    toast({ title: 'Note added' });
  };

  const TypeBadge = ({ type }: { type: string }) => {
    const cfg = typeConfig[type] || typeConfig.listing;
    const Icon = cfg.icon;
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
            {reports.map((r) => (
              <TableRow key={r.id}>
                <TableCell><TypeBadge type={r.type} /></TableCell>
                <TableCell className="text-sm font-medium">{r.targetName}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground max-w-[200px] truncate">{r.reason}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{r.reportedBy}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{format(new Date(r.date), 'MMM d, yyyy')}</TableCell>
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
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => markResolved(r.id)} title="Mark resolved">
                        <CheckCircle className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => ignoreReport(r.id)} title="Ignore report">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {reports.length === 0 && (
              <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">No reports</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Detail Modal */}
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
                  <Clock className="h-3 w-3" /> {format(new Date(selected.date), "PPpp")}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5 mt-2">
                {/* Report details */}
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5"><MessageSquare className="h-4 w-4 text-primary" /> Report Details</h3>
                  <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-2">
                    <div className="flex gap-2 text-xs"><span className="font-medium text-muted-foreground w-16 shrink-0">Reason:</span><span className="text-foreground">{selected.reason}</span></div>
                    <div className="flex gap-2 text-xs"><span className="font-medium text-muted-foreground w-16 shrink-0">Details:</span><span className="text-foreground">{selected.description}</span></div>
                  </div>
                </section>

                {/* Reporter info */}
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5"><User className="h-4 w-4 text-primary" /> Reported By</h3>
                  <div className="rounded-lg border border-border bg-muted/40 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-1.5"><User className="h-3 w-3 text-muted-foreground" /> {selected.reportedBy}</div>
                    <div className="flex items-center gap-1.5"><Mail className="h-3 w-3 text-muted-foreground" /> {selected.reporterEmail}</div>
                    <div className="flex items-center gap-1.5"><Phone className="h-3 w-3 text-muted-foreground" /> {selected.reporterPhone}</div>
                  </div>
                </section>

                {/* Reported user info */}
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5"><ShieldOff className="h-4 w-4 text-destructive" /> Reported User</h3>
                  <div className="rounded-lg border border-border bg-muted/40 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-1.5"><User className="h-3 w-3 text-muted-foreground" /> {selected.reportedUser.name}</div>
                    <div className="flex items-center gap-1.5"><Mail className="h-3 w-3 text-muted-foreground" /> {selected.reportedUser.email}</div>
                    <div className="flex items-center gap-1.5"><Phone className="h-3 w-3 text-muted-foreground" /> {selected.reportedUser.phone}</div>
                    <div className="flex items-center gap-1.5"><GraduationCap className="h-3 w-3 text-muted-foreground" /> {selected.reportedUser.school}</div>
                  </div>
                </section>

                {/* Related content */}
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

                {/* Admin notes */}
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
                        <Button size="sm" className="h-7 text-xs" onClick={() => addNote(selected.id)}>Save Note</Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setShowNoteInput(false); setNoteText(''); }}>Cancel</Button>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              {/* Actions footer */}
              {selected.status === 'pending' && (
                <DialogFooter className="mt-4 flex-wrap gap-2">
                  <Button size="sm" onClick={() => markResolved(selected.id)} className="gap-1"><CheckCircle className="h-3.5 w-3.5" /> Mark Resolved</Button>
                  {(selected.type === 'listing' || selected.type === 'roommate' || selected.type === 'past-question') && (
                    <Button size="sm" variant="destructive" onClick={() => deleteListing(selected.id)} className="gap-1"><Trash2 className="h-3.5 w-3.5" /> Delete Content</Button>
                  )}
                  <Button size="sm" variant="destructive" onClick={() => suspendUser(selected.id)} className="gap-1"><ShieldOff className="h-3.5 w-3.5" /> Suspend User</Button>
                  <Button size="sm" variant="destructive" onClick={() => deleteUser(selected.id)} className="gap-1"><Trash2 className="h-3.5 w-3.5" /> Delete User</Button>
                  <Button size="sm" variant="outline" onClick={() => ignoreReport(selected.id)} className="gap-1"><XCircle className="h-3.5 w-3.5" /> Ignore</Button>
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
