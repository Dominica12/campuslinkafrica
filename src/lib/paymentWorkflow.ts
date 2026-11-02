export type PaymentKind = 'listing' | 'purchase' | 'exam';
export const OPEN_REFUNDS = ['requested', 'under_review', 'approved', 'processing', 'refund_pending'];
export const canCorrectReceipt = (verified: boolean, status: string, refundStatus = 'none') =>
  !verified && ['pending', 'rejected', 'unpaid', 'pending_review', 'awaiting_payment', 'receipt_submitted'].includes(status)
  && ![...OPEN_REFUNDS, 'eligible', 'refunded'].includes(refundStatus);
export const canRequestVerifiedRefund = (verified: boolean, reason: string | null | undefined, status: string) =>
  verified && !!reason?.trim() && ['eligible', 'failed'].includes(status);
export const refundNextStatus = (status: string): string | undefined =>
  ({ requested: 'under_review', under_review: 'approved', approved: 'processing', processing: 'refunded' } as Record<string, string>)[status];
export const validRefundTransition = (from: string, to: string) =>
  refundNextStatus(from) === to || (['requested', 'under_review', 'approved', 'processing'].includes(from) && ['rejected', 'failed'].includes(to));