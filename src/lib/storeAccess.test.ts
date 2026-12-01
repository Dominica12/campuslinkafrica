import { describe, expect, it } from 'vitest';
import { storeOrderAccess, simulatorPath, JAMB_PDF_PRODUCT_ID, jambPdfPath, pdfYears } from './storeAccess';
import { formatNaira } from './data';
const now = Date.parse('2026-11-14T16:00:00Z');
const ent = { revoked: false, starts_at: '2026-11-14T15:00:00Z', expires_at: '2027-11-14T15:00:00Z' };
describe('Store access', () => {
  it('formats the JAMB CBT selling price as ₦1,500', () => {
    expect(formatNaira(1500)).toBe('₦1,500');
  });
  it('generated PDF targets only the independent JAMB PDF product', () => {
    expect(JAMB_PDF_PRODUCT_ID).toBe('1a2a3bc4-1429-44d1-9acd-f3fdb0ce834f');
    expect(jambPdfPath('download')).toBe('/jamb-preview/pdf?exam=JAMB&package=jamb-pdf&mode=download');
  });
  it('groups current PDF content into distinct 2025 and 2026 years', () => {
    expect(pdfYears([{ year: 2026 }, { year: 2025 }, { year: 2026 }])).toEqual([2025, 2026]);
  });
  it.each(['awaiting_payment','receipt_submitted','rejected'])('%s never unlocks access', payment_status => expect(storeOrderAccess({ payment_status, delivery_status: 'delivered' }, ent, now)).toBe(false));
  it('confirmed and delivered unlocks only with a current entitlement', () => {
    expect(storeOrderAccess({ payment_status: 'confirmed', delivery_status: 'delivered' }, ent, now)).toBe(true);
    expect(storeOrderAccess({ payment_status: 'confirmed', delivery_status: 'delivered' }, undefined, now)).toBe(false);
  });
  it('revoked or expired access is blocked', () => {
    expect(storeOrderAccess({ payment_status: 'confirmed', delivery_status: 'delivered' }, { ...ent, revoked: true }, now)).toBe(false);
    expect(storeOrderAccess({ payment_status: 'confirmed', delivery_status: 'delivered' }, ent, Date.parse('2027-11-15'))).toBe(false);
  });
  it('each simulator uses its own exam', () => {
    expect(simulatorPath('JAMB')).toBe('/jamb-practice?exam=JAMB');
    expect(simulatorPath('WAEC')).toBe('/jamb-practice?exam=WAEC');
  });
});