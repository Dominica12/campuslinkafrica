CREATE POLICY "Users insert own withdrawals"
  ON public.withdrawals FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND amount >= 2000
    AND length(trim(bank)) > 0
    AND length(trim(account_name)) > 0
    AND length(trim(account_number)) >= 10
  );

REVOKE EXECUTE ON FUNCTION public.request_withdrawal(numeric, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.request_withdrawal(numeric, text, text, text) TO service_role;