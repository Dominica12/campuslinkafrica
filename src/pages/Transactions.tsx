import { useState } from 'react';
import { ArrowLeft, TrendingUp, ShoppingCart, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatNaira } from '@/lib/mock-data';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Transaction {
  id: string;
  date: string;
  item: string;
  amount: number;
  type: 'earning' | 'purchase';
  status: 'successful' | 'pending' | 'failed';
  txnId: string;
}

const mockTransactions: Transaction[] = [
  { id: '1', date: '2026-03-28', item: 'CSC 101 Past Question', amount: 1500, type: 'earning', status: 'successful', txnId: 'TXN-20260328-001' },
  { id: '2', date: '2026-03-27', item: 'MTH 101 Past Question', amount: 1000, type: 'purchase', status: 'successful', txnId: 'TXN-20260327-002' },
  { id: '3', date: '2026-03-26', item: 'ANA 201 Past Question', amount: 2000, type: 'earning', status: 'pending', txnId: 'TXN-20260326-003' },
  { id: '4', date: '2026-03-25', item: 'PHY 101 Past Question', amount: 1500, type: 'purchase', status: 'failed', txnId: 'TXN-20260325-004' },
  { id: '5', date: '2026-03-24', item: 'CHM 101 Past Question', amount: 1000, type: 'earning', status: 'successful', txnId: 'TXN-20260324-005' },
];

const statusConfig = {
  successful: { label: 'Successful', className: 'bg-green-100 text-green-800 border-green-200' },
  pending: { label: 'Pending', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  failed: { label: 'Failed', className: 'bg-red-100 text-red-800 border-red-200' },
};

const Transactions = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState('all');

  const filtered = tab === 'all' ? mockTransactions : mockTransactions.filter((t) => t.type === tab);

  const totalEarnings = mockTransactions
    .filter((t) => t.type === 'earning' && t.status === 'successful')
    .reduce((s, t) => s + t.amount, 0);

  const totalSpent = mockTransactions
    .filter((t) => t.type === 'purchase' && t.status === 'successful')
    .reduce((s, t) => s + t.amount, 0);

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-12 pb-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/profile')} className="text-foreground">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Transactions</h1>
        </div>
      </div>

      {/* Summary */}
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

      {/* Tabs */}
      <div className="px-4 pt-4">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full">
            <TabsTrigger value="all" className="flex-1">All</TabsTrigger>
            <TabsTrigger value="earning" className="flex-1">Earnings</TabsTrigger>
            <TabsTrigger value="purchase" className="flex-1">Purchases</TabsTrigger>
          </TabsList>

          <TabsContent value={tab} className="mt-3 space-y-3">
            {filtered.length > 0 ? (
              filtered.map((txn) => {
                const status = statusConfig[txn.status];
                const isEarning = txn.type === 'earning';

                return (
                  <div
                    key={txn.id}
                    className="animate-fade-in flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-sm"
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        isEarning ? 'bg-green-100' : 'bg-red-50'
                      }`}
                    >
                      {isEarning ? (
                        <ArrowDownLeft className="h-4 w-4 text-green-600" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4 text-red-500" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold leading-tight text-card-foreground">
                          {txn.item}
                        </h3>
                        <span
                          className={`text-sm font-bold ${isEarning ? 'text-green-600' : 'text-foreground'}`}
                        >
                          {isEarning ? '+' : '-'}{formatNaira(txn.amount)}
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
                <p className="mt-1 text-xs text-muted-foreground">
                  Your payment activity will appear here
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Transactions;
