
-- 1) Update wallet summary: Amount Withdrawn = ONLY paid withdrawals.
--    Total Earnings = sum of net seller earnings from approved/completed sales.
--    Available Balance = Total Earnings - Amount Withdrawn.
CREATE OR REPLACE FUNCTION public.wallet_summary_for(_target_user_id uuid)
 RETURNS TABLE(total_earnings numeric, total_withdrawn numeric, pending_withdrawals numeric, available_balance numeric)
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  _caller uuid := auth.uid();
  _pq_earn numeric := 0;
  _mat_earn numeric := 0;
  _paid numeric := 0;
  _pending numeric := 0;
BEGIN
  IF _caller IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _target_user_id IS NULL THEN RAISE EXCEPTION 'Invalid user'; END IF;

  IF _target_user_id <> _caller AND NOT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _caller AND role = 'admin'::public.app_role
  ) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT coalesce(sum(round(p.price::numeric * 0.8)), 0) INTO _pq_earn
  FROM public.purchases p
  JOIN public.past_questions pq ON pq.id = p.pq_id
  WHERE pq.user_id = _target_user_id
    AND p.item_type = 'past_question'
    AND p.status IN ('approved','completed');

  SELECT coalesce(sum(round(p.price::numeric * 0.65)), 0) INTO _mat_earn
  FROM public.purchases p
  JOIN public.materials m ON m.id = p.material_id
  WHERE m.user_id = _target_user_id
    AND p.item_type = 'material'
    AND p.status IN ('approved','completed');

  -- Only paid withdrawals count toward Amount Withdrawn
  SELECT coalesce(sum(amount), 0) INTO _paid
  FROM public.withdrawals
  WHERE user_id = _target_user_id AND status = 'paid';

  -- Pending + approved (in-flight) reserved to prevent double-spend
  SELECT coalesce(sum(amount), 0) INTO _pending
  FROM public.withdrawals
  WHERE user_id = _target_user_id AND status IN ('pending','approved');

  total_earnings := _pq_earn + _mat_earn;
  total_withdrawn := _paid;
  pending_withdrawals := _pending;
  available_balance := (_pq_earn + _mat_earn) - _paid - _pending;
  RETURN NEXT;
END;
$function$;

-- 2) Withdrawal transaction status: only 'paid' is successful; approved still shows pending in ledger
CREATE OR REPLACE FUNCTION public.withdrawal_transaction_status(_withdrawal_status text)
 RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN _withdrawal_status = 'paid' THEN 'successful'
    WHEN _withdrawal_status = 'rejected' THEN 'failed'
    ELSE 'pending'
  END
$function$;

-- 3) request_withdrawal: use available_balance from summary (which already reserves in-flight)
CREATE OR REPLACE FUNCTION public.request_withdrawal(_amount numeric, _bank text, _account_number text, _account_name text)
 RETURNS withdrawals LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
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
$function$;

-- 4) Validate status change: on approve/paid, ensure total earnings can cover paid + still-reserved amounts
CREATE OR REPLACE FUNCTION public.validate_withdrawal_status_change()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  _pq_earn numeric := 0;
  _mat_earn numeric := 0;
  _total_earn numeric := 0;
  _other_reserved numeric := 0;
BEGIN
  IF NEW.status IN ('approved','paid') AND OLD.status IS DISTINCT FROM NEW.status THEN
    SELECT coalesce(sum(round(p.price::numeric * 0.8)), 0) INTO _pq_earn
    FROM public.purchases p JOIN public.past_questions pq ON pq.id = p.pq_id
    WHERE pq.user_id = NEW.user_id AND p.item_type = 'past_question' AND p.status IN ('approved','completed');

    SELECT coalesce(sum(round(p.price::numeric * 0.65)), 0) INTO _mat_earn
    FROM public.purchases p JOIN public.materials m ON m.id = p.material_id
    WHERE m.user_id = NEW.user_id AND p.item_type = 'material' AND p.status IN ('approved','completed');

    _total_earn := _pq_earn + _mat_earn;

    SELECT coalesce(sum(amount), 0) INTO _other_reserved
    FROM public.withdrawals
    WHERE user_id = NEW.user_id AND id <> NEW.id AND status IN ('pending','approved','paid');

    IF (_other_reserved + NEW.amount) > _total_earn THEN
      RAISE EXCEPTION 'Insufficient balance';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- 5) RESET wallet & earnings data (keep users, uploads, listings, profiles, auth)
DELETE FROM public.transactions;
DELETE FROM public.withdrawals;
DELETE FROM public.purchases;
UPDATE public.materials SET downloads = 0 WHERE downloads <> 0;
UPDATE public.past_questions SET downloads = 0 WHERE downloads <> 0;
