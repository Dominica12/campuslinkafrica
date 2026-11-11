import { describe, expect, it } from 'vitest';
import { canCorrectReceipt, canRequestVerifiedRefund, validRefundTransition } from './paymentWorkflow';
describe('unified payment safeguards', () => {
  it('blurry rejected unverified receipt can be replaced', () => expect(canCorrectReceipt(false, 'rejected')).toBe(true));
  it('pending receipt can be corrected without a new order', () => expect(canCorrectReceipt(false, 'pending')).toBe(true));
  it('fulfilled verified receipt cannot be replaced', () => expect(canCorrectReceipt(true, 'completed')).toBe(false));
  it('fake and failed unverified payments cannot request refunds', () => expect(canRequestVerifiedRefund(false, 'Fake receipt', 'eligible')).toBe(false));
  it('verified payment still needs a fulfilment issue', () => expect(canRequestVerifiedRefund(true, null, 'eligible')).toBe(false));
  it('verified unavailable material qualifies when authorised', () => expect(canRequestVerifiedRefund(true, 'Material unavailable', 'eligible')).toBe(true));
  it.each(['requested', 'under_review', 'approved', 'processing', 'refunded'])('no duplicate refund at %s', (status) => expect(canRequestVerifiedRefund(true, 'Material unavailable', status)).toBe(false));
  it('refund must be reviewed before approval', () => { expect(validRefundTransition('requested', 'approved')).toBe(false); expect(validRefundTransition('under_review', 'approved')).toBe(true); });
  it('refund must be approved before processing', () => { expect(validRefundTransition('requested', 'processing')).toBe(false); expect(validRefundTransition('approved', 'processing')).toBe(true); });
  it('refund must be processing before completion', () => { expect(validRefundTransition('approved', 'refunded')).toBe(false); expect(validRefundTransition('processing', 'refunded')).toBe(true); });
  it('completed refund cannot transition again', () => expect(validRefundTransition('refunded', 'processing')).toBe(false));
});
import { purchaseActionsFor as pa, defaultNextActionFor } from './paymentWorkflow';
describe('material purchase card actions', () => {
  it('pending purchase offers edit and refund', () => expect(pa({ verified: false, status: 'pending', refundStatus: 'none' })).toEqual({ reupload: true, refund: true }));
  it('pending purchase with refund requested offers nothing', () => expect(pa({ verified: false, status: 'pending', refundStatus: 'requested' })).toEqual({ reupload: false, refund: false }));
  it('approved purchase offers nothing', () => expect(pa({ verified: true, status: 'approved', refundStatus: 'eligible', eligibilityReason: 'x' })).toEqual({ reupload: false, refund: false }));
  it('rejected refund request restores pending actions', () => expect(pa({ verified: false, status: 'pending', refundStatus: 'rejected' })).toEqual({ reupload: true, refund: true }));
  it('defaults per reason', () => {
    expect(defaultNextActionFor('Blurred or unclear receipt')).toBe('both');
    expect(defaultNextActionFor('Duplicate or double payment')).toBe('refund');
    expect(defaultNextActionFor('Incorrect transaction details')).toBe('reupload');
    expect(defaultNextActionFor('Other')).toBe('');
  });
});
