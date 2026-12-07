import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { toUserMessage } from '@/lib/errors';

/** Fetches contact details only after an authenticated user explicitly chooses WhatsApp. */
export function useListingContact() {
  const { toast } = useToast();
  return useCallback(async (id: string, title: string, roommate = false) => {
    const { data, error } = await supabase.from('listings').select('whatsapp').eq('id', id).maybeSingle();
    if (error || !data?.whatsapp) {
      toast({ title: 'Contact details unavailable', description: error ? toUserMessage(error) : 'Please check this listing again later.', variant: 'destructive' });
      return;
    }
    const message = roommate
      ? 'Hi! I saw your roommate request on CampusLink and I\'m interested.'
      : `Hi! I saw your listing "${title}" on CampusLink and I'm interested.`;
    window.open(`https://wa.me/${data.whatsapp.replace('+', '')}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  }, [toast]);
}
