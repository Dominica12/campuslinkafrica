/** The caller must verify the exact JAMB PDF entitlement and confirmed order first. */
export const pdfKeysAllowed = (verifiedJambPackage: boolean, isAdmin: boolean, part: string) =>
  verifiedJambPackage || isAdmin || part === 'questions';
