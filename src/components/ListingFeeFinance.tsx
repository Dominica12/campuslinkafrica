import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { formatNaira } from '@/lib/data';
import { listingFinance } from '@/lib/listingRefunds';
import { purchaseRefundTotals } from '@/lib/purchaseRefunds';

/** Listing fee income, refunds paid out and net, for the admin financial dashboard. */
export default function ListingFeeFinance() {
  const [f, setF] = useState<ReturnType<typeof listingFinance> | null>(null);
  const [pr, setPr] = useState({ refunded: 0, pending: 0 });
  useEffect(() => {
    (async () => {
      const [l, r] = await Promise.all([
        supabase.from('listings').select('listing_fee,payment_approved_at').not('payment_approved_at', 'is', null),
        supabase.from('listing_refunds').select('amount,status'),
      ]);
      const { data: p } = await supabase.from('purchase_refunds').select('amount,status');
      setPr(purchaseRefundTotals(p ?? []));
      setF(listingFinance((l.data ?? []).map((x) => x.listing_fee ?? 0), (r.data ?? []) as { amount: number; status: 'refunded' }[]));
    })();
  }, []);
  if (!f) return null;
  const items = [
    ['Listing fees collected', f.revenue],
    ['Refunds paid out', f.refunded],
    ['Refunds pending', f.pending],
    ['Net listing income', f.net],
  ] as const;
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-foreground">Listing fees & refunds</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {items.map(([k, v]) => (
          <div key={k} className="rounded-lg border border-border bg-card p-4">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{k}</p>
            <p className="mt-1 text-2xl font-bold text-foreground">{formatNaira(v)}</p>
          </div>
        ))}
      </div>
      <h2 className="pt-2 text-sm font-semibold text-foreground">Past question & material refunds</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {([['Purchase refunds paid', pr.refunded], ['Purchase refunds pending', pr.pending]] as const).map(([k, v]) => (
          <div key={k} className="rounded-lg border border-border bg-card p-4">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{k}</p>
            <p className="mt-1 text-2xl font-bold text-foreground">{formatNaira(v)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
