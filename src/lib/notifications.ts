import { supabase } from '@/integrations/supabase/client';

export type NotificationType =
  | 'withdrawal_approved'
  | 'withdrawal_rejected'
  | 'withdrawal_paid'
  | 'pq_approved'
  | 'pq_rejected'
  | 'payment_confirmed'
  | 'download_sent'
  | 'material_moderation'
  | 'support_reply'
  | 'listing_moderation'
  | 'listing_refund'
  | 'exam_order'
  | 'purchase_refund';

export interface NotifyParams {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
}

/**
 * Creates an in-app notification row. (Email delivery is performed by the
 * `notify-user` edge function when a sender domain is configured.)
 */
export async function notify({ userId, type, title, body, link }: NotifyParams) {
  const { error } = await supabase.from('notifications').insert({
    user_id: userId,
    type,
    title,
    body: body ?? null,
    link: link ?? null,
  });
  if (error) {
    // Non-fatal: log to console; admin action should still succeed.
    console.warn('notify() failed:', error.message);
  }

  // Best-effort email via edge function if it exists. Silently ignored if not.
  try {
    await supabase.functions.invoke('notify-user', {
      body: { userId, type, title, body, link },
    });
  } catch {
    /* edge function not deployed yet — in-app notification is still saved */
  }
}
