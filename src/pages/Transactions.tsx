import { useEffect, useState } from 'react';
import { ArrowLeft, TrendingUp, ShoppingCart, ArrowDownLeft, ArrowUpRight, Wallet, BadgeCheck, Loader2, Info, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatNaira } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type Kind = 'earning' | 'withdrawal' | 'purchase';

interface Entry {
  id: string;
  date: string;
  item: string;
  amount: number;
  kind: Kind;
  status: 'successful' | 'pending' | 'failed';
  ref: string;
  seller?: string;
  access?: string;
}

const statusConfig = {
  successful: { label: 'Successful', className: 'bg-green-100 text-green-800 border-green-200' },
  pending: { label: 'Pending', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  failed: { label: 'Failed', className: 'bg-red-100 text-red-800 border-red-200' },
};

const kindConfig: Record<Kind, { label: string; className: string }> = {
  earning: { label: 'Earning', className: 'bg-green-100 text-green-800 border-green-200' },
  withdrawal: { label: 'Payout', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  purchase: { label: 'Purchase (paid to seller)', className: 'bg-muted text-muted-foreground border-border' },
};

const purchaseStatus = (s: string): Entry['status'] =>
  s === 'approved' || s === 'completed' ? 'successful' : s === 'rejected' ? 'failed' : 'pending';

interface Summary { total_earnings: number; total_withdrawn: number; available_balance: number; }

const Transactions = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState('all');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [summary, setSummary] = useState<Summary>({ total_earnings: 0, total_withdrawn: 0, available_balance: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: txns }, { data: purchases }, { data: sum }] = await Promise.all([
        supabase.from('transactions').select('*').eq('user_id', user.id).in('type', ['earning', 'withdrawal']).order('created_at', { ascending: false }),
        supabase.from('purchases').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.rpc('wallet_summary'),
      ]);

      const row = Array.isArray(sum) ? sum[0] : sum;
      if (row) setSummary({
        total_earnings: Number(row.total_earnings ?? 0),
        total_withdrawn: Number(row.total_withdrawn ?? 0),
        available_balance: Number(row.available_balance ?? 0),
      });

      const wallet: Entry[] = (txns ?? []).map((t) => ({
        id: t.id as string,
        date: new Date(t.created_at as string).toISOString().split('T')[0],
        item: t.item as string,
        amount: Number(t.amount ?? 0),
        kind: t.type as Kind,
        status: t.status as Entry['status'],
        ref: (t.txn_ref as string) || `TXN-${(t.id as string).slice(0, 8).toUpperCase()}`,
      }));

      const bought: Entry[] = (purchases ?? []).map((p) => {
        const status = purchaseStatus(p.status as string);
        return {
          id: `purchase-${p.id}`,
          date: new Date(p.created_at as string).toISOString().split('T')[0],
          item: (p.pq_course as string) || 'CampusLink purchase',
          amount: Number(p.price ?? 0),
          kind: 'purchase' as const,
          status,
          ref: `PUR-${(p.id as string).slice(0, 8).toUpperCase()}`,
          seller: (p.uploader_name as string) || 'Seller',
          access: p.access_revoked ? 'Refund completed · Access revoked' : p.refund_status === 'refunded' ? 'Refund completed · Access retained' : status === 'successful' ? 'Download available' : status === 'failed' ? 'Access denied' : 'Awaiting confirmation',
        };
      });

      setEntries([...wallet, ...bought].sort((a, b) => (a.date < b.date ? 1 : -1)));
      setLoading(false);
    })();
  }, [user]);

  const filtered = tab === 'all' ? entries : entries.filter((t) => t.kind === tab);

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-12 pb-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/profile')} className="text-foreground"><ArrowLeft className="h-5 w-5" /></button>
          <h1 className="text-lg font-bold text-foreground">Transactions</h1>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 px-4 pt-4">
        <div className="rounded-xl border border-border bg-card p-3 text-center shadow-sm">
          <TrendingUp className="mx-auto mb-1 h-5 w-5 text-success" />
          <p className="text-sm font-bold text-card-foreground">{loading ? '—' : formatNaira(summary.total_earnings)}</p>
          <p className="text-[10px] text-muted-foreground">My Earnings</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 text-center shadow-sm">
          <BadgeCheck className="mx-auto mb-1 h-5 w-5 text-blue-600" />
          <p className="text-sm font-bold text-card-foreground">{loading ? '—' : formatNaira(summary.total_withdrawn)}</p>
          <p className="text-[10px] text-muted-foreground">Amount Withdrawn</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 text-center shadow-sm">
          <Wallet className="mx-auto mb-1 h-5 w-5 text-primary" />
          <p className="text-sm font-bold text-card-foreground">{loading ? '—' : formatNaira(summary.available_balance)}</p>
          <p className="text-[10px] text-muted-foreground">Available Balance</p>
        </div>
      </div>

      <div className="mx-4 mt-3 flex items-start gap-2 rounded-xl border border-border bg-muted/50 p-3">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Purchases are paid directly to the seller's bank account and never affect your CampusLink earnings,
          available balance or amount withdrawn.
        </p>
      </div>

      <div className="px-4 pt-4">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full">
            <TabsTrigger value="all" className="flex-1">All</TabsTrigger>
            <TabsTrigger value="earning" className="flex-1">Earnings</TabsTrigger>
            <TabsTrigger value="purchase" className="flex-1">Purchases</TabsTrigger>
            <TabsTrigger value="withdrawal" className="flex-1">Payouts</TabsTrigger>
          </TabsList>

          <TabsContent value={tab} className="mt-3 space-y-3">
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
            ) : filtered.length > 0 ? (
              filtered.map((txn) => {
                const status = statusConfig[txn.status];
                const kind = kindConfig[txn.kind];
                const isEarning = txn.kind === 'earning';
                const isPurchase = txn.kind === 'purchase';
                return (
                  <div key={txn.id} className="animate-fade-in flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
                    <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${isEarning ? 'bg-green-100' : isPurchase ? 'bg-muted' : 'bg-blue-50'}`}>
                      {isEarning ? <ArrowDownLeft className="h-4 w-4 text-green-600" /> : isPurchase ? <ShoppingCart className="h-4 w-4 text-muted-foreground" /> : <ArrowUpRight className="h-4 w-4 text-blue-600" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold leading-tight text-card-foreground">{txn.item}</h3>
                        <span className={`text-sm font-bold ${isEarning ? 'text-green-600' : 'text-foreground'}`}>
                          {isEarning ? '+' : ''}{formatNaira(txn.amount)}
                        </span>
                      </div>
                      {isPurchase && (
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Seller: {txn.seller} · Paid directly to seller
                        </p>
                      )}
                      <p className="mt-0.5 text-xs text-muted-foreground">{txn.date}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <Badge className={`text-[10px] ${kind.className}`}>{kind.label}</Badge>
                        <Badge className={`text-[10px] ${status.className}`}>{status.label}</Badge>
                        {isPurchase && txn.access && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Download className="h-3 w-3" />{txn.access}
                          </span>
                        )}
                        <span className="text-[10px] text-muted-foreground">{txn.ref}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center py-20 text-center">
                <ShoppingCart className="mb-3 h-10 w-10 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">No transactions yet</p>
                <p className="mt-1 text-xs text-muted-foreground">Your activity will appear here</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Transactions;
