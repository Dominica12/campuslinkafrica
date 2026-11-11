export type PaymentKind = 'listing' | 'purchase' | 'exam';
export const OPEN_REFUNDS = ['requested', 'under_review', 'approved', 'processing', 'refund_pending'];
export const canCorrectReceipt = (verified: boolean, status: string, refundStatus = 'none') =>
  !verified && ['pending', 'rejected', 'unpaid', 'pending_review', 'awaiting_payment', 'receipt_submitted'].includes(status)
  && ![...OPEN_REFUNDS, 'eligible', 'refunded'].includes(refundStatus);
export const canRequestVerifiedRefund = (verified: boolean, reason: string | null | undefined, status: string) =>
  verified && !!reason?.trim() && ['eligible', 'failed'].includes(status);
export type NextAction = 'reupload' | 'refund' | 'both' | null | undefined;
/** Which buttons a student sees on a purchase, driven by the admin's chosen next action. */
export const purchaseActionsFor = (p: { verified: boolean; status: string; refundStatus?: string; eligibilityReason?: string | null; nextAction?: NextAction }) => {
  const rs = p.refundStatus ?? 'none';
  if (p.status === 'approved' || p.status === 'completed') return { reupload: false, refund: false };
  const pendingRefund = p.status === 'pending' && ['none', 'rejected', 'failed'].includes(rs);
  const refund = pendingRefund || (canRequestVerifiedRefund(p.verified, p.eligibilityReason, rs) && p.nextAction !== 'reupload');
  let reupload: boolean;
  if (p.nextAction === 'refund') reupload = false;
  else if (p.nextAction === 'both') reupload = p.status === 'rejected' && ['eligible', 'none', 'rejected', 'failed'].includes(rs);
  else reupload = canCorrectReceipt(p.verified, p.status, rs);
  return { reupload, refund };
};
/** Admin rejection input rules: explanation always required; refund needs verified receipt of money; both needs explicit confirmation. */
export const validateReceiptRejection = (r: { category: string; explanation: string; nextAction: NextAction; paymentReceived: boolean; confirmBoth: boolean }) => {
  if (!r.category) return 'Select a rejection reason';
  if (r.explanation.trim().length < 5) return 'Enter an explanation for the student';
  if (!r.nextAction) return 'Select the next action for the student';
  if (r.nextAction === 'both' && !r.confirmBoth) return 'Confirm that both actions are authorised';
  if (r.nextAction !== 'reupload' && !r.paymentReceived) return 'A refund requires confirming the payment was actually received';
  return null;
};
export const refundNextStatus = (status: string): string | undefined =>
  ({ requested: 'under_review', under_review: 'approved', approved: 'processing', processing: 'refunded' } as Record<string, string>)[status];
export const validRefundTransition = (from: string, to: string) =>
  refundNextStatus(from) === to || (['requested', 'under_review', 'approved', 'processing'].includes(from) && ['rejected', 'failed'].includes(to));
/** Default student actions pre-selected for each rejection reason; admins may override. */
export const defaultNextActionFor = (category: string): 'reupload' | 'refund' | 'both' | '' => {
  if (category.startsWith('Blurred')) return 'both';
  if (category.startsWith('Duplicate')) return 'refund';
  if (category.startsWith('Incorrect') || category.startsWith('Invalid')) return 'reupload';
  return '';
};
