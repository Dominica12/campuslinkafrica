CREATE OR REPLACE FUNCTION public.wallet_summary_for(_target_user_id uuid)
RETURNS TABLE(total_earnings numeric, total_withdrawn numeric, pending_withdrawals numeric, available_balance numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _caller uuid := auth.uid();
  _pq_earn numeric := 0;
  _mat_earn numeric := 0;
  _withdrawn numeric := 0;
  _pending numeric := 0;
BEGIN
  IF _caller IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF _target_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid user';
  END IF;

  IF _target_user_id <> _caller AND NOT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _caller AND role = 'admin'::public.app_role
  ) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT coalesce(sum(round(p.price::numeric * 0.8)), 0)
    INTO _pq_earn
  FROM public.purchases p
  JOIN public.past_questions pq ON pq.id = p.pq_id
  WHERE pq.user_id = _target_user_id
    AND p.item_type = 'past_question'
    AND p.status IN ('approved','completed');

  SELECT coalesce(sum(round(p.price::numeric * 0.65)), 0)
    INTO _mat_earn
  FROM public.purchases p
  JOIN public.materials m ON m.id = p.material_id
  WHERE m.user_id = _target_user_id
    AND p.item_type = 'material'
    AND p.status IN ('approved','completed');

  SELECT coalesce(sum(amount), 0)
    INTO _withdrawn
  FROM public.withdrawals
  WHERE user_id = _target_user_id
    AND status IN ('approved','paid');

  SELECT coalesce(sum(amount), 0)
    INTO _pending
  FROM public.withdrawals
  WHERE user_id = _target_user_id
    AND status = 'pending';

  total_earnings := _pq_earn + _mat_earn;
  total_withdrawn := _withdrawn;
  pending_withdrawals := _pending;
  available_balance := (_pq_earn + _mat_earn) - _withdrawn;
  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION public.wallet_summary()
RETURNS TABLE(total_earnings numeric, total_withdrawn numeric, pending_withdrawals numeric, available_balance numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY SELECT * FROM public.wallet_summary_for(auth.uid());
END;
$$;

CREATE OR REPLACE FUNCTION public.request_withdrawal(_amount numeric, _bank text, _account_number text, _account_name text)
RETURNS public.withdrawals
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _uid uuid := auth.uid();
  _summary record;
  _row public.withdrawals;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _amount IS NULL OR _amount < 2000 THEN RAISE EXCEPTION 'Minimum withdrawal is 2000'; END IF;
  IF coalesce(trim(_bank),'') = '' OR coalesce(trim(_account_name),'') = ''
     OR coalesce(trim(_account_number),'') = '' OR length(trim(_account_number)) < 10 THEN
    RAISE EXCEPTION 'Invalid bank details';
  END IF;

  SELECT * INTO _summary FROM public.wallet_summary_for(_uid);

  IF _amount > coalesce(_summary.available_balance, 0) THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  INSERT INTO public.withdrawals (user_id, amount, bank, account_number, account_name, status)
  VALUES (_uid, round(_amount), trim(_bank), trim(_account_number), trim(_account_name), 'pending')
  RETURNING * INTO _row;
  RETURN _row;
END;
$$;

CREATE OR REPLACE FUNCTION public.purchase_transaction_status(_purchase_status text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN _purchase_status IN ('approved','completed') THEN 'successful'
    WHEN _purchase_status = 'rejected' THEN 'failed'
    ELSE 'pending'
  END
$$;

CREATE OR REPLACE FUNCTION public.withdrawal_transaction_status(_withdrawal_status text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN _withdrawal_status IN ('approved','paid') THEN 'successful'
    WHEN _withdrawal_status = 'rejected' THEN 'failed'
    ELSE 'pending'
  END
$$;

CREATE OR REPLACE FUNCTION public.sync_purchase_transactions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _seller_id uuid;
  _seller_amount integer;
  _seller_rate numeric;
  _item_name text;
  _ref text;
BEGIN
  _ref := 'purchase:' || NEW.id::text;

  IF TG_OP = 'INSERT' THEN
    IF NOT EXISTS (SELECT 1 FROM public.transactions WHERE txn_ref = _ref) THEN
      INSERT INTO public.transactions (user_id, type, item, amount, status, txn_ref)
      VALUES (
        NEW.user_id,
        'purchase',
        coalesce(NULLIF(NEW.pq_course, ''), 'CampusLink purchase'),
        NEW.price,
        public.purchase_transaction_status(NEW.status),
        _ref
      );
    END IF;
    RETURN NEW;
  END IF;

  UPDATE public.transactions
  SET status = public.purchase_transaction_status(NEW.status),
      item = coalesce(NULLIF(NEW.pq_course, ''), item),
      amount = NEW.price
  WHERE txn_ref = _ref;

  IF NEW.status IN ('approved','completed') AND OLD.status NOT IN ('approved','completed') THEN
    IF NEW.item_type = 'material' THEN
      SELECT m.user_id, m.title INTO _seller_id, _item_name
      FROM public.materials m
      WHERE m.id = NEW.material_id;
      _seller_rate := 0.65;

      IF NEW.material_id IS NOT NULL THEN
        UPDATE public.materials
        SET downloads = downloads + 1
        WHERE id = NEW.material_id;
      END IF;
    ELSE
      SELECT pq.user_id, pq.course INTO _seller_id, _item_name
      FROM public.past_questions pq
      WHERE pq.id = NEW.pq_id;
      _seller_rate := 0.8;

      IF NEW.pq_id IS NOT NULL THEN
        UPDATE public.past_questions
        SET downloads = downloads + 1
        WHERE id = NEW.pq_id;
      END IF;
    END IF;

    IF _seller_id IS NOT NULL AND _seller_id <> NEW.user_id THEN
      _seller_amount := round(NEW.price::numeric * _seller_rate);
      IF NOT EXISTS (SELECT 1 FROM public.transactions WHERE txn_ref = 'sale:' || NEW.id::text) THEN
        INSERT INTO public.transactions (user_id, type, item, amount, status, txn_ref)
        VALUES (
          _seller_id,
          'earning',
          coalesce(_item_name, NEW.pq_course, 'CampusLink sale'),
          _seller_amount,
          'successful',
          'sale:' || NEW.id::text
        );
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_purchase_transactions ON public.purchases;
CREATE TRIGGER trg_sync_purchase_transactions
AFTER INSERT OR UPDATE OF status, price, pq_course
ON public.purchases
FOR EACH ROW
EXECUTE FUNCTION public.sync_purchase_transactions();

CREATE OR REPLACE FUNCTION public.validate_withdrawal_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _summary record;
BEGIN
  IF NEW.status = 'approved' AND OLD.status IS DISTINCT FROM 'approved' THEN
    SELECT * INTO _summary FROM public.wallet_summary_for(NEW.user_id);
    IF NEW.amount > coalesce(_summary.available_balance, 0) THEN
      RAISE EXCEPTION 'Insufficient balance';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_withdrawal_status_change ON public.withdrawals;
CREATE TRIGGER trg_validate_withdrawal_status_change
BEFORE UPDATE OF status
ON public.withdrawals
FOR EACH ROW
EXECUTE FUNCTION public.validate_withdrawal_status_change();

CREATE OR REPLACE FUNCTION public.sync_withdrawal_transactions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _ref text;
BEGIN
  _ref := 'withdrawal:' || NEW.id::text;

  IF TG_OP = 'INSERT' THEN
    IF NOT EXISTS (SELECT 1 FROM public.transactions WHERE txn_ref = _ref) THEN
      INSERT INTO public.transactions (user_id, type, item, amount, status, txn_ref)
      VALUES (NEW.user_id, 'withdrawal', 'Withdrawal request', NEW.amount, public.withdrawal_transaction_status(NEW.status), _ref);
    END IF;
    RETURN NEW;
  END IF;

  UPDATE public.transactions
  SET status = public.withdrawal_transaction_status(NEW.status),
      amount = NEW.amount
  WHERE txn_ref = _ref;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_withdrawal_transactions ON public.withdrawals;
CREATE TRIGGER trg_sync_withdrawal_transactions
AFTER INSERT OR UPDATE OF status, amount
ON public.withdrawals
FOR EACH ROW
EXECUTE FUNCTION public.sync_withdrawal_transactions();

GRANT EXECUTE ON FUNCTION public.wallet_summary_for(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.wallet_summary() TO authenticated;
GRANT EXECUTE ON FUNCTION public.request_withdrawal(numeric, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_transaction_status(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.withdrawal_transaction_status(text) TO authenticated;