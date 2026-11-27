import { Info } from 'lucide-react';

export const PAYMENT_NOTICE_TEXT =
  'CampusLink is operated by Afrizenith Limited. Our official payment account is registered as AFRIZENITH LIMITED - CampusLink Africa. Please be assured that payments made to this beneficiary are payments to CampusLink.';

export default function PaymentNotice() {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-primary/25 border-l-4 border-l-warning bg-primary/5 p-3">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
      <p className="text-[11px] leading-relaxed text-foreground/80 sm:text-xs">
        {PAYMENT_NOTICE_TEXT}
      </p>
    </div>
  );
}
