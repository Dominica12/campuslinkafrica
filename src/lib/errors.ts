// Map raw backend errors to safe user-facing messages.
// Full error is still logged to the console for debugging.
export function toUserMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  // eslint-disable-next-line no-console
  console.error(err);
  const msg = (err as { message?: string } | null | undefined)?.message ?? '';
  if (!msg) return fallback;
  if (/row-level security|permission denied|not authorized/i.test(msg)) return 'Action not allowed.';
  if (/duplicate key|unique constraint/i.test(msg)) return 'This already exists.';
  if (/foreign key/i.test(msg)) return 'Related item is missing or invalid.';
  if (/not authenticated/i.test(msg)) return 'Please sign in and try again.';
  if (/insufficient balance/i.test(msg)) return 'Insufficient balance.';
  if (/minimum withdrawal/i.test(msg)) return 'Minimum withdrawal is ₦2,000.';
  if (/invalid bank details/i.test(msg)) return 'Please enter valid bank details.';
  if (/network|fetch/i.test(msg)) return 'Network error. Please check your connection.';
  return fallback;
}
