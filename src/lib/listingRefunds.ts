import type { Listing } from './data';

export type RefundStatus = 'requested' | 'under_review' | 'approved' | 'processing' | 'refunded' | 'failed' | 'rejected';

export interface ListingRefund {
  id: string;
  listing_id: string;
  user_id: string;
  listing_type: string;
  listing_title: string;
  original_fee: number;
  original_payment_proof: string | null;
  original_payment_date: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  amount: number;
  bank: string;
  account_name: string;
  account_number: string;
  user_note: string | null;
  student_reason?: string | null;
  status: RefundStatus;
  reference: string | null;
  admin_notes: string | null;
  processed_at: string | null;
  processed_by: string | null;
  created_at: string;
}

export const REFUND_LABELS: Record<string, string> = {
  none: 'No Refund Requested',
  refund_pending: 'Processing',
  requested: 'Refund Requested',
  eligible: 'Refund Available',
  under_review: 'Under Review',
  approved: 'Approved',
  rejected: 'Rejected',
  processing: 'Processing',
  refunded: 'Refunded',
  failed: 'Refund Failed / Issue',
};

export const REJECTION_REASONS = [
  'Incorrect or incomplete information',
  'Images do not adequately represent the property',
  'Uploaded images appear inconsistent with the listing',
  'Duplicate listing',
  'Misleading information',
  'Suspicious/fraudulent listing',
  'Inappropriate content',
  'Property information could not be verified',
];

type L = Pick<Listing, 'status' | 'refundStatus' | 'paymentProofPath'>;
const ACTIVE_REFUND = ['refund_pending', 'requested', 'under_review', 'approved', 'processing', 'refunded'];

/** A rejected, paid listing can be fixed and resubmitted for free unless its fee is refunded or being refunded. */
export const canResubmit = (l: L) =>
  l.status === 'rejected' && !!l.paymentProofPath && !ACTIVE_REFUND.includes(l.refundStatus);

/** A rejected, paid listing may request one refund; a failed refund can be re-requested. */
export const canRequestRefund = (l: L & { paymentVerified?: boolean; refundEligibilityReason?: string | null }) =>
  !!l.paymentVerified && !!l.refundEligibilityReason?.trim() && ['eligible', 'failed'].includes(l.refundStatus);

export const maskAccount = (n: string) => (n.length <= 4 ? n : 'X'.repeat(n.length - 4) + n.slice(-4));

/** Only completed refunds reduce CampusLink's listing-fee total. */
export const listingFinance = (feesCollected: number[], refunds: Pick<ListingRefund, 'amount' | 'status'>[]) => {
  const revenue = feesCollected.reduce((s, n) => s + n, 0);
  const refunded = refunds.filter((r) => r.status === 'refunded').reduce((s, r) => s + r.amount, 0);
  const pending = refunds.filter((r) => ['requested', 'under_review', 'approved', 'processing'].includes(r.status)).reduce((s, r) => s + r.amount, 0);
  return { revenue, refunded, pending, net: revenue - refunded };
};
