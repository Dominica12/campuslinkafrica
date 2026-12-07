import type { Database } from '@/integrations/supabase/types';

export type PublicListingRow = Database['public']['Views']['public_listings']['Row'];
export type PublicPastQuestionRow = Database['public']['Views']['public_past_questions']['Row'];
export type PublicMaterialRow = Database['public']['Views']['public_materials']['Row'];

// Public catalog views contain only non-sensitive product fields. Their rows are
// filtered in the database; these route builders never infer eligibility here.
export const publicListingPath = (id: string) => `/listings/${id}`;
export const publicPastQuestionPath = (id: string) => `/past-questions/${id}`;
export const publicMaterialPath = (id: string) => `/materials/${id}`;
export const publicStoreProductPath = (id: string) => `/store/${id}`;
