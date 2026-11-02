import { describe, it, expect } from 'vitest';
import { canRequestPurchaseRefund, canDownloadPurchase, isValidAccountNumber, purchaseRefundTotals } from './purchaseRefunds';

describe('purchase refunds', () => {
  it('refund only when payment confirmed received', () => {
    expect(canRequestPurchaseRefund({ paymentVerified: false, refundStatus: 'eligible' })).toBe(false);
    expect(canRequestPurchaseRefund({ paymentVerified: true, refundStatus: 'eligible', refundEligibilityReason: 'Unavailable material' })).toBe(true);
    expect(canRequestPurchaseRefund({ paymentVerified: true, refundStatus: 'eligible' })).toBe(false);
  });
  it('no second request while one is open or done', () => {
    expect(canRequestPurchaseRefund({ paymentVerified: true, refundStatus: 'requested' })).toBe(false);
    expect(canRequestPurchaseRefund({ paymentVerified: true, refundStatus: 'refunded' })).toBe(false);
  });
  it('can retry after a failed refund', () => {
    expect(canRequestPurchaseRefund({ paymentVerified: true, refundStatus: 'failed', refundEligibilityReason: 'Unavailable material' })).toBe(true);
  });
  it('refunded (non-duplicate) purchase cannot download', () => {
    expect(canDownloadPurchase({ status: 'completed', accessRevoked: true })).toBe(false);
    expect(canDownloadPurchase({ status: 'completed', accessRevoked: false })).toBe(true);
  });
  it('account number must be 10 digits', () => {
    expect(isValidAccountNumber('0123456789')).toBe(true);
    expect(isValidAccountNumber('12345')).toBe(false);
  });
  it('totals count only completed refunds as paid', () => {
    expect(purchaseRefundTotals([{ amount: 500, status: 'refunded' }, { amount: 300, status: 'requested' }, { amount: 200, status: 'failed' }]))
      .toEqual({ refunded: 500, pending: 300 });
  });
});
