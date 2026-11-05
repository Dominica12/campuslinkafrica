import { describe, expect, it } from 'vitest';
import { purchaseActionsFor, validateReceiptRejection } from './paymentWorkflow';

const base = { category: 'Blurred or unclear receipt', explanation: 'Receipt is too blurry to read', paymentReceived: false, confirmBoth: false };

describe('receipt review next actions', () => {
  it('re-upload shows only the re-upload button', () =>
    expect(purchaseActionsFor({ verified: false, status: 'rejected', refundStatus: 'none', nextAction: 'reupload' })).toEqual({ reupload: true, refund: false }));
  it('refund shows only the refund button', () =>
    expect(purchaseActionsFor({ verified: true, status: 'rejected', refundStatus: 'eligible', eligibilityReason: 'Duplicate', nextAction: 'refund' })).toEqual({ reupload: false, refund: true }));
  it('both shows both buttons', () =>
    expect(purchaseActionsFor({ verified: true, status: 'rejected', refundStatus: 'eligible', eligibilityReason: 'x', nextAction: 'both' })).toEqual({ reupload: true, refund: true }));
  it('an active refund closes re-upload even when both were allowed', () =>
    expect(purchaseActionsFor({ verified: true, status: 'rejected', refundStatus: 'requested', eligibilityReason: 'x', nextAction: 'both' }).reupload).toBe(false));
  it('explanation is required', () => expect(validateReceiptRejection({ ...base, explanation: '', nextAction: 'reupload' })).not.toBeNull());
  it('duplicate refund without confirmed payment is blocked', () =>
    expect(validateReceiptRejection({ ...base, category: 'Duplicate or double payment', nextAction: 'refund' })).not.toBeNull());
  it('both requires explicit confirmation', () =>
    expect(validateReceiptRejection({ ...base, paymentReceived: true, nextAction: 'both' })).not.toBeNull());
  it('valid re-upload rejection passes', () => expect(validateReceiptRejection({ ...base, nextAction: 'reupload' })).toBeNull());
});
