export type NovelApplicability = 'JAMB' | 'WAEC' | 'BOTH';
export const APPLICABILITY_OPTIONS: [NovelApplicability, string][] = [['JAMB', 'JAMB'], ['WAEC', 'WAEC'], ['BOTH', 'Both JAMB and WAEC']];
/** Student-facing label for a novel's examination applicability. */
export function applicabilityLabel(value: string | null | undefined): string | null {
  if (value === 'JAMB') return 'JAMB';
  if (value === 'WAEC') return 'WAEC';
  if (value === 'BOTH') return 'JAMB & WAEC';
  return null;
}
/** Publishing requires an examination applicability. */
export function canPublishNovel(status: string, applicability: string | null | undefined): boolean {
  return status !== 'published' || applicabilityLabel(applicability) !== null;
}
