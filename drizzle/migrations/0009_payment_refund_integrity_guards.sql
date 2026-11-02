CREATE OR REPLACE FUNCTION public.protect_listing_admin_fields() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(),'admin') AND coalesce(current_setting('campuslink.listing_rpc',true),'')<>'1' AND coalesce(current_setting('campuslink.payment_rpc',true),'')<>'1' THEN
NEW.refund_status:=OLD.refund_status; NEW.refund_amount:=OLD.refund_amount; NEW.refund_reference:=OLD.refund_reference; NEW.refund_notes:=OLD.refund_notes; NEW.refund_date:=OLD.refund_date; NEW.refund_by:=OLD.refund_by; NEW.refund_initiated_at:=OLD.refund_initiated_at; NEW.rejected_by:=OLD.rejected_by; NEW.status:=OLD.status; NEW.rejection_reason:=OLD.rejection_reason; NEW.activated_at:=OLD.activated_at; NEW.expires_at:=OLD.expires_at;
NEW.payment_approved_at:=CASE WHEN NEW.payment_approved_at IS NULL AND NEW.payment_proof_path IS DISTINCT FROM OLD.payment_proof_path THEN NULL ELSE OLD.payment_approved_at END;
IF NEW.payment_status IS DISTINCT FROM OLD.payment_status AND NEW.payment_status<>'pending_review' THEN NEW.payment_status:=OLD.payment_status; END IF;
END IF; RETURN NEW; END; $$;
CREATE OR REPLACE FUNCTION public.guard_exam_refund_delivery() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NEW.delivery_status='delivered' AND OLD.delivery_status<>'delivered' AND OLD.refund_status IN ('requested','under_review','approved','processing','refunded') THEN RAISE EXCEPTION 'Refund in progress or completed'; END IF;
RETURN NEW; END; $$;
CREATE TRIGGER guard_exam_refund_delivery BEFORE UPDATE ON public.exam_orders FOR EACH ROW EXECUTE FUNCTION public.guard_exam_refund_delivery();
CREATE OR REPLACE FUNCTION public.protect_refund_record() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF coalesce(current_setting('campuslink.payment_rpc',true),'')<>'1' AND auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'Use refund management'; END IF;
IF TG_OP='UPDATE' AND OLD.status='refunded' THEN RAISE EXCEPTION 'Completed refund cannot be edited'; END IF;
RETURN NEW; END; $$;
CREATE TRIGGER protect_purchase_refund_record BEFORE INSERT OR UPDATE ON public.purchase_refunds FOR EACH ROW EXECUTE FUNCTION public.protect_refund_record();
CREATE TRIGGER protect_listing_refund_record BEFORE INSERT OR UPDATE ON public.listing_refunds FOR EACH ROW EXECUTE FUNCTION public.protect_refund_record();
CREATE OR REPLACE FUNCTION public.audit_refund_context() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE k text; pid uuid; BEGIN
k:=CASE TG_TABLE_NAME WHEN 'listing_refunds' THEN 'listing' ELSE CASE WHEN (to_jsonb(NEW)->>'exam_order_id') IS NOT NULL THEN 'exam' ELSE 'purchase' END END;
pid:=coalesce((to_jsonb(NEW)->>'listing_id')::uuid,(to_jsonb(NEW)->>'exam_order_id')::uuid,(to_jsonb(NEW)->>'purchase_id')::uuid,NEW.id);
IF TG_OP='INSERT' THEN INSERT INTO public.payment_audit_events(payment_kind,payment_id,user_id,actor,event,details) VALUES(k,pid,NEW.user_id,auth.uid(),'refund_payment_context',jsonb_build_object('refund_id',NEW.id,'amount',NEW.amount,'student_reason',NEW.student_reason,'original_receipt',to_jsonb(NEW)->>'original_payment_proof')); END IF;
RETURN NEW; END; $$;
CREATE TRIGGER audit_listing_refund_context AFTER INSERT ON public.listing_refunds FOR EACH ROW EXECUTE FUNCTION public.audit_refund_context();
CREATE TRIGGER audit_purchase_refund_context AFTER INSERT ON public.purchase_refunds FOR EACH ROW EXECUTE FUNCTION public.audit_refund_context();
REVOKE ALL ON FUNCTION public.protect_refund_record(),public.audit_refund_context(),public.guard_exam_refund_delivery() FROM PUBLIC,anon;
COMMENT ON COLUMN public.purchases.refund_eligibility_reason IS 'Admin-authorised fulfilment issue or policy exception; legacy records remain unchanged.';
COMMENT ON TABLE public.payment_audit_events IS 'Append-only receipt versions and refund actions; existing payment history is preserved without rewriting original records.';