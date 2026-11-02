CREATE OR REPLACE FUNCTION public.complete_refund_transaction_annotation() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE kind text; pid uuid; BEGIN
IF NEW.status='refunded' AND OLD.status<>'refunded' THEN
kind:=CASE TG_TABLE_NAME WHEN 'listing_refunds' THEN 'listing' ELSE CASE WHEN (to_jsonb(NEW)->>'exam_order_id') IS NOT NULL THEN 'exam' ELSE 'purchase' END END;
pid:=coalesce((to_jsonb(NEW)->>'listing_id')::uuid,(to_jsonb(NEW)->>'exam_order_id')::uuid,(to_jsonb(NEW)->>'purchase_id')::uuid);
IF pid IS NOT NULL THEN UPDATE public.transactions SET refund_amount=NEW.amount,refund_reference=NEW.reference,refunded_at=now() WHERE user_id=NEW.user_id AND txn_ref=kind||':'||pid::text; END IF;
END IF; RETURN NEW; END; $$;
CREATE TRIGGER complete_purchase_refund_annotation AFTER UPDATE ON public.purchase_refunds FOR EACH ROW EXECUTE FUNCTION public.complete_refund_transaction_annotation();
CREATE TRIGGER complete_listing_refund_annotation AFTER UPDATE ON public.listing_refunds FOR EACH ROW EXECUTE FUNCTION public.complete_refund_transaction_annotation();
DO $$ DECLARE definition text; BEGIN SELECT pg_get_functiondef('public.admin_update_payment_refund(text,uuid,text,text,text,boolean)'::regprocedure) INTO definition; definition:=replace(definition,'SET refund_amount=amount,refund_reference','SET refund_amount=admin_update_payment_refund.amount,refund_reference'); EXECUTE definition; END; $$;
REVOKE ALL ON FUNCTION public.complete_refund_transaction_annotation() FROM PUBLIC,anon;