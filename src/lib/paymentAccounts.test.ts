import { describe, expect, it } from 'vitest';
import { ACTIVE_PAYMENT_ACCOUNTS, PAYMENT_ACCOUNTS, PLATFORM_BANK } from './data';

describe('official payment destination', () => {
  it('uses Moniepoint as the bank', () => {
    expect(PLATFORM_BANK.bankName).toBe('Moniepoint');
  });
  it('uses the official account holder', () => {
    expect(PLATFORM_BANK.accountName).toBe('AFRIZENITH LIMITED - Campuslink Africa');
  });
  it('uses the official account number', () => {
    expect(PLATFORM_BANK.accountNumber).toBe('3010153981');
  });
  it('has only one configured and active destination, with no placeholders', () => {
    expect(PAYMENT_ACCOUNTS).toHaveLength(1);
    expect(ACTIVE_PAYMENT_ACCOUNTS).toHaveLength(1);
    expect(ACTIVE_PAYMENT_ACCOUNTS[0]).toBe(PLATFORM_BANK);
    expect(PLATFORM_BANK.active).toBe(true);
  });
});