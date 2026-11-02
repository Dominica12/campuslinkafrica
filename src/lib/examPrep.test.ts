import { describe, it, expect } from 'vitest';
import { canUploadReceipt, canConfirm, canDeliver, canReject, hasAccess } from './examPrep';

describe('exam prep order rules', () => {
  it('uploading a receipt alone does not grant access', () => {
    expect(hasAccess({ payment_status: 'receipt_submitted', delivery_status: 'not_ready' })).toBe(false);
  });
  it('confirmed but not delivered has no access yet', () => {
    expect(hasAccess({ payment_status: 'confirmed', delivery_status: 'ready' })).toBe(false);
    expect(hasAccess({ payment_status: 'confirmed', delivery_status: 'delivered' })).toBe(true);
  });
  it('cannot deliver before payment is confirmed', () => {
    expect(canDeliver({ payment_status: 'receipt_submitted', delivery_status: 'not_ready' })).toBe(false);
  });
  it('failed delivery can be retried without re-confirming', () => {
    expect(canDeliver({ payment_status: 'confirmed', delivery_status: 'failed' })).toBe(true);
    expect(canConfirm({ payment_status: 'confirmed', delivery_status: 'failed' })).toBe(false);
  });
  it('rejected order lets student re-upload; confirmed does not', () => {
    expect(canUploadReceipt({ payment_status: 'receipt_submitted', delivery_status: 'not_ready' })).toBe(true);
    expect(canUploadReceipt({ payment_status: 'rejected', delivery_status: 'not_ready' })).toBe(true);
    expect(canUploadReceipt({ payment_status: 'confirmed', delivery_status: 'ready' })).toBe(false);
  });
  it('confirmed orders cannot be rejected', () => {
    expect(canReject({ payment_status: 'confirmed', delivery_status: 'ready' })).toBe(false);
  });
});
