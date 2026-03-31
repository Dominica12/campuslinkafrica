import { useState } from 'react';
import { ArrowLeft, Wallet, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { mockUser, formatNaira } from '@/lib/mock-data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

interface WithdrawalRequest {
  id: string;
  amount: number;
  bank: string;
  accountNumber: string;
  accountName: string;
  date: string;
  status: 'pending' | 'approved' | 'rejected';
}

const statusConfig = {
  pending: { label: 'Pending', className: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Clock },
  approved: { label: 'Approved', className: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle },
  rejected: { label: 'Rejected', className: 'bg-red-100 text-red-800 border-red-200', icon: XCircle },
};

const initialHistory: WithdrawalRequest[] = [
  { id: '1', amount: 5000, bank: 'GTBank', accountNumber: '0123456789', accountName: 'Adaeze Okafor', date: '2026-03-20', status: 'approved' },
  { id: '2', amount: 3000, bank: 'Access Bank', accountNumber: '0123456789', accountName: 'Adaeze Okafor', date: '2026-03-25', status: 'pending' },
];

const Withdrawal = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [history, setHistory] = useState<WithdrawalRequest[]>(initialHistory);
  const [amount, setAmount] = useState('');
  const [bank, setBank] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const balance = mockUser.walletBalance;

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

  const handleSubmit = () => {
    if (!validate()) return;
    const newReq: WithdrawalRequest = {
      id: String(Date.now()),
      amount: Number(amount),
      bank: bank.trim(),
      accountNumber: accountNumber.trim(),
      accountName: accountName.trim(),
      date: new Date().toISOString().split('T')[0],
      status: 'pending',
    };
    setHistory((prev) => [newReq, ...prev]);
    setAmount('');
    setBank('');
    setAccountNumber('');
    setAccountName('');
    setErrors({});
    toast({ title: 'Withdrawal request submitted', description: 'Admin will review your request shortly.' });
  };

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-12 pb-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/profile')} className="text-foreground">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Request Withdrawal</h1>
        </div>
      </div>

      {/* Balance */}
      <div className="px-4 pt-4">
        <div className="rounded-xl border border-border bg-card p-4 text-center shadow-sm">
          <Wallet className="mx-auto mb-1 h-6 w-6 text-primary" />
          <p className="text-xl font-bold text-card-foreground">{formatNaira(balance)}</p>
          <p className="text-xs text-muted-foreground">Available Balance</p>
        </div>
      </div>

      {/* Form */}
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

      {/* History */}
      <div className="px-4 pt-6">
        <h2 className="mb-3 text-sm font-bold text-foreground">Withdrawal History</h2>
        {history.length > 0 ? (
          <div className="space-y-3">
            {history.map((req) => {
              const s = statusConfig[req.status];
              const Icon = s.icon;
              return (
                <div key={req.id} className="animate-fade-in flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
                  <Icon className={`h-5 w-5 shrink-0 ${req.status === 'approved' ? 'text-green-600' : req.status === 'rejected' ? 'text-red-500' : 'text-yellow-600'}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-card-foreground">{formatNaira(req.amount)}</span>
                      <Badge className={`text-[10px] ${s.className}`}>{s.label}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{req.bank} · {req.date}</p>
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
