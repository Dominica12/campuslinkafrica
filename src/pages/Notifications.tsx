import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  Download,
  FileCheck,
  FileX,
  MessageCircle,
  Wallet,
  AlertCircle,
  Info,
  X,
  ExternalLink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { formatDistanceToNow, format } from 'date-fns';

interface Row {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

const ICONS: Record<string, React.ElementType> = {
  withdrawal_approved: Wallet,
  withdrawal_paid: Wallet,
  withdrawal_rejected: AlertCircle,
  pq_approved: FileCheck,
  pq_rejected: FileX,
  payment_confirmed: FileCheck,
  download_sent: Download,
  material_moderation: Info,
  support_reply: MessageCircle,
};

const getIcon = (type: string) => ICONS[type] ?? Bell;

const Notifications = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Row | null>(null);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setRows((data ?? []) as Row[]);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const markRead = async (n: Row) => {
    if (!n.read_at) {
      await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id);
      setRows((prev) =>
        prev.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x))
      );
    }
  };

  const openNotification = async (n: Row) => {
    await markRead(n);
    setSelected(n);
  };

  const closeModal = () => setSelected(null);

  const handleLink = () => {
    if (selected?.link) {
      closeModal();
      navigate(selected.link);
    }
  };

  const markAll = async () => {
    if (!user) return;
    await supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .is('read_at', null);
    load();
  };

  const SelectedIcon = selected ? getIcon(selected.type) : Bell;

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-border bg-card/95 px-4 pt-12 pb-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-foreground">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Notifications</h1>
        </div>
        {rows.some((r) => !r.read_at) && (
          <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={markAll}>
            <CheckCheck className="mr-1 h-3.5 w-3.5" /> Mark all read
          </Button>
        )}
      </div>

      <div className="space-y-2 px-4 pt-4">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center pt-24 text-center">
            <Bell className="mb-3 h-10 w-10 text-muted-foreground" />
            <p className="text-sm font-medium">No notifications yet</p>
            <p className="text-xs text-muted-foreground">We'll let you know when something happens.</p>
          </div>
        ) : (
          rows.map((n) => {
            const Icon = getIcon(n.type);
            return (
              <button
                key={n.id}
                onClick={() => openNotification(n)}
                className={`flex w-full items-start gap-3 rounded-xl border border-border bg-card p-4 text-left shadow-sm transition-colors hover:bg-muted/50 ${
                  !n.read_at ? 'border-primary/30 bg-primary/5' : ''
                }`}
              >
                <div className="mt-0.5 shrink-0 rounded-full bg-primary/10 p-2 text-primary">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className={`truncate text-sm ${!n.read_at ? 'font-semibold' : 'font-medium'} text-card-foreground`}>
                      {n.title}
                    </h3>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  {n.body && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{n.body}</p>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      <Dialog open={!!selected} onOpenChange={closeModal}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-md gap-0 overflow-hidden p-0 sm:max-w-lg">
          {selected && (
            <>
              <div className="relative flex items-start gap-4 border-b border-border bg-muted/30 p-5">
                <button
                  onClick={closeModal}
                  className="absolute right-4 top-4 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="shrink-0 rounded-full bg-primary/10 p-2.5 text-primary">
                  <SelectedIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1 pr-6">
                  <DialogHeader className="space-y-1 text-left">
                    <DialogTitle className="text-base leading-snug">{selected.title}</DialogTitle>
                    <DialogDescription className="text-xs">
                      {format(new Date(selected.created_at), "MMM d, yyyy 'at' h:mm a")}
                    </DialogDescription>
                  </DialogHeader>
                </div>
              </div>

              <div className="max-h-[60vh] overflow-y-auto p-5">
                {selected.body ? (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-card-foreground">
                    {selected.body}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">No additional details.</p>
                )}
              </div>

              <DialogFooter className="gap-2 border-t border-border bg-muted/30 p-4 sm:justify-between">
                <Button variant="outline" size="sm" onClick={closeModal}>
                  Close
                </Button>
                {selected.link && (
                  <Button size="sm" onClick={handleLink} className="gap-1">
                    View <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Notifications;
