CREATE OR REPLACE FUNCTION public.protect_refund_record() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE olddata jsonb; newdata jsonb;
BEGIN
IF TG_OP='UPDATE' THEN
olddata:=to_jsonb(OLD)-ARRAY['listing_id','purchase_id','exam_order_id']; newdata:=to_jsonb(NEW)-ARRAY['listing_id','purchase_id','exam_order_id'];
IF olddata=newdata AND ((to_jsonb(NEW)->>'listing_id') IS NULL AND (to_jsonb(OLD)->>'listing_id') IS NOT NULL OR (to_jsonb(NEW)->>'purchase_id') IS NULL AND (to_jsonb(OLD)->>'purchase_id') IS NOT NULL OR (to_jsonb(NEW)->>'exam_order_id') IS NULL AND (to_jsonb(OLD)->>'exam_order_id') IS NOT NULL) THEN RETURN NEW; END IF;
END IF;
IF coalesce(current_setting('campuslink.payment_rpc',true),'')<>'1' AND auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'Use refund management'; END IF;
IF TG_OP='UPDATE' AND OLD.status='refunded' THEN RAISE EXCEPTION 'Completed refund cannot be edited'; END IF;
RETURN NEW; END; $$;