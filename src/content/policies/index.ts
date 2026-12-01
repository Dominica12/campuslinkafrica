import termsOfUse from './terms-of-use.md?raw';
import refundAndCancellation from './refund-and-cancellation.md?raw';
import privacyPolicy from './privacy-policy.md?raw';

export const policies = [
  { id: 'terms', title: 'Terms of Use', description: 'Rules governing the use of CampusLink.', content: termsOfUse },
  { id: 'privacy', title: 'Privacy Policy', description: 'How CampusLink handles personal information.', content: privacyPolicy },
  { id: 'refund', title: 'Refund & Cancellation Policy', description: 'Conditions for refunds and cancellations.', content: refundAndCancellation },
] as const;