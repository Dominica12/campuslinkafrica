ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_type_check;
ALTER TABLE public.transactions ADD CONSTRAINT transactions_type_check CHECK (type = ANY (ARRAY['earning'::text, 'purchase'::text, 'withdrawal'::text]));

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

  SELECT coalesce(sum(amount), 0) INTO _paid
  FROM public.withdrawals
  WHERE user_id = _target_user_id AND status = 'paid';

  SELECT coalesce(sum(amount), 0) INTO _pending
  FROM public.withdrawals
  WHERE user_id = _target_user_id AND status IN ('pending','approved');

  total_earnings := _pq_earn + _mat_earn;
  total_withdrawn := _paid;
  pending_withdrawals := _pending;
  -- Only paid payouts reduce the available balance
  available_balance := (_pq_earn + _mat_earn) - _paid;
  RETURN NEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.request_withdrawal(_amount numeric, _bank text, _account_number text, _account_name text)
 RETURNS withdrawals
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _summary record;
  _reserved numeric := 0;
  _row public.withdrawals;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _amount IS NULL OR _amount < 2000 THEN RAISE EXCEPTION 'Minimum withdrawal is 2000'; END IF;
  IF coalesce(trim(_bank),'') = '' OR coalesce(trim(_account_name),'') = ''
     OR coalesce(trim(_account_number),'') = '' OR length(trim(_account_number)) < 10 THEN
    RAISE EXCEPTION 'Invalid bank details';
  END IF;

  SELECT * INTO _summary FROM public.wallet_summary_for(_uid);

  SELECT coalesce(sum(amount), 0) INTO _reserved
  FROM public.withdrawals
  WHERE user_id = _uid AND status IN ('pending','approved');

  IF (_amount + _reserved) > coalesce(_summary.available_balance, 0) THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  INSERT INTO public.withdrawals (user_id, amount, bank, account_number, account_name, status)
  VALUES (_uid, round(_amount), trim(_bank), trim(_account_number), trim(_account_name), 'pending')
  RETURNING * INTO _row;
  RETURN _row;
END;
$function$;