DROP POLICY IF EXISTS "Sellers see purchases for their uploads" ON public.purchases;
CREATE POLICY "Sellers see purchases for their uploads"
ON public.purchases
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.past_questions pq
    WHERE pq.id = purchases.pq_id
      AND pq.user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.materials m
    WHERE m.id = purchases.material_id
      AND m.user_id = auth.uid()
  )
);

CREATE OR REPLACE FUNCTION public.wallet_summary_for(_target_user_id uuid)
RETURNS TABLE(total_earnings numeric, total_withdrawn numeric, pending_withdrawals numeric, available_balance numeric)
LANGUAGE plpgsql
SECURITY INVOKER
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
SECURITY INVOKER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY SELECT * FROM public.wallet_summary_for(auth.uid());
END;
$$;

CREATE OR REPLACE FUNCTION public.request_withdrawal(_amount numeric, _bank text, _account_number text, _account_name text)
RETURNS public.withdrawals
LANGUAGE plpgsql
SECURITY INVOKER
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

GRANT EXECUTE ON FUNCTION public.wallet_summary_for(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.wallet_summary() TO authenticated;
GRANT EXECUTE ON FUNCTION public.request_withdrawal(numeric, text, text, text) TO authenticated;