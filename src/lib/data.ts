// Shared constants & helpers for the live app.

export { nigerianInstitutions as nigerianSchools, institutionGroups } from './institutions';

export const formatNaira = (amount: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
  }).format(amount || 0);

// ---------- Domain types ----------
export type ListingPaymentStatus = 'unpaid' | 'pending_review' | 'approved' | 'rejected';

export interface Listing {
  id: string;
  userId: string;
  type: 'accommodation' | 'roommate';
  title: string;
  school: string;
  location: string;
  price: number;
  duration: string;
  genderPref: 'male' | 'female' | 'any';
  images: string[];
  whatsapp: string;
  altPhone?: string | null;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  available: boolean;
  createdAt: string;
  listingFee: number;
  paymentStatus: ListingPaymentStatus;
  paymentProofPath: string | null;
  paymentSubmittedAt: string | null;
  paymentApprovedAt: string | null;
  activatedAt: string | null;
  expiresAt: string | null;
  rejectionReason: string | null;
  rejectedAt: string | null;
  refundStatus: 'none' | 'eligible' | 'refund_pending' | 'requested' | 'under_review' | 'approved' | 'processing' | 'refunded' | 'failed' | 'rejected';
  paymentVerified?: boolean;
  refundEligibilityReason?: string | null;
  paymentReference?: string | null;
  refundAmount: number | null;
  refundReference: string | null;
  refundNotes: string | null;
  refundDate: string | null;
  refundInitiatedAt: string | null;
}

export const LISTING_FEES = {
  accommodation: 2000,
  roommate: 1000,
} as const;

export const listingFeeFor = (type: 'accommodation' | 'roommate') => LISTING_FEES[type];


export interface RoommateRequest {
  id: string;
  userId: string;
  school: string;
  budget: number;
  gender: 'male' | 'female';
  preferences: string;
  whatsapp: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface PastQuestion {
  id: string;
  userId: string;
  school: string;
  course: string;
  year: string;
  price: number;
  filePath: string;
  uploaderName: string;
  downloads: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export const MATERIAL_CATEGORIES = [
  { value: 'course_notes', label: 'Course Notes' },
  { value: 'textbook', label: 'Textbook' },
  { value: 'literature', label: 'Literature Text' },
  { value: 'project', label: 'Project' },
  { value: 'academic', label: 'Academic Material' },
  { value: 'study_guide', label: 'Study Guide' },
] as const;

export type MaterialCategory = typeof MATERIAL_CATEGORIES[number]['value'];

export interface Material {
  id: string;
  userId: string;
  school: string;
  category: MaterialCategory;
  title: string;
  description: string;
  price: number;
  filePath: string;
  uploaderName: string;
  downloads: number;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason: string | null;
  createdAt: string;
}

export interface Purchase {
  id: string;
  userId: string;
  pqId: string;
  materialId?: string | null;
  itemType: 'past_question' | 'material';
  pqCourse: string;
  pqSchool: string;
  pqYear: string;
  price: number;
  uploaderName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  proofPath: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  rejectedReason?: string | null;
  downloadToken?: string | null;
  nextAction?: 'reupload' | 'refund' | 'both' | null;
  rejectionExplanation?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  refundStatus?: string;
  refundReason?: string | null;
  paymentVerified?: boolean;
  isDuplicate?: boolean;
  accessRevoked?: boolean;
  refundEligibilityReason?: string | null;
  paymentReference?: string | null;
}

export interface Report {
  id: string;
  reporterId: string;
  type: 'listing' | 'roommate' | 'past-question' | 'user' | 'material' | 'comment';
  targetId: string;
  targetName: string;
  reason: string;
  description: string;
  status: 'pending' | 'resolved';
  adminNotes: string[];
  reportedUser: { name: string; email: string; phone: string; school: string } | null;
  relatedContent: {
    images?: string[];
    price?: string;
    location?: string;
    contentDescription?: string;
    fileName?: string;
    course?: string;
  } | null;
  reporterName: string;
  reporterEmail: string;
  reporterPhone: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  subject: string;
  category: 'question' | 'complaint' | 'technical' | 'suggestion';
  message: string;
  status: 'open' | 'replied' | 'resolved';
  adminReply: string | null;
  repliedAt: string | null;
  createdAt: string;
}

export interface Review {
  id: string;
  userId: string;
  userName: string;
  itemType: 'listing' | 'past_question' | 'material';
  itemId: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

// Commission helpers
export const PQ_COMMISSION = 0.2;   // PQ: platform 20%, seller 80%
export const MAT_COMMISSION = 0.35; // Material: platform 35%, seller 65%
export const sellerEarnings = (price: number, downloads: number) =>
  Math.round(price * downloads * (1 - PQ_COMMISSION));
export const platformEarnings = (price: number, downloads: number) =>
  Math.round(price * downloads * PQ_COMMISSION);
export const materialSellerEarnings = (price: number, downloads: number) =>
  Math.round(price * downloads * (1 - MAT_COMMISSION));
export const materialPlatformEarnings = (price: number, downloads: number) =>
  Math.round(price * downloads * MAT_COMMISSION);
// Back-compat alias used by older components
export const COMMISSION_RATE = PQ_COMMISSION;

// File size limit for PQ / Materials
export const MAX_PDF_SIZE = 10 * 1024 * 1024; // 10 MB
export const MAX_PDF_SIZE_LABEL = '10 MB';

// Payment destinations are configuration only; verification stays in existing workflows.
export interface PaymentAccount {
  id: string;
  active: boolean;
  accountName: string;
  accountNumber: string;
  bankName: string;
}

export const PAYMENT_ACCOUNTS: readonly PaymentAccount[] = [
  {
    id: 'moniepoint',
    active: true,
    accountName: 'AFRIZENITH LIMITED - Campuslink Africa',
    accountNumber: '3010153981',
    bankName: 'Moniepoint',
  },
];

export const ACTIVE_PAYMENT_ACCOUNTS = PAYMENT_ACCOUNTS.filter(account => account.active);

// Preserve existing screen imports while allowing future destinations in the registry.
const primaryPaymentAccount = ACTIVE_PAYMENT_ACCOUNTS[0];
if (!primaryPaymentAccount) throw new Error('An active payment destination is required');
export const PLATFORM_BANK = primaryPaymentAccount;

// ---------- Row → object mappers ----------
type AnyRow = Record<string, unknown>;

export const mapListing = (r: AnyRow): Listing => ({
  id: r.id as string,
  userId: r.user_id as string,
  type: r.type as Listing['type'],
  title: r.title as string,
  school: r.school as string,
  location: (r.location as string) ?? '',
  price: Number(r.price ?? 0),
  duration: (r.duration as string) ?? '',
  genderPref: r.gender_pref as Listing['genderPref'],
  images: (r.images as string[]) ?? [],
  whatsapp: r.whatsapp as string,
  altPhone: (r.alt_phone as string) ?? null,
  description: (r.description as string) ?? '',
  status: r.status as Listing['status'],
  available: Boolean(r.available),
  createdAt: r.created_at as string,
  listingFee: Number(r.listing_fee ?? 0),
  paymentStatus: ((r.payment_status as ListingPaymentStatus) ?? 'unpaid'),
  paymentProofPath: (r.payment_proof_path as string) ?? null,
  paymentSubmittedAt: (r.payment_submitted_at as string) ?? null,
  paymentApprovedAt: (r.payment_approved_at as string) ?? null,
  paymentVerified: !!r.payment_verified || !!r.payment_approved_at,
  refundEligibilityReason: (r.refund_eligibility_reason as string) ?? null,
  paymentReference: (r.payment_reference as string) ?? null,
  activatedAt: (r.activated_at as string) ?? null,
  expiresAt: (r.expires_at as string) ?? null,
  rejectionReason: (r.rejection_reason as string) ?? null,
  rejectedAt: (r.rejected_at as string) ?? null,
  refundStatus: ((r.refund_status as Listing['refundStatus']) ?? 'none'),
  refundAmount: r.refund_amount == null ? null : Number(r.refund_amount),
  refundReference: (r.refund_reference as string) ?? null,
  refundNotes: (r.refund_notes as string) ?? null,
  refundDate: (r.refund_date as string) ?? null,
  refundInitiatedAt: (r.refund_initiated_at as string) ?? null,
});


export const mapRoommate = (r: AnyRow): RoommateRequest => ({
  id: r.id as string,
  userId: r.user_id as string,
  school: r.school as string,
  budget: Number(r.price ?? 0),
  gender: (r.gender_pref === 'female' ? 'female' : 'male') as RoommateRequest['gender'],
  preferences: (r.description as string) ?? '',
  whatsapp: r.whatsapp as string,
  status: r.status as RoommateRequest['status'],
  createdAt: r.created_at as string,
});

export const mapPQ = (r: AnyRow): PastQuestion => ({
  id: r.id as string,
  userId: r.user_id as string,
  school: r.school as string,
  course: r.course as string,
  year: r.year as string,
  price: Number(r.price ?? 0),
  filePath: r.file_path as string,
  uploaderName: r.uploader_name as string,
  downloads: Number(r.downloads ?? 0),
  status: r.status as PastQuestion['status'],
  createdAt: r.created_at as string,
});

export const mapMaterial = (r: AnyRow): Material => ({
  id: r.id as string,
  userId: r.user_id as string,
  school: r.school as string,
  category: r.category as MaterialCategory,
  title: r.title as string,
  description: (r.description as string) ?? '',
  price: Number(r.price ?? 0),
  filePath: r.file_path as string,
  uploaderName: r.uploader_name as string,
  downloads: Number(r.downloads ?? 0),
  status: r.status as Material['status'],
  rejectionReason: (r.rejection_reason as string) ?? null,
  createdAt: r.created_at as string,
});

export const mapPurchase = (r: AnyRow): Purchase => ({
  id: r.id as string,
  userId: r.user_id as string,
  pqId: r.pq_id as string,
  materialId: (r.material_id as string) ?? null,
  itemType: (r.item_type as Purchase['itemType']) ?? 'past_question',
  pqCourse: r.pq_course as string,
  pqSchool: r.pq_school as string,
  pqYear: r.pq_year as string,
  price: Number(r.price ?? 0),
  uploaderName: r.uploader_name as string,
  buyerName: r.buyer_name as string,
  buyerEmail: r.buyer_email as string,
  buyerPhone: r.buyer_phone as string,
  proofPath: r.proof_path as string,
  status: r.status as Purchase['status'],
  rejectedReason: (r.rejected_reason as string) ?? null,
  downloadToken: (r.download_token as string) ?? null,
  approvedAt: (r.approved_at as string) ?? null,
  createdAt: r.created_at as string,
  refundStatus: (r.refund_status as string) ?? 'none',
  refundReason: (r.refund_reason as string) ?? null,
  paymentVerified: !!r.payment_verified || ['approved', 'completed'].includes(r.status as string),
  refundEligibilityReason: (r.refund_eligibility_reason as string) ?? null,
  paymentReference: (r.payment_reference as string) ?? null,
  isDuplicate: !!r.is_duplicate,
  nextAction: (r.next_action as 'reupload' | 'refund' | 'both' | null) ?? null,
  rejectionExplanation: (r.rejection_explanation as string) ?? null,
  accessRevoked: !!r.access_revoked,
});

export const mapReport = (r: AnyRow): Report => ({
  id: r.id as string,
  reporterId: r.reporter_id as string,
  type: r.type as Report['type'],
  targetId: r.target_id as string,
  targetName: r.target_name as string,
  reason: r.reason as string,
  description: r.description as string,
  status: r.status as Report['status'],
  adminNotes: (r.admin_notes as string[]) ?? [],
  reportedUser: (r.reported_user as Report['reportedUser']) ?? null,
  relatedContent: (r.related_content as Report['relatedContent']) ?? null,
  reporterName: r.reporter_name as string,
  reporterEmail: r.reporter_email as string,
  reporterPhone: r.reporter_phone as string,
  createdAt: r.created_at as string,
});

export const mapSupportTicket = (r: AnyRow): SupportTicket => ({
  id: r.id as string,
  userId: r.user_id as string,
  userName: r.user_name as string,
  userEmail: r.user_email as string,
  subject: r.subject as string,
  category: r.category as SupportTicket['category'],
  message: r.message as string,
  status: r.status as SupportTicket['status'],
  adminReply: (r.admin_reply as string) ?? null,
  repliedAt: (r.replied_at as string) ?? null,
  createdAt: r.created_at as string,
});

export const mapReview = (r: AnyRow): Review => ({
  id: r.id as string,
  userId: r.user_id as string,
  userName: r.user_name as string,
  itemType: r.item_type as Review['itemType'],
  itemId: r.item_id as string,
  rating: Number(r.rating ?? 0),
  comment: (r.comment as string) ?? '',
  status: r.status as Review['status'],
  createdAt: r.created_at as string,
});
