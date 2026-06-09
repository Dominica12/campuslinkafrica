
-- 1. Purchases: enforce status='pending' on INSERT
DROP POLICY IF EXISTS "Buyers insert own purchases" ON public.purchases;
CREATE POLICY "Buyers insert own purchases"
ON public.purchases
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- 2. Withdrawals: remove client INSERT, add secure RPC
DROP POLICY IF EXISTS "Users insert own withdrawals" ON public.withdrawals;

CREATE OR REPLACE FUNCTION public.request_withdrawal(
  _amount numeric,
  _bank text,
  _account_number text,
  _account_name text
)
RETURNS public.withdrawals
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _earned numeric;
  _withdrawn numeric;
  _balance numeric;
  _row public.withdrawals;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF _amount IS NULL OR _amount < 2000 THEN
    RAISE EXCEPTION 'Minimum withdrawal is 2000';
  END IF;

  IF coalesce(trim(_bank), '') = '' OR coalesce(trim(_account_name), '') = ''
     OR coalesce(trim(_account_number), '') = '' OR length(trim(_account_number)) < 10 THEN
    RAISE EXCEPTION 'Invalid bank details';
  END IF;

  SELECT coalesce(sum(round(p.price::numeric * 0.8)), 0)
    INTO _earned
  FROM public.purchases p
  JOIN public.past_questions pq ON pq.id = p.pq_id
  WHERE pq.user_id = _uid AND p.status IN ('approved','completed');

  SELECT coalesce(sum(w.amount), 0)
    INTO _withdrawn
  FROM public.withdrawals w
  WHERE w.user_id = _uid AND w.status IN ('pending','approved');

  _balance := _earned - _withdrawn;

  IF _amount > _balance THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  INSERT INTO public.withdrawals (user_id, amount, bank, account_number, account_name, status)
  VALUES (_uid, _amount, trim(_bank), trim(_account_number), trim(_account_name), 'pending')
  RETURNING * INTO _row;

  RETURN _row;
END;
$$;

REVOKE ALL ON FUNCTION public.request_withdrawal(numeric, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.request_withdrawal(numeric, text, text, text) TO authenticated;
