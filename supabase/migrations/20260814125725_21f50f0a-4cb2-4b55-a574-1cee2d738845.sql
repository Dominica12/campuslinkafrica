-- Financial test-data reset. Child records only; no content or user data is removed.
DELETE FROM public.transactions;
DELETE FROM public.withdrawals;
DELETE FROM public.purchases;