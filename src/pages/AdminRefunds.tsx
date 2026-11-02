import { useState } from 'react';
import { Button } from '@/components/ui/button';
import PaymentRefundsAdmin from '@/components/PaymentRefundsAdmin';

export default function AdminRefunds() {
  const [tab, setTab] = useState<'listing' | 'purchase'>('listing');
  return <div className="space-y-6">
    <h1 className="text-2xl font-bold text-foreground">Refunds</h1>
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant={tab === 'listing' ? 'default' : 'outline'} onClick={() => setTab('listing')}>Listing fees</Button>
      <Button size="sm" variant={tab === 'purchase' ? 'default' : 'outline'} onClick={() => setTab('purchase')}>Purchases, PDFs & CBT</Button>
    </div>
    <PaymentRefundsAdmin key={tab} category={tab} />
  </div>;
}
