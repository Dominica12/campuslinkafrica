export type StoreEntitlement = { revoked: boolean; starts_at: string; expires_at: string | null };
export const validStoreEntitlement = (e: StoreEntitlement | undefined, now = Date.now()) => !!e && !e.revoked && new Date(e.starts_at).getTime() <= now && (!e.expires_at || new Date(e.expires_at).getTime() > now);
export const storeOrderAccess = (o: { payment_status: string; delivery_status: string }, e: StoreEntitlement | undefined, now = Date.now()) => o.payment_status === 'confirmed' && o.delivery_status === 'delivered' && validStoreEntitlement(e, now);
export const simulatorPath = (exam: string) => `/jamb-practice?exam=${exam === 'WAEC' ? 'WAEC' : 'JAMB'}`;
export const JAMB_PDF_PRODUCT_ID = '1a2a3bc4-1429-44d1-9acd-f3fdb0ce834f';
export const jambPdfPath = (mode: 'preview' | 'download' | 'print' = 'preview') => `/jamb-preview/pdf?exam=JAMB&package=jamb-pdf&mode=${mode}`;
export const pdfYears = (collections: { year?: number }[]) => [...new Set(collections.flatMap(c => c.year === undefined ? [] : [c.year]))].sort((a, b) => a - b);