// Lightweight cross-component store for reports & purchases.
// Persists to localStorage so admin views see new submissions immediately.
// Designed to be swap-ready for Lovable Cloud (same shape as future tables).

import { mockAdminReports, type AdminReport } from './admin-mock-data';

export type ReportType = 'listing' | 'roommate' | 'past-question' | 'user';
export type ReportReason = 'Scam' | 'Fake listing' | 'Inappropriate content' | 'Other';

export interface NewReportInput {
  type: ReportType;
  targetId: string;
  targetName: string;
  reason: ReportReason | string;
  description: string;
  reporter: { name: string; email: string; phone: string };
  reportedUser: { name: string; email: string; phone: string; school: string };
  relatedContent?: AdminReport['relatedContent'];
}

export type PurchaseStatus = 'pending' | 'approved' | 'rejected' | 'completed';

export interface Purchase {
  id: string;
  pqId: string;
  pqCourse: string;
  pqSchool: string;
  pqYear: string;
  price: number;
  uploaderName: string;
  buyer: { name: string; email: string; phone: string };
  proofDataUrl: string; // base64 receipt image
  status: PurchaseStatus;
  createdAt: string;
  approvedAt?: string;
  rejectedReason?: string;
  downloadToken?: string; // generated on approval
}

const REPORTS_KEY = 'campuslink_reports';
const PURCHASES_KEY = 'campuslink_purchases';

// ---------- Reports ----------
export function getReports(): AdminReport[] {
  try {
    const raw = localStorage.getItem(REPORTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  // seed with mock data first time
  localStorage.setItem(REPORTS_KEY, JSON.stringify(mockAdminReports));
  return [...mockAdminReports];
}

export function setReports(reports: AdminReport[]) {
  localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
  window.dispatchEvent(new CustomEvent('campuslink:reports-changed'));
}

export function addReport(input: NewReportInput): AdminReport {
  const report: AdminReport = {
    id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type: input.type,
    targetId: input.targetId,
    targetName: input.targetName,
    reason: input.reason,
    description: input.description,
    reportedBy: input.reporter.name,
    reporterEmail: input.reporter.email,
    reporterPhone: input.reporter.phone,
    date: new Date().toISOString(),
    status: 'pending',
    adminNotes: [],
    reportedUser: input.reportedUser,
    relatedContent: input.relatedContent,
  };
  const all = getReports();
  setReports([report, ...all]);
  return report;
}

// ---------- Purchases ----------
export function getPurchases(): Purchase[] {
  try {
    const raw = localStorage.getItem(PURCHASES_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

export function setPurchases(p: Purchase[]) {
  localStorage.setItem(PURCHASES_KEY, JSON.stringify(p));
  window.dispatchEvent(new CustomEvent('campuslink:purchases-changed'));
}

export function addPurchase(p: Omit<Purchase, 'id' | 'createdAt' | 'status'>): Purchase {
  const purchase: Purchase = {
    ...p,
    id: `pur_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    status: 'pending',
  };
  setPurchases([purchase, ...getPurchases()]);
  return purchase;
}

export function updatePurchase(id: string, patch: Partial<Purchase>) {
  const all = getPurchases().map(p => (p.id === id ? { ...p, ...patch } : p));
  setPurchases(all);
}

// Hook helper to subscribe to changes
export function subscribe(event: 'reports' | 'purchases', cb: () => void): () => void {
  const eventName = event === 'reports' ? 'campuslink:reports-changed' : 'campuslink:purchases-changed';
  const handler = () => cb();
  window.addEventListener(eventName, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(eventName, handler);
    window.removeEventListener('storage', handler);
  };
}

// Commission helpers
export const COMMISSION_RATE = 0.2;
export const sellerEarnings = (price: number, downloads: number) =>
  Math.round(price * downloads * (1 - COMMISSION_RATE));
export const platformEarnings = (price: number, downloads: number) =>
  Math.round(price * downloads * COMMISSION_RATE);

// Placeholder bank details (edit later or move to admin settings)
export const PLATFORM_BANK = {
  accountName: 'CampusLink Africa Ltd',
  accountNumber: '0123456789',
  bankName: 'Guaranty Trust Bank (GTBank)',
};
