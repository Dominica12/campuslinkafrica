import { describe, it, expect } from 'vitest';
import { canResubmit, canRequestRefund, listingFinance, maskAccount } from './listingRefunds';

const rejected = { status: 'rejected' as const, refundStatus: 'none' as const, paymentProofPath: 'p.jpg' };

describe('listing refund rules', () => {
  it('rejected paid listing can resubmit without paying again', () => {
    expect(canResubmit(rejected)).toBe(true);
  });
  it('refunded listing cannot be resubmitted for free', () => {
    expect(canResubmit({ ...rejected, refundStatus: 'refunded' as never })).toBe(false);
  });
  it('cannot request a second refund once requested or refunded', () => {
    expect(canRequestRefund({ ...rejected, refundStatus: 'requested' as never })).toBe(false);
    expect(canRequestRefund({ ...rejected, refundStatus: 'refunded' as never })).toBe(false);
  });
  it('failed refund may be requested again', () => {
    expect(canRequestRefund({ ...rejected, refundStatus: 'failed', paymentVerified: true, refundEligibilityReason: 'Listing cannot be fulfilled' })).toBe(true);
    expect(canRequestRefund(rejected)).toBe(false);
  });
  it('requested refund does not reduce totals; completed ₦2,000 refund nets to ₦0', () => {
    expect(listingFinance([2000], [{ amount: 2000, status: 'requested' }]).net).toBe(2000);
    expect(listingFinance([2000], [{ amount: 2000, status: 'refunded' }]).net).toBe(0);
  });
  it('masks account numbers', () => {
    expect(maskAccount('0123451234')).toBe('XXXXXX1234');
  });
});
