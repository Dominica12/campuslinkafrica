import { useEffect, useState } from 'react';
import { toUserMessage } from '@/lib/errors';
import { ArrowLeft, Wallet, Clock, CheckCircle, XCircle, BadgeCheck, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatNaira } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

interface WithdrawalRow {
  id: string;
  amount: number;
  bank: string;
  account_number: string;
  account_name: string;
  created_at: string;
  paid_at: string | null;
  admin_note: string | null;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
}

const statusConfig = {
  pending: { label: 'Pending', className: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Clock, iconColor: 'text-yellow-600' },
  approved: { label: 'Approved', className: 'bg-blue-100 text-blue-800 border-blue-200', icon: CheckCircle, iconColor: 'text-blue-600' },
  paid: { label: 'Paid', className: 'bg-green-100 text-green-800 border-green-200', icon: BadgeCheck, iconColor: 'text-green-600' },
  rejected: { label: 'Rejected', className: 'bg-red-100 text-red-800 border-red-200', icon: XCircle, iconColor: 'text-red-500' },
};

const Withdrawal = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [history, setHistory] = useState<WithdrawalRow[]>([]);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('');
  const [bank, setBank] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const refresh = async () => {
    if (!user) return;
    // Wallet = sum of completed/approved sales (80%) - approved withdrawals
    const [{ data: sales }, { data: w }] = await Promise.all([
      supabase.from('purchases').select('price, status, past_questions!inner(user_id)').eq('past_questions.user_id', user.id).in('status', ['completed', 'approved']),
      supabase.from('withdrawals').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    ]);
    const earned = (sales ?? []).reduce((s, p) => s + Math.round(Number(p.price) * 0.8), 0);
    const withdrawn = (w ?? []).filter((x) => x.status === 'approved' || x.status === 'paid').reduce((s, x) => s + Number(x.amount), 0);
    setBalance(earned - withdrawn);
    setHistory((w ?? []) as WithdrawalRow[]);
    setLoading(false);
  };
  useEffect(() => { refresh(); }, [user]);

  const validate = () => {
    const e: Record<string, string> = {};
    const num = Number(amount);
    if (!amount || isNaN(num)) e.amount = 'Enter a valid amount';
    else if (num < 2000) e.amount = 'Minimum withdrawal is ₦2,000';
    else if (num > balance) e.amount = 'Insufficient balance';
    if (!bank.trim()) e.bank = 'Enter bank name';
    if (!accountNumber.trim() || accountNumber.length < 10) e.accountNumber = 'Enter valid 10-digit account number';
    if (!accountName.trim()) e.accountName = 'Enter account name';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || !user) return;
    const { error } = await supabase.from('withdrawals').insert({
      user_id: user.id,
      amount: Number(amount),
      bank: bank.trim(),
      account_number: accountNumber.trim(),
      account_name: accountName.trim(),
    });
    if (error) { toast({ title: 'Could not submit', description: toUserMessage(error), variant: 'destructive' }); return; }
    setAmount(''); setBank(''); setAccountNumber(''); setAccountName(''); setErrors({});
    toast({ title: 'Withdrawal request submitted', description: 'Admin will review your request shortly.' });
    refresh();
  };

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-12 pb-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/profile')} className="text-foreground"><ArrowLeft className="h-5 w-5" /></button>
          <h1 className="text-lg font-bold text-foreground">Request Withdrawal</h1>
        </div>
      </div>

      <div className="px-4 pt-4">
        <div className="rounded-xl border border-border bg-card p-4 text-center shadow-sm">
          <Wallet className="mx-auto mb-1 h-6 w-6 text-primary" />
          <p className="text-xl font-bold text-card-foreground">{loading ? '—' : formatNaira(balance)}</p>
          <p className="text-xs text-muted-foreground">Available Balance</p>
        </div>
      </div>

      <div className="space-y-3 px-4 pt-5">
        <div>
          <Label>Amount (min ₦2,000)</Label>
          <Input type="number" placeholder="e.g. 3000" value={amount} onChange={(e) => setAmount(e.target.value)} />
          {errors.amount && <p className="mt-1 text-xs text-destructive">{errors.amount}</p>}
        </div>
        <div>
          <Label>Bank Name</Label>
          <Input placeholder="e.g. GTBank" value={bank} onChange={(e) => setBank(e.target.value)} />
          {errors.bank && <p className="mt-1 text-xs text-destructive">{errors.bank}</p>}
        </div>
        <div>
          <Label>Account Number</Label>
          <Input placeholder="0123456789" maxLength={10} value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} />
          {errors.accountNumber && <p className="mt-1 text-xs text-destructive">{errors.accountNumber}</p>}
        </div>
        <div>
          <Label>Account Name</Label>
          <Input placeholder="e.g. Adaeze Okafor" value={accountName} onChange={(e) => setAccountName(e.target.value)} />
          {errors.accountName && <p className="mt-1 text-xs text-destructive">{errors.accountName}</p>}
        </div>
        <Button className="w-full" onClick={handleSubmit}>Request Withdrawal</Button>
      </div>

      <div className="px-4 pt-6">
        <h2 className="mb-3 text-sm font-bold text-foreground">Withdrawal History</h2>
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : history.length > 0 ? (
          <div className="space-y-3">
            {history.map((req) => {
              const s = statusConfig[req.status];
              const Icon = s.icon;
              return (
                <div key={req.id} className="animate-fade-in flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
                  <Icon className={`h-5 w-5 shrink-0 ${s.iconColor}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-card-foreground">{formatNaira(req.amount)}</span>
                      <Badge className={`text-[10px] ${s.className}`}>{s.label}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{req.bank} · {new Date(req.created_at).toLocaleDateString()}</p>
                    {req.paid_at && (
                      <p className="mt-0.5 text-[11px] text-green-700">Paid on {new Date(req.paid_at).toLocaleString()}</p>
                    )}
                    {req.status === 'rejected' && req.admin_note && (
                      <p className="mt-0.5 text-[11px] text-destructive">Reason: {req.admin_note}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center py-16 text-center">
            <Wallet className="mb-3 h-10 w-10 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">No withdrawal requests yet</p>
            <p className="mt-1 text-xs text-muted-foreground">Submit a request above to get started</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Withdrawal;
