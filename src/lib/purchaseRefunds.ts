export const REJECT_CATEGORIES = [
  'Blurred or unclear receipt',
  'Duplicate or double payment',
  'Incorrect payment amount',
  'Invalid or unverifiable receipt',
  'Incorrect transaction details',
  'Other',
] as const;

export type PurchaseRefundStatus = 'requested' | 'under_review' | 'approved' | 'processing' | 'refunded' | 'failed' | 'rejected';

export const PURCHASE_REFUND_LABELS: Record<string, string> = {
  eligible: 'Refund available',
  requested: 'Refund requested',
  under_review: 'Refund under review',
  approved: 'Refund approved',
  processing: 'Refund processing',
  refunded: 'Refunded',
  failed: 'Refund failed',
  rejected: 'Refund declined',
};

export const purchaseRefundLabel = (s: string) => PURCHASE_REFUND_LABELS[s] ?? s;

/** A student may submit bank details only when the admin confirmed the money arrived and no refund is open. */
export const canRequestPurchaseRefund = (p: { paymentVerified?: boolean; refundStatus?: string; refundEligibilityReason?: string | null }) =>
  !!p.paymentVerified && !!p.refundEligibilityReason?.trim() && (p.refundStatus === 'eligible' || p.refundStatus === 'failed');

/** Downloads stay open unless the refund revoked access (duplicate refunds keep access). */
export const canDownloadPurchase = (p: { status: string; accessRevoked?: boolean }) =>
  (p.status === 'approved' || p.status === 'completed') && !p.accessRevoked;

export const isValidAccountNumber = (n: string) => /^[0-9]{10}$/.test(n.trim());

export const purchaseRefundTotals = (rows: { amount: number; status: string }[]) => ({
  refunded: rows.filter((r) => r.status === 'refunded').reduce((s, r) => s + r.amount, 0),
  pending: rows.filter((r) => !['refunded', 'failed', 'rejected'].includes(r.status)).reduce((s, r) => s + r.amount, 0),
});
