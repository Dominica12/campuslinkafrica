
ALTER TABLE public.purchases DROP CONSTRAINT IF EXISTS purchases_pq_id_fkey;
ALTER TABLE public.purchases ALTER COLUMN pq_id DROP NOT NULL;
ALTER TABLE public.purchases
  ADD CONSTRAINT purchases_pq_id_fkey FOREIGN KEY (pq_id) REFERENCES public.past_questions(id) ON DELETE SET NULL;
ALTER TABLE public.purchases DROP CONSTRAINT IF EXISTS purchases_material_id_fkey;
ALTER TABLE public.purchases
  ADD CONSTRAINT purchases_material_id_fkey FOREIGN KEY (material_id) REFERENCES public.materials(id) ON DELETE SET NULL;
ALTER TABLE public.purchases DROP CONSTRAINT IF EXISTS purchases_item_link_check;
ALTER TABLE public.purchases
  ADD CONSTRAINT purchases_item_link_check CHECK (
    (item_type = 'material' AND material_id IS NOT NULL)
    OR (item_type <> 'material' AND pq_id IS NOT NULL)
  );
