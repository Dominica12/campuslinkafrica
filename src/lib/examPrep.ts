import { supabase } from '@/integrations/supabase/client';

export const PAYMENT_LABELS: Record<string, string> = {
  awaiting_payment: 'Awaiting Payment',
  receipt_submitted: 'Awaiting Payment Verification',
  confirmed: 'Payment Confirmed',
  rejected: 'Payment Rejected',
  refund_pending: 'Refund Pending',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
};
export const DELIVERY_LABELS: Record<string, string> = {
  not_ready: 'Not Ready',
  ready: 'Ready for Delivery',
  delivered: 'Delivered / Access Granted',
  failed: 'Delivery Failed',
  expired: 'Access Expired',
};

type OrderLike = { payment_status: string; delivery_status: string };
/** Student may upload (or re-upload) a receipt only before payment is confirmed. */
export const canUploadReceipt = (o: OrderLike & { confirmed_at?: string | null; refund_status?: string }) => !o.confirmed_at && ['awaiting_payment', 'receipt_submitted', 'rejected'].includes(o.payment_status) && !['eligible', 'requested', 'under_review', 'approved', 'processing', 'refunded'].includes(o.refund_status ?? 'none');
/** Admin actions available for each state. */
export const canConfirm = (o: OrderLike) => o.payment_status === 'receipt_submitted';
export const canDeliver = (o: OrderLike) => o.payment_status === 'confirmed' && o.delivery_status !== 'delivered';
export const canReject = (o: OrderLike) => o.payment_status === 'receipt_submitted' || o.payment_status === 'awaiting_payment';
/** Downloads/CBT only once delivered. */
export const hasAccess = (o: OrderLike) => o.payment_status === 'confirmed' && o.delivery_status === 'delivered';

export async function downloadExamFile(fileId: string, mode: 'download' | 'preview' | 'print' = 'download') {
  const previewWindow = mode !== 'download' ? window.open('', '_blank') : null;
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Not authenticated');
  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/exam-download`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileId }),
  });
  if (!res.ok) {
    previewWindow?.close();
    const b = await res.json().catch(() => ({}));
    throw new Error(b?.error || 'Could not download the file');
  }
  const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'campuslink.pdf';
  const url = URL.createObjectURL(await res.blob());
  if (mode !== 'download') {
    if (previewWindow) {
      previewWindow.location.href = url;
      if (mode === 'print') previewWindow.onload = () => previewWindow.print();
    }
    setTimeout(() => URL.revokeObjectURL(url), 300_000);
    return;
  }
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
