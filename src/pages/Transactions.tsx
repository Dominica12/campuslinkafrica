import { useEffect, useState } from 'react';
import { ArrowLeft, TrendingUp, ShoppingCart, ArrowDownLeft, ArrowUpRight, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatNaira } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Transaction {
  id: string;
  date: string;
  item: string;
  amount: number;
  type: 'earning' | 'purchase' | 'withdrawal';
  status: 'successful' | 'pending' | 'failed';
  txnId: string;
}

const statusConfig = {
  successful: { label: 'Successful', className: 'bg-green-100 text-green-800 border-green-200' },
  pending: { label: 'Pending', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  failed: { label: 'Failed', className: 'bg-red-100 text-red-800 border-red-200' },
};

const Transactions = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState('all');
  const [txns, setTxns] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      setTxns((data ?? []).map((t) => ({
        id: t.id as string,
        date: new Date(t.created_at as string).toISOString().split('T')[0],
        item: t.item as string,
        amount: Number(t.amount ?? 0),
        type: t.type as Transaction['type'],
        status: t.status as Transaction['status'],
        txnId: (t.txn_ref as string) || `TXN-${(t.id as string).slice(0, 8).toUpperCase()}`,
      })));
      setLoading(false);
    })();
  }, [user]);

  const filtered = tab === 'all' ? txns : txns.filter((t) => t.type === tab);
  const totalEarnings = txns.filter((t) => t.type === 'earning' && t.status === 'successful').reduce((s, t) => s + t.amount, 0);
  const totalSpent = txns.filter((t) => t.type === 'purchase' && t.status === 'successful').reduce((s, t) => s + t.amount, 0);

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-12 pb-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/profile')} className="text-foreground"><ArrowLeft className="h-5 w-5" /></button>
          <h1 className="text-lg font-bold text-foreground">Transactions</h1>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 px-4 pt-4">
        <div className="rounded-xl border border-border bg-card p-3 text-center shadow-sm">
          <TrendingUp className="mx-auto mb-1 h-5 w-5 text-success" />
          <p className="text-sm font-bold text-card-foreground">{formatNaira(totalEarnings)}</p>
          <p className="text-[10px] text-muted-foreground">Total Earnings</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 text-center shadow-sm">
          <ShoppingCart className="mx-auto mb-1 h-5 w-5 text-accent" />
          <p className="text-sm font-bold text-card-foreground">{formatNaira(totalSpent)}</p>
          <p className="text-[10px] text-muted-foreground">Total Spent</p>
        </div>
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
                const isEarning = txn.type === 'earning';
                const isWithdrawal = txn.type === 'withdrawal';
                return (
                  <div key={txn.id} className="animate-fade-in flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
                    <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${isEarning ? 'bg-green-100' : 'bg-red-50'}`}>
                      {isEarning ? <ArrowDownLeft className="h-4 w-4 text-green-600" /> : <ArrowUpRight className="h-4 w-4 text-red-500" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold leading-tight text-card-foreground">{txn.item}</h3>
                        <span className={`text-sm font-bold ${isEarning ? 'text-green-600' : 'text-foreground'}`}>
                          {isEarning ? '+' : isWithdrawal ? '-' : '-'}{formatNaira(txn.amount)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{txn.date}</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <Badge className={`text-[10px] ${status.className}`}>{status.label}</Badge>
                        <span className="text-[10px] text-muted-foreground">{txn.txnId}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center py-20 text-center">
                <ShoppingCart className="mb-3 h-10 w-10 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">No transactions yet</p>
                <p className="mt-1 text-xs text-muted-foreground">Your payment activity will appear here</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Transactions;
