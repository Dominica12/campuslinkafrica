import { describe, expect, it } from 'vitest';
import { storeOrderAccess, simulatorPath } from './storeAccess';
const now = Date.parse('2026-11-14T16:00:00Z');
const ent = { revoked: false, starts_at: '2026-11-14T15:00:00Z', expires_at: '2027-11-14T15:00:00Z' };
describe('Store access', () => {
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