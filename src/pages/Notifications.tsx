import { useEffect, useState } from 'react';
import { ArrowLeft, Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';

interface Row {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

const Notifications = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);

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

  const handleClick = async (n: Row) => {
    if (!n.read_at) {
      await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id);
    }
    if (n.link) navigate(n.link);
    else load();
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
          rows.map((n) => (
            <button
              key={n.id}
              onClick={() => handleClick(n)}
              className={`w-full rounded-xl border border-border bg-card p-4 text-left shadow-sm ${
                !n.read_at ? 'border-primary/30 bg-primary/5' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-card-foreground">{n.title}</h3>
                <span className="text-[10px] text-muted-foreground">
                  {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                </span>
              </div>
              {n.body && <p className="mt-1 text-xs text-muted-foreground">{n.body}</p>}
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;
